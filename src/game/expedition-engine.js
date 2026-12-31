/**
 * 灰烬行者 · ASHEN WALKER — 随机遭遇、武器合成、出发准备与行囊规则（玩法更新 V2.2）
 * 以及绷带道具（V2.3）、护甲槽与旧布（V2.5）。
 * 战斗 / 属性 / 护甲规则在 combat-engine.js 中实现，本模块负责行囊、出发、合成与点位附加奖励。
 *
 * 资源口径（V2.2 §4.3 / §6.1）：
 *  - 营地仓库：state.food / water / med / bandage（未出行时即全部库存）
 *  - 额外出行的行囊：state.pack = { weaponId, armorId, food, water, med, bandage }
 *    出发时从仓库扣除放入行囊；野外只读行囊；回营（阶段回到 camp）自动归库并清空行囊
 *  - 9mm：state.ammo 单一池（探索战斗消耗直接减少当夜夜袭可用弹药，符合 §6.4）
 *  - 材料：state.craft = { weaponParts, pipe, wood, oldCloth }，废铁复用 state.scrap，均为全局池
 *  - 武器库：state.weapons 本局已拥有；护甲库：state.armors 本局已拥有；图纸库：独立跨局键
 */
import {
  WEAPONS, WEAPON_ORDER, CRAFTABLE, CRAFT_RECIPE, MATERIAL_LABELS, MATERIAL_CAPS,
  BLUEPRINTS, BLUEPRINT_ORDER, BLUEPRINT_BY_POINT, MATERIAL_POOLS, OLD_CLOTH_LOCS,
  ENEMIES, ENEMY_POOLS, encounterChance, retreatChance
} from './combat-data.js';
import {
  initCombatEngine, PACK_KEYS, weaponById, ownedWeapons, ownsWeapon, equippedWeaponId, bestOwnedWeapon,
  avail, damageText, weaponLine, bestOwnedArmor, ownedArmors, armorChoices, playerStats,
  grantArmorAtPoint
} from './combat-engine.js';

let E = null;
export function initExpeditionEngine(api) {
  E = api;
  /* 战斗 / 属性 / 护甲模块共享同一份注入依赖（engine.js 内部函数） */
  initCombatEngine(api);
}
function st() { return E.getState(); }
function hooks() { return E.ENGINE_HOOKS; }

export const BLUEPRINT_KEY = 'ashen-walker-blueprints-v1';

/* ============================================================
   图纸库（跨局永久）
   ============================================================ */
export function loadBlueprints() {
  const out = {};
  for (const id of BLUEPRINT_ORDER) out[id] = false;
  try {
    const raw = E.ENGINE_HOOKS.storage.getItem(BLUEPRINT_KEY);
    const o = JSON.parse(raw || 'null');
    if (o && typeof o === 'object') for (const id of BLUEPRINT_ORDER) out[id] = Boolean(o[id]);
  } catch (e) { /* 损坏回退为空库，不白屏 */ }
  return out;
}

export function saveBlueprints(bp) {
  try { E.ENGINE_HOOKS.storage.setItem(BLUEPRINT_KEY, JSON.stringify(bp)); } catch (e) {}
}

export function hasBlueprint(id) {
  return Boolean(BLUEPRINT_ORDER.includes(id) && loadBlueprints()[id]);
}

export function blueprintCount() {
  const bp = loadBlueprints();
  return BLUEPRINT_ORDER.filter(id => bp[id]).length;
}

/* ============================================================
   行囊：avail / returnPack / ensurePack
   ============================================================ */
/** 行囊归库并清空（回到营地时）；护甲只是归属引用，随行囊清空恢复无甲 */
export function returnPack(s) {
  if (!s || !s.pack) return false;
  const fx = {};
  for (const k of PACK_KEYS) {
    const v = Math.max(0, Math.floor(Number(s.pack[k]) || 0));
    if (v) fx[k] = v;
  }
  s.pack = null;
  if (Object.keys(fx).length) E.applyEffects(fx);
  // 若行囊里正装备着护甲，回营后自动卸下（护甲仍在 state.armors 中）
  return true;
}

/** 旧存档 / 直接 doExplore 的野外阶段缺行囊时，把仓库补给整体并入行囊（数量不变、不丢失） */
export function ensurePack(s) {
  if (!s || s.pack) return s ? s.pack : null;
  const stage = s.ui && s.ui.stage;
  const outdoor = stage && (
    stage.type === 'site' || stage.type === 'event' || stage.type === 'merchant' ||
    (stage.type === 'result' && (stage.siteLocId || stage.locId === 'field'))
  );
  if (!outdoor || s.phase !== 'day') return null;
  const pack = { weaponId: 'rustyPipe', armorId: '', food: 0, water: 0, med: 0, bandage: 0 };
  for (const k of PACK_KEYS) {
    pack[k] = Math.max(0, Math.floor(Number(s[k]) || 0));
    s[k] = 0;
  }
  s.pack = pack;
  return pack;
}

/* ============================================================
   出发准备（V2.2 §4 + V2.5 护甲槽）
   ============================================================ */
export function recommendedSelection(s, locId) {
  const owned = ownedWeapons(s);
  const weaponId = owned.includes('rustyPipe') ? 'rustyPipe' : (owned[owned.length - 1] || 'fists');
  const items = { food: 0, water: 0, med: 0, bandage: 0 };
  let slots = 3;
  const take = (k, max) => {
    const n = Math.min(max, slots, Math.floor(Number(s[k]) || 0));
    items[k] = n; slots -= n;
  };
  take('food', 1);
  take('water', 1);
  if (slots > 0) {
    if ((s.med || 0) > 0) take('med', 1);
    else take('bandage', 1);
  }
  return { locId, weaponId, armorId: bestOwnedArmor(s), items };
}

export function selectionTotal(items) {
  return PACK_KEYS.reduce((n, k) => n + Math.max(0, Math.floor(Number(items && items[k]) || 0)), 0);
}

/** 出发准备弹窗数据：危险度、点数、预计消耗、可选武器 / 护甲、仓库库存 */
export function departureInfo(locId, s = st()) {
  const loc = E.locationById(locId);
  if (!loc || !s) return null;
  const w = E.getWeather(s.weather);
  const satCost = 8 + (w.extraSat || 0);
  const hydCost = 8 + (w.extraHyd || 0);
  const weapons = ownedWeapons(s).map(id => {
    const wd = WEAPONS[id];
    return { id, name: wd.name, line: weaponLine(wd), equippedDefault: id === 'rustyPipe' };
  });
  return {
    locId: loc.id, locName: loc.name, locCode: loc.code, danger: loc.danger,
    seconds: s.weather, satCost, hydCost,
    ap: s.ap, ammo: s.ammo,
    weapons,
    armors: armorChoices(s),
    stats: playerStats(s),
    stock: { food: s.food, water: s.water, med: s.med, bandage: s.bandage },
    weaponIdDefault: recommendedSelection(s, loc.id).weaponId,
    armorIdDefault: bestOwnedArmor(s)
  };
}

/**
 * 确认出发：校验 → 仓库补给移入行囊 → 沿用原 doExplore 扣 AP / 天气消耗 → 进入 site 阶段
 * 取消不会调用本函数，因此不扣任何资源（V2.2 §4.1）
 */
export function confirmDeparture(sel) {
  const s = st();
  if (!s || s.over || s.phase !== 'day' || !s.ui || s.ui.stage.type !== 'camp') return { ok: false, reason: '现在不能出发' };
  const loc = sel && E.locationById(sel.locId);
  if (!loc) return { ok: false, reason: '地点无效' };
  if (s.ap < 1) return { ok: false, reason: '行动点不足 · 先结束白昼或用应急配给' };
  /* V2.10：全清地点仍可出发（本局无新点，不再拦截） */
  const items = sel.items || {};
  const pack = { weaponId: 'fists', armorId: '', food: 0, water: 0, med: 0, bandage: 0 };
  let total = 0;
  for (const k of PACK_KEYS) {
    const n = Math.max(0, Math.floor(Number(items[k]) || 0));
    if (n > Math.floor(Number(s[k]) || 0)) return { ok: false, reason: `仓库里的${k === 'food' ? '口粮' : k === 'water' ? '净水' : k === 'med' ? '急救包' : '绷带'}不够` };
    pack[k] = n; total += n;
  }
  if (total > 3) return { ok: false, reason: '随身道具最多 3 件' };
  const wid = sel.weaponId === 'fists' ? 'fists' : (ownedWeapons(s).includes(sel.weaponId) ? sel.weaponId : null);
  if (!wid) return { ok: false, reason: '未拥有该武器' };
  const aid = sel.armorId || '';
  if (aid && !ownedArmors(s).includes(aid)) return { ok: false, reason: '未拥有该护甲' };
  if (!s.craft) s.craft = { weaponParts: 0, pipe: 0, wood: 0, oldCloth: 0 };
  pack.weaponId = wid;
  pack.armorId = aid;
  for (const k of PACK_KEYS) s[k] = Math.max(0, Math.floor(Number(s[k]) || 0) - pack[k]);
  s.pack = pack;
  E.doExplore(loc.id);
  if (!s.ui || s.ui.stage.type !== 'site') {
    // 极端情况下出发未成立：回滚行囊，避免资源被吞
    returnPack(s);
    return { ok: false, reason: '出发未成立' };
  }
  return { ok: true };
}

/* ============================================================
   工作台武器合成（V2.2 §3.3）
   ============================================================ */
export function recipeRows(s = st()) {
  const craft = (s && s.craft) || { weaponParts: 0, pipe: 0, wood: 0 };
  return Object.keys(CRAFT_RECIPE).map(k => {
    const need = CRAFT_RECIPE[k];
    const have = k === 'scrap' ? Math.floor(Number(s.scrap) || 0) : Math.floor(Number(craft[k]) || 0);
    return { key: k, label: MATERIAL_LABELS[k] || k, need, have, enough: have >= need, gap: Math.max(0, need - have) };
  });
}

export function recipeText(s = st()) {
  return recipeRows(s).map(r => `${r.label} ${r.have}/${r.need}`).join(' · ');
}

export function recipeMissingText(s = st()) {
  const lack = recipeRows(s).filter(r => !r.enough);
  if (!lack.length) return '';
  return '材料不足：' + lack.map(r => `${r.label}差 ${r.gap}`).join('、');
}

/** V2.10 软限制配方：无工作台简易合成 +废铁3/木头1；无图纸试制 +废铁2/木头1；两者叠加 +废铁5/木头2 */
export function craftCost(s, weaponId) {
  const w = WEAPONS[weaponId] || {};
  const noBench = !(s && s.modules && s.modules.bench);
  const noBlueprint = Boolean(w.blueprint && !hasBlueprint(w.blueprint));
  const scrap = CRAFT_RECIPE.scrap + (noBench ? 3 : 0) + (noBlueprint ? 2 : 0);
  const wood = CRAFT_RECIPE.wood + (noBench ? 1 : 0) + (noBlueprint ? 1 : 0);
  return { weaponParts: CRAFT_RECIPE.weaponParts, scrap, pipe: CRAFT_RECIPE.pipe, wood, noBench, noBlueprint };
}
export function craftStatus(s, weaponId) {
  if (!s) return { ok: false, reason: '无状态' };
  const w = WEAPONS[weaponId];
  if (!w || !CRAFTABLE.includes(weaponId)) return { ok: false, reason: '不可制作', invalid: true };
  if (ownedWeapons(s).includes(weaponId)) return { ok: false, reason: '已拥有', owned: true };
  const cost = craftCost(s, weaponId);
  const craft = s.craft || {};
  const rows = [
    { key: 'weaponParts', label: MATERIAL_LABELS.weaponParts, need: cost.weaponParts, have: Math.floor(Number(craft.weaponParts) || 0) },
    { key: 'scrap', label: MATERIAL_LABELS.scrap, need: cost.scrap, have: Math.floor(Number(s.scrap) || 0) },
    { key: 'pipe', label: MATERIAL_LABELS.pipe, need: cost.pipe, have: Math.floor(Number(craft.pipe) || 0) },
    { key: 'wood', label: MATERIAL_LABELS.wood, need: cost.wood, have: Math.floor(Number(craft.wood) || 0) }
  ].map(r => ({ ...r, enough: r.have >= r.need, gap: Math.max(0, r.need - r.have) }));
  const lack = rows.filter(r => !r.enough);
  if (lack.length) return { ok: false, reason: '材料不足：' + lack.map(r => `${r.label}差 ${r.gap}`).join('、'), missing: true, rows, cost, trial: cost.noBlueprint, simple: cost.noBench };
  return { ok: true, reason: '', rows, cost, trial: cost.noBlueprint, simple: cost.noBench };
}

/** 合成列表模型：7 把可制作武器 + 图纸解锁状态与来源 */
export function craftList(s = st()) {
  return CRAFTABLE.map(id => {
    const w = WEAPONS[id];
    return {
      id, name: w.name, line: damageText(w),
      blueprint: w.blueprint || null,
      blueprintUnlocked: w.blueprint ? hasBlueprint(w.blueprint) : true,
      source: w.blueprint ? BLUEPRINTS[w.blueprint].source : '无图纸 · 工作台直接制作',
      cost: craftCost(s, id),
      status: craftStatus(s, id)
    };
  });
}

export function blueprintList() {
  const bp = loadBlueprints();
  return BLUEPRINT_ORDER.map(id => ({
    id, name: BLUEPRINTS[id].name, weaponId: BLUEPRINTS[id].weaponId,
    weaponName: WEAPONS[BLUEPRINTS[id].weaponId].name,
    source: BLUEPRINTS[id].source, unlocked: Boolean(bp[id])
  }));
}

export function craftWeapon(weaponId) {
  const s = st();
  const status = craftStatus(s, weaponId);
  if (!status.ok) { if (status.reason) hooks().toast(status.reason); return { ok: false, reason: status.reason }; }
  if (!s.craft) s.craft = { weaponParts: 0, pipe: 0, wood: 0, oldCloth: 0 };
  const cost = status.cost || craftCost(s, weaponId);
  E.applyEffects({ weaponParts: -cost.weaponParts, scrap: -cost.scrap, pipe: -cost.pipe, wood: -cost.wood });
  s.weapons.push(weaponId);
  const w = WEAPONS[weaponId];
  const mode = status.simple && status.trial ? '营地简易试制' : status.simple ? '营地简易合成' : status.trial ? '试制（未用图纸）' : '工作台合成';
  E.addLog(`${mode}：${w.name} 已入库（${damageText(w)}${status.trial ? '；试制不获得图纸，产物与图纸制作相同' : ''}）。`, 'good');
  E.saveGame();
  return { ok: true, weaponId };
}

/* ============================================================
   点位完成附加奖励：固定图纸点 / 定点头盔护甲 / 材料池 / 旧布（V2.2 §3.4 / §3.5；V2.5 §3.1）
   ============================================================ */
export function grantPointExtras(ev, optionIndex, picked) {
  const chips = [];
  const s = st();
  if (!s || !ev || !ev.sitePointId || ev.pointKind !== 'resource') return { chips };
  if (!s.craft) s.craft = { weaponParts: 0, pipe: 0, wood: 0 };
  if (s.craft.oldCloth == null) s.craft.oldCloth = 0;

  // 固定图纸点：首次完成必得对应图纸；已拥有则转为武器零件 ×1
  const bpId = BLUEPRINT_BY_POINT[ev.sitePointId];
  if (bpId) {
    if (!hasBlueprint(bpId)) {
      const bp = loadBlueprints();
      bp[bpId] = true;
      saveBlueprints(bp);
      const bpDef = BLUEPRINTS[bpId];
      chips.push({ text: `图纸：${WEAPONS[bpDef.weaponId].name}`, cls: 'plus' });
      E.addLog(`获得「${bpDef.name}」：首次完成「${ev.title}」。图纸永久保存，在工作台制作。`, 'good');
    } else {
      const r = E.applyEffects({ weaponParts: 1 });
      if (r.chips.length) {
        chips.push(...r.chips);
        E.addLog('图纸已拥有，重复获取转为武器零件 +1。', 'good');
      } else {
        E.addLog('图纸已拥有，重复获取应转为武器零件，但已达携带上限（30）。', 'sys');
      }
    }
  }

  // 定点护甲：D2 药物实验室首次完成 → 合金甲；D1 军械库门口首次完成 → 军用防弹衣
  const armorRes = grantArmorAtPoint(ev);
  if (armorRes.chips.length) chips.push(...armorRes.chips);

  // 材料池：资源点「深入翻找」成功时额外 +1（每点仅一次）
  if (optionIndex === 1 && picked && picked.result && picked.result.kind === 'good') {
    const pool = MATERIAL_POOLS[ev.locId];
    if (pool && pool.length) {
      const key = pool[Math.floor(Math.random() * pool.length)];
      const cap = MATERIAL_CAPS[key] || 99;
      const cur = key === 'weaponParts' ? s.craft.weaponParts : s.craft[key];
      if ((cur || 0) < cap) {
        const r = E.applyEffects({ [key]: 1 });
        chips.push(...r.chips);
        E.addLog(`深入翻找时顺手带出了 1 份${MATERIAL_LABELS[key]}。`, 'good');
      } else {
        E.addLog(`深入翻找带出的${MATERIAL_LABELS[key]}已达携带上限（${cap}），未能带走。`, 'sys');
      }
    }
    // 生活区资源点深入成功：额外掉落旧布 ×1（V2.5 §3.1）
    if (OLD_CLOTH_LOCS.includes(ev.locId)) {
      const cap = MATERIAL_CAPS.oldCloth || 99;
      const cur = Math.floor(Number(s.craft.oldCloth) || 0);
      if (cur < cap) {
        const r = E.applyEffects({ oldCloth: 1 });
        chips.push(...r.chips);
        E.addLog('翻找时扯出了几块还能缝补的旧布。', 'good');
      } else {
        E.addLog(`旧布已达携带上限（${cap}），未能带走。`, 'sys');
      }
    }
  }
  return { chips };
}

/* ============================================================
   战斗 / 属性 / 护甲：由 combat-engine.js 实现并在此统一再导出
   ============================================================ */
export {
  PACK_KEYS, weaponById, ownedWeapons, ownsWeapon, equippedWeaponId, bestOwnedWeapon,
  avail, damageText, weaponLine, weaponPower, bandageHealAmount,
  rollEnemy, startCombat, rollEncounter, combatView, combatAttack, combatHeal, combatRetreat, combatStopBleed,
  closeCombat, startCombat as startEncounter,
  defaultAttrs, ensureAttrs, attrPointsOf, playerStats, allocAttr, attrView,
  armorById, ownedArmors, ownsArmor, equippedArmorId, bestOwnedArmor, armorLine, armorChoices,
  armorRecipeRows, armorRecipeText, armorCraftStatus, armorCraftList, craftArmor, grantArmorAtPoint,
  enemyDodge, playerHitChance, attackBaseDamage, critDamage, counterBaseDamage,
  basicAttackIntent, rollBossSkill, intentTypeLabel, intentDamageText, intentText,
  incomingDamagePerHit, previewIncoming, pct, normalizeSavedCombat
} from './combat-engine.js';

export {
  WEAPONS, WEAPON_ORDER, CRAFTABLE, CRAFT_RECIPE, MATERIAL_LABELS, MATERIAL_CAPS,
  BLUEPRINTS, BLUEPRINT_ORDER, BLUEPRINT_BY_POINT, MATERIAL_POOLS,
  ATTR_KEYS, ATTR_LABELS, ATTR_DESCS, ATTR_DEFAULTS, ATTR_CAPS, ATTR_POINTS_TOTAL,
  ARMORS, ARMOR_ORDER, ARMOR_CRAFTABLE, ARMOR_BY_POINT, OLD_CLOTH_LOCS, LEVEL_DODGE,
  FAMILY_LABELS, ATTACK_TYPE_LABELS,
  ENEMIES, ENEMY_POOLS, encounterChance, retreatChance
} from './combat-data.js';
