/**
 * V2.10 校准模拟（设计与验收工具，不进入运行时）。
 *
 * 依据策划案 V2.10 §5.3 / §6.3 / §8.4 / §12.4：
 *  - P0 校准项：Lv6–Lv10 日间敌人、深层点位深挖概率/失败伤害、深层夜袭强度与 8 段墙经济、D8–D30 成长曲线。
 *  - 基准玩家：拾荒客出身；D1 起点 5/5/6/5，此后每晨 +1 属性（沿用 V2.6 分配并延伸）；
 *    武器/护甲按 V2.6 里程碑推进（D5 起废料自动步枪→D6 起废料狙击枪 + 合金甲）；
 *    0 消耗品、不撤退、每次玩家行动普通攻击；敌方意图按权重随机并公示。
 *
 * 用法：node tools/sim-v210.mjs [每组试验场数，默认 30000]
 * 直接驱动 src/game/engine.js 的真实战斗流程与概率，不复制公式。
 */
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const TRIALS = Math.max(100, Math.floor(Number(process.argv[2]) || 30000));
const E = await import(pathToFileURL(path.resolve('src/game/engine.js')).href);

E.configureEngine({
  storage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  toast: () => {}, render: () => {}, hideMap: () => {}, showEnd: () => {},
  shouldDeferEnd: () => false, showRevive: () => {}
});

/* ---------- 30 日基准成长计划 ---------- */
const ATTR_SEQ = [
  'con', 'str', 'agi', 'per', 'con', 'str', // D2–D7 与 V2.6 一致
  // D8–D30：23 点，按 [体, 感, 敏, 感] 循环 → 终局 13/7/13/17 = 50
  'con', 'per', 'agi', 'per', 'con', 'per', 'agi', 'per', 'con', 'per', 'agi', 'per',
  'con', 'per', 'agi', 'per', 'con', 'per', 'agi', 'per', 'con', 'per', 'agi'
];
const WEAPON_BY_DAY = ['rustyPipe', 'ironClub', 'crudePistol', 'shotgun', 'autoRifle', 'sniper', 'sniper'];
const ARMOR_BY_DAY = ['', 'cloth', 'cloth', 'scrap', 'alloy', 'alloy', 'alloy'];
const REC_LEVEL_BY_DAY = {
  1: 1, 2: 2, 3: 3, 4: 3, 5: 4, 6: 4, 7: 5,
  8: 6, 9: 6, 10: 7, 11: 7, 12: 7, 13: 7, 14: 7,
  15: 8, 16: 8, 17: 8, 18: 9, 19: 9, 20: 9, 21: 9,
  22: 10, 23: 10, 24: 10, 25: 10, 26: 10, 27: 10, 28: 10, 29: 10, 30: 10
};

function buildPlan() {
  const attrs = { con: 5, str: 5, agi: 6, per: 5 };
  const days = [];
  for (let d = 1; d <= 30; d++) {
    if (d > 1) attrs[ATTR_SEQ[d - 2]] += 1;
    const weapon = WEAPON_BY_DAY[Math.min(d - 1, WEAPON_BY_DAY.length - 1)];
    const armor = ARMOR_BY_DAY[Math.min(d - 1, ARMOR_BY_DAY.length - 1)];
    days.push({ day: d, attrs: { ...attrs }, weapon, armor, recLv: REC_LEVEL_BY_DAY[d] });
  }
  return days;
}
const DAY_PLAN = buildPlan();
const ENEMY_IDS = Object.keys(E.ENEMIES);

function buildDay(plan) {
  const s = E.startRun('scav');
  s.day = plan.day;
  s.attrs = { ...plan.attrs };
  s.attrPoints = 0;
  s.weapons = Array.from(new Set([plan.weapon, 'rustyPipe']));
  s.armors = plan.armor ? [plan.armor] : [];
  s.maxHp = E.playerStats(s).maxHp;
  s.hp = s.maxHp;
  s.satiety = 80; s.hydration = 80;
  s.ammo = 1000000;
  s.pack = { weaponId: plan.weapon, armorId: plan.armor || '', food: 0, water: 0, med: 0, bandage: 0 };
  s.ui.stage = { type: 'site', locId: 'residential' };
  return s;
}

function runOne(s, enemyId, maxHp) {
  s.hp = maxHp;
  s.over = false;
  s.combat = null;
  s.ammo = 1000000;
  s.satiety = 80;
  if (!E.startCombat(1, enemyId)) throw new Error('startCombat failed: ' + enemyId);
  let guard = 0;
  let rounds = 0;
  while (s.combat && s.combat.stage === 'fight' && guard < 800) {
    rounds = s.combat.round;
    const r = E.combatAttack(false);
    if (!r || r.ok === false) throw new Error('combatAttack failed: ' + JSON.stringify(r));
    guard += 1;
  }
  const won = Boolean(s.combat && s.combat.stage === 'victory');
  return { won, hpLeft: s.hp, rounds };
}

function pctStr(v) { return (v * 100).toFixed(1) + '%'; }
function n1(v) { return v.toFixed(1); }
function n2(v) { return v.toFixed(2); }

const deepIds = Object.keys(E.V10.DEEP_ENEMIES || {});
const simIds = [...new Set([...ENEMY_IDS])];
const results = {};
const t0 = Date.now();
for (const plan of DAY_PLAN) {
  const s = buildDay(plan);
  const st = E.playerStats(s);
  const maxHp = st.maxHp;
  const row = {};
  for (const id of simIds) {
    let wins = 0, hpSum = 0, roundSum = 0;
    for (let i = 0; i < TRIALS; i++) {
      const r = runOne(s, id, maxHp);
      if (r.won) { wins += 1; hpSum += r.hpLeft; }
      roundSum += r.rounds;
    }
    row[id] = { winRate: wins / TRIALS, avgHpLeft: wins ? hpSum / wins : 0, avgRounds: roundSum / TRIALS };
  }
  results[plan.day] = { plan, stats: st, row };
}

/* ---------- 1) 面板曲线 ---------- */
console.log(`V2.10 校准模拟 · 每组 ${TRIALS} 场 · 驱动 engine.js 实际战斗流程\n`);
console.log('== 30 日基准玩家面板 ==');
console.log('日 | 属性 体/力/敏/感 | 生命 | 护甲 | 先手 | 闪避 | 暴击 | 主攻击 | 武器 | 护甲件 | 推荐Lv');
for (const plan of DAY_PLAN) {
  const { stats: st } = results[plan.day];
  const w = E.WEAPONS[plan.weapon];
  const base = w.dmg + (w.kind === 'firearm' ? st.rangedBonus : st.meleeBonus);
  console.log([
    `D${plan.day}`, `${plan.attrs.con}/${plan.attrs.str}/${plan.attrs.agi}/${plan.attrs.per}`,
    st.maxHp, st.armorTotal, st.initiative, E.pct(st.dodge), E.pct(st.crit),
    base, plan.weapon, plan.armor || '无', `Lv${plan.recLv}`
  ].join(' | '));
}

/* ---------- 2) 逐日同级池胜率 ---------- */
function poolWin(day, lv) {
  const pool = E.ENEMY_POOLS[lv];
  const row = results[day].row;
  let w = 0, hp = 0, rounds = 0, tot = 0;
  for (const [id, wt] of Object.entries(pool)) {
    const r = row[id];
    w += r.winRate * wt; hp += r.avgHpLeft * wt; rounds += r.avgRounds * wt; tot += wt;
  }
  return { win: w / tot, hp: hp / tot, rounds: rounds / tot };
}
console.log('\n== 逐日同级池胜率（按当日推荐等级池权重混合；无治疗、不撤退） ==');
console.log('日 | 推荐Lv | 池 | 同级池胜率 | 胜场剩余HP | 平均轮数');
for (const plan of DAY_PLAN) {
  const p = poolWin(plan.day, plan.recLv);
  const pool = E.ENEMY_POOLS[plan.recLv];
  console.log([
    `D${plan.day}`, `Lv${plan.recLv}`, Object.keys(pool).join('/'),
    pctStr(p.win), n1(p.hp), n2(p.rounds)
  ].join(' | '));
}

/* ---------- 3) Lv6–Lv10 逐怪在建议日的表现 ---------- */
console.log('\n== 深层敌人逐怪（建议日：Lv6→D8 / Lv7→D10 / Lv8→D15 / Lv9→D18 / Lv10→D22，另给 D30 对照） ==');
const REC_DAY_OF_LEVEL = { 6: 8, 7: 10, 8: 15, 9: 18, 10: 22 };
console.log('日 | 敌人 | Lv | HP | 攻击 | 先手 | 闪避 | 胜率 | 胜场剩余HP | 均轮');
for (const lv of [6, 7, 8, 9, 10]) {
  for (const id of deepIds) {
    const def = E.ENEMIES[id];
    if (!def || def.level !== lv) continue;
    for (const day of [REC_DAY_OF_LEVEL[lv], 30]) {
      if (day < REC_DAY_OF_LEVEL[lv]) continue;
      const r = results[day].row[id];
      console.log([
        `D${day}`, def.name, `Lv${lv}`, def.hp, def.boss ? def.skills.map(s => s.name + s.damage).join('/') : def.atk,
        def.initiative, E.pct(E.LEVEL_DODGE[lv] || 0), pctStr(r.winRate), n1(r.avgHpLeft), n2(r.avgRounds)
      ].join(' | '));
    }
  }
}

/* ---------- 4) 深层夜袭与工事可行性 ---------- */
function typicalDefense(day) {
  // 基准工事节奏：D1–D7 4 段墙 + 工作台 + 瞭望塔；D8 起随废铁收入加建，D12 达 8 段
  const wall = day <= 7 ? 4 : day <= 8 ? 5 : day <= 10 ? 6 : day <= 11 ? 7 : 8;
  return { wall, defense: 8 + 8 * wall + 10 + 3, fight: 8 + 8 * wall + 10 + 3 + 12 };
}
console.log('\n== 30 夜夜袭战力 vs 基准工事（迎击含 1 发 9mm：战力 = 防御 + 12；最高防御 89） ==');
console.log('夜 | 夜袭 | 类型 | 战力(含波动) | 基准墙段 | 基准防御 | 迎击战力 | 迎击结果 | 驱赶率 | 躲藏伤害');
for (let d = 1; d <= 30; d++) {
  const raid = E.V10.NIGHT_RAIDS[d - 1];
  const td = typicalDefense(d);
  const lo = raid.tag === 'final' ? raid.power : raid.power - 2;
  const hi = raid.tag === 'final' ? raid.power : raid.power + 2;
  const scare = E.clamp ? E.clamp(0.34 + td.wall * 0.05 + 0.06, 0.2, 0.8) : Math.min(0.8, Math.max(0.2, 0.34 + td.wall * 0.05 + 0.06));
  const hide = Math.min(20, Math.max(3, Math.ceil((raid.power - td.defense) * 0.5)));
  console.log([
    `第${d}夜`, raid.name, raid.tag, `${lo}${lo === hi ? '' : '–' + hi}`, td.wall, td.defense, td.fight,
    td.fight >= hi ? '可胜(满战力)' : td.fight >= lo ? '边缘(取决于波动)' : '不足',
    pctStr(scare), hide
  ].join(' | '));
}

/* ---------- 5) 深层点位深挖风险与期望 ---------- */
console.log('\n== 深层点位深挖（成功概率 p / 失败伤害 / 期望生命损失 / 期望瓶盖） ==');
for (let d = 6; d <= 10; d++) {
  const r = E.RESOURCE_RULES[d];
  console.log([`危险${d}`, `p=${pctStr(r.success)}`, `失败伤害 ${r.damage}`, `期望生命损失 ${n2((1 - r.success) * r.damage)}`, `深入成功瓶盖 +${r.bonusCaps}`].join(' | '));
}

/* ---------- 6) 深层资源分布与 30 日材料收入估算 ---------- */
const deepLocIds = E.V10.DEEP_LOCATIONS.map(l => l.id);
const typeLabel = E.V10.DEEP_POINTS ? null : null;
const labelOf = {}; // from DEEP_POINTS
let deepScrap = 0, deepPoints = 0;
const byType = {};
for (const loc of E.V10.DEEP_LOCATIONS) {
  for (const p of loc.resourcePoints || []) { /* 数据在 v10-data DEEP_POINTS */ }
}
const DP = E.V10.DEEP_POINTS;
for (const locId of deepLocIds) {
  const pts = (DP && DP[locId]) || [];
  for (const p of pts) {
    byType[p.type] = (byType[p.type] || 0) + 1;
  }
}
console.log('\n== 深层 101 资源点类型分布 ==');
console.log(Object.entries(byType).map(([k, v]) => `${k}:${v}`).join(' · '));
console.log('\n注：深层点位期望收益 = 稳妥 1 份主资源；深挖成功 2 份 + 瓶盖，失败 1 份 + 扣血。');
console.log('    基准收入假设：D1–D7 每日约 3 个常规点；D8–D30 每日约 3 个深层点（AP 3 + 偶发广告/首点免费）。');
let scrapPerDeepPoint = 0, partsPerDeepPoint = 0, woodPerDeepPoint = 0, capsPerDeepPoint = 0;
for (const loc of E.V10.DEEP_LOCATIONS) {
  const rule = E.RESOURCE_RULES[Math.min(10, loc.danger)];
  const pts = (DP && DP[loc.id]) || [];
  let sc = 0, pa = 0, wo = 0, ca = 0;
  for (const p of pts) {
    const isScrap = p.type === 'scrap';
    const isParts = p.type === 'parts';
    const isWood = p.type === 'wood';
    // 稳妥产量 1；深挖期望 = p*2 + (1-p)*1 = 1 + p，另有成功瓶盖
    const expQty = 1 + rule.success;
    if (isScrap) sc += expQty;
    if (isParts) pa += expQty;
    if (isWood) wo += expQty;
    ca += rule.success * rule.bonusCaps;
  }
  console.log([`${loc.code} ${loc.name}`, `危险${loc.danger}`, `点${pts.length}`, `废铁期望≈${n1(sc)}`, `元件≈${n1(pa)}`, `木头≈${n1(wo)}`, `瓶盖≈${n1(ca)}`].join(' | '));
  scrapPerDeepPoint += sc / Math.max(1, pts.length);
  partsPerDeepPoint += pa / Math.max(1, pts.length);
  woodPerDeepPoint += wo / Math.max(1, pts.length);
  capsPerDeepPoint += ca / Math.max(1, pts.length);
}
const nDeepLoc = E.V10.DEEP_LOCATIONS.length;
scrapPerDeepPoint /= nDeepLoc; partsPerDeepPoint /= nDeepLoc; woodPerDeepPoint /= nDeepLoc; capsPerDeepPoint /= nDeepLoc;
console.log(`\n深层资源点均值：废铁 ${n2(scrapPerDeepPoint)} / 元件 ${n2(partsPerDeepPoint)} / 木头 ${n2(woodPerDeepPoint)} / 瓶盖 ${n2(capsPerDeepPoint)}（每点）`);
console.log(`D8–D30 共 23 日 × 约 3 点 ≈ 69 点 → 废铁约 ${n0(scrapPerDeepPoint * 69)}、元件约 ${n0(partsPerDeepPoint * 69)}、木头约 ${n0(woodPerDeepPoint * 69)}、瓶盖约 ${n0(capsPerDeepPoint * 69)}`);
function n0(v) { return Math.round(v); }
console.log('工事与装备材料需求：4 段墙 10 废铁；8 段墙 28 废铁；工作台 4 废铁 + 2 元件；瞭望塔 5 废铁 + 3 元件；集水器 3 废铁 + 2 元件；护甲/武器见 §7.2。');

console.log(`\n完成：${((Date.now() - t0) / 1000).toFixed(1)} 秒`);
