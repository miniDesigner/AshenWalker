// V2.3 黑市商人交易玩法 守护测试（B4 第 10 点、瓶盖买卖、每日库存、武器买卖、UI 面板）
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

function fixRandom(t, value = 0) {
  const orig = Math.random;
  Math.random = () => value;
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
  } else if ((btn.layer === 'modal' || btn.layer === 'merchant') && mr && (btn.y < mr.y || btn.y + btn.h > mr.y + mr.h)) {
    const delta = (btn.y + btn.h / 2) - (mr.y + mr.h / 2);
    game.handleDrag(-delta * r.k);
    btn = game.uiState.buttons.find(b => b.act === act && !b.disabled && pred(b));
  }
  const hit = game.handleTap(r.ox + (btn.x + btn.w / 2) * r.k, game.safeArea.top + (btn.y + btn.h / 2) * r.k);
  assert.ok(hit, `点击 ${act} 未命中`);
  return hit;
}

/** 进入 B4 黑市（首点免费），返回时 stage 为 merchant */
function enterMerchant(st, extra = {}) {
  st.ap = 3;
  E.doExplore('gang'); // AP 3 → 2，首点免费
  Object.assign(st, extra);
  E.chooseSitePoint('b4-blackmarket');
  assert.equal(st.ui.stage.type, 'merchant');
}

/* ============================================================
   点位与数据
   ============================================================ */
test('B4 黑市点位：第 10 个特殊点、可重复进入、228 进度；全清后黑市仍开放', (t) => {
  const { st } = memoryEngine();
  fixRandom(t, 0);
  const gang = E.locationById('gang');
  assert.equal(E.hasMerchant(gang), true);
  assert.equal(E.hasMerchant(E.locationById('mall')), false);
  const pts = E.sitePointsOf(gang);
  assert.equal(pts.length, 10);
  assert.equal(pts[9].id, 'b4-blackmarket');
  assert.equal(pts[9].kind, 'merchant');
  assert.equal(pts[9].name, '黑市商人');
  assert.equal(pts[9].icon, '市');
  assert.equal(pts[9].repeatable, true);
  assert.equal(E.locRegularTotal(gang), 9);
  assert.equal(E.totalSiteCount(), 228);

  // 全部探明（含黑市）后 locSiteComplete 为真，但 B4 仍可进入
  for (const p of pts) st.visited[p.id] = true;
  assert.equal(E.locSiteComplete(gang), true);
  assert.equal(E.locCanEnter(gang), true, 'B4 全清后黑市仍开放');
  const park = E.locationById('park');
  for (const p of E.sitePointsOf(park)) st.visited[p.id] = true;
  assert.equal(E.locCanEnter(park), true, 'V2.10：普通地点全清后仍可进入（无新点、无奖励）');
  const opts = E.siteResultOptions({ siteLocId: 'gang' });
  assert.match(opts.primaryLabel, /黑市仍开放/);

  // 黑市点可重复选择且不触发遭遇（random=0 也不掷骰）
  st.visited['b4-blackmarket'] = false;
  E.doExplore('gang'); // 进入 site（全清仍可进入）
  assert.equal(st.ui.stage.type, 'site');
  E.chooseSitePoint('b4-blackmarket');
  assert.equal(st.ui.stage.type, 'merchant');
  assert.equal(st.combat, null, '黑市点不触发随机遭遇');
  assert.equal(st.visited['b4-blackmarket'], true);
});

test('黑市与 AP：首点免费 / 后续 −1；补货 daily 与游戏日同步', (t) => {
  const { st } = memoryEngine();
  fixRandom(t, 0);
  st.food = 2; st.caps = 100;
  E.doExplore('gang'); // 3 → 2
  assert.equal(st.ap, 2);
  st.pack = { weaponId: 'rustyPipe', food: 1, water: 0, med: 0, bandage: 0 };
  E.chooseSitePoint('b4-blackmarket'); // 首点免费
  assert.equal(st.ui.stage.type, 'merchant');
  assert.equal(st.ap, 2, '首点不额外扣 AP');
  E.closeMerchant();
  assert.equal(st.ui.stage.type, 'site');
  assert.equal(st.ui.stage.firstFree, false);
  E.chooseSitePoint('b4-blackmarket'); // 后续 −1
  assert.equal(st.ap, 1);
  assert.equal(st.ui.stage.type, 'merchant');
  E.closeMerchant();
  assert.equal(st.ui.stage.type, 'site');
  E.chooseSitePoint('b4-blackmarket'); // 1 → 0
  assert.equal(st.ap, 0);
  assert.equal(st.ui.stage.type, 'merchant');
  E.closeMerchant();
  assert.equal(st.ui.stage.type, 'camp', 'AP=0 关闭交易直接回营地');
  assert.equal(st.pack, null, '回营行囊自动归库');
  assert.equal(st.food, 1 + 2, '行囊口粮归库');

  // 每日刷新：修改游戏日后当日购买记录清零
  st.caps = 100;
  st.ap = 2;
  E.doExplore('gang');
  E.chooseSitePoint('b4-blackmarket');
  assert.equal(E.buyItem('bandage').ok, true);
  assert.equal(E.itemBuyStatus(st, 'bandage').left, 2);
  st.day += 1;
  assert.equal(E.itemBuyStatus(st, 'bandage').left, 3, '次日库存刷新');
  assert.deepEqual(st.merchant.bought, {}, '次日清空当日购买记录');
});

/* ============================================================
   补给与材料买卖
   ============================================================ */
test('补给 / 材料：瓶盖买入扣款、每日库存上限、瓶盖不足与携带上限', (t) => {
  const { st } = memoryEngine();
  fixRandom(t, 0);
  enterMerchant(st, { caps: 60, food: 1, water: 1, med: 1, bandage: 1, craft: { weaponParts: 2, pipe: 0, wood: 0 } });
  st.pack = { weaponId: 'rustyPipe', food: 0, water: 0, med: 0, bandage: 0 };

  // 商品价格与库存符合策划案
  const mv = E.merchantView(st);
  const byKey = Object.fromEntries(mv.goods.map(g => [g.key, g]));
  assert.deepEqual([byKey.bandage.buy, byKey.bandage.sell, byKey.bandage.dailyStock], [6, 2, 3]);
  assert.deepEqual([byKey.food.buy, byKey.food.sell, byKey.food.dailyStock], [5, 2, 3]);
  assert.deepEqual([byKey.water.buy, byKey.water.sell, byKey.water.dailyStock], [4, 2, 3]);
  assert.deepEqual([byKey.weaponParts.buy, byKey.weaponParts.sell, byKey.weaponParts.dailyStock], [18, 6, 1]);

  // 绷带每日 3 份
  assert.equal(E.buyItem('bandage').ok, true);
  assert.equal(st.caps, 54);
  assert.equal(st.pack.bandage, 1, '野外买入直接进当前行囊');
  assert.equal(E.buyItem('bandage').ok, true);
  assert.equal(E.buyItem('bandage').ok, true);
  assert.equal(st.pack.bandage, 3);
  assert.equal(st.caps, 42);
  const soldOut = E.buyItem('bandage');
  assert.equal(soldOut.ok, false);
  assert.match(soldOut.reason, /今日售罄/);
  assert.equal(E.itemBuyStatus(st, 'bandage').left, 0);

  // 武器零件每日 1 份，写入制作材料
  assert.equal(E.buyItem('weaponParts').ok, true);
  assert.equal(st.craft.weaponParts, 3);
  assert.equal(st.caps, 24);
  assert.equal(E.buyItem('weaponParts').ok, false);

  // 瓶盖不足
  st.caps = 1;
  const poor = E.itemBuyStatus(st, 'food');
  assert.equal(poor.canBuy, false);
  assert.match(poor.reason, /瓶盖不足/);
  assert.equal(E.buyItem('food').ok, false);

  // 携带上限：绷带 9（跨日后库存刷新，瓶盖充足）
  st.day += 1;
  st.caps = 999;
  st.pack.bandage = 9;
  const full = E.itemBuyStatus(st, 'bandage');
  assert.equal(full.canBuy, false);
  assert.match(full.reason, /携带上限/);
});

test('卖出：先行囊后仓库、卖回不增加商人库存、瓶盖上限 999', (t) => {
  const { st } = memoryEngine();
  fixRandom(t, 0);
  enterMerchant(st, { caps: 10, food: 2, craft: { weaponParts: 2, pipe: 0, wood: 0 } });
  st.pack = { weaponId: 'rustyPipe', food: 2, water: 0, med: 0, bandage: 0 };

  // 口粮：先行囊 2 → 1，仓库 2 不变
  assert.equal(E.itemSellStatus(st, 'food').held, 4);
  assert.equal(E.sellItem('food').ok, true);
  assert.equal(st.pack.food, 1);
  assert.equal(st.food, 2);
  assert.equal(st.caps, 12);
  // 再卖：行囊 1 → 0
  assert.equal(E.sellItem('food').ok, true);
  assert.equal(st.pack.food, 0);
  assert.equal(st.caps, 14);
  // 行囊空后扣仓库
  assert.equal(E.sellItem('food').ok, true);
  assert.equal(st.food, 1);
  assert.equal(st.caps, 16);
  const lack = E.sellItem('food');
  assert.equal(lack.ok, true); // 仓库还剩 1
  assert.equal(st.food, 0);
  assert.equal(E.sellItem('food').ok, false, '空仓不可卖');
  // 卖回不增加商人库存（每日剩余仍为 3）
  assert.equal(E.itemBuyStatus(st, 'food').left, 3);

  // 材料卖出
  assert.equal(E.sellItem('weaponParts').ok, true);
  assert.equal(st.craft.weaponParts, 1);
  assert.equal(st.caps, 16 + 2 + 6);

  // 瓶盖上限 999
  st.caps = 999;
  st.craft.weaponParts = 2;
  E.sellItem('weaponParts');
  assert.equal(st.caps, 999);
});

/* ============================================================
   武器买卖
   ============================================================ */
test('武器买入：图纸锁、已拥有、瓶盖不足；本局限一把且当日卖出次日才可回购', (t) => {
  const { st } = memoryEngine();
  fixRandom(t, 0);
  enterMerchant(st, { caps: 500 });

  // V2.5：黑市武器行必须使用固定伤害文本，不得残留旧的区间写法
  const mv = E.merchantView(st);
  assert.ok(mv.buyWeapons.length > 0, '黑市应有在售武器');
  for (const w of mv.buyWeapons) {
    assert.ok(!/undefined|–/.test(w.line), `武器行文本异常：${w.name} → ${w.line}`);
  }
  assert.equal(mv.buyWeapons.find(w => w.id === 'ironClub').line, '近战 5 · 不耗弹');
  assert.equal(mv.buyWeapons.find(w => w.id === 'autoRifle').line, '火器 12（6+6） · 每击 2 发 9mm');

  // 生锈铁管不出售（只可按回收价卖）
  const pipeStatus = E.weaponBuyStatus(st, 'rustyPipe');
  assert.equal(pipeStatus.canBuy, false);
  assert.match(pipeStatus.reason, /不出售/);
  assert.equal(E.buyWeapon('rustyPipe').ok, false);

  // V2.10：无图纸可溢价买成品（×1.5 取整到 5 瓶盖），不解锁图纸
  const sniper = E.weaponBuyStatus(st, 'sniper');
  assert.equal(sniper.markup, true);
  assert.equal(sniper.price, 180, '118 × 1.5 = 177 → 取整 5 瓶盖 = 180');
  assert.equal(sniper.canBuy, true);
  assert.equal(sniper.reason, '');
  st.caps = 100;
  const poorMarkup = E.weaponBuyStatus(st, 'sniper');
  assert.equal(poorMarkup.canBuy, false);
  assert.match(poorMarkup.reason, /瓶盖不足/);
  st.caps = 500;

  // 无图纸武器可直接买
  assert.equal(E.buyWeapon('ironClub').ok, true);
  assert.equal(st.caps, 500 - 24);
  assert.ok(st.weapons.includes('ironClub'));
  const owned = E.weaponBuyStatus(st, 'ironClub');
  assert.equal(owned.canBuy, false);
  assert.equal(owned.reason, '已拥有');

  // 解锁图纸后可买图纸武器
  E.grantPointExtras({ sitePointId: 'gun-backstore', pointKind: 'resource', locId: 'gunshop', title: '后门仓库' }, 0, {});
  assert.equal(E.hasBlueprint('shotgun'), true);
  assert.equal(E.weaponBuyStatus(st, 'shotgun').canBuy, true);
  assert.equal(E.buyWeapon('shotgun').ok, true);
  assert.equal(st.caps, 500 - 24 - 88);

  // 当日买入卖出后：当日不可回购，次日可回购
  assert.equal(E.buyWeapon('crudePistol').ok, true);
  const capsAfterBuy = st.caps;
  const rs = E.sellWeapon('crudePistol');
  assert.equal(rs.ok, true);
  assert.equal(st.caps, capsAfterBuy + 12);
  assert.ok(!st.weapons.includes('crudePistol'));
  const again = E.weaponBuyStatus(st, 'crudePistol');
  assert.equal(again.canBuy, false);
  assert.equal(again.blockedToday, true);
  assert.match(again.reason, /当日已买过/);
  st.day += 1;
  assert.equal(E.weaponBuyStatus(st, 'crudePistol').canBuy, true, '次日可回购');

  // 瓶盖不足
  st.caps = 10;
  const poor = E.weaponBuyStatus(st, 'crudePistol');
  assert.equal(poor.canBuy, false);
  assert.match(poor.reason, /瓶盖不足/);

  // 价格表核对
  const prices = { ironClub: [24, 8], crudePistol: [38, 12], shotgun: [88, 28], autoRifle: [105, 34], sniper: [118, 38], machineGun: [132, 42], chainsaw: [110, 35] };
  for (const [id, [buy, sell]] of Object.entries(prices)) {
    const s2 = E.startRun('scav');
    s2.pack = { weaponId: 'rustyPipe', food: 0, water: 0, med: 0, bandage: 0 };
    const m = E.WEAPONS[id];
    const bpOk = !m.blueprint || E.hasBlueprint(m.blueprint);
    const bs = E.weaponBuyStatus(s2, id);
    const expectPrice = bpOk ? buy : Math.ceil((buy * 1.5) / 5) * 5;
    assert.equal(bs.price, expectPrice, `${id} 买入价（无图纸溢价）`);
    if (!bpOk) assert.equal(bs.markup, true, `${id} 应为无图纸溢价`);
    // 卖出状态（先拥有）
    s2.weapons.push(id);
    const ss = E.weaponSellStatus(s2, id);
    assert.equal(ss.price, sell, `${id} 卖出价`);
  }
});

test('武器卖出：需二次确认（当前装备 / 图纸武器）、卖装备自动切换、同值保留原类型、图纸保留', (t) => {
  const { st } = memoryEngine();
  fixRandom(t, 0);
  enterMerchant(st, { caps: 0, weapons: ['rustyPipe', 'ironClub', 'crudePistol', 'shotgun'], craft: { weaponParts: 0, pipe: 0, wood: 0 } });
  st.pack = { weaponId: 'rustyPipe', food: 0, water: 0, med: 0, bandage: 0 };
  // 补一张霰弹枪图纸，验证卖出后图纸保留
  E.grantPointExtras({ sitePointId: 'gun-backstore', pointKind: 'resource', locId: 'gunshop', title: '后门仓库' }, 0, {});
  assert.equal(E.hasBlueprint('shotgun'), true);

  // 非当前装备、无图纸 → 无需二次确认
  const nonEq = E.weaponSellStatus(st, 'crudePistol');
  assert.equal(nonEq.canSell, true);
  assert.equal(nonEq.needsConfirm, false);
  assert.equal(nonEq.price, 12);

  // 当前装备 → 需要二次确认；卖出后自动切到最高平均伤害（霰弹枪 10 > 短铳 7 > 铁管棍 5）
  const eq = E.weaponSellStatus(st, 'rustyPipe');
  assert.equal(eq.equipped, true);
  assert.equal(eq.needsConfirm, true);
  assert.equal(eq.price, 3);
  const r = E.sellWeapon('rustyPipe');
  assert.equal(r.ok, true);
  assert.equal(r.switchedTo, 'shotgun');
  assert.equal(st.pack.weaponId, 'shotgun');
  assert.equal(st.caps, 3);
  assert.ok(!st.weapons.includes('rustyPipe'));

  // 图纸武器：需二次确认，卖出后图纸仍保留
  const bpSt = E.weaponSellStatus(st, 'shotgun');
  assert.equal(bpSt.needsConfirm, true);
  assert.equal(bpSt.blueprint, true);
  assert.equal(bpSt.price, 28);
  E.sellWeapon('shotgun');
  assert.equal(E.hasBlueprint('shotgun'), true, '图纸永久保留，可重新制作');
  assert.ok(!st.weapons.includes('shotgun'));
  assert.equal(st.pack.weaponId, 'crudePistol', '卖掉当前装备后切到剩余最高伤害（短铳 7 > 铁管棍 5）');
  assert.equal(st.caps, 31);

  // 同值保留原类型：霰弹枪 10（火器）与链锯剑 10（近战）
  st.weapons = ['shotgun', 'chainsaw'];
  st.pack.weaponId = 'fists';
  assert.equal(E.bestOwnedWeapon(st, 'none', 'melee'), 'chainsaw', '同值时保留近战类型');
  assert.equal(E.bestOwnedWeapon(st, 'none', 'firearm'), 'shotgun', '同值时保留火器类型');

  // 最后一把武器卖出后自动空手
  st.weapons = ['ironClub'];
  st.pack.weaponId = 'ironClub';
  const last = E.sellWeapon('ironClub');
  assert.equal(last.ok, true);
  assert.equal(st.weapons.length, 0);
  assert.equal(st.pack.weaponId, 'fists', '无其他武器则空手');
  assert.equal(E.equippedWeaponId(st), 'fists');
});

/* ============================================================
   UI 面板
   ============================================================ */
test('UI：B4 全清后地图显示「全部探明 · 黑市仍开放」仍可前往；黑市面板买卖、二次确认与离开', (t) => {
  const game = makeGame('scavenger');
  const st = game.engineState;
  fixRandom(t, 0);
  const gang = E.locationById('gang');
  for (const p of E.sitePointsOf(gang)) st.visited[p.id] = true; // B4 全清且黑市已探明
  st.caps = 200;
  game.render();

  // 地图：B4 显示全部探明 · 黑市仍开放，且可前往
  tapAct(game, 'map');
  const pick = game.uiState.buttons.find(b => b.act === 'mapSelect' && b.locId === 'gang');
  assert.ok(pick);
  const r = game.adapt;
  game.handleTap(r.ox + (pick.x + pick.w / 2) * r.k, game.safeArea.top + (pick.y + pick.h / 2) * r.k);
  game.render();
  assert.ok(game.ctx.calls.texts.some(c => String(c.t).includes('全部探明 · 黑市仍开放')), '地图片应显示黑市仍开放');
  const go = game.uiState.buttons.find(b => b.act === 'mapGo');
  assert.ok(go && !go.disabled, 'B4 全清后黑市开放仍可前往');

  // 前往 → 二次确认 → 出发准备 → 确认 → 进入 B4 站点列表 → 选黑市商人
  tapAct(game, 'mapGo');
  assert.equal(game.uiState.mapConfirm, 'gang');
  tapAct(game, 'mapConfirmGo');
  tapAct(game, 'departConfirm');
  assert.equal(st.ui.stage.type, 'site');
  tapAct(game, 'sitePoint', b => b.pointId === 'b4-blackmarket');
  assert.equal(st.ui.stage.type, 'merchant');
  assert.equal(st.combat, null, '黑市不触发遭遇');

  // 交易面板不挂任何广告
  assert.equal(game.uiState.buttons.filter(b => b.ad).length, 0, '黑市面板无广告位');
  assert.ok(game.uiState.buttons.some(b => b.act === 'closeMerchant'));
  assert.ok(game.uiState.buttons.some(b => b.act === 'merchantBuyItem' && b.key === 'bandage'));
  assert.ok(game.uiState.buttons.some(b => b.act === 'merchantBuyWeapon' && b.weaponId === 'crudePistol'));
  // V2.10：无图纸武器显示为溢价可买（不再锁定）
  const sniperBtn = game.uiState.buttons.find(b => b.act === 'merchantBuyWeapon' && b.weaponId === 'sniper');
  assert.ok(sniperBtn || game.uiState.buttons.some(b => b.act === 'merchantBuyWeapon' && b.weaponId === 'sniper'), '无图纸武器以溢价按钮出现');

  // 买入绷带
  tapAct(game, 'merchantBuyItem', b => b.key === 'bandage');
  assert.equal(st.caps, 194);
  // 卖出当前装备生锈铁管 → 二次确认浮层
  tapAct(game, 'merchantSellWeapon', b => b.weaponId === 'rustyPipe');
  assert.deepEqual(game.uiState.merchantConfirm, { weaponId: 'rustyPipe' });
  assert.deepEqual(game.uiState.buttons.map(b => b.act), ['merchantCancelSell', 'merchantConfirmSell']);
  // 取消保留武器
  tapAct(game, 'merchantCancelSell');
  assert.equal(game.uiState.merchantConfirm, null);
  assert.ok(st.weapons.includes('rustyPipe'));
  // 再次卖出并确认 → 空手 + 瓶盖增加
  tapAct(game, 'merchantSellWeapon', b => b.weaponId === 'rustyPipe');
  tapAct(game, 'merchantConfirmSell');
  assert.ok(!st.weapons.includes('rustyPipe'));
  assert.equal(st.caps, 194 + 3);
  assert.equal(st.pack.weaponId, 'fists');
  assert.equal(st.ui.stage.type, 'merchant', '交易后仍留在黑市面板');

  // 离开黑市（AP 仍 > 0 回 B4 点位列表）
  tapAct(game, 'closeMerchant');
  assert.equal(st.ui.stage.type, 'site');
  assert.equal(st.ui.stage.locId, 'gang');
  assert.equal(st.ui.stage.firstFree, false);

  // 再次进入黑市扣 1 AP
  const apBefore = st.ap;
  tapAct(game, 'sitePoint', b => b.pointId === 'b4-blackmarket');
  assert.equal(st.ui.stage.type, 'merchant');
  assert.equal(st.ap, apBefore - 1);
});
