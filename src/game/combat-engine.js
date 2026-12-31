/**
 * 灰烬行者 · ASHEN WALKER — 四维属性 / 护甲 / 回合制战斗规则（V2.5 规则 + V2.6 数值）
 *
 * 规则口径（V2.5）：
 *  - 属性：体质 +1 生命上限 +1 护甲；力量 +1 近战、+2% 格挡；敏捷 先手、+2% 闪避 / 反击；感知 +1 远程、+2% 暴击 / 爆头
 *  - 命中：100% − 敌人等级闪避；命中后只掷一次暴击 / 爆头（×1.5 向下取整）；火器未命中仍耗弹
 *  - 受击：闪避 → 可格挡近战再掷格挡（成功掷反击）→ 否则按护甲规则扣血
 *  - 减伤：普通 max(1, 攻击 − 总护甲)；酸液 max(1, 攻击 − floor(护甲/2) − 防弹衣 2)；
 *          腐蚀腺爆无视护甲 max(1, 攻击 − 防弹衣 2)；狂乱双爪每段 max(1, 攻击 − 总护甲)，整体一次闪避 / 一次格挡
 *  - 回合：每轮开始先公示敌方意图；先手值 = 敏捷 + 护甲修正，高者先行动，相同玩家先；
 *          每位存活者每轮行动一次，无额外追击；治疗 / 撤退消耗玩家本轮主动作
 *
 * 通过 initCombatEngine() 注入 engine.js 内部依赖，零循环依赖（只依赖 combat-data.js）。
 */
import {
  WEAPONS, CRAFTABLE, CRAFT_RECIPE,
  ATTR_KEYS, ATTR_LABELS, ATTR_DEFAULTS, ATTR_CAPS, ATTR_POINTS_TOTAL,
  ARMORS, ARMOR_ORDER, ARMOR_CRAFTABLE, ARMOR_BY_POINT, OLD_CLOTH_LOCS,
  ENEMIES, ENEMY_POOLS, LEVEL_DODGE, FAMILY_LABELS, ATTACK_TYPE_LABELS,
  encounterChance, retreatChance
} from './combat-data.js';

let E = null;
export function initCombatEngine(api) { E = api; }
function st() { return E.getState(); }

export const PACK_KEYS = Object.freeze(['food', 'water', 'med', 'bandage']);

/* ============================================================
   通用工具
   ============================================================ */
function r3(v) { return Math.round(v * 1000) / 1000; }
export function pct(v) { return Math.round(v * 100) + '%'; }
export function strength01(v) { return Math.round((Number(v) || 0) * 1000) / 1000; }

/* ============================================================
   四维属性（V2.5 §2）
   ============================================================ */
export function defaultAttrs(originId) {
  const base = ATTR_DEFAULTS[originId] || ATTR_DEFAULTS.scav;
  return { con: base.con, str: base.str, agi: base.agi, per: base.per };
}

/** 确保 state.attrs 存在且合法（旧存档 / 外部构造状态兜底） */
export function ensureAttrs(s) {
  if (!s) return null;
  const def = defaultAttrs(s.origin);
  const raw = s.attrs && typeof s.attrs === 'object' ? s.attrs : {};
  const out = {};
  for (const k of ATTR_KEYS) {
    const v = Number(raw[k]);
    out[k] = Number.isFinite(v) && v >= 1 ? Math.floor(v) : def[k];
  }
  s.attrs = out;
  if (!Number.isFinite(s.attrPoints)) s.attrPoints = 0;
  s.attrPoints = Math.max(0, Math.min(ATTR_POINTS_TOTAL, Math.floor(s.attrPoints)));
  return s.attrs;
}

export function attrPointsOf(s) {
  if (!s) return 0;
  ensureAttrs(s);
  return s.attrPoints;
}

/** 玩家完整战斗面板（不含敌方） */
export function playerStats(s = st()) {
  if (!s) return null;
  ensureAttrs(s);
  const o = E.getOrigin(s);
  const con = s.attrs.con, str = s.attrs.str, agi = s.attrs.agi, per = s.attrs.per;
  const armor = equippedArmorId(s) ? ARMORS[equippedArmorId(s)] : null;
  const armorValue = armor ? armor.armor : 0;
  const initMod = armor ? (armor.init || 0) : 0;
  return {
    attrs: { con, str, agi, per },
    con, str, agi, per, total: con + str + agi + per,
    originBaseHp: o.hp,
    maxHp: o.hp + con,
    armorId: armor ? armor.id : '',
    armorName: armor ? armor.name : '无甲',
    armorValue,
    armorTotal: con + armorValue,
    initMod,
    initiative: agi + initMod,
    dodge: r3(Math.min(ATTR_CAPS.dodge, 0.05 + agi * 0.02)),
    block: r3(Math.min(ATTR_CAPS.block, 0.05 + str * 0.02)),
    counter: r3(Math.min(ATTR_CAPS.counter, 0.05 + agi * 0.02)),
    crit: r3(Math.min(ATTR_CAPS.crit, 0.05 + per * 0.02)),
    meleeBonus: str,
    rangedBonus: per,
    rangedReduce: armor && armor.rangedReduce ? armor.rangedReduce : 0
  };
}

/**
 * 庇护所分配 1 点属性（白昼营地；外出 / 战斗不可分配）。
 * 体质：生命上限 +1、当前生命 +1、护甲 +1；其余属性只改变派生值。
 */
export function allocAttr(key) {
  const s = st();
  if (!s || s.over) return { ok: false, reason: '当前无法分配属性' };
  if (!ATTR_KEYS.includes(key)) return { ok: false, reason: '无效的属性' };
  if (s.phase !== 'day' || !s.ui || s.ui.stage.type !== 'camp') return { ok: false, reason: '只能在白昼的营地分配属性点' };
  ensureAttrs(s);
  if (s.combat) return { ok: false, reason: '战斗中不能分配属性点' };
  if (s.attrPoints < 1) return { ok: false, reason: '没有可分配的属性点' };
  s.attrPoints -= 1;
  s.attrs[key] += 1;
  if (key === 'con') {
    s.maxHp = Math.max(1, (s.maxHp || 0) + 1);
    s.hp = Math.min(s.maxHp, Math.max(1, (s.hp || 0) + 1));
  }
  E.addLog(`属性点分配：${ATTR_LABELS[key]} +1（当前 ${s.attrs[key]}）。`, 'good');
  E.saveGame();
  return { ok: true, key, value: s.attrs[key], left: s.attrPoints };
}

/** 属性弹窗视图模型 */
export function attrView(s = st()) {
  if (!s) return null;
  ensureAttrs(s);
  const p = playerStats(s);
  const meleeW = WEAPONS[equippedWeaponId(s)];
  const meleeDmg = (meleeW && meleeW.kind === 'melee' ? meleeW.dmg : WEAPONS.fists.dmg) + p.str;
  const rangedW = Object.values(WEAPONS).find(w => w.kind === 'firearm') || null;
  void meleeDmg; void rangedW;
  return {
    points: s.attrPoints,
    canAlloc: s.phase === 'day' && s.ui && s.ui.stage.type === 'camp' && s.attrPoints > 0 && !s.combat,
    attrs: ATTR_KEYS.map(k => ({
      key: k, label: ATTR_LABELS[k], value: p.attrs[k],
      desc: ({
        con: `生命上限 ${p.originBaseHp} + 体质 ${p.con} = ${p.maxHp}；护甲 = 体质 ${p.con} + 装备 ${p.armorValue} = ${p.armorTotal}`,
        str: `近战伤害 = 武器固定 + 力量 ${p.str}；格挡率 ${pct(p.block)}（5% + 力量×2%，上限 40%）`,
        agi: `先手值 = 敏捷 ${p.agi} ${p.initMod ? `${p.initMod > 0 ? '+' : '−'} ${Math.abs(p.initMod)}` : '+ 0'} = ${p.initiative}；闪避 ${pct(p.dodge)} · 反击 ${pct(p.counter)}`,
        per: `远程伤害 = 武器固定 + 感知 ${p.per}；暴击 / 爆头率 ${pct(p.crit)}（5% + 感知×2%，上限 35%）`
      }[k]),
      canAdd: s.phase === 'day' && s.ui && s.ui.stage.type === 'camp' && s.attrPoints > 0 && !s.combat
    })),
    stats: p,
    pointsTotal: ATTR_POINTS_TOTAL
  };
}

/* ============================================================
   护甲（V2.5 §3）
   ============================================================ */
export function armorById(id) { return id ? (ARMORS[id] || null) : null; }

export function ownedArmors(s = st()) {
  if (!s || !Array.isArray(s.armors)) return [];
  return s.armors.filter((id, i, arr) => ARMORS[id] && arr.indexOf(id) === i);
}

export function ownsArmor(s, id) { return ownedArmors(s).includes(id); }

/** 当前出行的护甲：读行囊 armorId；未出行 / 无行囊视为无甲 */
export function equippedArmorId(s = st()) {
  if (!s || !s.pack || !s.pack.armorId) return '';
  const id = s.pack.armorId;
  if (!ARMORS[id]) return '';
  return ownedArmors(s).includes(id) ? id : '';
}

/** 推荐 / 自动换装：已拥有护甲中护甲值最高者（同值时按 ARMOR_ORDER） */
export function bestOwnedArmor(s = st(), excludeId = '') {
  const list = ownedArmors(s).filter(id => id !== excludeId);
  if (!list.length) return '';
  let best = '', bestScore = -1;
  for (const id of ARMOR_ORDER) {
    if (!list.includes(id)) continue;
    const score = ARMORS[id].armor * 10 + (list.indexOf(id) === 0 ? 0 : 0);
    if (score > bestScore) { best = id; bestScore = score; }
  }
  return best;
}

export function armorLine(a) {
  if (!a) return '无护甲 · 护甲 +0 · 先手 0';
  const init = a.init || 0;
  const initTxt = init === 0 ? '先手 +0' : `先手 ${init > 0 ? '+' : '−'}${Math.abs(init)}`;
  const ranged = a.rangedReduce ? ` · 被远程攻击最终伤害 −${a.rangedReduce}（最低 1）` : '';
  return `${a.typeLabel} · 护甲 +${a.armor} · ${initTxt}${ranged}`;
}

/** 护甲制作所需材料（布甲 / 废料甲）；scrap 走 state.scrap，其余走 state.craft */
export function armorRecipeRows(s, armorId) {
  const a = ARMORS[armorId];
  if (!a || !a.craft) return [];
  const craft = (s && s.craft) || {};
  return Object.keys(a.craft).map(k => {
    const need = a.craft[k];
    const have = Math.max(0, Math.floor(Number(k === 'scrap' ? s.scrap : craft[k]) || 0));
    return { key: k, label: ({ oldCloth: '旧布', wood: '木头', scrap: '废铁', pipe: '铁管' }[k] || k), need, have, enough: have >= need, gap: Math.max(0, need - have) };
  });
}

export function armorRecipeText(s, armorId) {
  return armorRecipeRows(s, armorId).map(r => `${r.label} ${r.have}/${r.need}`).join(' · ');
}

export function armorCraftStatus(s, armorId) {
  const a = ARMORS[armorId];
  if (!s) return { ok: false, reason: '无状态' };
  if (!a || !ARMOR_CRAFTABLE.includes(armorId)) return { ok: false, reason: '不可制作', invalid: true };
  if (ownsArmor(s, armorId)) return { ok: false, reason: '已拥有', owned: true };
  /* V2.10 软限制：没有工作台可简易合成（原配方外废铁 ×3、木头 ×1） */
  const soft = !s.modules || !s.modules.bench;
  const rows = armorRecipeRows(s, armorId).map(r => r.key === 'scrap'
    ? { ...r, need: r.need + (soft ? 3 : 0), enough: (r.have) >= r.need + (soft ? 3 : 0), gap: Math.max(0, r.need + (soft ? 3 : 0) - r.have) }
    : r.key === 'wood'
      ? { ...r, need: r.need + (soft ? 1 : 0), enough: (r.have) >= r.need + (soft ? 1 : 0), gap: Math.max(0, r.need + (soft ? 1 : 0) - r.have) }
      : r);
  const lack = rows.filter(r => !r.enough);
  if (lack.length) return { ok: false, reason: '材料不足：' + lack.map(r => `${r.label}差 ${r.gap}`).join('、'), missing: true, soft, rows };
  return { ok: true, reason: '', rows, soft };
}

export function armorCraftList(s = st()) {
  return ARMOR_CRAFTABLE.map(id => {
    const a = ARMORS[id];
    return {
      id, name: a.name, line: armorLine(a), source: a.source,
      status: armorCraftStatus(s, id),
      recipe: armorRecipeText(s, id),
      soft: !(s.modules && s.modules.bench)
    };
  });
}

export function craftArmor(armorId) {
  const s = st();
  const status = armorCraftStatus(s, armorId);
  if (!status.ok) return { ok: false, reason: status.reason };
  const a = ARMORS[armorId];
  const fx = {};
  for (const k of Object.keys(a.craft)) fx[k] = -a.craft[k];
  if (status.soft) { fx.scrap = (fx.scrap || 0) - 3; fx.wood = (fx.wood || 0) - 1; }
  E.applyEffects(fx);
  if (!Array.isArray(s.armors)) s.armors = [];
  s.armors.push(armorId);
  E.addLog(`工作台缝制：${a.name} 已入库（${armorLine(a)}）。`, 'good');
  E.saveGame();
  return { ok: true, armorId };
}

/** 首次完成定点资源点必得护甲（合金甲 / 军用防弹衣）；已拥有则不重复发放 */
export function grantArmorAtPoint(ev) {
  const chips = [];
  if (!ev || !ev.sitePointId) return { chips };
  const armorId = ARMOR_BY_POINT[ev.sitePointId];
  if (!armorId) return { chips };
  const s = st();
  if (!s) return { chips };
  if (!Array.isArray(s.armors)) s.armors = [];
  if (s.armors.includes(armorId)) return { chips };
  const a = ARMORS[armorId];
  s.armors.push(armorId);
  chips.push({ text: `护甲：${a.name}`, cls: 'plus' });
  E.addLog(`获得「${a.name}」：首次完成「${ev.title}」。已收入护甲库，出发准备时可携带。`, 'good');
  return { chips };
}

/** 出发准备护甲选项（含无甲） */
export function armorChoices(s = st()) {
  return ownedArmors(s).map(id => {
    const a = ARMORS[id];
    return { id, name: a.name, line: armorLine(a), desc: a.desc };
  });
}

/* ============================================================
   武器 / 行囊工具（V2.5 固定伤害）
   ============================================================ */
export function weaponById(id) { return WEAPONS[id] || WEAPONS.fists; }

export function damageText(w) {
  if (!w) return '';
  const kind = w.kind === 'firearm' ? '火器' : '近战';
  const parts = (w.parts && w.parts.length > 1) ? `（${w.parts.join('+')}）` : '';
  const ammo = w.kind === 'firearm' ? ` · 耗弹 ${w.ammo}` : ' · 不耗弹';
  const satiety = w.satietyCost ? ` · 每击饱食 −${w.satietyCost}` : '';
  return `${kind} ${w.dmg}${parts}${ammo}${satiety}`;
}

export function weaponLine(w) {
  if (!w) return '';
  if (w.kind === 'firearm') {
    const parts = (w.parts && w.parts.length > 1) ? `（${w.parts.join('+')}）` : '';
    return `火器 ${w.dmg}${parts} · 每击 ${w.ammo} 发 9mm`;
  }
  return `近战 ${w.dmg} · 不耗弹${w.satietyCost ? ' · 每击饱食 −1' : ''}`;
}

/** 武器固定总伤害（卖出后自动换装按此排序；同值保留原类型） */
export function weaponPower(w) { return w ? w.dmg : 0; }

/** 行囊 / 仓库库存读取（野外只读行囊） */
export function avail(s, key) {
  if (!s) return 0;
  if (s.pack && PACK_KEYS.includes(key)) return Math.max(0, Math.floor(Number(s.pack[key]) || 0));
  return Math.max(0, Math.floor(Number(s[key]) || 0));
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

/** 卖出 / 失去某武器后自动切换：固定伤害最高；同值时优先保留原类型；无其他武器则空手 */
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
   战斗数值公式（V2.5 §4 / V2.6 §3；纯函数，测试与模拟共用）
   ============================================================ */
export function enemyDodge(def) {
  return (def && LEVEL_DODGE[def.level]) || 0.08;
}

export function playerHitChance(s, def) {
  return r3(1 - enemyDodge(def));
}

/** 玩家单次攻击基础伤害（未计暴击）：近战 = 武器固定 + 力量；火器 = 武器固定 + 感知 */
export function attackBaseDamage(s, weaponId) {
  const stats = playerStats(s);
  const w = weaponById(weaponId);
  return w.dmg + (w.kind === 'firearm' ? stats.rangedBonus : stats.meleeBonus);
}

export function critDamage(base) { return Math.floor(base * 1.5); }

/** 格挡后反击：当前近战武器用其固定伤害；拿火器则用空手 3；均加力量 */
export function counterBaseDamage(s) {
  const stats = playerStats(s);
  const w = weaponById(equippedWeaponId(s));
  const base = w.kind === 'melee' ? w.dmg : WEAPONS.fists.dmg;
  return base + stats.meleeBonus;
}

/** 敌方普通攻击的意图对象 */
export function basicAttackIntent(def) {
  if (def.boss && Array.isArray(def.skills) && def.skills.length) return rollBossSkill(def);
  // 普通敌人：只有枪击 / 远程不可格挡；近战、劈砍、撕咬均可格挡与反击
  const melee = def.attackType !== 'ranged' && def.attackType !== 'gun';
  return {
    id: 'basic', name: def.attackLabel || '攻击', type: melee ? 'melee' : 'ranged',
    damage: def.atk, weight: 100, canBlock: melee, canCounter: melee,
    armorRule: 'normal', hits: 1
  };
}

/** 首领按技能权重抽本回合意图（在玩家行动前抽定并公示） */
export function rollBossSkill(def) {
  const skills = def.skills || [];
  const total = skills.reduce((n, sk) => n + (sk.weight || 0), 0) || 1;
  let r = Math.random() * total;
  for (const sk of skills) {
    r -= (sk.weight || 0);
    if (r <= 0) return { ...sk };
  }
  return { ...skills[skills.length - 1] };
}

/** 意图类型展示名 */
export function intentTypeLabel(intent, def) {
  if (!intent) return '';
  if (intent.id === 'basic') {
    if (def && ATTACK_TYPE_LABELS && ATTACK_TYPE_LABELS[def.attackType]) return ATTACK_TYPE_LABELS[def.attackType];
    const map = { melee: '近战', ranged: '远程', gun: '远程枪击', slash: '近战劈砍', bite: '近战撕咬' };
    return map[intent.type] || (intent.type === 'melee' ? '近战' : '远程');
  }
  return intent.type === 'melee' ? '近战' : '远程';
}

/** 意图伤害展示：单段 "36"，多段 "19 × 2" */
export function intentDamageText(intent) {
  if (!intent) return '';
  return (intent.hits || 1) > 1 ? `${intent.damage} × ${intent.hits}` : String(intent.damage);
}

export function intentText(intent, def) {
  if (!intent) return '';
  return `${intent.name} ${intentDamageText(intent)}（${intentTypeLabel(intent, def)}）`;
}

/** 单段 / 总受击伤害：普通减法 / 酸液减半护甲 / 无视护甲；远程吃防弹衣 −2 */
export function incomingDamagePerHit(intent, armorTotal, rangedReduce = 0) {
  const hits = Math.max(1, intent.hits || 1);
  const reduce = intent.type === 'ranged' ? (rangedReduce || 0) : 0;
  let per;
  if (intent.armorRule === 'ignore') per = Math.max(1, intent.damage - reduce);
  else if (intent.armorRule === 'half') per = Math.max(1, intent.damage - Math.floor(armorTotal / 2) - reduce);
  else per = Math.max(1, intent.damage - armorTotal);
  return { per, total: per * hits, hits, reduce };
}

/** 当前玩家对某意图的预计受击（UI 预览用） */
export function previewIncoming(s, intent) {
  const stats = playerStats(s);
  return incomingDamagePerHit(intent, stats.armorTotal, stats.rangedReduce);
}

/* ============================================================
   遭遇与战斗流程
   ============================================================ */
export function rollEnemy(danger) {
  const d = Math.max(1, Math.min(10, Math.floor(Number(danger) || 1)));
  const pool = ENEMY_POOLS[d] || ENEMY_POOLS[5];
  const ids = Object.keys(pool);
  const total = ids.reduce((n, id) => n + pool[id], 0) || 1;
  let r = Math.random() * total;
  for (const id of ids) { r -= pool[id]; if (r <= 0) return id; }
  return ids[ids.length - 1];
}

function pushLog(cb, line) {
  cb.log.push(line);
  if (cb.log.length > 48) cb.log.splice(0, cb.log.length - 48);
}

function startRound(s, cb) {
  const def = ENEMIES[cb.enemyId];
  const stats = playerStats(s);
  cb.intent = basicAttackIntent(def);
  cb.playerActed = false;
  cb.enemyActed = false;
  cb.roundFirst = def.initiative > stats.initiative ? 'enemy' : 'player';
  pushLog(cb, `第 ${cb.round} 回合：${def.name}意图「${intentText(cb.intent, def)}」；你${cb.roundFirst === 'enemy' ? '比它慢，它先行动' : '先手'}。`);
}

export function startCombat(danger, enemyId = null, opts = {}) {
  const s = st();
  if (!s || s.over || s.combat) return false;
  const id = enemyId || rollEnemy(danger);
  const def = ENEMIES[id];
  if (!def) return false;
  const d = Math.max(1, Math.min(10, Math.floor(Number(danger) || 1)));
  s.combat = {
    enemyId: id, danger: d,
    enemyHp: def.hp, maxHp: def.hp,
    stage: 'fight', round: 1,
    intent: null, playerActed: false, enemyActed: false, roundFirst: 'player',
    context: opts && typeof opts === 'object' ? { ...opts } : {},
    stopBleedUsed: false,
    log: [def.text], loot: []
  };
  E.addLog(`随机遭遇：${def.name}（Lv${def.level} · 危险度 ${d}）。`, 'warn');
  const cb = s.combat;
  startRound(s, cb);
  if (cb.roundFirst === 'enemy') {
    enemyAct(s, cb);
    if (cb.stage !== 'fight') { E.saveGame(); return true; }
  }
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

function finishVictory(s, cb) {
  const def = ENEMIES[cb.enemyId];
  const fx = {};
  for (const k of Object.keys(def.drops || {})) fx[k] = (fx[k] || 0) + def.drops[k];
  if (def.partsChance && Math.random() < def.partsChance) fx.weaponParts = (fx.weaponParts || 0) + 1;
  let bpGain = null;
  if (def.blueprintChance && Math.random() < def.blueprintChance) {
    const bp = E.loadBlueprints();
    const missing = E.BLUEPRINT_ORDER.filter(id => !bp[id]);
    if (missing.length) {
      bpGain = missing[Math.floor(Math.random() * missing.length)];
      bp[bpGain] = true;
      E.saveBlueprints(bp);
    }
  }
  const applied = E.applyEffects(fx);
  cb.loot = applied.chips.map(c => c.text);
  if (bpGain) cb.loot.push(`图纸：${WEAPONS[E.BLUEPRINTS[bpGain].weaponId].name}`);
  cb.stage = 'victory';
  cb.enemyHp = 0;
  pushLog(cb, `${def.name}倒下了。`);
  E.addLog(`击败「${def.name}」，战利品：${cb.loot.join('、') || '一点碎屑'}。`, 'good');
  if (E.noteCombatVictory) E.noteCombatVictory(def, cb, s);
  E.saveGame();
  return { ok: true, victory: true };
}

/** 反击：不耗弹的近战攻击；要判定敌方闪避，可暴击，不触发额外回合 */
function counterAttack(s, cb, def, stats) {
  if (Math.random() < enemyDodge(def)) {
    pushLog(cb, `你顺势反击，被${def.name}躲开了。`);
    return { hit: false };
  }
  const base = counterBaseDamage(s);
  const isCrit = Math.random() < stats.crit;
  const dmg = isCrit ? critDamage(base) : base;
  cb.enemyHp = Math.max(0, cb.enemyHp - dmg);
  pushLog(cb, `格挡后反击命中，造成 ${dmg} 点伤害${isCrit ? '（暴击 ×1.5）' : ''}。`);
  if (cb.enemyHp <= 0) { finishVictory(s, cb); return { hit: true, killed: true, dmg }; }
  return { hit: true, dmg };
}

/** 敌方按其已公示意图行动一次 */
function enemyAct(s, cb) {
  const def = ENEMIES[cb.enemyId];
  const intent = cb.intent;
  const stats = playerStats(s);
  const label = `${def.name}·${intent.name}`;
  if (Math.random() < stats.dodge) {
    pushLog(cb, `${label}袭来，你闪开了（闪避 ${pct(stats.dodge)}）。`);
    cb.enemyActed = true;
    return { ok: true, dodged: true, dmg: 0 };
  }
  if (intent.canBlock && Math.random() < stats.block) {
    pushLog(cb, `${label}被你挡下（格挡 ${pct(stats.block)}），本次伤害 0。`);
    cb.enemyActed = true;
    let countered = null;
    if (intent.canCounter && Math.random() < stats.counter) {
      countered = counterAttack(s, cb, def, stats);
    }
    return { ok: true, blocked: true, countered, dmg: 0 };
  }
  const calc = incomingDamagePerHit(intent, stats.armorTotal, stats.rangedReduce);
  s.hp = Math.max(0, s.hp - calc.total);
  const hitsNote = calc.hits > 1 ? `（每段 ${calc.per} × ${calc.hits}）` : '';
  const ruleNote = intent.armorRule === 'half'
    ? `，酸液按护甲一半减免${calc.reduce ? `、防弹衣 −${calc.reduce}` : ''}`
    : intent.armorRule === 'ignore'
      ? `，无视护甲${calc.reduce ? `（防弹衣 −${calc.reduce}）` : ''}`
      : '';
  pushLog(cb, `${label}命中，你受到 ${calc.total} 点伤害${hitsNote}${ruleNote}。`);
  cb.enemyActed = true;
  if (s.hp <= 0) {
    s.combat = null;
    E.finishGame('dead', `倒在了「${def.name}」的利爪与枪口下`);
    return { ok: true, dead: true, dmg: calc.total };
  }
  return { ok: true, dmg: calc.total };
}

/** 一轮结束：回合 +1，抽新意图并公示；若敌方先手则立即行动 */
function endRound(s, cb) {
  if (!s.combat || cb.stage !== 'fight') return;
  cb.round += 1;
  startRound(s, cb);
  if (cb.roundFirst === 'enemy') {
    const r = enemyAct(s, cb);
    if (r && r.dead) return;
    if (cb.stage !== 'fight') return;
  }
}

/** 玩家完成主动作后的统一推进：若敌方本轮尚未行动且战斗仍继续，则敌方行动；随后进入下一轮 */
function afterPlayerAction(s, cb) {
  cb.playerActed = true;
  if (cb.stage !== 'fight') return;
  if (!cb.enemyActed) {
    const r = enemyAct(s, cb);
    if (r && r.dead) return;
    if (cb.stage !== 'fight') return;
  }
  endRound(s, cb);
}

export function combatAttack(useFists = false) {
  const s = st();
  const cb = s && s.combat;
  if (!s || !cb || cb.stage !== 'fight') return { ok: false, reason: '当前不在战斗中' };
  if (cb.playerActed) return { ok: false, reason: '本回合你已经行动过了' };
  const wid = useFists ? 'fists' : equippedWeaponId(s);
  const w = WEAPONS[wid] || WEAPONS.fists;
  if (!useFists && w.kind === 'firearm' && (s.ammo || 0) < w.ammo) {
    return { ok: false, reason: `9mm 不足：还需 ${w.ammo - (s.ammo || 0)} 发` };
  }
  const stats = playerStats(s);
  const def = ENEMIES[cb.enemyId];
  // 火器未命中仍耗弹；链锯剑每次攻击饱食 −1
  if (w.kind === 'firearm') s.ammo = Math.max(0, s.ammo - w.ammo);
  if (w.satietyCost) E.applyEffects({ satiety: -w.satietyCost });

  const hit = Math.random() >= enemyDodge(def);
  const base = w.dmg + (w.kind === 'firearm' ? stats.rangedBonus : stats.meleeBonus);
  const verb = useFists ? '挥出空拳' : (w.kind === 'firearm' ? `用${w.name}开火` : `用${w.name}劈下`);
  const ammoNote = w.kind === 'firearm' ? `，耗弹 ${w.ammo} 发` : '';
  let crit = false, dmg = 0;
  if (!hit) {
    pushLog(cb, `你${verb}，被${def.name}闪开了（命中率 ${pct(playerHitChance(s, def))}${ammoNote}）。`);
  } else {
    crit = Math.random() < stats.crit;
    dmg = crit ? critDamage(base) : base;
    cb.enemyHp = Math.max(0, cb.enemyHp - dmg);
    const critWord = w.kind === 'firearm' ? '爆头' : '暴击';
    pushLog(cb, `你${verb}命中，造成 ${dmg} 点伤害${crit ? `（${critWord} ${pct(stats.crit)}，×1.5）` : ''}${ammoNote}。`);
    if (w.satietyCost) pushLog(cb, `链锯的震动让你饱食 −${w.satietyCost}。`);
    if (cb.enemyHp <= 0) { const r = finishVictory(s, cb); return { ...r, hit: true, crit, dmg }; }
  }
  if (w.satietyCost && !hit) pushLog(cb, `链锯的震动让你饱食 −${w.satietyCost}。`);
  afterPlayerAction(s, cb);
  E.saveGame();
  return { ok: true, hit, crit, dmg };
}

export function combatHeal(kind) {
  const s = st();
  const cb = s && s.combat;
  if (!s || !cb || cb.stage !== 'fight') return { ok: false, reason: '当前不在战斗中' };
  if (cb.playerActed) return { ok: false, reason: '本回合你已经行动过了' };
  if (kind !== 'med' && kind !== 'bandage') return { ok: false, reason: '无效的治疗品' };
  if (s.hp >= s.maxHp) return { ok: false, reason: '生命已满' };
  const have = avail(s, kind);
  if (have < 1) return { ok: false, reason: kind === 'med' ? '行囊没有急救包' : '行囊没有绷带' };
  const heal = kind === 'med'
    ? 30 + ((E.getOrigin(s).bonus || {}).heal || 0)
    : bandageHealAmount(s);
  E.applyEffects({ [kind]: -1, hp: heal });
  pushLog(cb, kind === 'med'
    ? `你用急救包处理伤口，恢复 ${heal} 点生命（消耗本轮行动）。`
    : `你缠上绷带，恢复 ${heal} 点生命（消耗本轮行动）。`);
  afterPlayerAction(s, cb);
  E.saveGame();
  return { ok: true, heal };
}

export function combatRetreat() {
  const s = st();
  const cb = s && s.combat;
  if (!s || !cb || cb.stage !== 'fight') return { ok: false, reason: '当前不在战斗中' };
  if (cb.playerActed) return { ok: false, reason: '本回合你已经行动过了' };
  const def = ENEMIES[cb.enemyId];
  if (Math.random() < retreatChance(cb.danger)) {
    cb.stage = 'retreat';
    pushLog(cb, `你甩开了${def.name}，退回暗处。`);
    E.addLog(`遭遇「${def.name}」：撤退成功，未获得战利品。`, 'sys');
    E.saveGame();
    return { ok: true, success: true };
  }
  pushLog(cb, '撤退失败，对方没有给你第二次机会。');
  afterPlayerAction(s, cb);
  E.saveGame();
  return { ok: true, success: false };
}

/** V2.10 软限制：战斗中无治疗品时撕衣摆应急止血（每场 1 次，恢复 4 HP，随后敌方立即行动） */
export function combatStopBleed() {
  const s = st();
  const cb = s && s.combat;
  if (!s || !cb || cb.stage !== 'fight') return { ok: false, reason: '当前不在战斗中' };
  if (cb.playerActed) return { ok: false, reason: '本回合你已经行动过了' };
  if (cb.stopBleedUsed) return { ok: false, reason: '每场战斗只能应急止血一次' };
  if (s.hp >= s.maxHp) return { ok: false, reason: '生命已满' };
  E.applyEffects({ hp: 4 });
  cb.stopBleedUsed = true;
  pushLog(cb, '你撕下一截衣摆裹住伤口，恢复 4 点生命（应急止血，消耗本轮行动）。');
  afterPlayerAction(s, cb);
  E.saveGame();
  return { ok: true, heal: 4 };
}

export function closeCombat() {
  const s = st();
  if (!s || !s.combat) return false;
  if (s.combat.stage === 'fight') return false; // 战斗中不可关闭（防止无成本逃战）
  if (E.onCombatClosed) E.onCombatClosed(s, s.combat);
  s.combat = null;
  E.saveGame();
  return true;
}

/* ============================================================
   战斗弹窗视图模型（UI 与测试共用）
   ============================================================ */
export function combatView(s = st()) {
  const cb = s && s.combat;
  if (!cb) return null;
  const def = ENEMIES[cb.enemyId];
  if (!def) return null;
  const stats = playerStats(s);
  const wid = equippedWeaponId(s);
  const w = WEAPONS[wid] || WEAPONS.fists;
  const med = avail(s, 'med');
  const bandage = avail(s, 'bandage');
  const fighting = cb.stage === 'fight';
  const hitChance = playerHitChance(s, def);
  const baseDamage = w.dmg + (w.kind === 'firearm' ? stats.rangedBonus : stats.meleeBonus);
  const intent = cb.intent || basicAttackIntent(def);
  const preview = incomingDamagePerHit(intent, stats.armorTotal, stats.rangedReduce);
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
    enemyLevel: def.level, levelLabel: `Lv${def.level}`,
    family: def.family, familyLabel: def.familyLabel,
    enemyDodge: enemyDodge(def), enemyInit: def.initiative,
    enemyAttackTypeLabel: ATTACK_TYPE_LABELS[def.attackType] || '',
    enemyAttackText: def.boss ? def.skills.map(sk => `${sk.name} ${sk.damage}${(sk.hits || 1) > 1 ? '×' + sk.hits : ''}`).join(' / ') : `${def.attackLabel} ${def.atk}`,
    atk: def.atk, trait: def.trait, threat: def.threat,
    danger: cb.danger, stage: cb.stage, round: cb.round, log: cb.log, loot: cb.loot,
    intent: {
      id: intent.id, name: intent.name, type: intent.type, damage: intent.damage, hits: intent.hits || 1,
      damageText: intentDamageText(intent), typeLabel: intentTypeLabel(intent, def),
      canBlock: Boolean(intent.canBlock), canCounter: Boolean(intent.canCounter), armorRule: intent.armorRule || 'normal',
      previewPer: preview.per, previewTotal: preview.total,
      executed: Boolean(cb.enemyActed)
    },
    hp: s.hp, maxHp: s.maxHp,
    attrs: stats.attrs, armorId: stats.armorId, armorName: stats.armorName, armorValue: stats.armorValue,
    armorTotal: stats.armorTotal, initiative: stats.initiative,
    dodge: stats.dodge, block: stats.block, counter: stats.counter, crit: stats.crit,
    playerFirst: cb.roundFirst !== 'enemy',
    weaponId: wid, weaponName: w.name, weaponLine: damageText(w),
    hitChance, attackDamage: baseDamage, attackCritDamage: critDamage(baseDamage),
    fistDamage: WEAPONS.fists.dmg + stats.meleeBonus, fistCritDamage: critDamage(WEAPONS.fists.dmg + stats.meleeBonus),
    canAttack: fighting && !attackReason,
    canFist: fighting,
    attackLabel: wid === 'fists' ? '空手挥击' : (w.kind === 'firearm' ? `开火 · ${w.name}` : `挥击 · ${w.name}`),
    attackReason,
    canMed: fighting && !medReason, medReason, medCount: med, medHeal: 30 + ((E.getOrigin(s).bonus || {}).heal || 0),
    canBandage: fighting && !bandageReason, bandageReason, bandageCount: bandage, bandageHeal: bandageHealAmount(s),
    retreatChance: retreatChance(cb.danger), canRetreat: fighting,
    stopBleedUsed: Boolean(cb.stopBleedUsed),
    stopBleedHeal: 4,
    canStopBleed: fighting && !cb.playerActed && !cb.stopBleedUsed && s.hp < s.maxHp,
    stopBleedReason: cb.stopBleedUsed ? '本场已用过' : (s.hp >= s.maxHp ? '生命已满' : ''),
    context: cb.context || {}
  };
}

export function bandageHealAmount(s = st()) {
  const o = E.getOrigin(s);
  return 15 + (o && o.id === 'medic' ? 5 : 0);
}

/* ============================================================
   存档兼容（loadGame 用）
   ============================================================ */
function findIntent(def, raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (def.boss) {
    const sk = (def.skills || []).find(x => x.id === raw.id);
    return sk ? { ...sk } : null;
  }
  if (raw.id === 'basic') return basicAttackIntent(def);
  return null;
}

export function normalizeSavedCombat(cb, allowed) {
  if (!cb || typeof cb !== 'object' || !allowed) return null;
  const def = ENEMIES[cb.enemyId];
  if (!def) return null;
  const stage = ['fight', 'victory', 'retreat'].includes(cb.stage) ? cb.stage : 'fight';
  const maxHp = Math.max(1, Math.floor(Number(cb.maxHp) || def.hp));
  const enemyHp = Math.max(0, Math.min(maxHp, Math.floor(Number(cb.enemyHp) || 0)));
  if (stage === 'fight' && enemyHp <= 0) return null;
  const fallbackIntent = def.boss && def.skills && def.skills.length ? { ...def.skills[0] } : basicAttackIntent(def);
  return {
    enemyId: def.id,
    danger: Math.max(1, Math.min(5, Math.floor(Number(cb.danger) || def.level))),
    enemyHp, maxHp, stage,
    round: Math.max(1, Math.floor(Number(cb.round) || 1)),
    intent: findIntent(def, cb.intent) || fallbackIntent,
    playerActed: Boolean(cb.playerActed),
    enemyActed: Boolean(cb.enemyActed),
    roundFirst: cb.roundFirst === 'enemy' ? 'enemy' : 'player',
    log: Array.isArray(cb.log) ? cb.log.slice(-48).map(x => String(x)) : [],
    loot: Array.isArray(cb.loot) ? cb.loot.map(x => String(x)) : []
  };
}

/* ============================================================
   数据与旧接口集合导出
   ============================================================ */
export {
  WEAPONS, ATTR_KEYS, ATTR_LABELS, ATTR_DEFAULTS, ARMORS, ARMOR_ORDER, ARMOR_CRAFTABLE,
  ENEMIES, ENEMY_POOLS, LEVEL_DODGE, FAMILY_LABELS, OLD_CLOTH_LOCS,
  encounterChance, retreatChance
};
export { CRAFTABLE, CRAFT_RECIPE };
