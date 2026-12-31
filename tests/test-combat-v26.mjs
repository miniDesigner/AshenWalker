// V2.5 四维属性 / 四件护甲 / 18 级怪物 / 意图回合制 + V2.6 数值 守护测试
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/game/engine.js';
import { Game } from '../src/game/Game.js';
import { mockCtx } from './helpers/mock-canvas.mjs';

function memoryEngine(origin = 'scav') {
  const store = new Map();
  E.configureEngine({
    storage: {
      getItem: k => store.has(k) ? store.get(k) : null,
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: k => store.delete(k)
    },
    toast: () => {}, render: () => {}, hideMap: () => {}, showEnd: () => {}
  });
  return { store, st: E.startRun(origin) };
}

function fixRandom(t, valueOrSeq) {
  const orig = Math.random;
  const seq = Array.isArray(valueOrSeq) ? valueOrSeq.slice() : null;
  let fixed = Array.isArray(valueOrSeq) ? null : valueOrSeq;
  Math.random = () => seq ? (seq.length ? seq.shift() : 0.99) : fixed;
  t.after(() => { Math.random = orig; });
}

/** 进入野外并带好行囊与装备（先改 stage 再写 pack，避免保存时归库） */
function outdoor(st, weaponId = 'rustyPipe', armorId = '', locId = 'ruins') {
  st.ui.stage = { type: 'site', locId, firstFree: false };
  st.pack = { weaponId, armorId, food: 0, water: 0, med: 0, bandage: 0 };
  if (armorId && !st.armors.includes(armorId)) st.armors.push(armorId);
  if (weaponId !== 'fists' && !st.weapons.includes(weaponId)) st.weapons.push(weaponId);
  st.combat = null;
  st.over = false;
}

/* ============================================================
   四维属性与派生公式
   ============================================================ */
test('属性：七出身初始四维（初始三出身总 21）、生命 = 基础 + 体质、派生概率与上限', () => {
  const { st } = memoryEngine('scav');
  assert.deepEqual(E.ATTR_DEFAULTS, {
    scav: { con: 5, str: 5, agi: 6, per: 5 },
    deserter: { con: 6, str: 7, agi: 4, per: 4 },
    medic: { con: 5, str: 4, agi: 5, per: 7 },
    waterworker: { con: 5, str: 4, agi: 6, per: 6 },
    rustrunner: { con: 6, str: 6, agi: 5, per: 4 },
    surveyor: { con: 4, str: 4, agi: 6, per: 7 },
    nightwalker: { con: 6, str: 5, agi: 6, per: 4 }
  });
  assert.deepEqual(E.ATTR_KEYS, ['con', 'str', 'agi', 'per']);
  assert.equal(E.ATTR_POINTS_TOTAL, 29, '第 2–30 日每晨 +1 点');
  for (const id of ['scav', 'deserter', 'medic']) {
    const def = E.ATTR_DEFAULTS[id];
    assert.equal(def.con + def.str + def.agi + def.per, 21, '初始三出身开局总属性 21');
  }
  for (const id of ['waterworker', 'rustrunner', 'surveyor', 'nightwalker']) {
    const def = E.ATTR_DEFAULTS[id];
    assert.ok(def.con + def.str + def.agi + def.per >= 20, id + ' 初始属性合法');
  }
  // 拾荒客
  let p = E.playerStats(st);
  assert.deepEqual(p.attrs, { con: 5, str: 5, agi: 6, per: 5 });
  assert.equal(p.maxHp, 105, '100 + 体质 5');
  assert.equal(p.armorTotal, 5, '无甲时 = 体质');
  assert.equal(p.initiative, 6, '敏捷 6 + 0');
  assert.equal(p.dodge, 0.17);
  assert.equal(p.block, 0.15);
  assert.equal(p.counter, 0.17);
  assert.equal(p.crit, 0.15);
  assert.equal(p.meleeBonus, 5);
  assert.equal(p.rangedBonus, 5);
  // 逃兵：HP 110 + 体质 6 = 116；闪避/反击 13%，格挡 19%，暴击 13%
  st.origin = 'deserter';
  st.attrs = E.defaultAttrs('deserter');
  p = E.playerStats(st);
  assert.equal(p.maxHp, 116);
  assert.equal(p.block, 0.19);
  assert.equal(p.dodge, 0.13);
  assert.equal(p.counter, 0.13);
  assert.equal(p.crit, 0.13);
  // 赤脚医生：HP 95 + 体质 5 = 100
  st.origin = 'medic';
  st.attrs = E.defaultAttrs('medic');
  p = E.playerStats(st);
  assert.equal(p.maxHp, 100);
  assert.equal(p.crit, 0.19);
  assert.equal(p.block, 0.13);
  // 概率上限：闪避 35% / 格挡 40% / 反击 30% / 暴击 35%
  st.attrs = { con: 5, str: 30, agi: 30, per: 30 };
  p = E.playerStats(st);
  assert.equal(p.dodge, 0.35);
  assert.equal(p.block, 0.40);
  assert.equal(p.counter, 0.30);
  assert.equal(p.crit, 0.35);
  // 起点保底 5%
  st.attrs = { con: 1, str: 1, agi: 1, per: 1 };
  p = E.playerStats(st);
  assert.equal(p.dodge, 0.07);
  assert.equal(p.block, 0.07);
  assert.equal(p.crit, 0.07);
});

test('属性点：只能在白昼营地分配；体质 +1 同时提升生命上限、当前生命与护甲', () => {
  const { st } = memoryEngine('scav');
  st.attrPoints = 2;
  const hp0 = st.hp, max0 = st.maxHp;
  assert.equal(E.attrView(st).canAlloc, true);
  let r = E.allocAttr('con');
  assert.equal(r.ok, true);
  assert.equal(st.attrs.con, 6);
  assert.equal(st.attrPoints, 1);
  assert.equal(st.maxHp, max0 + 1);
  assert.equal(st.hp, hp0 + 1, '分配体质时当前生命 +1');
  assert.equal(E.playerStats(st).armorTotal, 6);
  r = E.allocAttr('str');
  assert.equal(r.ok, true);
  assert.equal(st.attrs.str, 6);
  assert.equal(st.attrPoints, 0);
  // 无点数拒绝
  r = E.allocAttr('agi');
  assert.equal(r.ok, false);
  assert.match(r.reason, /没有可分配的属性点/);
  assert.equal(st.attrs.agi, 6);
  // 非法属性拒绝
  st.attrPoints = 1;
  assert.equal(E.allocAttr('luck').ok, false);
  // 战斗中不可分配
  st.combat = { enemyId: 'rat1', danger: 1, enemyHp: 5, maxHp: 8, stage: 'fight', round: 1, intent: null, log: [], loot: [] };
  r = E.allocAttr('agi');
  assert.equal(r.ok, false);
  assert.match(r.reason, /战斗中/);
  st.combat = null;
  // 野外 / 夜晚不可分配
  st.ui.stage = { type: 'site', locId: 'mall', firstFree: false };
  r = E.allocAttr('agi');
  assert.equal(r.ok, false);
  assert.match(r.reason, /白昼的营地/);
  assert.equal(st.attrPoints, 1);
  assert.equal(st.attrs.agi, 6);
  st.ui.stage = { type: 'camp' };
  st.phase = 'night';
  assert.equal(E.allocAttr('agi').ok, false);
  assert.equal(E.attrView(st).canAlloc, false);
});

test('属性点：第 2–7 日每晨 +1 点（共 6 点），第 7 日后信号结局', (t) => {
  const { st } = memoryEngine('scav');
  fixRandom(t, 0.99);
  assert.equal(st.attrPoints, 0);
  for (let d = 1; d <= 6; d++) {
    st.day = d;
    st.phase = 'night';
    st.ap = 0;
    st.hp = st.maxHp;
    E.advanceMorning();
    assert.equal(st.day, d + 1);
    assert.equal(st.phase, 'day');
    assert.equal(st.attrPoints, d, `第 ${d + 1} 日清晨应有 ${d} 点属性点`);
  }
  assert.equal(st.attrPoints, 6);
  assert.ok(st.log.some(e => e.text.includes('属性点')));
  // 第 7 日清晨之后再推进 → 信号结局
  st.phase = 'night';
  E.advanceMorning();
  assert.equal(st.over, true);
  assert.equal(st.outcome.kind, 'signal');
});

/* ============================================================
   护甲与旧布
   ============================================================ */
test('护甲：四件数值 / 先手 / 合成条件 / 每种限一件 / 不可制作件来源', () => {
  const { st } = memoryEngine('scav');
  assert.deepEqual(E.ARMOR_ORDER, ['cloth', 'scrap', 'alloy', 'flakVest']);
  assert.deepEqual(E.ARMOR_CRAFTABLE, ['cloth', 'scrap']);
  assert.deepEqual(E.ARMOR_BY_POINT, { 'ruin-druglab': 'alloy', 'mil-armory': 'flakVest' });
  assert.deepEqual(E.ARMORS.cloth.craft, { oldCloth: 3, wood: 1 });
  assert.deepEqual(E.ARMORS.scrap.craft, { scrap: 5, pipe: 1, oldCloth: 1 });
  assert.equal(E.ARMORS.alloy.craft, undefined);
  assert.equal(E.ARMORS.flakVest.rangedReduce, 2);
  // 装备后：总护甲 = 装备 + 体质；先手修正生效
  outdoor(st, 'rustyPipe', 'alloy');
  const p = E.playerStats(st);
  assert.equal(p.armorTotal, 13, '体质 5 + 合金甲 8');
  assert.equal(p.initiative, 3, '敏捷 6 − 3');

  // 无工作台：简易缝制（废铁 +3、木头 +1）
  st.ui.stage = { type: 'camp' }; st.pack = null;
  st.armors = [];
  st.craft = { weaponParts: 0, pipe: 1, wood: 1, oldCloth: 3 };
  st.scrap = 10;
  const softCloth = E.armorCraftStatus(st, 'cloth');
  assert.equal(softCloth.ok, false, '无工作台布甲需额外木头 1（共 2）');
  assert.equal(softCloth.soft, true);
  assert.deepEqual(softCloth.rows.filter(r => r.key === 'wood' || r.key === 'oldCloth').map(r => [r.key, r.need]), [['oldCloth', 3], ['wood', 2]]);
  assert.equal(E.craftArmor('cloth').ok, false);
  st.modules.bench = false;
  assert.equal(E.armorCraftList(st).length, 2);
  assert.deepEqual(E.armorRecipeRows(st, 'cloth').map(r => [r.key, r.have, r.need, r.enough]), [
    ['oldCloth', 3, 3, true], ['wood', 1, 1, true]
  ]);
  st.modules.bench = true;
  // 合金甲 / 防弹衣不可制作
  assert.equal(E.armorCraftStatus(st, 'alloy').invalid, true);
  assert.equal(E.craftArmor('alloy').ok, false);
  // 缝制布甲：旧布 −3、木头 −1
  let r = E.craftArmor('cloth');
  assert.equal(r.ok, true);
  assert.deepEqual(st.armors, ['cloth']);
  assert.equal(st.craft.oldCloth, 0);
  assert.equal(st.craft.wood, 0);
  // 每种限一件
  st.craft = { weaponParts: 0, pipe: 1, wood: 1, oldCloth: 3 };
  assert.equal(E.armorCraftStatus(st, 'cloth').owned, true);
  assert.equal(E.craftArmor('cloth').ok, false);
  // 废料甲：废铁 5 + 铁管 1 + 旧布 1
  st.craft = { weaponParts: 0, pipe: 1, wood: 0, oldCloth: 1 };
  st.scrap = 4;
  assert.equal(E.armorCraftStatus(st, 'scrap').missing, true);
  r = E.craftArmor('scrap');
  assert.equal(r.ok, false);
  assert.match(r.reason, /材料不足/);
  st.scrap = 5;
  r = E.craftArmor('scrap');
  assert.equal(r.ok, true);
  assert.deepEqual(st.armors, ['cloth', 'scrap']);
  assert.equal(st.craft.pipe, 0);
  assert.equal(st.craft.oldCloth, 0);
  assert.equal(st.scrap, 0);
  // 推荐自动选护甲值最高
  assert.equal(E.bestOwnedArmor(st), 'scrap');
  assert.equal(E.recommendedSelection(st, 'mall').armorId, 'scrap');
  assert.equal(E.armorChoices(st).length, 2);
  assert.match(E.armorLine(E.ARMORS.scrap), /护甲 \+4 · 先手 −2/);
});

test('护甲：合金甲 / 军用防弹衣仅定点首次完成获得，不重复发放', () => {
  const { st } = memoryEngine('scav');
  const evAlloy = { sitePointId: 'ruin-druglab', locId: 'ruins', title: '药物实验室' };
  const evVest = { sitePointId: 'mil-armory', locId: 'military', title: '军械库门口' };
  let g = E.grantArmorAtPoint(evAlloy);
  assert.ok(g.chips.some(c => c.text === '护甲：合金甲'));
  assert.deepEqual(st.armors, ['alloy']);
  g = E.grantArmorAtPoint(evAlloy);
  assert.equal(g.chips.length, 0, '已拥有不重复发放');
  assert.deepEqual(st.armors, ['alloy']);
  g = E.grantArmorAtPoint(evVest);
  assert.ok(g.chips.some(c => c.text === '护甲：军用防弹衣'));
  assert.deepEqual(st.armors, ['alloy', 'flakVest']);
  // 通过 grantPointExtras 完成点位时合并 chips
  st.armors = [];
  const extra = E.grantPointExtras({ sitePointId: 'ruin-druglab', pointKind: 'resource', locId: 'ruins', title: '药物实验室' }, 0, { result: { kind: 'info' } });
  assert.ok(extra.chips.some(c => c.text === '护甲：合金甲'));
  // 普通点位不给护甲
  const extra2 = E.grantPointExtras({ sitePointId: 'ruin-lobby', pointKind: 'resource', locId: 'ruins', title: '大堂' }, 0, { result: { kind: 'info' } });
  assert.equal(extra2.chips.length, 0);
});

test('旧布：生活区深入翻找成功 +1，非生活区不给；applyEffects 写入材料容器且上限 99', (t) => {
  const { st } = memoryEngine('scav');
  fixRandom(t, 0);
  const ev = { sitePointId: 'res-x', pointKind: 'resource', locId: 'residential', title: '居民楼' };
  let extra = E.grantPointExtras(ev, 1, { result: { kind: 'good' } });
  assert.ok(extra.chips.some(c => c.text === '旧布 +1'), '生活区深入翻找成功额外掉落旧布');
  assert.ok(extra.chips.some(c => c.text.includes('木头 +1')), '材料池照常掉落');
  assert.equal(st.craft.oldCloth, 1);
  // 稳妥搜刮 / 失败不给
  extra = E.grantPointExtras(ev, 0, { result: { kind: 'good' } });
  assert.equal(extra.chips.length, 0);
  extra = E.grantPointExtras(ev, 1, { result: { kind: 'bad' } });
  assert.equal(extra.chips.length, 0);
  assert.equal(st.craft.oldCloth, 1);
  // 非生活区不给旧布
  for (const locId of ['residential', 'school', 'apartment', 'mall', 'restaurant', 'gang']) {
    assert.ok(E.OLD_CLOTH_LOCS.includes(locId));
  }
  assert.ok(!E.OLD_CLOTH_LOCS.includes('construction'));
  extra = E.grantPointExtras({ sitePointId: 'const-x', pointKind: 'resource', locId: 'construction', title: '工地' }, 1, { result: { kind: 'good' } });
  assert.ok(!extra.chips.some(c => c.text.includes('旧布')));
  assert.equal(st.craft.oldCloth, 1);
  // applyEffects 容器与上限
  E.applyEffects({ oldCloth: 200 });
  assert.equal(st.craft.oldCloth, 99);
  E.applyEffects({ oldCloth: -4 });
  assert.equal(st.craft.oldCloth, 95);
  assert.equal(st.oldCloth, undefined, '不写入顶层 state');
});

/* ============================================================
   意图公示、减伤公式与首领技能
   ============================================================ */
test('意图与技能：普通敌人近战可格挡 / 枪击不可；首领按权重抽技能并先公示', (t) => {
  const slash = E.basicAttackIntent(E.ENEMIES.mutant3);
  assert.equal(slash.type, 'melee');
  assert.equal(slash.canBlock, true);
  assert.equal(slash.canCounter, true);
  assert.equal(E.intentTypeLabel(slash, E.ENEMIES.mutant3), '近战劈砍');
  const gun = E.basicAttackIntent(E.ENEMIES.raider3);
  assert.equal(gun.type, 'ranged');
  assert.equal(gun.canBlock, false);
  assert.equal(gun.canCounter, false);
  assert.equal(E.intentTypeLabel(gun, E.ENEMIES.raider3), '远程枪击');
  // 首领权重：奇美拉 60 / 40
  fixRandom(t, 0.0);
  assert.equal(E.rollBossSkill(E.ENEMIES.chimera4).id, 'claw');
  fixRandom(t, 0.59);
  assert.equal(E.rollBossSkill(E.ENEMIES.chimera4).id, 'claw');
  fixRandom(t, 0.61);
  assert.equal(E.rollBossSkill(E.ENEMIES.chimera4).id, 'acidBreath');
  // 变异奇美拉 35 / 25 / 15 / 25
  const c5 = E.ENEMIES.chimera5;
  for (const [r, id] of [[0.0, 'boneClaw'], [0.34, 'boneClaw'], [0.36, 'strongAcid'], [0.59, 'strongAcid'], [0.61, 'glandBurst'], [0.74, 'glandBurst'], [0.76, 'frenzyClaw'], [0.99, 'frenzyClaw']]) {
    fixRandom(t, r);
    assert.equal(E.rollBossSkill(c5).id, id, `random=${r} 应抽到 ${id}`);
  }
  for (const def of [E.ENEMIES.chimera4, c5]) {
    assert.equal(def.skills.reduce((n, s) => n + s.weight, 0), 100);
  }
  // 公示：startCombat 后 combatView.intent 即本回合意图
  const { st } = memoryEngine('scav');
  outdoor(st);
  fixRandom(t, 0.7);
  E.startCombat(4, 'chimera4');
  const v = E.combatView(st);
  assert.equal(v.intent.id, 'acidBreath');
  assert.equal(v.intent.name, '酸液吐息');
  assert.equal(v.intent.damageText, '27');
  assert.equal(v.intent.typeLabel, '远程');
  assert.equal(v.intent.canBlock, false);
  assert.equal(v.intent.armorRule, 'half');
  assert.equal(v.intent.previewTotal, 25, '27 − floor(5/2)=2 → 25');
  assert.equal(v.playerFirst, true, '玩家先手 6 = 奇美拉 6 → 相同玩家先');
});

test('减伤公式：普通 / 酸液减半 / 无视护甲 / 双爪多段 / 防弹衣远程 −2 / 最低 1', () => {
  const normal = E.incomingDamagePerHit({ type: 'melee', damage: 36, hits: 1, armorRule: 'normal' }, 15, 0);
  assert.deepEqual(normal, { per: 21, total: 21, hits: 1, reduce: 0 });
  const acid = E.incomingDamagePerHit({ type: 'ranged', damage: 32, hits: 1, armorRule: 'half' }, 15, 0);
  assert.deepEqual(acid, { per: 25, total: 25, hits: 1, reduce: 0 });
  const acidVest = E.incomingDamagePerHit({ type: 'ranged', damage: 32, hits: 1, armorRule: 'half' }, 13, 2);
  assert.equal(acidVest.per, 24, '32 − floor(13/2)=6 − 2 = 24');
  const gland = E.incomingDamagePerHit({ type: 'ranged', damage: 26, hits: 1, armorRule: 'ignore' }, 15, 0);
  assert.equal(gland.per, 26, '无视护甲');
  const glandVest = E.incomingDamagePerHit({ type: 'ranged', damage: 26, hits: 1, armorRule: 'ignore' }, 13, 2);
  assert.equal(glandVest.per, 24, '无视护甲但不忽略防弹衣 −2');
  const doubleClaw = E.incomingDamagePerHit({ type: 'melee', damage: 19, hits: 2, armorRule: 'normal' }, 15, 0);
  assert.deepEqual(doubleClaw, { per: 4, total: 8, hits: 2, reduce: 0 });
  const clawVest = E.incomingDamagePerHit({ type: 'melee', damage: 19, hits: 2, armorRule: 'normal' }, 13, 2);
  assert.equal(clawVest.per, 6, '近战不吃防弹衣 −2');
  assert.equal(clawVest.total, 12);
  // 最低 1
  assert.equal(E.incomingDamagePerHit({ type: 'melee', damage: 4, armorRule: 'normal' }, 99, 0).per, 1);
  assert.equal(E.incomingDamagePerHit({ type: 'ranged', damage: 3, armorRule: 'half' }, 99, 2).per, 1);
});

test('首领实战：合金甲 / 防弹衣下的受击与意图一致；狂乱双爪整体一次格挡并可反击一次', (t) => {
  const { st } = memoryEngine('scav');
  // 合金甲：总护甲 13，无远程减伤
  outdoor(st, 'rustyPipe', 'alloy');
  fixRandom(t, 0.34);
  E.startCombat(5, 'chimera5');
  assert.equal(st.combat.intent.id, 'boneClaw');
  assert.equal(st.hp, 82, '裂骨爪击 36 − 13 = 23（敌方先手 7 > 4）');
  assert.equal(E.combatView(st).intent.previewTotal, 23);
  st.combat = null; st.hp = 105;
  fixRandom(t, 0.4);
  E.startCombat(5, 'chimera5');
  assert.equal(st.combat.intent.id, 'strongAcid');
  assert.equal(st.hp, 79, '强酸 32 − floor(13/2)=6 → 26');
  st.combat = null; st.hp = 105;
  fixRandom(t, 0.61);
  E.startCombat(5, 'chimera5');
  assert.equal(st.combat.intent.id, 'glandBurst');
  assert.equal(st.hp, 79, '腐蚀腺爆 26 无视护甲 → 26');
  st.combat = null; st.hp = 105;
  fixRandom(t, 0.99);
  E.startCombat(5, 'chimera5');
  assert.equal(st.combat.intent.id, 'frenzyClaw');
  assert.equal(st.hp, 93, '狂乱双爪每段 19 − 13 = 6，两段合计 12');

  // 军用防弹衣：总护甲 11，远程 −2
  st.armors = ['flakVest']; st.pack.armorId = 'flakVest';
  assert.equal(E.playerStats(st).armorTotal, 11);
  st.combat = null; st.hp = 105;
  fixRandom(t, 0.4);
  E.startCombat(5, 'chimera5');
  assert.equal(st.hp, 80, '强酸 32 − floor(11/2)=5 − 2 = 25');
  st.combat = null; st.hp = 105;
  fixRandom(t, 0.61);
  E.startCombat(5, 'chimera5');
  assert.equal(st.hp, 81, '腺爆 26 − 2 = 24');
  st.combat = null; st.hp = 105;
  fixRandom(t, 0.34);
  E.startCombat(5, 'chimera5');
  assert.equal(st.hp, 80, '裂骨爪击 36 − 总护甲 11 = 25（近战不吃防弹衣 −2）');
  assert.equal(E.incomingDamagePerHit(E.ENEMIES.chimera5.skills[0], 11, 2).per, 25);
  // 狂乱双爪：一次闪避 / 一次格挡判定，格挡成功两段均 0 并反击一次（9 点）
  st.pack.armorId = 'alloy'; st.armors = ['alloy'];
  st.combat = null; st.hp = 105;
  fixRandom(t, [0.99, 0.99, 0.01, 0.01, 0.99, 0.99]);
  E.startCombat(5, 'chimera5');
  assert.equal(st.combat.intent.id, 'frenzyClaw');
  assert.equal(st.hp, 105, '格挡成功两段均为 0');
  assert.equal(st.combat.enemyHp, 121, '反击一次：生锈铁管 4 + 力量 5 = 9');
  assert.ok(st.combat.log.some(x => x.includes('挡下')));
  assert.ok(st.combat.log.some(x => x.includes('反击命中')));
});

test('玩家防守链：闪避 → 格挡 → 反击；反击击杀即结束；概率与属性一致', (t) => {
  const { st } = memoryEngine('scav');
  outdoor(st);
  fixRandom(t, 0.99);
  E.startCombat(4, 'mutant4'); // 变种人猎手：HP 62 攻 31 先手 4（玩家先手 6）
  assert.equal(st.combat.round, 1);
  assert.equal(st.combat.roundFirst, 'player');

  // 回合 1：玩家命中 9（62→53）；敌方闪避（0.01 < 17%）→ 无伤；进入第 2 回合
  fixRandom(t, [0.99, 0.99, 0.01]);
  let r = E.combatAttack(false);
  assert.equal(r.hit, true);
  assert.equal(st.combat.enemyHp, 53);
  assert.equal(st.hp, 105, '闪避成功不受伤');
  assert.equal(st.combat.round, 2);
  assert.ok(st.combat.log.some(x => x.includes('闪开了')));

  // 回合 2：玩家命中（53→44）；敌方未闪避，格挡成功（0.01 < 15%），反击命中 9（44→35）
  fixRandom(t, [0.99, 0.99, 0.99, 0.01, 0.01, 0.99, 0.99]);
  r = E.combatAttack(false);
  assert.equal(st.combat.enemyHp, 35);
  assert.equal(st.hp, 105, '格挡成功本次伤害 0');
  assert.equal(st.combat.round, 3);
  assert.ok(st.combat.log.some(x => x.includes('被你挡下')));
  assert.ok(st.combat.log.some(x => x.includes('反击命中')));

  // 回合 3：敌方剩 14 → 玩家命中 9（剩 5）→ 格挡 + 反击 9 击杀 → 立即胜利
  st.combat.enemyHp = 14;
  fixRandom(t, [0.99, 0.99, 0.99, 0.01, 0.01, 0.99, 0.99]);
  r = E.combatAttack(false);
  assert.equal(st.combat.stage, 'victory');
  assert.equal(st.combat.enemyHp, 0);
  assert.equal(st.hp, 105);
});

test('玩家攻击：暴击 / 爆头 ×1.5 向下取整；链锯饱食 −1；多段武器一次命中判定与耗弹', (t) => {
  const { st } = memoryEngine('scav');
  outdoor(st);
  fixRandom(t, 0.99);
  E.startCombat(3, 'mutant3'); // 56 HP，玩家先手
  // 暴击：命中 0.99，暴击 0.01 < 15% → 9 × 1.5 = 13
  fixRandom(t, [0.99, 0.01]);
  let r = E.combatAttack(false);
  assert.equal(r.crit, true);
  assert.equal(r.dmg, 13);
  assert.equal(st.combat.enemyHp, 43);
  assert.equal(st.hp, 83, '变种人 27 − 总护甲 5 = 22');
  assert.equal(st.combat.round, 2);
  assert.ok(st.combat.log.some(x => x.includes('暴击')));

  // 链锯剑：固定 10 + 力量 5 = 15，每次攻击饱食 −1
  st.combat = null; st.hp = 105; st.satiety = 60;
  outdoor(st, 'chainsaw');
  fixRandom(t, 0.99);
  E.startCombat(3, 'mutant3');
  r = E.combatAttack(false);
  assert.equal(r.dmg, 15);
  assert.equal(st.satiety, 59, '链锯每次攻击饱食 −1');
  assert.equal(st.combat.enemyHp, 41);
  st.combat = null;

  // 自动步枪：两段合计 12，+ 感知 5 = 17；每击 2 发；命中只判定一次
  st.hp = 105; st.ammo = 10;
  outdoor(st, 'autoRifle');
  fixRandom(t, 0.99);
  E.startCombat(3, 'mutant3');
  r = E.combatAttack(false);
  assert.equal(r.dmg, 17);
  assert.equal(st.ammo, 8, '每击 2 发');
  assert.equal(st.combat.enemyHp, 39);
  // 未命中：仍耗 2 发
  st.combat = null; st.ammo = 10;
  fixRandom(t, 0.01);
  E.startCombat(3, 'mutant3');
  r = E.combatAttack(false);
  assert.equal(r.hit, false);
  assert.equal(st.ammo, 8);
  assert.equal(st.combat.enemyHp, 56);
});

/* ============================================================
   存档兼容 / 边界 / UI 冒烟
   ============================================================ */
test('存档：normalizeSavedCombat 补齐意图与回合字段；夜袭不读取四维与护甲', () => {
  const cb = E.normalizeSavedCombat({ enemyId: 'rat1', danger: 1, enemyHp: 5, maxHp: 8, stage: 'fight', round: 2, log: [], loot: [] }, true);
  assert.ok(cb);
  assert.equal(cb.intent.id, 'basic');
  assert.equal(cb.intent.damage, 4);
  assert.equal(cb.roundFirst, 'player');
  assert.equal(E.normalizeSavedCombat({ enemyId: 'nope', enemyHp: 5 }, true), null);
  assert.equal(E.normalizeSavedCombat({ enemyId: 'rat1', enemyHp: 5 }, false), null, '非 result 阶段清空');
  const boss = E.normalizeSavedCombat({ enemyId: 'chimera5', enemyHp: 50, intent: { id: 'boneClaw' }, stage: 'fight' }, true);
  assert.equal(boss.intent.id, 'boneClaw');
  assert.equal(boss.intent.damage, 36);
  const dead = E.normalizeSavedCombat({ enemyId: 'rat1', enemyHp: 0, stage: 'fight' }, true);
  assert.equal(dead, null, 'fight 且敌方 HP ≤ 0 清空');

  // 夜袭防御不读取四维与护甲
  const { st } = memoryEngine('scav');
  const d0 = E.raidPreview(st).defense;
  st.attrs = { con: 10, str: 10, agi: 10, per: 10 };
  st.armors = ['alloy', 'flakVest'];
  st.pack = { weaponId: 'sniper', armorId: 'alloy', food: 0, water: 0, med: 0, bandage: 0 };
  assert.equal(E.raidPreview(st).defense, d0, '营地防御不受四维 / 护甲影响');
});

test('UI 冒烟：战斗弹窗展示意图 / 命中 / 概率面板；属性弹窗展示四维与剩余点数', (t) => {
  const game = new Game({
    ctx: mockCtx(), screenWidth: 375, screenHeight: 812,
    safeArea: { top: 44, bottom: 812 }, renderDpr: 3
  });
  game.enterPlay('scavenger');
  const st = game.engineState;
  st.attrPoints = 2;
  game.render();
  assert.ok(game.uiState.buttons.some(b => b.act === 'attrMenu'));
  const attrBtn = game.uiState.buttons.find(b => b.act === 'attrMenu');
  const r = game.adapt;
  game.handleTap(r.ox + (attrBtn.x + attrBtn.w / 2) * r.k, game.safeArea.top + (attrBtn.y + attrBtn.h / 2) * r.k);
  assert.equal(game.uiState.modal, 'attr');
  assert.ok(game.uiState.buttons.some(b => b.act === 'allocAttr' && b.key === 'con'));
  let texts = game.ctx.calls.texts.map(x => x.t).join('\n');
  assert.match(texts, /剩余属性点 2/);
  assert.match(texts, /体质/);
  // 关闭属性弹窗，进入战斗（0.7 → 奇美拉酸液吐息；0.99 → 不闪不挡）
  game.uiState.modal = null;
  outdoor(st, 'rustyPipe', 'cloth');
  fixRandom(t, [0.7, 0.99]);
  E.startCombat(4, 'chimera4');
  game.render();
  texts = game.ctx.calls.texts.map(x => x.t).join('\n');
  assert.match(texts, /本回合意图：酸液吐息 27（远程）/);
  assert.match(texts, /预计受击 24/);
  assert.match(texts, /命中率 80%/);
  assert.match(texts, /闪避 17%/);
  assert.ok(game.uiState.buttons.some(b => b.act === 'combatAttack' && !b.disabled));
});