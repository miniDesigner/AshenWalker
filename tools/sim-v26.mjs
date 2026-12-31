/**
 * V2.6 对抗曲线离线校准脚本（设计与验收工具，不进入运行时）。
 *
 * 基准（策划案 V2.6 §1.1）：
 *  - 出身拾荒客 5/5/6/5；第 2–7 日每晨 +1 点，按 体/力/敏/感/体/力 分配
 *  - 武器：生锈铁管 → 铁管棍 → 土制短铳 → 废料霰弹枪 → 废料自动步枪 → 废料狙击枪 → 废料狙击枪
 *  - 护甲：无甲 → 布甲 → 布甲 → 废料甲 → 合金甲 → 合金甲 → 合金甲
 *  - 0 消耗品、不撤退、每次玩家行动都普通攻击；敌方意图按权重随机并在玩家行动前公示
 *
 * 用法：node tools/sim-v26.mjs [每组试验场数，默认 50000]
 * 直接驱动 src/game/engine.js 的真实战斗流程与概率，不复制任何公式。
 */
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const TRIALS = Math.max(100, Math.floor(Number(process.argv[2]) || 50000));
const enginePath = path.resolve('src/game/engine.js');
const E = await import(pathToFileURL(enginePath).href);

// 关闭存档读写（模拟不落盘），其余 hooks 保持默认
E.configureEngine({
  storage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  toast: () => {}, render: () => {}, hideMap: () => {}, showEnd: () => {},
  shouldDeferEnd: () => false, showRevive: () => {}
});

/* ---------- 基准成长表（V2.6 §2.1 / §2.2） ---------- */
const DAY_PLAN = [
  { day: 1, attrs: { con: 5, str: 5, agi: 6, per: 5 }, weapon: 'rustyPipe', armor: '', recLv: 1 },
  { day: 2, attrs: { con: 6, str: 5, agi: 6, per: 5 }, weapon: 'ironClub', armor: 'cloth', recLv: 2 },
  { day: 3, attrs: { con: 6, str: 6, agi: 6, per: 5 }, weapon: 'crudePistol', armor: 'cloth', recLv: 3 },
  { day: 4, attrs: { con: 6, str: 6, agi: 7, per: 5 }, weapon: 'shotgun', armor: 'scrap', recLv: 3 },
  { day: 5, attrs: { con: 6, str: 6, agi: 7, per: 6 }, weapon: 'autoRifle', armor: 'alloy', recLv: 4 },
  { day: 6, attrs: { con: 7, str: 6, agi: 7, per: 6 }, weapon: 'sniper', armor: 'alloy', recLv: 4 },
  { day: 7, attrs: { con: 7, str: 7, agi: 7, per: 6 }, weapon: 'sniper', armor: 'alloy', recLv: 5 }
];

function buildDay(plan) {
  const s = E.startRun('scav');
  s.attrs = { ...plan.attrs };
  s.attrPoints = 0;
  s.weapons = plan.weapon === 'rustyPipe' ? ['rustyPipe'] : ['rustyPipe', plan.weapon];
  if (plan.weapon === 'crudePistol' || plan.weapon === 'shotgun' || plan.weapon === 'autoRifle' || plan.weapon === 'sniper') {
    // 图纸武器在基准里视为已拥有
  }
  s.armors = plan.armor ? [plan.armor] : [];
  s.maxHp = E.playerStats(s).maxHp;
  s.hp = s.maxHp;
  s.satiety = 80; s.hydration = 80;
  s.ammo = 1000000;
  s.scrap = 0; s.parts = 0; s.weaponParts = 0; s.caps = 0;
  s.weapons = Array.from(new Set([plan.weapon, 'rustyPipe']));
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
  let ok = E.startCombat(1, enemyId);
  if (!ok) throw new Error('startCombat failed: ' + enemyId);
  let guard = 0;
  let rounds = 0;
  while (s.combat && s.combat.stage === 'fight' && guard < 500) {
    rounds = s.combat.round;
    const r = E.combatAttack(false);
    if (!r || r.ok === false) {
      // 基准假设 9mm 充足，不应失败
      throw new Error('combatAttack failed: ' + JSON.stringify(r));
    }
    guard += 1;
  }
  const won = Boolean(s.combat && s.combat.stage === 'victory');
  return { won, hpLeft: s.hp, rounds };
}

const ENEMY_IDS = Object.keys(E.ENEMIES);
const results = {}; // [day][enemyId] = { winRate, avgHpLeft, avgRounds }

function pctStr(v) { return (v * 100).toFixed(1) + '%'; }
function n1(v) { return v.toFixed(1); }
function n2(v) { return v.toFixed(2); }

console.log(`V2.6 对抗曲线模拟 · 每组 ${TRIALS} 场 · 驱动 src/game/engine.js 实际战斗流程\n`);

const t0 = Date.now();
for (const plan of DAY_PLAN) {
  const s = buildDay(plan);
  const st = E.playerStats(s);
  const maxHp = st.maxHp;
  const row = {};
  for (const id of ENEMY_IDS) {
    let wins = 0, hpSum = 0, roundSum = 0;
    for (let i = 0; i < TRIALS; i++) {
      const r = runOne(s, id, maxHp);
      if (r.won) { wins += 1; hpSum += r.hpLeft; }
      roundSum += r.rounds;
    }
    row[id] = {
      winRate: wins / TRIALS,
      avgHpLeft: wins ? hpSum / wins : 0,
      avgRounds: roundSum / TRIALS
    };
  }
  results[plan.day] = { plan, stats: st, row };
}

/* ---------- 1) 玩家面板核对（§2.2） ---------- */
console.log('== 玩家面板（§2.2） ==');
console.log('日 | 生命上限 | 总护甲 | 先手 | 闪避 | 格挡 | 反击 | 暴击 | 主攻击(含属性) | 命中同级');
for (const plan of DAY_PLAN) {
  const { stats: st } = results[plan.day];
  const w = E.WEAPONS[plan.weapon];
  const base = w.dmg + (w.kind === 'firearm' ? st.rangedBonus : st.meleeBonus);
  const dodge = E.LEVEL_DODGE[plan.recLv];
  console.log([
    `D${plan.day}`, st.maxHp, st.armorTotal, st.initiative,
    E.pct(st.dodge), E.pct(st.block), E.pct(st.counter), E.pct(st.crit),
    `${base}（${w.kind === 'firearm' ? '远程' : '近战'}）`, E.pct(1 - dodge)
  ].join(' | '));
}

/* ---------- 2) 同级池胜率与逐怪表（§4.1 / §4.2 / §4.4） ---------- */
console.log('\n== 逐怪基准表（推荐日：Lv1→D1 / Lv2→D2 / Lv3→D3 / Lv4→D5 / Lv5→D7） ==');
const REC_DAY_OF_LEVEL = { 1: 1, 2: 2, 3: 3, 4: 5, 5: 7 };
for (const lv of [1, 2, 3, 4, 5]) {
  const day = REC_DAY_OF_LEVEL[lv];
  const { plan, stats: st, row } = results[day];
  const w = E.WEAPONS[plan.weapon];
  const base = w.dmg + (w.kind === 'firearm' ? st.rangedBonus : st.meleeBonus);
  for (const id of ENEMY_IDS) {
    const def = E.ENEMIES[id];
    if (def.level !== lv) continue;
    const r = row[id];
    console.log([
      `D${day}`, def.name, `HP${def.hp}`, `主攻${base}`, `基础命中${Math.ceil(def.hp / base)}`,
      `胜率 ${pctStr(r.winRate)}`, `均轮 ${n2(r.avgRounds)}`, `胜场剩余HP ${n1(r.avgHpLeft)}`
    ].join(' | '));
  }
}

console.log('\n== 同级池曲线（§4.1）与首领（§4.2） ==');
console.log('日 | 推荐等级 | 同级池胜率 | 胜场平均剩余HP | 平均HP损耗 | 平均轮数 | 首领胜率');
for (const plan of DAY_PLAN) {
  const { stats: st, row } = results[plan.day];
  const pool = E.ENEMY_POOLS[plan.recLv];
  let winWeighted = 0, hpWeighted = 0, roundsWeighted = 0;
  for (const [id, wt] of Object.entries(pool)) {
    const r = row[id];
    winWeighted += r.winRate * wt;
    hpWeighted += r.avgHpLeft * wt;
    roundsWeighted += r.avgRounds * wt;
  }
  const winRate = winWeighted / 100;
  const avgHp = hpWeighted / 100;
  let bossNote = '';
  if (plan.day === 5 || plan.day === 6) bossNote = `奇美拉 ${pctStr(row.chimera4.winRate)}`;
  if (plan.day === 7) bossNote = `变异奇美拉 ${pctStr(row.chimera5.winRate)}`;
  console.log([
    `D${plan.day}`, `Lv${plan.recLv}`, pctStr(winRate), n1(avgHp), n1(st.maxHp - avgHp), n2(roundsWeighted / 100), bossNote || '—'
  ].join(' | '));
}

/* ---------- 3) 越级矩阵（§5.1） ---------- */
console.log('\n== 越级胜率矩阵（行=日，列=怪物等级，按等级遭遇池权重混合） ==');
console.log('日 | Lv1 | Lv2 | Lv3 | Lv4 | Lv5');
for (const plan of DAY_PLAN) {
  const { row } = results[plan.day];
  const cells = [1, 2, 3, 4, 5].map(lv => {
    const pool = E.ENEMY_POOLS[lv];
    let w = 0;
    for (const [id, wt] of Object.entries(pool)) w += row[id].winRate * wt;
    return pctStr(w / 100);
  });
  console.log([`D${plan.day}`, ...cells].join(' | '));
}

/* ---------- 4) 怪物加权数值核对（§3.4） ---------- */
console.log('\n== 等级加权数值（§3.4） ==');
console.log('等级 | 数量 | 加权HP | 加权攻击 | 等级闪避 | 等效HP');
for (const lv of [1, 2, 3, 4, 5]) {
  const pool = E.ENEMY_POOLS[lv];
  let hp = 0, atk = 0, cnt = 0;
  for (const [id, wt] of Object.entries(pool)) {
    const def = E.ENEMIES[id];
    cnt += 1;
    hp += def.hp * wt;
    let a;
    if (def.boss) a = def.skills.reduce((n, sk) => n + sk.weight * sk.damage * (sk.hits || 1), 0) / 100;
    else a = def.atk;
    atk += a * wt;
  }
  hp /= 100; atk /= 100;
  console.log([
    `Lv${lv}`, cnt, n2(hp), n2(atk), E.pct(E.LEVEL_DODGE[lv]), n2(hp / (1 - E.LEVEL_DODGE[lv]))
  ].join(' | '));
}

console.log(`\n完成：${((Date.now() - t0) / 1000).toFixed(1)} 秒`);
