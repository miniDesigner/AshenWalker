// V2.10（V2.7–V2.10）规则守护：流放深度 / 7 出身 / 107 条主档与 R 级 / 整备协议 /
// 隐藏图 H1–H5 / 软限制（应急止血·简易合成·试制·溢价）/ 30 夜袭·8 段墙 / 续行节界 / 存档迁移
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/game/engine.js';
import * as V10 from '../src/game/v10-engine.js';

const __origRandom = Math.random;
test.before(() => { Math.random = () => 0.99; });
test.after(() => { Math.random = __origRandom; });

function memoryEngine(originId = 'scav', opts = {}) {
  const store = new Map();
  E.configureEngine({
    storage: {
      getItem: k => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: k => store.delete(k)
    },
    toast: () => {}, render: () => {}, hideMap: () => {}, showEnd: () => {}
  });
  const st = E.startRun(originId, opts);
  return { store, st };
}
function setArchive(patch) {
  const a = V10.loadArchive();
  Object.assign(a, patch);
  V10.saveArchive(a);
  return a;
}

/* ============================================================
   深度与解锁链
   ============================================================ */
test('流放深度：D1 默认 7 日；未解锁深度回退 D1；通关前一深度才解锁下一深度与新出身', () => {
  const { st } = memoryEngine('scav');
  assert.equal(st.depth, 1);
  assert.equal(st.finalDay, 7);
  assert.equal(V10.isFinalDay(st), false);
  st.day = 7;
  assert.equal(V10.isFinalDay(st), true);

  // 未解锁 D2 时请求 depth=2 回退 D1
  const r2 = E.startRun('scav', { depth: 2 });
  assert.equal(r2.depth, 1);
  assert.equal(r2.finalDay, 7);

  // 档案清空 D1 → 解锁 D2 与 waterworker
  setArchive({ depth: { clearedByDepth: { 1: true, 2: false, 3: false, 4: false } } });
  assert.equal(V10.depthUnlocked(2), true);
  assert.equal(V10.depthUnlocked(3), false);
  assert.equal(V10.originUnlocked('waterworker'), true);
  assert.equal(V10.originUnlocked('rustrunner'), false);
  assert.deepEqual(V10.unlockedOrigins(), ['scav', 'deserter', 'medic', 'waterworker']);
  assert.deepEqual(V10.unlockedDepths(), [1, 2]);

  const deep = E.startRun('waterworker', { depth: 2 });
  assert.equal(deep.depth, 2);
  assert.equal(deep.finalDay, 14);
  assert.equal(deep.origin, 'waterworker');
  assert.equal(deep.hp, 105, '水站工 100 + 体质 5');
  assert.equal(deep.hydration, 80);

  // 清空 D2 → 解锁 D3 与 rustrunner
  setArchive({ depth: { clearedByDepth: { 1: true, 2: true, 3: false, 4: false } } });
  assert.equal(V10.originUnlocked('rustrunner'), true);
  assert.equal(V10.originUnlocked('surveyor'), false);
  assert.equal(V10.depthUnlocked(3), true);
  const d3 = E.startRun('rustrunner', { depth: 3 });
  assert.equal(d3.depth, 3);
  assert.equal(d3.finalDay, 21);

  // 7 名出身均在 ORIGINS，属性合表存在
  assert.deepEqual(E.ORIGIN_ORDER, ['scav', 'deserter', 'medic', 'waterworker', 'rustrunner', 'surveyor', 'nightwalker']);
  for (const id of E.ORIGIN_ORDER) {
    assert.ok(E.ORIGINS[id], `${id} 出身数据存在`);
    assert.ok(E.ATTR_DEFAULTS[id], `${id} 初始四维存在`);
  }
});

test('7 出身被动：水站工饮水 +5 / 铁锈帮黑市 −1 / 测绘员标记 / 长夜行者守夜 4', () => {
  const { st: w } = memoryEngine('waterworker');
  w.hydration = 50; w.water = 2;
  E.quickUse('drink');
  assert.equal(w.hydration, 90, '水站工：35 + 5 = 40');

  const { st: s0 } = memoryEngine('scav');
  s0.hydration = 50; s0.water = 2;
  E.quickUse('drink');
  assert.equal(s0.hydration, 85, '普通出身：+35');

  const { st: r } = memoryEngine('rustrunner');
  r.caps = 100;
  assert.equal(E.itemBuyStatus(r, 'food').price, Math.max(1, E.merchantView ? 4 : 4));
  assert.equal(E.itemBuyStatus(r, 'water').discount, 1);
  assert.equal(E.itemBuyStatus(r, 'bandage').discount, 1);
  assert.equal(E.itemBuyStatus(r, 'weaponParts').discount, 1);
  const { st: s1 } = memoryEngine('scav');
  assert.equal(E.itemBuyStatus(s1, 'food').price, E.itemBuyStatus(r, 'food').price + 1);

  // 测绘员：首次抵达地点标 1 个资源点类型
  const { st: sv } = memoryEngine('surveyor');
  E.doExplore('park');
  assert.ok(Array.isArray(sv.flags.surveyMarks.park) && sv.flags.surveyMarks.park.length === 1, '测绘员首次抵达标记 1 处');

  const { st: nw } = memoryEngine('nightwalker');
  assert.equal(V10.watchHpCost(nw), 4);
  assert.equal(V10.watchHpCost(s1), 8);
  // 折叠地图协议与测绘员叠加 → 3 处
  setArchive({ archiveXp: 200 });
  const fm = E.startRun('surveyor', { protocols: ['foldedMap'] });
  assert.deepEqual(fm.protocols, ['foldedMap']);
  E.doExplore('park');
  assert.equal(fm.flags.surveyMarks.park.length, 3, '测绘员 1 + 折叠地图 2');
});

/* ============================================================
   30 夜袭 / 8 段墙 / 续行节界 / 最终夜
   ============================================================ */
test('30 夜夜袭 + 8 段墙 + 第 7/14/21 夜自动续行 + 最终夜必至不可守夜', () => {
  assert.equal(V10.NIGHT_RAIDS.length, 30);
  assert.equal(V10.nightEnemy(7).tag, 'final');
  assert.equal(V10.nightEnemy(14).tag, 'final');
  assert.equal(V10.nightEnemy(21).tag, 'final');
  assert.equal(V10.nightEnemy(30).tag, 'final');
  assert.equal(V10.nightEnemy(8).id, 'raid8');

  const { st } = memoryEngine('scav');
  // 首周：4 段墙，成本 2/2/3/3；守夜消耗 8
  assert.equal(V10.wallMax(st), 4);
  assert.deepEqual([0, 1, 2, 3, 4].map(n => { st.wall = n; return V10.wallCostAt(st); }), [2, 2, 3, 3, 4]);
  st.wall = 0;

  // D2 第 7 日：仍 4 段；第 8 日起 8 段，成本前 8 段 2/2/3/3/4/4/5/5
  setArchive({ depth: { clearedByDepth: { 1: true, 2: false, 3: false, 4: false } } });
  const d2 = E.startRun('scav', { depth: 2 });
  assert.equal(V10.wallMax(d2), 4);
  d2.day = 8;
  assert.equal(V10.wallMax(d2), 8);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map(n => { d2.wall = n; return V10.wallCostAt(d2); }),
    [2, 2, 3, 3, 4, 4, 5, 5]);

  // 续行节界：第 7 夜过去只是续行，不结算；到最终日才 final
  const d2b = E.startRun('scav', { depth: 2 });
  d2b.day = 8;
  const renewed = V10.onMorning(d2b, 7);
  assert.equal(renewed, true);
  assert.equal(d2b.windowState.renewed, true);
  assert.equal(d2b.windowState.lastWindowDay, 7);
  assert.equal(d2b.windowState.nextDay, 8);
  assert.equal(V10.onMorning(d2b, 8), false);
  assert.equal(V10.raidChance(d2b), V10.RAID_CHANCE_DEEP[8][0], 'D2 第 8 夜走深层段机会表');
  d2b.day = 14;
  assert.equal(V10.isFinalDay(d2b), true);
  assert.equal(V10.raidChance(d2b), 1, '最终夜必至');

  // D1 最终夜：doSleep 必触发最终夜袭；doWatch 被拒绝
  const d1 = E.startRun('scav');
  d1.day = 7; d1.phase = 'night'; d1.ap = 2; d1.wall = 4;
  d1.modules = { bench: true, collector: false, tower: false };
  E.doWatch();
  assert.equal(d1.ui.stage.type, 'camp', '最终夜不可守夜');
  assert.equal(d1.hp, d1.maxHp, '守夜被拒时不扣血');
  E.doSleep();
  assert.equal(d1.ui.stage.type, 'raid');
  assert.equal(d1.ui.stage.raid.id, 'raid7');
  assert.equal(d1.ui.stage.raid.tag, 'final');

  // 深层各段：非最终日走对应深层机会表；最终日必至
  const d2c = E.startRun('scav', { depth: 2 });
  d2c.day = 10;
  assert.equal(V10.isFinalDay(d2c), false);
  assert.equal(V10.raidChance(d2c), V10.RAID_CHANCE_DEEP[8][2]);
  setArchive({ depth: { clearedByDepth: { 1: true, 2: true, 3: false, 4: false } } });
  const d3c = E.startRun('scav', { depth: 3 });
  assert.equal(d3c.finalDay, 21);
  d3c.day = 15;
  assert.equal(V10.raidChance(d3c), V10.RAID_CHANCE_DEEP[15][0]);
  setArchive({ depth: { clearedByDepth: { 1: true, 2: true, 3: true, 4: false } } });
  const d4c = E.startRun('scav', { depth: 4 });
  assert.equal(d4c.finalDay, 30);
  d4c.day = 22;
  assert.equal(V10.raidChance(d4c), V10.RAID_CHANCE_DEEP[22][0]);
  d4c.day = 30;
  assert.equal(V10.isFinalDay(d4c), true);
  assert.equal(V10.raidChance(d4c), 1);
});

/* ============================================================
   107 条主档 / R1–R10 / 6 协议
   ============================================================ */
test('107 条主档六库结构、1332 总分与 R1–R10 阈值 / 整备位', () => {
  memoryEngine();
  const all = V10.allArchiveEntries();
  assert.equal(all.length, 107);
  const byLib = {};
  for (const e of all) byLib[e.lib] = (byLib[e.lib] || 0) + 1;
  assert.deepEqual(byLib, { loc: 23, monster: 31, raid: 30, ending: 11, origin: 7, bp: 5 });
  assert.equal(all.reduce((n, e) => n + V10.entryPoints(e.id), 0), 1332, '六库总分 1332');
  // R 阈值与整备位
  assert.deepEqual(V10.R_THRESHOLDS, [0, 60, 160, 300, 480, 720, 1050, 1400, 1800, 2300]);
  assert.equal(V10.rankOf(0), 1);
  assert.equal(V10.rankOf(59), 1);
  assert.equal(V10.rankOf(60), 2);
  assert.equal(V10.rankOf(479), 4);
  assert.equal(V10.rankOf(480), 5);
  assert.equal(V10.rankOf(2299), 9);
  assert.equal(V10.rankOf(2300), 10);
  assert.equal(V10.rankOf(99999), 10);
  const slotsAt = xp => { setArchive({ archiveXp: xp }); return V10.protocolSlots(); };
  assert.equal(slotsAt(0), 1);
  assert.equal(slotsAt(479), 1);
  assert.equal(slotsAt(480), 2);
  assert.equal(slotsAt(1049), 2);
  assert.equal(slotsAt(1050), 3);
  assert.equal(V10.ARCHIVE_TOTAL_POINTS, 1332);
  // archiveView 聚合
  setArchive({ archiveXp: 160 });
  const av = V10.archiveView();
  assert.equal(av.total, 107);
  assert.equal(av.libs.length, 6);
  assert.equal(av.rank.rank, 3);
});

test('整备协议：解锁（出身记录 / R 级）→ 先扣成本再叠加 → 上限截断 → 先到整备位截断', () => {
  memoryEngine();
  setArchive({ archiveXp: 0 });
  assert.deepEqual(V10.PROTOCOL_ORDER, ['oldWaterBottle', 'spareShells', 'medLayers', 'dryRation', 'foldedMap', 'sewingKit']);
  assert.equal(V10.protocolUnlocked(V10.PROTOCOLS.oldWaterBottle), false, '无出身记录时未解锁');
  setArchive({ originRecords: { scav: true, deserter: true, medic: true, waterworker: false, rustrunner: false, surveyor: false, nightwalker: false } });
  assert.equal(V10.protocolUnlocked(V10.PROTOCOLS.oldWaterBottle), true);
  assert.equal(V10.protocolUnlocked(V10.PROTOCOLS.dryRation), false, 'R2 未到');
  setArchive({ archiveXp: 160 });
  assert.equal(V10.protocolUnlocked(V10.PROTOCOLS.dryRation), true);

  // R1（xp 0，1 整备位）只应用第一个
  setArchive({ archiveXp: 0, originRecords: { scav: true, deserter: true, medic: true, waterworker: false, rustrunner: false, surveyor: false, nightwalker: false } });
  const one = E.startRun('scav', { protocols: ['oldWaterBottle', 'spareShells'] });
  assert.deepEqual(one.protocols, ['oldWaterBottle'], 'R1 仅 1 个整备位');
  assert.equal(one.caps, 8, '瓶盖 12 − 4');
  assert.equal(one.water, 3, '净水 2 + 1');

  // R2（xp 160，仍 1 位）→ 干粮水量先扣后加、口粮 +1；净水在 9 上限截断
  setArchive({ archiveXp: 160, originRecords: { scav: true, deserter: true, medic: true, waterworker: false, rustrunner: false, surveyor: false, nightwalker: false } });
  const dry = E.startRun('scav', { protocols: ['dryRation'] });
  assert.deepEqual(dry.protocols, ['dryRation']);
  assert.equal(dry.water, 1, '净水 2 − 1（成本）');
  assert.equal(dry.food, 3, '口粮 2 + 1');

  setArchive({ archiveXp: 1050, originRecords: { scav: true, deserter: true, medic: true, waterworker: false, rustrunner: false, surveyor: false, nightwalker: false } });
  const multi = E.startRun('scav', { protocols: ['oldWaterBottle', 'spareShells', 'medLayers', 'dryRation'] });
  assert.deepEqual(multi.protocols, ['oldWaterBottle', 'spareShells', 'medLayers'], 'R7 三个整备位截断');
  assert.equal(multi.water, 3);
  assert.equal(multi.ammo, 6, '9mm 4 + 2');
  assert.equal(multi.bandage, 1, '绷带 0 + 1');
  assert.equal(multi.caps, 12 - 4 - 4 - 4, '三份瓶盖成本 12');

  // 未解锁协议被忽略；余额不足跳过
  setArchive({ archiveXp: 1050, originRecords: { scav: true, deserter: false, medic: false, waterworker: false, rustrunner: false, surveyor: false, nightwalker: false } });
  const skipped = E.startRun('scav', { protocols: ['spareShells', 'oldWaterBottle', 'dryRation'] });
  assert.deepEqual(skipped.protocols, ['oldWaterBottle', 'dryRation'], '未解锁的备用弹壳被跳过');

  // 上限截断：净水 9 封顶
  setArchive({ archiveXp: 1050, originRecords: { scav: true, deserter: false, medic: false, waterworker: false, rustrunner: false, surveyor: false, nightwalker: false } });
  const capped = E.startRun('scav', { protocols: ['oldWaterBottle'] });
  capped.water = 9;
  const capsBefore = capped.caps;
  const out = V10.applyProtocols(capped, ['oldWaterBottle']);
  assert.deepEqual(out, ['oldWaterBottle'], '协议生效但净水被 9 上限截断');
  assert.equal(capped.water, 9);
  assert.equal(capped.caps, capsBefore - 4);
  capped.caps = 3;
  assert.deepEqual(V10.applyProtocols(capped, ['oldWaterBottle']), [], '瓶盖不足跳过');
  assert.equal(capped.caps, 3);
  assert.equal(capped.water, 9);
});

/* ============================================================
   软限制
   ============================================================ */
test('软限制：应急止血每场 1 次 +4 HP，消耗本轮行动；敌方立即行动', () => {
  const { st } = memoryEngine('scav');
  assert.equal(E.startCombat(1, 'rat1', {}), true);
  st.hp = 50;
  const beforeRound = st.combat.round;
  const r = E.combatStopBleed();
  assert.equal(r.ok, true);
  assert.equal(r.heal, 4);
  assert.ok(st.hp <= 54 && st.hp >= 53, '回复 4 点后敌方立即行动（Lv1 野鼠伤害极低）');
  assert.equal(st.combat.stopBleedUsed, true);
  assert.ok(st.combat.round >= beforeRound, '消耗本轮主动作后进入下一轮 / 敌方已行动');
  assert.ok(st.combat.log.some(t => String(t).includes('应急止血')));
  const v = E.combatView(st);
  assert.equal(v.canStopBleed, false);
  const again = E.combatStopBleed();
  assert.equal(again.ok, false);
  assert.match(again.reason, /每回合你已经行动过了|每场战斗只能应急止血一次/);

  // 新一场战斗重置
  st.combat = null;
  E.startCombat(1, 'rat1', {});
  st.hp = 60;
  assert.equal(E.combatView(st).canStopBleed, true);
  assert.equal(E.combatStopBleed().ok, true);
  assert.ok(st.hp <= 64 && st.hp >= 63);
});

/* ============================================================
   隐藏地图 H1–H5
   ============================================================ */
test('隐藏图 H1：出身 + 出身记录双条件；首点免费 / 后续 1 AP；守卫→宝箱→专属→永久发现', () => {
  memoryEngine('scav');
  // 无记录 → 锁定；有记录但当前出身不匹配 → 仍锁定
  const cond0 = V10.hiddenCond('H1', E.getState());
  assert.equal(cond0.ok, false);
  assert.match(cond0.text, /当前出身：拾荒客（不匹配）/);
  setArchive({ originRecords: { scav: true, deserter: false, medic: false, waterworker: true, rustrunner: false, surveyor: false, nightwalker: false } });
  const st = E.startRun('scav');
  assert.equal(V10.hiddenCond('H1', st).ok, false, '出身不匹配不可进入');
  assert.equal(V10.hiddenCond('H2', st).ok, false);
  const w = E.startRun('waterworker');
  assert.equal(V10.hiddenCond('H1', w).ok, true);
  assert.equal(V10.hiddenCond('H2', w).ok, false, 'H2 需测绘员');

  // 进入：1 AP，首点免费
  const ap0 = w.ap;
  assert.equal(V10.enterHidden('H1').ok, true);
  assert.equal(w.ap, ap0 - 1);
  assert.equal(w.ui.stage.type, 'hidden');
  assert.equal(w.ui.stage.mapId, 'H1');
  assert.equal(w.ui.stage.firstFree, true);

  // 第一点免费，第二点 −1，第三点 −1
  assert.equal(V10.chooseHiddenPoint('H1', 0).ok, true);
  assert.equal(w.ap, ap0 - 1, '首点不额外扣 AP');
  assert.equal(w.ui.stage.next, 'hiddenBack');
  w.combat = null;
  E.handleContinue();
  assert.equal(w.ui.stage.type, 'hidden', 'hiddenBack 回到隐藏图');
  assert.equal(w.ui.stage.firstFree, false);
  assert.equal(w.ui.stage.mapId, 'H1');

  assert.equal(V10.chooseHiddenPoint('H1', 1).ok, true);
  assert.equal(w.ap, ap0 - 2);
  E.handleContinue();
  assert.equal(V10.chooseHiddenPoint('H1', 2).ok, true);
  assert.equal(w.ap, ap0 - 3);
  assert.equal(V10.hiddenPointCount(w, 'H1'), 3);
  E.handleContinue();

  // 守卫未挑战前不能开箱；挑战守卫进入隐藏战斗
  assert.equal(V10.claimHiddenChest('H1').ok, false);
  assert.equal(V10.hiddenGuard('H1').ok, true);
  assert.ok(w.combat && w.combat.enemyId === V10.HIDDEN_MAPS.H1.guard);
  assert.equal(w.combat.context.hiddenMap, 'H1');
  // 胜利由 noteCombatVictory 标记守卫击败 + 怪物归档
  V10.noteCombatVictory(E.ENEMIES[V10.HIDDEN_MAPS.H1.guard], w.combat, w);
  assert.equal(V10.hiddenMapState(w, 'H1').guardDefeated, true);
  w.combat = null;

  const waterBefore = w.water;
  const clothBefore = (w.craft && w.craft.oldCloth) || 0;
  const chest = V10.claimHiddenChest('H1');
  assert.equal(chest.ok, true);
  assert.equal(chest.cleared, true);
  assert.equal(w.water, waterBefore + 2, '宝箱净水 +2');
  assert.equal(((w.craft && w.craft.oldCloth) || 0), clothBefore + 2, '宝箱旧布 +2');
  assert.equal(V10.loadArchive().hiddenFound.H1, true, '首次完整清空写入永久发现');

  // 专属选项：本局为该出身且账号有记录
  assert.equal(V10.hiddenExclusiveAvailable('H1', w), true);
  const w2 = w.water + 2;
  assert.equal(V10.claimHiddenExclusive('H1').ok, true);
  assert.equal(w.water, w2, '专属选项净水 +2');
  assert.equal(V10.claimHiddenExclusive('H1').ok, false, '本局只能领一次');

  // 本局已清空不可再进；新一局重新生成
  const ap1 = w.ap;
  assert.equal(V10.leaveHidden(), true, '返回营地');
  assert.equal(w.ui.stage.type, 'camp');
  w.ap = 2;
  assert.equal(V10.enterHidden('H1').ok, false);
  assert.match(V10.enterHidden('H1').reason, /本局已完整清空/);
  assert.equal(w.ap, 2, '进入被拒时不扣行动点');
  const fresh = E.startRun('waterworker');
  assert.deepEqual(fresh.hiddenRun, { H1: null, H2: null, H3: null, H4: null, H5: null }, '每局重生成');
  assert.equal(fresh.ui.stage.type, 'camp');
  assert.ok(ap1 >= 0);
});

test('隐藏图 H5：本局 3 处无籍者记号或曾完整清空一次；H1–H5 全清授予寻秘者', () => {
  memoryEngine('scav');
  const st = E.startRun('scav');
  assert.equal(V10.hiddenCond('H5', st).ok, false);
  assert.match(V10.hiddenCond('H5', st).text, /无籍者记号 0\/3/);
  st.hiddenFlags.C1_mailbox = true;
  st.hiddenFlags.B3_register = true;
  assert.equal(V10.hiddenCond('H5', st).ok, false, '2/3 仍不足');
  st.hiddenFlags.D3_activity = true;
  assert.equal(V10.hiddenCond('H5', st).ok, true, '3 记号即可');
  // 永久记住：任意新局直接可用
  setArchive({ hiddenFound: { H1: false, H2: false, H3: false, H4: false, H5: true } });
  const st2 = E.startRun('scav');
  assert.equal(V10.hiddenCond('H5', st2).ok, true);
  assert.equal(V10.hiddenCond('H5', st2).remembered, true);
  // 全 5 图 → 寻秘者
  setArchive({ hiddenFound: { H1: true, H2: true, H3: true, H4: true, H5: true } });
  const hv = V10.hiddenView(st2);
  assert.equal(hv.discovered, 5);
  assert.equal(hv.title, '寻秘者');
  assert.equal(V10.HIDDEN_ORDER.length, 5);
  assert.equal(V10.HIDDEN_MARK_IDS.length, 3);
});

/* ============================================================
   结算与档案写入
   ============================================================ */
test('结算：档案值 = 存活天数×5 + 击退夜袭×2 + 有效信号 15；同一 runId 只结算一次；解锁下一深度与出身记录', () => {
  const { st } = memoryEngine('scav');
  st.day = 7;
  st.stats.raidsWon = 2;
  E.finishGame('signal', '撑过第七夜');
  const a = V10.loadArchive();
  const entryGain = Object.keys(a.entries).reduce((n, k) => n + V10.entryPoints(k), 0);
  assert.equal(a.archiveXp, 7 * 5 + 2 * 2 + 15 + entryGain, '本局档案值 35 + 4 + 15 = 54，另加结局 / 出身档案条目');
  assert.ok(Object.keys(a.entries).some(k => k.startsWith('ending:')));
  assert.equal(a.depth.clearedByDepth[1], true);
  assert.equal(a.entries['origin:scav'], true);
  assert.equal(a.originRecords.scav, true, '完成任一最终结局留下出身记录');
  assert.equal(V10.depthUnlocked(2), true);
  assert.equal(V10.originUnlocked('waterworker'), true);
  const xpAfter = a.archiveXp;
  // 同一 runId 二次结算不重复给分
  const out2 = V10.onRunFinished(st, 'signal', { archive: {} });
  assert.equal(out2.gain, 0);
  assert.equal(V10.loadArchive().archiveXp, xpAfter);

  // 深层结算：只写对应深层结局，不解锁下一深度（D4 无下一深度）
  setArchive({ depth: { clearedByDepth: { 1: true, 2: true, 3: true, 4: false } }, archiveXp: 0, entries: {}, lastSettledRunId: '' });
  const d4 = E.startRun('nightwalker', { depth: 4 });
  d4.day = 30;
  E.finishGame('signal', '长夜过去');
  const a4 = V10.loadArchive();
  assert.equal(a4.entries['ending:deep:d4'], true);
  assert.equal(a4.originRecords.nightwalker, true);
  const entryGain4 = Object.keys(a4.entries).reduce((n, k) => n + V10.entryPoints(k), 0);
  assert.equal(a4.archiveXp, 30 * 5 + 15 + entryGain4);
  assert.equal(a4.depth.clearedByDepth[4], true);
});

test('存档迁移：旧档缺 depth / hiddenRun / higherAck 等字段时补默认并保持可用', () => {
  const { store, st } = memoryEngine('scav');
  // 构造旧档（不含 V2.10 字段）
  const legacy = { ...st };
  delete legacy.depth; delete legacy.finalDay; delete legacy.runId; delete legacy.protocols;
  delete legacy.hiddenFlags; delete legacy.hiddenRun; delete legacy.higherAck; delete legacy.windowState;
  delete legacy.flags; delete legacy.node;
  // 直接通过存储键写入（与 SAVE_KEY 一致）
  E.saveGame();
  const key = Object.keys(Object.fromEntries(store.entries())).find(k => k.includes('save'));
  assert.ok(key, '应有存档键');
  store.set(key, JSON.stringify(legacy));
  const loaded = E.loadGame();
  assert.ok(loaded);
  assert.equal(loaded.depth, 1);
  assert.equal(loaded.finalDay, 7);
  assert.equal(loaded.protocols.length, 0);
  assert.deepEqual(loaded.hiddenFlags, { C1_mailbox: false, B3_register: false, D3_activity: false });
  assert.deepEqual(loaded.hiddenRun, { H1: null, H2: null, H3: null, H4: null, H5: null });
  assert.deepEqual(loaded.higherAck, {});
  assert.ok(loaded.runId, '补齐 runId');
});
