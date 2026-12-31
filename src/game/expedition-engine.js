/**
 * 灰烬行者 · ASHEN WALKER — 随机遭遇、武器合成、出发准备与行囊规则（玩法更新 V2.2）
 * 以及绷带道具（V2.3）。通过 initExpeditionEngine() 接收 engine.js 注入的内部函数，零循环依赖。
 *
 * 资源口径（V2.2 §4.3 / §6.1）：
 *  - 营地仓库：state.food / water / med / bandage（未出行时即全部库存）
 *  - 额外出行的行囊：state.pack = { weaponId, food, water, med, bandage }
 *    出发时从仓库扣除放入行囊；野外只读行囊；回营（阶段回到 camp）自动归库并清空行囊
 *  - 9mm：state.ammo 单一池（探索战斗消耗直接减少当夜夜袭可用弹药，符合 §6.4）
 *  - 材料：state.craft = { weaponParts, pipe, wood }，废铁复用 state.scrap，均为全局池
 *  - 武器库：state.weapons 本局已拥有；图纸库：独立跨局键 ashen-walker-blueprints-v1
 *  - 战斗：state.combat，叠加在原结算页之上的二级状态；战斗结束清空
 */
import {
  WEAPONS, WEAPON_ORDER, CRAFTABLE, CRAFT_RECIPE, MATERIAL_LABELS, MATERIAL_CAPS,
  BLUEPRINTS, BLUEPRINT_ORDER, BLUEPRINT_BY_POINT, MATERIAL_POOLS,
  ENEMIES, ENEMY_POOLS, encounterChance, retreatChance
} from './combat-data.js';

let E = null;
export function initExpeditionEngine(api) { E = api; }
function st() { return E.getState(); }
function hooks() { return E.ENGINE_HOOKS; }

export const BLUEPRINT_KEY = 'ashen-walker-blueprints-v1';
export const PACK_KEYS = Object.freeze(['food', 'water', 'med', 'bandage']);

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
   武器工具
   ============================================================ */
export function weaponById(id) { return WEAPONS[id] || WEAPONS.fists; }

export function damageText(w) {
  if (!w) return '';
  const rng = `${w.dmg[0]}–${w.dmg[1]}`;
  const kind = w.kind === 'firearm' ? '火器' : '近战';
  const seg = (w.segments || 1) > 1 ? ` ×${w.segments}（总 ${w.dmg[0] * w.segments}–${w.dmg[1] * w.segments}）` : '';
  const ammo = w.kind === 'firearm' ? ` · 耗弹 ${w.ammo}` : ' · 不耗弹';
  const satiety = w.satietyCost ? ` · 每击饱食 −${w.satietyCost}` : '';
  return `${kind} ${rng}${seg}${ammo}${satiety}`;
}

export function weaponLine(w) {
  if (!w) return '';
  const rng = `${w.dmg[0]}–${w.dmg[1]}${(w.segments || 1) > 1 ? '×' + w.segments : ''}`;
  const kind = w.kind === 'firearm' ? `火器 ${rng} · 每击 ${w.ammo} 发 9mm` : `近战 ${rng} · 不耗弹${w.satietyCost ? ' · 每击饱食 −1' : ''}`;
  return kind;
}

/** 本局已拥有武器（不含空手） */
export function ownedWeapons(s = st()) {
  if (!s || !Array.isArray(s.weapons)) return [];
  return s.weapons.filter(id => WEAPONS[id] && id !== 'fists');
}

export function ownsWeapon(s, id) {
  return id === 'fists' ? true : ownedWeapons(s).includes(id);
}

/** 当前出行装备的武器 id（无行囊或无武器时回落空手） */
export function equippedWeaponId(s = st()) {
  if (!s) return 'fists';
  const id = s.pack && s.pack.weaponId ? s.pack.weaponId : (ownedWeapons(s).includes('rustyPipe') ? 'rustyPipe' : (ownedWeapons(s)[0] || 'fists'));
  if (id !== 'fists' && !ownedWeapons(s).includes(id)) return 'fists';
  return id;
}

/** 武器战力排序值：平均单次攻击总伤害 */
export function weaponPower(w) {
  if (!w) return 0;
  return ((w.dmg[0] + w.dmg[1]) / 2) * (w.segments || 1);
}

/** 卖出 / 失去某武器后自动切换：最高平均伤害；同值时优先保留原类型；无其他武器则空手 */
export function bestOwnedWeapon(s, excludeId, preferKind = 'melee') {
  const list = ownedWeapons(s).filter(id => id !== excludeId && id !== 'fists');
  if (!list.length) return 'fists';
  let best = null, bestScore = -1, bestSame = false;
  for (const id of list) {
    const w = WEAPONS[id];
    const score = weaponPower(w);
    const same = w.kind === preferKind && preferKind !== 'fists';
    if (score > bestScore || (score === bestScore && same && !bestSame)) { best = id; bestScore = score; bestSame = same; }
  }
  return best || 'fists';
}

/* ============================================================
   行囊：avail / returnPack / ensurePack
   ============================================================ */
export function avail(s, key) {
  if (!s) return 0;
  if (s.pack && PACK_KEYS.includes(key)) return Math.max(0, Math.floor(Number(s.pack[key]) || 0));
  return Math.max(0, Math.floor(Number(s[key]) || 0));
}

/** 行囊归库并清空（回到营地时） */
export function returnPack(s) {
  if (!s || !s.pack) return false;
  const fx = {};
  for (const k of PACK_KEYS) {
    const v = Math.max(0, Math.floor(Number(s.pack[k]) || 0));
    if (v) fx[k] = v;
  }
  s.pack = null;
  if (Object.keys(fx).length) E.applyEffects(fx);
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
  const pack = { weaponId: 'rustyPipe', food: 0, water: 0, med: 0, bandage: 0 };
  for (const k of PACK_KEYS) {
    pack[k] = Math.max(0, Math.floor(Number(s[k]) || 0));
    s[k] = 0;
  }
  s.pack = pack;
  return pack;
}

/* ============================================================
   出发准备（V2.2 §4）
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
  return { locId, weaponId, items };
}

export function selectionTotal(items) {
  return PACK_KEYS.reduce((n, k) => n + Math.max(0, Math.floor(Number(items && items[k]) || 0)), 0);
}

/** 出发准备弹窗数据：危险度、点数、预计消耗、可选武器、仓库库存 */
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
    stock: { food: s.food, water: s.water, med: s.med, bandage: s.bandage },
    weaponIdDefault: recommendedSelection(s, loc.id).weaponId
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
  if (E.locSiteComplete(loc) && !E.hasMerchant(loc)) return { ok: false, reason: '此处已全部探明' };
  const items = sel.items || {};
  const pack = { weaponId: 'fists', food: 0, water: 0, med: 0, bandage: 0 };
  let total = 0;
  for (const k of PACK_KEYS) {
    const n = Math.max(0, Math.floor(Number(items[k]) || 0));
    if (n > Math.floor(Number(s[k]) || 0)) return { ok: false, reason: `仓库里的${k === 'food' ? '口粮' : k === 'water' ? '净水' : k === 'med' ? '急救包' : '绷带'}不够` };
    pack[k] = n; total += n;
  }
  if (total > 3) return { ok: false, reason: '随身道具最多 3 件' };
  const wid = sel.weaponId === 'fists' ? 'fists' : (ownedWeapons(s).includes(sel.weaponId) ? sel.weaponId : null);
  if (!wid) return { ok: false, reason: '未拥有该武器' };
  if (!s.craft) s.craft = { weaponParts: 0, pipe: 0, wood: 0 };
  pack.weaponId = wid;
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

export function craftStatus(s, weaponId) {
  if (!s) return { ok: false, reason: '无状态' };
  const w = WEAPONS[weaponId];
  if (!w || !CRAFTABLE.includes(weaponId)) return { ok: false, reason: '不可制作', invalid: true };
  if (!s.modules || !s.modules.bench) return { ok: false, reason: '先建造工作台', needBench: true };
  if (w.blueprint && !hasBlueprint(w.blueprint)) {
    const bp = BLUEPRINTS[w.blueprint];
    return { ok: false, reason: `图纸未解锁 · 来源：${bp.source}`, locked: true, blueprint: w.blueprint };
  }
  if (ownedWeapons(s).includes(weaponId)) return { ok: false, reason: '已拥有', owned: true };
  const miss = recipeMissingText(s);
  if (miss) return { ok: false, reason: miss, missing: true };
  return { ok: true, reason: '', rows: recipeRows(s) };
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
  if (!s.craft) s.craft = { weaponParts: 0, pipe: 0, wood: 0 };
  E.applyEffects({ weaponParts: -CRAFT_RECIPE.weaponParts, scrap: -CRAFT_RECIPE.scrap, pipe: -CRAFT_RECIPE.pipe, wood: -CRAFT_RECIPE.wood });
  s.weapons.push(weaponId);
  const w = WEAPONS[weaponId];
  E.addLog(`工作台合成：${w.name} 已入库（${damageText(w)}）。`, 'good');
  E.saveGame();
  return { ok: true, weaponId };
}

/* ============================================================
   点位完成附加奖励：固定图纸点 / 材料池（V2.2 §3.4 / §3.5）
   ============================================================ */
export function grantPointExtras(ev, optionIndex, picked) {
  const chips = [];
  const s = st();
  if (!s || !ev || !ev.sitePointId || ev.pointKind !== 'resource') return { chips };
  if (!s.craft) s.craft = { weaponParts: 0, pipe: 0, wood: 0 };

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
  }
  return { chips };
}

/* ============================================================
   随机遭遇与战斗（V2.2 §2）
   ============================================================ */
export function rollEnemy(danger) {
  const d = Math.max(1, Math.min(5, Math.floor(Number(danger) || 1)));
  const pool = ENEMY_POOLS[d];
  const ids = Object.keys(pool);
  const total = ids.reduce((n, id) => n + pool[id], 0) || 1;
  let r = Math.random() * total;
  for (const id of ids) { r -= pool[id]; if (r <= 0) return id; }
  return ids[ids.length - 1];
}

export function startCombat(danger, enemyId = null) {
  const s = st();
  if (!s || s.over || s.combat) return false;
  const id = enemyId || rollEnemy(danger);
  const def = ENEMIES[id];
  if (!def) return false;
  s.combat = {
    enemyId: id, danger: Math.max(1, Math.min(5, Math.floor(Number(danger) || 1))),
    enemyHp: def.hp, maxHp: def.hp,
    stage: 'fight', round: 1, log: [def.text], loot: []
  };
  E.addLog(`随机遭遇：${def.name}（危险度 ${s.combat.danger}）。`, 'warn');
  E.saveGame();
  return true;
}

/** 点位完成后按地点危险度掷遭遇；命中返回 true。AP=0 时也照常触发（先处理战斗再回营） */
export function rollEncounter(ev) {
  const s = st();
  if (!s || s.over || s.combat || s.hp <= 0) return false;
  if (!ev || !ev.sitePointId || !ev.locId) return false;
  if (ev.sitePointId === 'b4-blackmarket') return false;
  const loc = E.locationById(ev.locId);
  if (!loc) return false;
  if (Math.random() >= encounterChance(loc.danger)) return false;
  return startCombat(loc.danger);
}

function pushLog(cb, line) {
  cb.log.push(line);
  if (cb.log.length > 40) cb.log.splice(0, cb.log.length - 40);
}

/** 战斗弹窗视图模型（UI 与测试共用） */
export function combatView(s = st()) {
  const cb = s && s.combat;
  if (!cb) return null;
  const def = ENEMIES[cb.enemyId];
  const wid = equippedWeaponId(s);
  const w = WEAPONS[wid];
  const med = avail(s, 'med');
  const bandage = avail(s, 'bandage');
  const fighting = cb.stage === 'fight';
  let attackReason = '';
  if (fighting && w.kind === 'firearm' && (s.ammo || 0) < w.ammo) attackReason = `9mm 不足：还需 ${w.ammo - (s.ammo || 0)} 发`;
  let medReason = '';
  if (s.hp >= s.maxHp) medReason = '生命已满';
  else if (med < 1) medReason = '行囊没有急救包';
  let bandageReason = '';
  if (s.hp >= s.maxHp) bandageReason = '生命已满';
  else if (bandage < 1) bandageReason = '行囊没有绷带';
  return {
    enemyId: def.id, enemyName: def.name, enemyHp: cb.enemyHp, maxHp: cb.maxHp,
    atk: def.atk, trait: def.trait, threat: def.threat,
    danger: cb.danger, stage: cb.stage, round: cb.round, log: cb.log, loot: cb.loot,
    hp: s.hp, maxHp: s.maxHp,
    weaponId: wid, weaponName: w.name, weaponLine: damageText(w),
    canAttack: fighting && !attackReason,
    canFist: fighting,
    attackLabel: wid === 'fists' ? '空手挥击' : (w.kind === 'firearm' ? `开火 · ${w.name}` : `挥击 · ${w.name}`),
    attackReason,
    canMed: fighting && !medReason, medReason, medCount: med, medHeal: 30 + ((E.getOrigin(s).bonus || {}).heal || 0),
    canBandage: fighting && !bandageReason, bandageReason, bandageCount: bandage, bandageHeal: bandageHealAmount(s),
    retreatChance: retreatChance(cb.danger), canRetreat: fighting
  };
}

export function bandageHealAmount(s = st()) {
  const o = E.getOrigin(s);
  return 15 + (o && o.id === 'medic' ? 5 : 0);
}

function enemyStrike(s, cb) {
  const def = ENEMIES[cb.enemyId];
  const dmg = E.randInt(def.atk[0], def.atk[1]);
  s.hp = Math.max(0, s.hp - dmg);
  pushLog(cb, `${def.name}反击，造成 ${dmg} 点伤害。`);
  if (s.hp <= 0) {
    s.combat = null;
    E.finishGame('dead', `倒在了「${def.name}」的利爪与枪口下`);
    return { ok: true, dead: true, dmg };
  }
  cb.round += 1;
  E.saveGame();
  return { ok: true, dmg };
}

function finishVictory(s, cb) {
  const def = ENEMIES[cb.enemyId];
  const fx = {};
  for (const k of Object.keys(def.drops || {})) fx[k] = (fx[k] || 0) + def.drops[k];
  if (def.partsChance && Math.random() < def.partsChance) fx.weaponParts = (fx.weaponParts || 0) + 1;
  let bpGain = null;
  if (def.blueprintChance && Math.random() < def.blueprintChance) {
    const bp = loadBlueprints();
    const missing = BLUEPRINT_ORDER.filter(id => !bp[id]);
    if (missing.length) {
      bpGain = missing[Math.floor(Math.random() * missing.length)];
      bp[bpGain] = true;
      saveBlueprints(bp);
    }
  }
  const applied = E.applyEffects(fx);
  cb.loot = applied.chips.map(c => c.text);
  if (bpGain) cb.loot.push(`图纸：${WEAPONS[BLUEPRINTS[bpGain].weaponId].name}`);
  cb.stage = 'victory';
  E.addLog(`击败「${def.name}」，战利品：${cb.loot.join('、') || '一点碎屑'}。`, 'good');
  E.saveGame();
  return { ok: true, victory: true };
}

export function combatAttack(useFists = false) {
  const s = st();
  const cb = s && s.combat;
  if (!s || !cb || cb.stage !== 'fight') return { ok: false, reason: '当前不在战斗中' };
  const wid = useFists ? 'fists' : equippedWeaponId(s);
  const w = WEAPONS[wid] || WEAPONS.fists;
  if (!useFists && w.kind === 'firearm' && (s.ammo || 0) < w.ammo) {
    return { ok: false, reason: `9mm 不足：还需 ${w.ammo - (s.ammo || 0)} 发` };
  }
  let total = 0;
  const parts = [];
  for (let i = 0; i < (w.segments || 1); i++) { const d = E.randInt(w.dmg[0], w.dmg[1]); total += d; parts.push(d); }
  if (w.kind === 'firearm') s.ammo = Math.max(0, s.ammo - w.ammo);
  if (w.satietyCost) E.applyEffects({ satiety: -w.satietyCost });
  cb.enemyHp = Math.max(0, cb.enemyHp - total);
  const dmgTxt = parts.length > 1 ? `${parts.join('+')}=${total}` : `${total}`;
  const verb = useFists ? '挥出空拳' : (w.kind === 'firearm' ? `用${w.name}开火` : `用${w.name}劈下`);
  pushLog(cb, `你${verb}，造成 ${dmgTxt} 点伤害${w.kind === 'firearm' ? `（耗弹 ${w.ammo} 发）` : ''}。`);
  if (w.satietyCost) pushLog(cb, `链锯的震动让你饱食 −${w.satietyCost}。`);
  if (cb.enemyHp <= 0) return finishVictory(s, cb);
  return enemyStrike(s, cb);
}

export function combatHeal(kind) {
  const s = st();
  const cb = s && s.combat;
  if (!s || !cb || cb.stage !== 'fight') return { ok: false, reason: '当前不在战斗中' };
  if (kind !== 'med' && kind !== 'bandage') return { ok: false, reason: '无效的治疗品' };
  if (s.hp >= s.maxHp) return { ok: false, reason: '生命已满' };
  const have = avail(s, kind);
  if (have < 1) return { ok: false, reason: kind === 'med' ? '行囊没有急救包' : '行囊没有绷带' };
  const heal = kind === 'med'
    ? 30 + ((E.getOrigin(s).bonus || {}).heal || 0)
    : bandageHealAmount(s);
  E.applyEffects({ [kind]: -1, hp: heal });
  pushLog(cb, kind === 'med'
    ? `你用急救包处理伤口，恢复 ${heal} 点生命。`
    : `你缠上绷带，恢复 ${heal} 点生命。`);
  return enemyStrike(s, cb);
}

export function combatRetreat() {
  const s = st();
  const cb = s && s.combat;
  if (!s || !cb || cb.stage !== 'fight') return { ok: false, reason: '当前不在战斗中' };
  const def = ENEMIES[cb.enemyId];
  if (Math.random() < retreatChance(cb.danger)) {
    cb.stage = 'retreat';
    pushLog(cb, `你甩开了${def.name}，退回暗处。`);
    E.addLog(`遭遇「${def.name}」：撤退成功，未获得战利品。`, 'sys');
    E.saveGame();
    return { ok: true, success: true };
  }
  pushLog(cb, '撤退失败，对方扑了上来。');
  const r = enemyStrike(s, cb);
  return { ok: true, success: false, ...r };
}

export function closeCombat() {
  const s = st();
  if (!s || !s.combat) return false;
  if (s.combat.stage === 'fight') return false; // 战斗中不可关闭（防止无成本逃战）
  s.combat = null;
  E.saveGame();
  return true;
}

/* ============================================================
   集合导出（供 engine.js 透传）
   ============================================================ */
export {
  WEAPONS, WEAPON_ORDER, CRAFTABLE, CRAFT_RECIPE, MATERIAL_LABELS, MATERIAL_CAPS,
  BLUEPRINTS, BLUEPRINT_ORDER, BLUEPRINT_BY_POINT, MATERIAL_POOLS,
  ENEMIES, ENEMY_POOLS, encounterChance, retreatChance
};
