// V2.2 随机遭遇战斗 / 工作台武器合成 / 出发准备与行囊 守护测试（V2.5/V2.6 数值与意图回合制适配）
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

function makeGame(originKey = 'scavenger') {
  const game = new Game({
    ctx: mockCtx(), screenWidth: 375, screenHeight: 812,
    safeArea: { top: 44, bottom: 812 }, renderDpr: 3
  });
  game.enterPlay(originKey);
  return game;
}

/** 固定随机数：传数值或按序队列，测试结束自动还原 */
function fixRandom(t, valueOrSeq) {
  const orig = Math.random;
  const seq = Array.isArray(valueOrSeq) ? valueOrSeq.slice() : null;
  let fixed = Array.isArray(valueOrSeq) ? null : valueOrSeq;
  Math.random = () => seq ? (seq.length ? seq.shift() : 0.99) : fixed;
  t.after(() => { Math.random = orig; });
}

function tapAct(game, act, pred = () => true) {
  let btn = game.uiState.buttons.find(b => b.act === act && !b.disabled && pred(b));
  assert.ok(btn, `按钮 ${act} 不存在或禁用：${game.uiState.buttons.map(b => b.act).join(',')}`);
  const r = game.adapt, cr = game.uiState.contentRect, mr = game.uiState.modalRect;
  if (btn.layer === 'content' && cr) {
    const delta = btn.y + btn.h / 2 - (cr.y + cr.h / 2);
    if (Math.abs(delta) > 4) {
      game.handleDrag(-delta * r.k);
      btn = game.uiState.buttons.find(b => b.act === act && !b.disabled && pred(b));
    }
  } else if (btn.layer === 'modal' && mr && (btn.y < mr.y || btn.y + btn.h > mr.y + mr.h)) {
    const delta = (btn.y + btn.h / 2) - (mr.y + mr.h / 2);
    game.handleDrag(-delta * r.k);
    btn = game.uiState.buttons.find(b => b.act === act && !b.disabled && pred(b));
  }
  const hit = game.handleTap(r.ox + (btn.x + btn.w / 2) * r.k, game.safeArea.top + (btn.y + btn.h / 2) * r.k);
  assert.ok(hit, `点击 ${act} 未命中`);
  return hit;
}

/* ============================================================
   数据与公式
   ============================================================ */
test('数据：9 把固定伤害武器、5 张图纸、7 种可制作、31 个等级敌人与概率公式', () => {
  memoryEngine();
  assert.equal(E.WEAPON_ORDER.length, 8);
  assert.equal(Object.keys(E.WEAPONS).length, 9);
  assert.equal(E.WEAPONS.fists.kind, 'melee');
  assert.equal(E.WEAPONS.fists.dmg, 3);
  assert.equal(E.WEAPONS.rustyPipe.starter, true);
  assert.equal(E.WEAPONS.rustyPipe.dmg, 4);
  assert.equal(E.WEAPONS.ironClub.dmg, 5);
  assert.equal(E.WEAPONS.crudePistol.dmg, 7);
  assert.equal(E.WEAPONS.shotgun.dmg, 10);
  assert.equal(E.WEAPONS.autoRifle.dmg, 12);
  assert.deepEqual(E.WEAPONS.autoRifle.parts, [6, 6]);
  assert.equal(E.WEAPONS.sniper.dmg, 16);
  assert.equal(E.WEAPONS.machineGun.dmg, 12);
  assert.deepEqual(E.WEAPONS.machineGun.parts, [4, 4, 4]);
  assert.equal(E.WEAPONS.chainsaw.dmg, 10);
  assert.equal(E.WEAPONS.chainsaw.satietyCost, 1);
  assert.deepEqual(E.CRAFTABLE, ['ironClub', 'crudePistol', 'shotgun', 'autoRifle', 'sniper', 'machineGun', 'chainsaw']);
  assert.deepEqual(E.CRAFT_RECIPE, { weaponParts: 1, scrap: 3, pipe: 1, wood: 1 });
  assert.deepEqual(E.BLUEPRINT_ORDER, ['shotgun', 'autoRifle', 'chainsaw', 'sniper', 'machineGun']);
  assert.deepEqual(E.MATERIAL_CAPS, { weaponParts: 30, pipe: 99, wood: 99, oldCloth: 99, bandage: 9 });
  assert.equal(Object.keys(E.MATERIAL_POOLS).length, 23);
  const bpPoints = { shotgun: 'gun-backstore', autoRifle: 'gang-tower', chainsaw: 'gang-garage', sniper: 'ruin-roof', machineGun: 'mil-garage' };
  for (const [id, pointId] of Object.entries(bpPoints)) {
    const loc = E.locationById(E.BLUEPRINTS[id].locId);
    assert.ok(E.sitePointsOf(loc).some(p => p.id === pointId), `${id} 图纸点 ${pointId} 应真实存在`);
    assert.equal(E.BLUEPRINTS[id].pointId, pointId);
  }
  // 31 个具名敌人：Lv1–Lv5 地表 23（五类 × 五级 + 首周犬类 / 拾荒者补充）+ Lv6–Lv10 深层 8（V2.10）
  const enemies = E.ENEMIES;
  assert.equal(Object.keys(enemies).length, 31);
  for (const [id, def] of Object.entries(enemies)) {
    assert.equal(def.level, Number(String(id).match(/\d+$/)[0]), id + ' 等级应与 id 尾号一致');
  }
  assert.deepEqual([enemies.giantRat6.hp, enemies.giantRat6.atk], [66, 35]);
  assert.deepEqual([enemies.corridorChimera8.hp, enemies.corridorChimera8.skills.map(x => x.damage)], [134, [36, 30]]);
  // Lv9/Lv10 二轮上调（2026-12-31）：把 D18 同级池压到 45–65%、D22 同级池压到 60–75%
  assert.deepEqual([enemies.hubGunner9.hp, enemies.hubGunner9.atk], [126, 45]);
  assert.deepEqual([enemies.hubPriest9.hp, enemies.hubPriest9.atk], [130, 46]);
  assert.deepEqual([enemies.nightRat10.hp, enemies.nightRat10.atk], [118, 46]);
  assert.deepEqual([enemies.tideMother10.hp, enemies.tideMother10.atk], [134, 46]);
  assert.equal(E.LEVEL_DODGE[10], 0.36);
  assert.deepEqual([enemies.rat1.hp, enemies.rat1.atk], [8, 4]);
  assert.deepEqual([enemies.roach1.hp, enemies.roach1.atk], [6, 3]);
  assert.deepEqual([enemies.chimera4.hp, enemies.chimera4.atk], [92, 31]);
  assert.deepEqual([enemies.chimera5.hp, enemies.chimera5.atk], [130, 36]);
  assert.deepEqual(enemies.chimera4.skills.map(s => [s.id, s.damage, s.weight]), [['claw', 31, 60], ['acidBreath', 27, 40]]);
  assert.deepEqual(enemies.chimera5.skills.map(s => [s.id, s.damage, s.weight, s.hits]), [
    ['boneClaw', 36, 35, 1], ['strongAcid', 32, 25, 1], ['glandBurst', 26, 15, 1], ['frenzyClaw', 19, 25, 2]
  ]);
  for (const d of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
    assert.equal(E.encounterChance(d).toFixed(3), (0.10 + 0.03 * d).toFixed(3));
    assert.equal(E.retreatChance(d).toFixed(3), (0.65 - 0.05 * d).toFixed(3));
    const sum = Object.values(E.ENEMY_POOLS[d]).reduce((a, b) => a + b, 0);
    assert.equal(sum, 100, `危险度 ${d} 敌人权重合计 100`);
  }
});

/* ============================================================
   出发准备与行囊
   ============================================================ */
test('出发准备：推荐配置 3 件 + 护甲槽、校验上限与库存；确认后仓库扣入行囊并进入 site', () => {
  const { st } = memoryEngine();
  st.food = 3; st.water = 2; st.med = 1; st.bandage = 1; st.ap = 3;
  const rec = E.recommendedSelection(st, 'mall');
  assert.equal(rec.weaponId, 'rustyPipe');
  assert.equal(rec.armorId, '', '无护甲库时推荐无甲');
  assert.deepEqual(rec.items, { food: 1, water: 1, med: 1, bandage: 0 });
  assert.equal(E.selectionTotal(rec.items), 3);
  const info = E.departureInfo('mall', st);
  assert.equal(info.locName, '商场');
  assert.equal(info.weapons.length, 1);
  assert.equal(info.armors.length, 0);
  assert.equal(info.stats.maxHp, 105, '拾荒客 生命上限 = 100 + 体质 5');
  assert.equal(info.stock.food, 3);

  // 拥有护甲后推荐自动选护甲值最高者；护甲不占三格道具
  st.armors = ['cloth', 'scrap'];
  assert.equal(E.recommendedSelection(st, 'mall').armorId, 'scrap');
  assert.equal(E.departureInfo('mall', st).armors.length, 2);
  st.armors = ['cloth'];

  // 超过 3 件拒绝且不扣任何资源
  let r = E.confirmDeparture({ locId: 'mall', weaponId: 'rustyPipe', armorId: 'cloth', items: { food: 2, water: 2, med: 0, bandage: 0 } });
  assert.equal(r.ok, false);
  assert.match(r.reason, /最多 3 件/);
  assert.equal(st.ap, 3);
  assert.equal(st.food, 3);
  assert.equal(st.ui.stage.type, 'camp');

  // 未拥有护甲拒绝
  r = E.confirmDeparture({ locId: 'mall', weaponId: 'rustyPipe', armorId: 'alloy', items: { food: 1, water: 1, med: 0, bandage: 0 } });
  assert.equal(r.ok, false);
  assert.match(r.reason, /未拥有该护甲/);
  assert.equal(st.ap, 3);

  // 库存不足拒绝
  r = E.confirmDeparture({ locId: 'mall', weaponId: 'rustyPipe', armorId: 'cloth', items: { food: 2, water: 1, med: 0, bandage: 0 } });
  assert.equal(r.ok, true, '3 件且库存够应成功');
  // 回滚到营地后重新测试库存不足
  E.leaveSite();
  st.food = 0; st.water = 2; st.med = 1; st.bandage = 1; st.ap = 3; st.pack = null;
  r = E.confirmDeparture({ locId: 'mall', weaponId: 'rustyPipe', items: { food: 1, water: 1, med: 0, bandage: 0 } });
  assert.equal(r.ok, false);
  assert.match(r.reason, /口粮不够/);
  assert.equal(st.ap, 3);

  // 未拥有武器拒绝
  st.food = 3; st.water = 2; st.med = 1; st.bandage = 1; st.ap = 3;
  r = E.confirmDeparture({ locId: 'mall', weaponId: 'shotgun', items: { food: 1, water: 1, med: 1, bandage: 0 } });
  assert.equal(r.ok, false);
  assert.match(r.reason, /未拥有该武器/);

  // 正常出发：仓库 → 行囊，扣 AP 与天气消耗；护甲随行囊
  const ap0 = st.ap, sat0 = st.satiety, hyd0 = st.hydration;
  r = E.confirmDeparture({ locId: 'mall', weaponId: 'rustyPipe', armorId: 'cloth', items: { food: 1, water: 1, med: 0, bandage: 1 } });
  assert.equal(r.ok, true);
  assert.equal(st.ap, ap0 - 1);
  assert.equal(st.satiety, sat0 - 8);
  assert.equal(st.hydration, hyd0 - 11);
  assert.equal(st.ui.stage.type, 'site');
  assert.deepEqual(st.pack, { weaponId: 'rustyPipe', armorId: 'cloth', food: 1, water: 1, med: 0, bandage: 1 });
  assert.equal(E.avail(st, 'food'), 1, '野外只读行囊');
  assert.equal(E.avail(st, 'bandage'), 1);
  assert.equal(E.playerStats(st).armorTotal, 7, '部署后 总护甲 = 体质 5 + 布甲 2');
  assert.equal(E.playerStats(st).initiative, 6, '布甲不扣先手');

  // 野外获得的补给进入行囊
  E.applyEffects({ food: 1, bandage: 1 });
  assert.equal(st.pack.food, 2);
  assert.equal(st.food, 2, '仓库不变');

  // 回营自动归库，护甲自动卸下（仍保留在护甲库）
  E.leaveSite();
  assert.equal(st.ui.stage.type, 'camp');
  assert.equal(st.pack, null);
  assert.equal(st.food, 4);
  assert.equal(st.water, 2, '仓库剩余 1 + 行囊带回 1');
  assert.equal(st.bandage, 2);
  assert.equal(E.avail(st, 'food'), 4);
  assert.equal(E.playerStats(st).armorTotal, 5, '回营后无甲，只剩体质护甲');
  assert.deepEqual(st.armors, ['cloth']);
});

test('旧存档 / 直接出发兼容：ensurePack 把仓库补给整体并入行囊；读档归一化四维与护甲字段', () => {
  const { store, st } = memoryEngine();
  st.food = 2; st.water = 1; st.med = 1; st.bandage = 1;
  E.doExplore('mall');
  assert.equal(st.ui.stage.type, 'site');
  assert.equal(st.pack, null);
  const pack = E.ensurePack(st);
  assert.ok(pack && pack.weaponId === 'rustyPipe');
  assert.equal(pack.armorId, '');
  assert.equal(pack.food, 2);
  assert.equal(st.food, 0, '仓库补给已并入行囊，不复制');
  E.applyEffects({ water: 1 });
  assert.equal(st.pack.water, 2);
  assert.equal(st.water, 0);

  // 停在外出阶段但缺行囊的旧档（V2.2 字段全缺）：读档后整体并入行囊，四维按出身默认补齐
  const old = {
    version: 1, origin: 'scav', day: 2, phase: 'day', ap: 2, weather: 'dry',
    hp: 80, maxHp: 100, satiety: 50, hydration: 50,
    food: 2, water: 1, med: 1, ammo: 4, scrap: 3, parts: 1, caps: 12,
    wall: 0, modules: { bench: false, collector: false, tower: false }, prepBonus: 0,
    visited: {}, stats: { explored: 1, events: 0, searches: 0, campWork: 0, raids: 0, raidsWon: 0, watches: 0 },
    over: false, flags: { lastRandom: '', lastMapLoc: 'mall' }, log: [],
    ui: { stage: { type: 'site', locId: 'mall', firstFree: false } }
  };
  store.set(E.SAVE_KEY, JSON.stringify(old));
  const loaded = E.resumeRun();
  assert.ok(loaded.pack, '旧档野外阶段补出行囊');
  assert.equal(loaded.pack.food, 2);
  assert.equal(loaded.pack.armorId, '');
  assert.deepEqual(loaded.weapons, ['rustyPipe']);
  assert.deepEqual(loaded.craft, { weaponParts: 0, pipe: 0, wood: 0, oldCloth: 0 });
  assert.equal(loaded.bandage, 0);
  assert.deepEqual(loaded.merchant, { day: 0, bought: {} });
  assert.equal(loaded.combat, null);
  assert.deepEqual(loaded.attrs, { con: 5, str: 5, agi: 6, per: 5 }, '旧档四维按出身默认迁移');
  assert.equal(loaded.attrPoints, 0);
  assert.deepEqual(loaded.armors, []);
  assert.equal(loaded.maxHp, 105, '旧档生命上限按 出身基础 100 + 体质 5 重算');
  assert.equal(loaded.hp, 80, '当前生命保留');

  // 回到营地保存时行囊归库
  loaded.ui.stage = { type: 'camp' };
  E.saveGame();
  const again = E.resumeRun();
  assert.equal(again.pack, null);
  assert.equal(again.food, 2);
});

/* ============================================================
   工作台合成与点位附加奖励
   ============================================================ */
test('合成（V2.10 软限制）：无工作台简易合成 / 无图纸试制 / 两者叠加；每种限一把', () => {
  const { st } = memoryEngine();
  st.modules.bench = false;
  st.scrap = 30;
  st.craft = { weaponParts: 5, pipe: 3, wood: 8, oldCloth: 0 };

  // 无工作台：简易合成 = 原配方废铁 +3、木头 +1
  const soft = E.craftStatus(st, 'ironClub');
  assert.equal(soft.ok, true);
  assert.equal(soft.simple, true);
  assert.equal(soft.trial, false);
  assert.deepEqual([soft.cost.scrap, soft.cost.wood], [6, 2], '无工作台：废铁 3+3、木头 1+1');
  assert.equal(E.craftWeapon('ironClub').ok, true);
  assert.ok(st.weapons.includes('ironClub'));
  assert.deepEqual(st.craft, { weaponParts: 4, pipe: 2, wood: 6, oldCloth: 0 });
  assert.equal(st.scrap, 24);
  const again = E.craftStatus(st, 'ironClub');
  assert.equal(again.owned, true);
  assert.equal(again.reason, '已拥有');

  // 工作台 + 无图纸：试制 = 原配方废铁 +2、木头 +1，产物相同但不解锁图纸
  st.modules.bench = true;
  st.scrap = 20;
  st.craft = { weaponParts: 2, pipe: 2, wood: 3, oldCloth: 0 };
  const trial = E.craftStatus(st, 'shotgun');
  assert.equal(trial.ok, true);
  assert.equal(trial.trial, true);
  assert.equal(trial.simple, false);
  assert.deepEqual([trial.cost.scrap, trial.cost.wood], [5, 2], '试制：废铁 3+2、木头 1+1');
  assert.equal(E.hasBlueprint('shotgun'), false);
  assert.equal(E.craftWeapon('shotgun').ok, true);
  assert.equal(E.hasBlueprint('shotgun'), false, '试制不获得图纸');
  assert.equal(st.scrap, 15);
  assert.equal(st.craft.wood, 1);

  // 无工作台 + 无图纸叠加：废铁 3+3+2=8、木头 1+1+1=3
  st.modules.bench = false;
  st.scrap = 20;
  st.craft = { weaponParts: 2, pipe: 2, wood: 5, oldCloth: 0 };
  const both = E.craftStatus(st, 'autoRifle');
  assert.equal(both.ok, true);
  assert.deepEqual([both.cost.scrap, both.cost.wood], [8, 3], '无工作台 + 无图纸：废铁 3+3+2、木头 1+1+1');
  assert.equal(both.simple, true);
  assert.equal(both.trial, true);

  // 材料不足
  st.scrap = 0;
  const lack = E.craftStatus(st, 'crudePistol');
  assert.equal(lack.missing, true);
  assert.match(lack.reason, /材料不足/);
  assert.equal(E.craftWeapon('crudePistol').ok, false);
});

test('点位附加：固定图纸点首次必得图纸（跨局保存）、重复转武器零件；深入翻找成功材料池 +1', (t) => {
  const { st, store } = memoryEngine();
  st.modules.bench = true;
  fixRandom(t, 0);
  const ev = { sitePointId: 'gun-backstore', pointKind: 'resource', locId: 'gunshop', title: '后门仓库' };
  assert.equal(E.hasBlueprint('shotgun'), false);
  let extra = E.grantPointExtras(ev, 0, { result: { kind: 'info' } });
  assert.ok(extra.chips.some(c => c.text.includes('图纸：废料霰弹枪')));
  assert.equal(E.hasBlueprint('shotgun'), true);
  assert.ok(store.has(E.BLUEPRINT_KEY), '图纸写入跨局存储');
  assert.equal(E.blueprintCount(), 1);
  const stt = E.craftStatus(st, 'shotgun');
  assert.equal(stt.missing, true, '图纸已解锁但缺材料仍不可制作');
  assert.match(stt.reason, /材料不足/);

  // 重复完成转武器零件 +1
  extra = E.grantPointExtras(ev, 0, { result: { kind: 'info' } });
  assert.ok(extra.chips.some(c => c.text.includes('武器零件 +1')));
  assert.equal(st.craft.weaponParts, 1);

  // 深入翻找成功：construction 材料池 ['pipe','wood']，random=0 取 pipe
  const ev2 = { sitePointId: 'const-x', pointKind: 'resource', locId: 'construction', title: '工地' };
  extra = E.grantPointExtras(ev2, 1, { result: { kind: 'good' } });
  assert.ok(extra.chips.some(c => c.text.includes('铁管 +1')));
  assert.equal(st.craft.pipe, 1);
  // 稳妥搜刮（optionIndex=0）或失败不触发材料池
  extra = E.grantPointExtras(ev2, 0, { result: { kind: 'good' } });
  assert.equal(extra.chips.length, 0);
  extra = E.grantPointExtras(ev2, 1, { result: { kind: 'bad' } });
  assert.equal(extra.chips.length, 0);
  assert.equal(st.craft.pipe, 1);
});

/* ============================================================
   随机遭遇与二级战斗
   ============================================================ */
test('遭遇概率：按地点危险度掷骰；黑市点与离开选项不触发', (t) => {
  const { st } = memoryEngine();
  fixRandom(t, 0);
  st.combat = null;
  st.ui.stage = { type: 'site', locId: 'gang', firstFree: false };
  // 危险度 4 帮派营地：概率 0.22，random=0 必中；遭遇池为 Lv4 五只
  assert.equal(E.rollEncounter({ sitePointId: 'gang-tower', locId: 'gang' }), true);
  assert.ok(st.combat && Object.keys(E.ENEMY_POOLS[4]).includes(st.combat.enemyId));
  st.combat = null;
  // 黑市不掷骰
  assert.equal(E.rollEncounter({ sitePointId: 'b4-blackmarket', locId: 'gang' }), false);
  assert.equal(st.combat, null);
  // random=0.99 不中
  Math.random = () => 0.99;
  assert.equal(E.rollEncounter({ sitePointId: 'gang-tower', locId: 'gang' }), false);
  // 危险度 1（公园）：概率 0.13，random=0.2 不中；0.1 命中
  Math.random = () => 0.2;
  assert.equal(E.rollEncounter({ sitePointId: 'park-ticket', locId: 'park' }), false);
  Math.random = () => 0.1;
  assert.equal(E.rollEncounter({ sitePointId: 'park-ticket', locId: 'park' }), true);
});

test('战斗：意图公示 / 先手 / 闪避格挡反击 / 空手 / 火器耗弹与不足拒绝', (t) => {
  const { st } = memoryEngine();
  st.ui.stage = { type: 'site', locId: 'park', firstFree: false };
  st.pack = { weaponId: 'rustyPipe', armorId: '', food: 0, water: 0, med: 1, bandage: 0 };
  st.ap = 2;

  // 0.99：玩家必中不暴击；敌方不闪不挡必命中（伤害 = max(1, 攻击 − 总护甲)）
  fixRandom(t, 0.99);
  assert.equal(E.startCombat(1, 'rat1'), true);
  let v = E.combatView(st);
  assert.equal(v.round, 1);
  assert.equal(v.enemyLevel, 1);
  assert.equal(v.enemyDodge, 0.08);
  assert.equal(v.hitChance, 0.92);
  assert.equal(v.attackDamage, 9, '生锈铁管 4 + 力量 5');
  assert.equal(v.attackCritDamage, 13, '9 × 1.5 向下取整');
  assert.equal(v.intent.name, '啃咬');
  assert.equal(v.intent.damageText, '4');
  assert.equal(v.intent.canBlock, true);
  assert.equal(v.intent.previewTotal, 1, '4 − 总护甲 5 → 最低 1');
  assert.equal(v.playerFirst, false, '变异老鼠先手 7 > 玩家 6');
  // 敌方先手已在开场行动一次
  assert.equal(st.hp, 104, '105 − 1');
  assert.equal(v.canAttack && v.canFist && v.canRetreat, true);
  assert.match(v.attackLabel, /挥击/);
  const r = E.combatAttack(false);
  assert.equal(r.ok, true);
  assert.equal(r.hit, true);
  assert.equal(r.crit, false);
  assert.equal(r.dmg, 9);
  assert.equal(st.combat.stage, 'victory', '老鼠 HP 8 被 9 点伤害击倒');
  E.closeCombat();

  // 玩家先手 + 回合推进：变种人（先手 3）三回合测试
  st.hp = 105; st.combat = null;
  assert.equal(E.startCombat(3, 'mutant3'), true);
  v = E.combatView(st);
  assert.equal(v.playerFirst, true, '玩家先手 6 > 变种人 3');
  assert.equal(v.intent.typeLabel, '近战劈砍');
  assert.equal(v.intent.previewTotal, 22, '27 − 总护甲 5');
  assert.equal(st.hp, 105, '玩家先手时敌方开场不行动');
  E.combatAttack(false);
  // 玩家 9 点 → 变种人 56 → 47；敌方按意图命中 22 → 83；进入第 2 回合
  assert.equal(st.combat.enemyHp, 47);
  assert.equal(st.hp, 83);
  assert.equal(st.combat.round, 2);
  v = E.combatView(st);
  assert.equal(v.intent.previewTotal, 22);
  // 空手挥击：固定 3 + 力量 5 = 8
  E.combatAttack(true);
  assert.equal(st.combat.enemyHp, 39);
  assert.equal(st.hp, 61);
  assert.equal(st.combat.round, 3);
  st.combat = null;

  // 火器：9mm 不足拒绝；足够则每击消耗 1 发；未命中仍耗弹
  st.weapons.push('crudePistol');
  st.pack.weaponId = 'crudePistol';
  st.hp = 105; st.ammo = 0;
  assert.equal(E.startCombat(2, 'rat2'), true);
  v = E.combatView(st);
  assert.equal(v.canAttack, false);
  assert.match(v.attackReason, /9mm 不足/);
  assert.equal(E.combatAttack(false).ok, false);
  st.ammo = 2;
  v = E.combatView(st);
  assert.equal(v.canAttack, true);
  assert.match(v.attackLabel, /开火/);
  assert.equal(v.attackDamage, 12, '土制短铳 7 + 感知 5');
  E.combatAttack(false);
  assert.equal(st.ammo, 1, '每击消耗 1 发 9mm');
  // 未命中仍耗弹（0.01：命中判定 0.01 < 闪避 0.12 → 未命中）
  st.combat = null; st.ammo = 5;
  fixRandom(t, 0.01);
  E.startCombat(2, 'rat2');
  const ammo0 = st.ammo;
  const rm = E.combatAttack(false);
  assert.equal(rm.hit, false);
  assert.equal(st.ammo, ammo0 - 1, '火器未命中仍耗弹 1 发');
});

test('战斗：治疗 / 撤退消耗本轮主动作，敌方随后按意图行动（绷带 15 / 医生 20，急救包 30 / 医生 45）', (t) => {
  const { st } = memoryEngine('medic');
  fixRandom(t, 0.99);
  st.ui.stage = { type: 'site', locId: 'mall', firstFree: false };
  st.pack = { weaponId: 'rustyPipe', armorId: '', food: 0, water: 0, med: 1, bandage: 1 };
  st.combat = null;
  assert.equal(E.bandageHealAmount(st), 20, '医生绷带 +5');
  // 医生：HP 95 + 体质 5 = 100；敏捷 5 → 先手 5；鼠 7 先手 → 敌方先行动
  assert.equal(E.startCombat(2, 'rat2'), true);
  assert.equal(st.combat.round, 1);
  assert.equal(st.hp, 98, '巨齿鼠 7 − 总护甲 5 = 2');
  st.hp = 30;
  let v = E.combatView(st);
  assert.equal(v.medHeal, 45);
  assert.equal(v.bandageHeal, 20);
  assert.equal(v.canMed, true);
  assert.equal(v.canBandage, true);
  const r1 = E.combatHeal('med');
  assert.equal(r1.ok, true);
  // 30 + 45 = 75；本轮敌方已在回合开始行动过，直接进入下一回合（敌方先手再打 2）→ 73
  assert.equal(st.hp, 73);
  assert.equal(st.combat.round, 2);
  assert.equal(st.pack.med, 0);
  v = E.combatView(st);
  assert.equal(v.canMed, false);
  assert.match(v.medReason, /没有急救包/);
  E.combatHeal('bandage');
  // 73 + 20 = 93 → 下一回合敌方先手命中 2 → 91
  assert.equal(st.hp, 91);
  assert.equal(st.combat.round, 3);
  assert.equal(st.pack.bandage, 0);
  v = E.combatView(st);
  assert.equal(v.canBandage, false);
  assert.match(v.bandageReason, /没有绷带/);
});

test('战斗：胜利掉落 + 概率武器零件 / 随机未解锁图纸；撤退成功与失败；死亡结束', (t) => {
  const { st } = memoryEngine();
  fixRandom(t, 0.99);
  st.ui.stage = { type: 'site', locId: 'ruins', firstFree: false };
  st.pack = { weaponId: 'rustyPipe', armorId: '', food: 0, water: 0, med: 0, bandage: 0 };
  st.combat = null;

  // 胜利：变异奇美拉 → 武器零件 1 + 废铁 2；[命中 0.99, 不暴击 0.99, 图纸 0.2<0.35, 索引 0 → shotgun]
  E.startCombat(5, 'chimera5');
  st.combat.enemyHp = 1;
  const w0 = st.craft.weaponParts, scrap0 = st.scrap;
  fixRandom(t, [0.99, 0.99, 0.2, 0]);
  const rv = E.combatAttack(false);
  assert.equal(rv.victory, true);
  assert.equal(st.combat.stage, 'victory');
  assert.equal(st.craft.weaponParts, w0 + 1);
  assert.equal(st.scrap, scrap0 + 2);
  assert.equal(E.hasBlueprint('shotgun'), true, '奇美拉类 35% 掉随机未解锁图纸');
  assert.ok(st.combat.loot.some(x => x.includes('图纸：废料霰弹枪')));
  assert.equal(E.closeCombat(), true);
  assert.equal(st.combat, null);

  // 掠夺者 25% 武器零件 + 8% 图纸：0.1<0.25、0.05<0.08、索引 0 → autoRifle
  st.ammo = 0;
  E.startCombat(3, 'raider3');
  st.combat.enemyHp = 1;
  fixRandom(t, [0.99, 0.99, 0.1, 0.05, 0]);
  E.combatAttack(false);
  assert.equal(st.combat.stage, 'victory');
  assert.equal(st.ammo, 2, '掠夺者掉落 9mm ×2');
  assert.equal(st.craft.weaponParts, w0 + 2);
  assert.equal(E.blueprintCount(), 2);
  E.closeCombat();

  // 撤退成功（危险度 1 成功率 0.60）
  fixRandom(t, 0.1);
  E.startCombat(1, 'rat1');
  const rs = E.combatRetreat();
  assert.equal(rs.success, true);
  assert.equal(st.combat.stage, 'retreat');
  assert.equal(E.combatAttack(false).ok, false, '撤退成功不可再攻击');
  assert.equal(E.closeCombat(), true);

  // 撤退失败：消耗本轮行动，敌方按意图行动并进入下一回合
  fixRandom(t, 0.99);
  st.hp = 105;
  E.startCombat(1, 'rat1');
  assert.equal(st.hp, 104, '敌方先手命中 1');
  const hp0 = st.hp;
  fixRandom(t, 0.99);
  const rf = E.combatRetreat();
  assert.equal(rf.success, false);
  assert.equal(st.hp, hp0 - 1, '撤退失败后下一回合敌方先手命中 1');
  assert.equal(st.combat.round, 2);
  assert.equal(st.combat.stage, 'fight');
  assert.equal(E.closeCombat(), false, '战斗中不可直接关闭');

  // 死亡：生命归零结束本局，战斗清空
  st.combat.enemyHp = 100;
  st.hp = 1;
  E.combatAttack(false);
  assert.equal(st.hp, 0);
  assert.equal(st.combat, null);
  assert.equal(st.over, true);
  assert.equal(st.outcome.kind, 'dead');
  assert.match(st.outcome.lead, /变异老鼠/);
});

/* ============================================================
   UI 交互：属性弹窗 / 出发准备弹窗 / 战斗弹窗
   ============================================================ */
test('UI：属性弹窗分配、地图前往 → 出发准备（护甲/武器/道具）→ 战斗弹窗可操作', (t) => {
  const game = makeGame('scavenger');
  const st = game.engineState;
  st.food = 3; st.water = 3; st.med = 1; st.bandage = 2;
  st.attrPoints = 1;
  st.armors = ['cloth'];
  game.render();

  // 属性弹窗：点「+1」分配 1 点体质 → 生命上限 +1、当前生命 +1
  const hpBefore = st.maxHp;
  tapAct(game, 'attrMenu');
  assert.equal(game.uiState.modal, 'attr');
  assert.ok(game.uiState.buttons.some(b => b.act === 'allocAttr' && b.key === 'con' && !b.disabled));
  tapAct(game, 'allocAttr', b => b.key === 'con');
  assert.equal(st.attrs.con, 6);
  assert.equal(st.attrPoints, 0);
  assert.equal(st.maxHp, hpBefore + 1);
  assert.ok(!game.uiState.buttons.some(b => b.act === 'allocAttr' && !b.disabled), '无点数后所有 +1 禁用');
  tapAct(game, 'closeModal');

  tapAct(game, 'map');
  const pick = game.uiState.buttons.find(b => b.act === 'mapSelect' && b.locId === 'mall');
  assert.ok(pick);
  const r = game.adapt;
  game.handleTap(r.ox + (pick.x + pick.w / 2) * r.k, game.safeArea.top + (pick.y + pick.h / 2) * r.k);
  tapAct(game, 'mapGo');
  assert.equal(game.uiState.mapConfirm, 'mall');
  tapAct(game, 'mapConfirmGo');
  assert.equal(game.uiState.modal, 'depart');
  assert.deepEqual(game.uiState.depart.items, { food: 1, water: 1, med: 1, bandage: 0 });
  assert.equal(game.uiState.depart.armorId, 'cloth', '推荐自动携带已拥有的布甲');
  assert.equal(st.ap, 3, '打开弹窗不扣资源');

  // 护甲切换：无甲 ↔ 布甲
  tapAct(game, 'departArmor', b => b.armorId === '');
  assert.equal(game.uiState.depart.armorId, '');
  tapAct(game, 'departArmor', b => b.armorId === 'cloth');
  assert.equal(game.uiState.depart.armorId, 'cloth');

  // 减急救包、加绷带
  tapAct(game, 'departItemSub', b => b.key === 'med');
  tapAct(game, 'departItemAdd', b => b.key === 'bandage');
  assert.deepEqual(game.uiState.depart.items, { food: 1, water: 1, med: 0, bandage: 1 });
  // 满 3 格时所有加号禁用，行囊保持 3 格
  assert.ok(!game.uiState.buttons.some(b => b.act === 'departItemAdd' && !b.disabled), '满 3 格后加号全部禁用');
  assert.equal(E.selectionTotal(game.uiState.depart.items), 3, '行囊最多 3 格');
  // 换武器：空手
  tapAct(game, 'departWeapon', b => b.weaponId === 'fists');
  assert.equal(game.uiState.depart.weaponId, 'fists');
  // 取消返回地图且不扣资源
  tapAct(game, 'departCancel');
  assert.equal(game.uiState.modal, 'map');
  assert.equal(st.ap, 3);
  assert.equal(st.pack, null);

  // 重新前往并确认出发
  tapAct(game, 'mapGo');
  tapAct(game, 'mapConfirmGo');
  tapAct(game, 'departConfirm');
  assert.equal(game.uiState.modal, null);
  assert.equal(st.ui.stage.type, 'site');
  assert.equal(st.ap, 2);
  assert.ok(st.pack && st.pack.weaponId === 'rustyPipe' && st.pack.armorId === 'cloth');

  // 强制遭遇进入战斗弹窗（0.99：必中不暴击、不闪不挡）
  fixRandom(t, 0.99);
  st.combat = null;
  E.startCombat(2, 'rat2');
  game.render();
  const combatActs = game.uiState.buttons.map(b => b.act);
  assert.ok(combatActs.includes('combatAttack') && combatActs.includes('combatRetreat'));
  assert.ok(!combatActs.includes('siteLeave'), '战斗弹窗展示时底层按钮不可穿透');
  const v = E.combatView(st);
  assert.equal(v.armorTotal, 8, '体质 6 + 布甲 2');
  assert.equal(v.hitChance, 0.88, '100% − Lv2 闪避 12%');
  tapAct(game, 'combatFist');
  assert.ok(st.combat && st.combat.round === 2);
  // 打死后进入战利品结算
  st.combat.enemyHp = 1;
  tapAct(game, 'combatAttack');
  assert.equal(st.combat.stage, 'victory');
  assert.ok(game.uiState.buttons.some(b => b.act === 'combatClose'));
  tapAct(game, 'combatClose');
  assert.equal(st.combat, null);
  assert.equal(st.ui.stage.type, 'site', '战斗弹窗关闭后回到底层阶段');
});
