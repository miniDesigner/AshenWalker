// V2.2 随机遭遇战斗 / 工作台武器合成 / 出发准备与行囊 守护测试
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
test('数据：9 把武器（含空手）、5 张图纸、7 种可制作、5 种敌人与概率公式', () => {
  memoryEngine();
  assert.equal(E.WEAPON_ORDER.length, 8);
  assert.equal(Object.keys(E.WEAPONS).length, 9);
  assert.equal(E.WEAPONS.fists.kind, 'melee');
  assert.equal(E.WEAPONS.rustyPipe.starter, true);
  assert.deepEqual(E.CRAFTABLE, ['ironClub', 'crudePistol', 'shotgun', 'autoRifle', 'sniper', 'machineGun', 'chainsaw']);
  assert.deepEqual(E.CRAFT_RECIPE, { weaponParts: 1, scrap: 3, pipe: 1, wood: 1 });
  assert.deepEqual(E.BLUEPRINT_ORDER, ['shotgun', 'autoRifle', 'chainsaw', 'sniper', 'machineGun']);
  assert.deepEqual(E.MATERIAL_CAPS, { weaponParts: 30, pipe: 99, wood: 99, bandage: 9 });
  assert.equal(Object.keys(E.MATERIAL_POOLS).length, 14);
  const bpPoints = { shotgun: 'gun-backstore', autoRifle: 'gang-tower', chainsaw: 'gang-garage', sniper: 'ruin-roof', machineGun: 'mil-garage' };
  for (const [id, pointId] of Object.entries(bpPoints)) {
    const loc = E.locationById(E.BLUEPRINTS[id].locId);
    assert.ok(E.sitePointsOf(loc).some(p => p.id === pointId), `${id} 图纸点 ${pointId} 应真实存在`);
    assert.equal(E.BLUEPRINTS[id].pointId, pointId);
  }
  const enemies = E.ENEMIES;
  assert.deepEqual([enemies.rat.hp, enemies.rat.atk], [7, [2, 3]]);
  assert.deepEqual([enemies.roach.hp, enemies.roach.atk], [5, [1, 2]]);
  assert.deepEqual([enemies.raider.hp, enemies.raider.atk], [16, [4, 5]]);
  assert.deepEqual([enemies.mutant.hp, enemies.mutant.atk], [20, [5, 6]]);
  assert.deepEqual([enemies.chimera.hp, enemies.chimera.atk], [32, [7, 8]]);
  for (const d of [1, 2, 3, 4, 5]) {
    assert.equal(E.encounterChance(d), Math.round((0.10 + 0.03 * d) * 1000) / 1000);
    assert.equal(E.retreatChance(d), Math.round((0.65 - 0.05 * d) * 1000) / 1000);
    const sum = Object.values(E.ENEMY_POOLS[d]).reduce((a, b) => a + b, 0);
    assert.equal(sum, 100, `危险度 ${d} 敌人权重合计 100`);
  }
});

/* ============================================================
   出发准备与行囊
   ============================================================ */
test('出发准备：推荐配置 3 件、校验上限与库存；确认后仓库扣入行囊并进入 site', () => {
  const { st } = memoryEngine();
  st.food = 3; st.water = 2; st.med = 1; st.bandage = 1; st.ap = 3;
  const rec = E.recommendedSelection(st, 'mall');
  assert.equal(rec.weaponId, 'rustyPipe');
  assert.deepEqual(rec.items, { food: 1, water: 1, med: 1, bandage: 0 });
  assert.equal(E.selectionTotal(rec.items), 3);
  const info = E.departureInfo('mall', st);
  assert.equal(info.locName, '商场');
  assert.equal(info.weapons.length, 1);
  assert.equal(info.stock.food, 3);

  // 超过 3 件拒绝且不扣任何资源
  let r = E.confirmDeparture({ locId: 'mall', weaponId: 'rustyPipe', items: { food: 2, water: 2, med: 0, bandage: 0 } });
  assert.equal(r.ok, false);
  assert.match(r.reason, /最多 3 件/);
  assert.equal(st.ap, 3);
  assert.equal(st.food, 3);
  assert.equal(st.ui.stage.type, 'camp');

  // 库存不足拒绝
  r = E.confirmDeparture({ locId: 'mall', weaponId: 'rustyPipe', items: { food: 2, water: 1, med: 0, bandage: 0 } });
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

  // 正常出发：仓库 → 行囊，扣 AP 与天气消耗
  const ap0 = st.ap, sat0 = st.satiety, hyd0 = st.hydration;
  r = E.confirmDeparture({ locId: 'mall', weaponId: 'rustyPipe', items: { food: 1, water: 1, med: 0, bandage: 1 } });
  assert.equal(r.ok, true);
  assert.equal(st.ap, ap0 - 1);
  assert.equal(st.satiety, sat0 - 8);
  assert.equal(st.hydration, hyd0 - 11);
  assert.equal(st.ui.stage.type, 'site');
  assert.deepEqual(st.pack, { weaponId: 'rustyPipe', food: 1, water: 1, med: 0, bandage: 1 });
  assert.equal(st.food, 2, '仓库口粮扣除 1');
  assert.equal(st.water, 1, '仓库净水扣除 1');
  assert.equal(st.bandage, 0, '仓库绷带扣除 1');
  assert.equal(E.avail(st, 'food'), 1, '野外只读行囊');
  assert.equal(E.avail(st, 'bandage'), 1);

  // 野外获得的补给进入行囊
  E.applyEffects({ food: 1, bandage: 1 });
  assert.equal(st.pack.food, 2);
  assert.equal(st.food, 2, '仓库不变');

  // 回营自动归库
  E.leaveSite();
  assert.equal(st.ui.stage.type, 'camp');
  assert.equal(st.pack, null);
  assert.equal(st.food, 4);
  assert.equal(st.water, 2, '仓库剩余 1 + 行囊带回 1');
  assert.equal(st.bandage, 2);
  assert.equal(E.avail(st, 'food'), 4);
});

test('旧存档 / 直接出发兼容：ensurePack 把仓库补给整体并入行囊；读档归一化新字段', () => {
  const { store, st } = memoryEngine();
  st.food = 2; st.water = 1; st.med = 1; st.bandage = 1;
  E.doExplore('mall');
  assert.equal(st.ui.stage.type, 'site');
  assert.equal(st.pack, null);
  const pack = E.ensurePack(st);
  assert.ok(pack && pack.weaponId === 'rustyPipe');
  assert.equal(pack.food, 2);
  assert.equal(st.food, 0, '仓库补给已并入行囊，不复制');
  E.applyEffects({ water: 1 });
  assert.equal(st.pack.water, 2);
  assert.equal(st.water, 0);

  // 停在外出阶段但缺行囊的旧档：读档后整体并入行囊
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
  assert.deepEqual(loaded.weapons, ['rustyPipe']);
  assert.deepEqual(loaded.craft, { weaponParts: 0, pipe: 0, wood: 0 });
  assert.equal(loaded.bandage, 0);
  assert.deepEqual(loaded.merchant, { day: 0, bought: {} });
  assert.equal(loaded.combat, null);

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
test('工作台合成：需工作台 / 图纸解锁 / 材料齐备 / 每种限一把；扣统一配方', () => {
  const { st } = memoryEngine();
  st.modules.bench = false;
  assert.equal(E.craftStatus(st, 'ironClub').needBench, true);
  assert.equal(E.craftWeapon('ironClub').ok, false);
  assert.equal(st.weapons.length, 1);

  st.modules.bench = true;
  st.scrap = 10;
  st.craft = { weaponParts: 2, pipe: 2, wood: 2 };
  assert.equal(E.craftList(st).length, 7);

  // 图纸武器未解锁
  const locked = E.craftStatus(st, 'shotgun');
  assert.equal(locked.locked, true);
  assert.match(locked.reason, /图纸未解锁/);
  assert.equal(E.craftWeapon('shotgun').ok, false);

  // 无图纸简单武器可直接制作
  const r = E.craftWeapon('ironClub');
  assert.equal(r.ok, true);
  assert.ok(st.weapons.includes('ironClub'));
  assert.deepEqual(st.craft, { weaponParts: 1, pipe: 1, wood: 1 });
  assert.equal(st.scrap, 7);
  const again = E.craftStatus(st, 'ironClub');
  assert.equal(again.owned, true);
  assert.equal(again.reason, '已拥有');

  // 材料不足
  st.craft = { weaponParts: 0, pipe: 0, wood: 0 };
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
  // 危险度 4 帮派营地：概率 0.22，random=0 必中
  assert.equal(E.rollEncounter({ sitePointId: 'gang-tower', locId: 'gang' }), true);
  assert.ok(st.combat && ['rat', 'roach', 'raider', 'mutant', 'chimera'].includes(st.combat.enemyId));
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

test('战斗：攻击/反击/回合；空手；火器耗弹与不足拒绝；点位数完成后掷遭遇', (t) => {
  const { st } = memoryEngine();
  fixRandom(t, 0);
  st.water = 2; st.food = 2; st.med = 1;
  st.pack = { weaponId: 'rustyPipe', food: 1, water: 1, med: 1, bandage: 0 };
  st.ap = 2;
  E.doExplore('park');
  E.chooseSitePoint('park-ticket');
  E.chooseEventOption(0);
  // 危险度 1 遭遇概率 0.13，random=0 命中 → 进入二级战斗
  assert.ok(st.combat, '点位完成后应触发遭遇');
  assert.equal(st.combat.stage, 'fight');
  const v = E.combatView(st);
  assert.ok(v.canAttack && v.canFist && v.canRetreat);
  assert.equal(v.weaponId, 'rustyPipe');
  assert.match(v.attackLabel, /挥击/);
  assert.equal(v.round, 1);
  const hp0 = st.hp;
  const enemyHp0 = st.combat.enemyHp;
  const r = E.combatAttack(false);
  assert.equal(r.ok, true);
  assert.ok(st.combat.enemyHp < enemyHp0, 'rustyPipe 至少造成 3 点伤害');
  assert.equal(st.combat.round, 2, '敌方反击后进入下一回合');
  assert.ok(st.hp < hp0, '敌方反击造成伤害');

  // 空手不耗弹
  const eh = st.combat.enemyHp;
  E.combatAttack(true);
  assert.ok(st.combat === null || st.combat.enemyHp < eh);

  // 火器：9mm 不足拒绝，足够则扣弹
  st.combat = null;
  E.startCombat(2, 'raider');
  st.weapons.push('crudePistol');
  st.pack.weaponId = 'crudePistol';
  st.ammo = 0;
  let vv = E.combatView(st);
  assert.equal(vv.canAttack, false);
  assert.match(vv.attackReason, /9mm 不足/);
  assert.equal(E.combatAttack(false).ok, false);
  st.ammo = 2;
  vv = E.combatView(st);
  assert.equal(vv.canAttack, true);
  assert.match(vv.attackLabel, /开火/);
  E.combatAttack(false);
  assert.equal(st.ammo, 1, '每击消耗 1 发 9mm');
});

test('战斗：治疗消耗回合且敌方必反击（绷带 15 / 医生 20，急救包 30 / 医生 45）', (t) => {
  const { st } = memoryEngine('medic');
  fixRandom(t, 0);
  st.ui.stage = { type: 'site', locId: 'mall', firstFree: false };
  st.pack = { weaponId: 'rustyPipe', food: 0, water: 0, med: 1, bandage: 1 };
  st.combat = null;
  assert.equal(E.bandageHealAmount(st), 20, '医生绷带 +5');
  E.startCombat(2, 'rat');
  st.hp = 30;
  let v = E.combatView(st);
  assert.equal(v.medHeal, 45);
  assert.equal(v.bandageHeal, 20);
  assert.equal(v.canMed, true);
  assert.equal(v.canBandage, true);
  const r1 = E.combatHeal('med');
  assert.equal(r1.ok, true);
  // 30 + 45 = 75，鼠反击 2 → 73；回合 +1
  assert.equal(st.hp, 73);
  assert.equal(st.combat.round, 2);
  assert.equal(st.pack.med, 0);
  v = E.combatView(st);
  assert.equal(v.canMed, false);
  assert.match(v.medReason, /没有急救包/);
  E.combatHeal('bandage');
  // 73 + 20 = 93，反击 2 → 91
  assert.equal(st.hp, 91);
  assert.equal(st.combat.round, 3);
  assert.equal(st.pack.bandage, 0);
  v = E.combatView(st);
  assert.equal(v.canBandage, false);
  assert.match(v.bandageReason, /没有绷带/);
});

test('战斗：胜利掉落 + 概率武器零件 / 随机未解锁图纸；撤退成功与失败；死亡结束', (t) => {
  const { st } = memoryEngine();
  fixRandom(t, 0);
  st.pack = { weaponId: 'rustyPipe', food: 0, water: 0, med: 0, bandage: 0 };
  st.combat = null;

  // 胜利：奇美拉 → 武器零件 1 + 废铁 2，且 0 < 0.35 掉随机未解锁图纸（missing[0] = shotgun）
  E.startCombat(5, 'chimera');
  st.combat.enemyHp = 1;
  const w0 = st.craft.weaponParts, scrap0 = st.scrap;
  const rv = E.combatAttack(false);
  assert.equal(rv.victory, true);
  assert.equal(st.combat.stage, 'victory');
  assert.equal(st.craft.weaponParts, w0 + 1);
  assert.equal(st.scrap, scrap0 + 2);
  assert.equal(E.hasBlueprint('shotgun'), true, '奇美拉 35% 掉随机未解锁图纸');
  assert.ok(st.combat.loot.some(x => x.includes('图纸：废料霰弹枪')));
  assert.equal(E.closeCombat(), true);
  assert.equal(st.combat, null);

  // 掠夺者 25% 武器零件 + 8% 图纸（random=0 同时命中）
  st.ammo = 0;
  E.startCombat(3, 'raider');
  st.combat.enemyHp = 1;
  E.combatAttack(false);
  assert.equal(st.combat.stage, 'victory');
  assert.equal(st.ammo, 2, '掠夺者掉落 9mm ×2');
  assert.equal(st.craft.weaponParts, w0 + 2);
  assert.equal(E.blueprintCount(), 2);
  E.closeCombat();

  // 撤退成功（危险度 1 成功率 0.60，random=0）
  E.startCombat(1, 'rat');
  const rs = E.combatRetreat();
  assert.equal(rs.success, true);
  assert.equal(st.combat.stage, 'retreat');
  assert.equal(E.combatAttack(false).ok, false, '撤退成功不可再攻击');
  assert.equal(E.closeCombat(), true);

  // 撤退失败：敌方追击
  E.startCombat(1, 'rat');
  Math.random = () => 0.99;
  const hp0 = st.hp;
  const rf = E.combatRetreat();
  assert.equal(rf.success, false);
  assert.equal(st.hp, hp0 - 3, '老鼠反击 2–3，random=0.99 取 3');
  assert.equal(st.combat.stage, 'fight');
  assert.equal(E.closeCombat(), false, '战斗中不可直接关闭');

  // 死亡：生命归零结束本局，战斗清空
  Math.random = () => 0.99;
  st.hp = 1;
  E.combatAttack(false);
  assert.equal(st.hp, 0);
  assert.equal(st.combat, null);
  assert.equal(st.over, true);
  assert.equal(st.outcome.kind, 'dead');
  assert.match(st.outcome.lead, /变异老鼠/);
});

/* ============================================================
   UI 交互：出发准备弹窗 / 战斗弹窗
   ============================================================ */
test('UI：地图前往 → 出发准备弹窗（选武器/加减道具/取消不扣/确认出发）→ 战斗弹窗可操作', () => {
  const game = makeGame('scavenger');
  const st = game.engineState;
  st.food = 3; st.water = 3; st.med = 1; st.bandage = 2;
  game.render();

  tapAct(game, 'map');
  const pick = game.uiState.buttons.find(b => b.act === 'mapSelect' && b.locId === 'mall');
  assert.ok(pick);
  const r = game.adapt;
  game.handleTap(r.ox + (pick.x + pick.w / 2) * r.k, game.safeArea.top + (pick.y + pick.h / 2) * r.k);
  tapAct(game, 'mapGo');
  assert.equal(game.uiState.modal, 'depart');
  assert.deepEqual(game.uiState.depart.items, { food: 1, water: 1, med: 1, bandage: 0 });
  assert.equal(st.ap, 3, '打开弹窗不扣资源');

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
  tapAct(game, 'departConfirm');
  assert.equal(game.uiState.modal, null);
  assert.equal(st.ui.stage.type, 'site');
  assert.equal(st.ap, 2);
  assert.ok(st.pack && st.pack.weaponId === 'rustyPipe');

  // 强制遭遇进入战斗弹窗
  st.combat = null;
  E.startCombat(2, 'rat');
  game.render();
  const combatActs = game.uiState.buttons.map(b => b.act);
  assert.ok(combatActs.includes('combatAttack') && combatActs.includes('combatRetreat'));
  assert.ok(!combatActs.includes('siteLeave'), '战斗弹窗展示时底层按钮不可穿透');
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
