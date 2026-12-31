// V2.1/V2.3 地点深入探索守护：109 点位数据（含 B4 黑市）、AP 首点/后续边界、存档兼容、UI 联动与 IAA 协同
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/game/engine.js';
import { EXTRA_POINTS, RESOURCE_RULES, RESOURCE_TYPES } from '../src/game/site-data.js';
import { Game } from '../src/game/Game.js';
import { grantEnergyAd } from '../src/game/engine-iaa.js';
import { mockCtx } from './helpers/mock-canvas.mjs';

// 非战斗断言固定随机数，避免随机遭遇打断流程（遭遇/战斗由 test-combat-craft.mjs 精确控制）
const __origRandom = Math.random;
test.before(() => { Math.random = () => 0.99; });
test.after(() => { Math.random = __origRandom; });

function memoryEngine() {
  const store = new Map();
  E.configureEngine({
    storage: {
      getItem: k => store.has(k) ? store.get(k) : null,
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: k => store.delete(k)
    },
    toast: () => {}, render: () => {}, hideMap: () => {}, showEnd: () => {}
  });
  return { store, st: E.startRun('scav') };
}

function makeGame() {
  const game = new Game({
    ctx: mockCtx(), screenWidth: 375, screenHeight: 812,
    safeArea: { top: 44, bottom: 812 }, renderDpr: 3
  });
  game.enterPlay('scavenger');
  return game;
}

function tapAct(game, act, pointId = null) {
  const find = () => game.uiState.buttons.find(b => b.act === act && !b.disabled && (pointId === null || b.pointId === pointId));
  let btn = find();
  assert.ok(btn, `按钮 ${act}${typeof pointId === 'string' ? '/' + pointId : ''} 不存在或禁用`);
  const r = game.adapt;
  const cr = game.uiState.contentRect;
  const mr = game.uiState.modalRect;
  if (btn.layer === 'content' && cr) {
    const origY = btn.y + game.uiState.scrollY;
    const delta = origY + btn.h / 2 - (cr.y + cr.h / 2);
    if (Math.abs(delta) > 4) {
      game.handleDrag(-delta * r.k);
      btn = find();
    }
  } else if (btn.layer === 'modal' && mr) {
    const max = game.uiState.modalScrollMax || 0;
    if (max > 0 && (btn.y < mr.y || btn.y + btn.h > mr.y + mr.h)) {
      const cur = game.uiState.modalScrollY || 0;
      const want = Math.max(0, Math.min(max, cur + (btn.y + btn.h / 2) - (mr.y + mr.h / 2)));
      if (Math.abs(want - cur) > 1) {
        game.handleDrag(-(want - cur) * r.k);
        btn = find();
      }
    }
  }
  const hit = game.handleTap(r.ox + (btn.x + btn.w / 2) * r.k, game.safeArea.top + (btn.y + btn.h / 2) * r.k);
  assert.ok(hit, `点击 ${act} 未命中`);
  return hit;
}

test('数据：23 地点 228 个探索点（V2.10：地表 109 + 深层 118 常规 + 1 黑市），常规点 = 5 + 危险度；48 剧情点 + 179 资源点 + 1 黑市唯一', () => {
  const { st } = memoryEngine();
  assert.equal(E.LOCATIONS.length, 23);
  assert.equal(E.totalSiteCount(), 228);
  const all = E.allSitePoints();
  assert.equal(all.length, 228);
  assert.equal(new Set(all.map(p => p.id)).size, 228, '探索点 id 必须全局唯一');
  assert.equal(all.filter(p => p.kind === 'story').length, 48, '地表 30 + 深层 18');
  assert.equal(all.filter(p => p.kind === 'resource').length, 179, '地表 78 + 深层 101');
  assert.equal(all.filter(p => p.kind === 'merchant').length, 1, '仅 B4 有 1 个黑市商人点');
  for (const loc of E.LOCATIONS) {
    const special = loc.id === 'gang' ? 1 : 0;
    assert.equal(E.locRegularTotal(loc), 5 + loc.danger, `${loc.name} 常规点数不符 5+危险度`);
    assert.equal(E.locSiteTotal(loc), 5 + loc.danger + special, `${loc.name} 总点数不符`);
    if (EXTRA_POINTS[loc.id]) assert.equal(EXTRA_POINTS[loc.id].length, 5 + loc.danger - loc.events.length);
    else assert.ok(loc.danger >= 6, loc.id + ' 深层地点改用 V2.10 深层点位表');
    assert.equal(E.hasMerchantPoint(loc), loc.id === 'gang');
    for (const p of E.sitePointsOf(loc)) {
      assert.ok(p.name && p.icon && p.typeLabel, `${p.id} 缺少展示字段`);
      if (p.kind === 'resource') {
        assert.ok(RESOURCE_TYPES[p.type], `${p.id} 主资源类型非法`);
        assert.ok(p.desc && p.desc.length >= 20, `${p.id} 缺少独立场景描述`);
      }
      if (p.kind === 'merchant') {
        assert.equal(p.id, 'b4-blackmarket');
        assert.equal(p.repeatable, true);
      }
    }
  }
  // 30 段原有事件未被改写：id / 选项数 / 概率结构一致
  for (const loc of E.LOCATIONS) {
    for (const ev of loc.events) {
      const p = E.sitePointsOf(loc).find(x => x.id === ev.id);
      assert.ok(p && p.kind === 'story' && p.name === ev.title);
    }
  }
  assert.equal(st.stats.pointsExplored, 0);
});

test('资源点模板：稳妥 100% 主资源 ×1；深入按危险度概率与伤害，瓶盖正确叠加', () => {
  memoryEngine();
  for (const danger of [1, 2, 3, 4, 5]) {
    const loc = E.LOCATIONS.find(l => l.danger === danger);
    const point = E.sitePointsOf(loc).find(p => p.kind === 'resource');
    const ev = E.buildResourceEvent(loc, point, true);
    assert.equal(ev.id, point.id);
    assert.equal(ev.options.length, 2);
    assert.equal(ev.options[0].outcomes.length, 1);
    assert.equal(ev.options[0].outcomes[0].p, 1);
    assert.equal(ev.options[0].outcomes[0].result.fx[point.type], 1);
    const [good, bad] = ev.options[1].outcomes;
    assert.equal(good.p, RESOURCE_RULES[danger].success);
    assert.equal(bad.p, Number((1 - RESOURCE_RULES[danger].success).toFixed(2)));
    assert.equal(good.result.fx[point.type], point.type === 'caps' ? 2 + RESOURCE_RULES[danger].bonusCaps : 2);
    assert.ok(good.result.fx.hp === undefined);
    assert.equal(bad.result.fx[point.type], 1);
    assert.equal(bad.result.fx.hp, -(2 + danger * 2));
  }
  // 策划案 §3.4 成稿：危险度 3 的瓶盖点，深入成功瓶盖 +4（主资源 ×2 + 额外 2）
  const mall = E.locationById('mall');
  const clothing = E.buildResourceEvent(mall, E.sitePointsOf(mall).find(p => p.id === 'mall-clothing'), true);
  assert.equal(clothing.options[1].outcomes[0].result.fx.caps, 4);
  assert.equal(clothing.options[1].outcomes[1].result.fx.hp, -8);
  assert.match(clothing.options[1].outcomes[0].result.text, /铁皮零钱箱/);
});

test('首点资格含在出发 AP 中：只剩 1 AP 时仍可完成一个点，不出现死局', () => {
  const { st } = memoryEngine();
  st.ap = 1;
  E.doExplore('park');
  assert.equal(st.ap, 0);
  assert.equal(st.ui.stage.type, 'site');
  assert.equal(st.ui.stage.firstFree, true);
  E.chooseSitePoint('park-ticket');
  assert.equal(st.ap, 0, '首点免费');
  assert.equal(st.ui.stage.type, 'event');
  E.chooseEventOption(0);
  assert.equal(st.ui.stage.type, 'result');
  assert.equal(st.ui.stage.next, 'siteEnd');
  assert.equal(st.ui.stage.primaryLabel, '行动点耗尽 · 返回营地');
  assert.equal(st.visited['park-ticket'], true);
  E.handleContinue();
  assert.equal(st.ui.stage.type, 'camp');
  assert.equal(st.ap, 0);
});

test('继续探索不预扣 AP；扣 AP 至 0 仍完整进入并结算当前点', () => {
  const { st } = memoryEngine();
  E.doExplore('mall'); // 3 -> 2
  E.chooseSitePoint('mall-clothing'); // 首点免费
  E.chooseEventOption(0);
  assert.equal(st.ui.stage.next, 'siteContinue');
  E.handleContinue();
  assert.equal(st.ui.stage.type, 'site');
  assert.equal(st.ui.stage.firstFree, false);
  assert.equal(st.ap, 2, '继续探索按钮不预扣 AP');
  // 回列表后直接返回营地不损失 AP
  E.leaveSite();
  assert.equal(st.ui.stage.type, 'camp');
  assert.equal(st.ap, 2);

  E.doExplore('mall'); // 2 -> 1，重新获得首点资格
  E.chooseSitePoint('mall-atrium'); // 首点免费
  E.chooseEventOption(0);
  E.handleContinue();
  E.chooseSitePoint('mall-cinema'); // 1 -> 0
  assert.equal(st.ap, 0);
  assert.equal(st.ui.stage.type, 'event', '扣至 0 仍进入事件');
  const before = st.stats.events;
  E.chooseEventOption(0);
  assert.equal(st.stats.events, before + 1, '事件必须完整结算');
  assert.equal(st.ui.stage.next, 'siteEnd');
  assert.equal(st.ui.stage.primaryLabel, '行动点耗尽 · 返回营地');
});

test('剧情点「离开」选项：不标记探明、不返还 AP 与首点资格', () => {
  const { st } = memoryEngine();
  E.doExplore('mall');
  const ev = E.sitePointsOf(E.locationById('mall')).find(p => p.id === 'mall-cinema');
  const leaveIdx = E.locationById('mall').events.find(e => e.id === ev.id).options.findIndex(o => o.leave);
  assert.ok(leaveIdx >= 0, '原剧情点应保留离开选项');
  E.chooseSitePoint(ev.id);
  E.chooseEventOption(leaveIdx);
  assert.equal(st.visited[ev.id], undefined, '离开不标记探明');
  assert.equal(st.ui.stage.next, 'siteContinue');
  E.handleContinue();
  assert.equal(st.ui.stage.firstFree, false, '首点资格不恢复');
  assert.equal(st.ap, 2, 'AP 不返还');
});

test('地点全清后仍可进入（V2.10 软限制：无新点、无奖励），统计按 228 点位', () => {
  const { st } = memoryEngine();
  const loc = E.locationById('park');
  for (const p of E.sitePointsOf(loc)) st.visited[p.id] = true;
  assert.equal(E.locSiteSeenCount(loc), 6);
  assert.equal(E.locSiteComplete(loc), true);
  assert.equal(E.totalSiteSeenCount(), 6);
  E.doExplore('park');
  assert.equal(st.ui.stage.type, 'site', '全清地点仍可进入（只提示无新点）');
  assert.equal(st.ap, 2, '进入仍扣 1 行动点');
});

test('旧存档兼容：已见事件计入剧情点，缺失新字段补默认，非法 site 退回营地', () => {
  const { store } = memoryEngine();
  const old = {
    version: 1, origin: 'scav', day: 2, phase: 'day', ap: 2, weather: 'dry',
    hp: 80, maxHp: 100, satiety: 50, hydration: 50,
    food: 2, water: 2, med: 1, ammo: 4, scrap: 3, parts: 1, caps: 12,
    wall: 0, modules: { bench: false, collector: false, tower: false }, prepBonus: 0,
    visited: { 'rest-kitchen': true },
    stats: { explored: 1, events: 1, searches: 0, campWork: 0, raids: 0, raidsWon: 0, watches: 0 },
    over: false, flags: { lastRandom: '', lastMapLoc: 'restaurant' }, log: [],
    ui: { stage: { type: 'site', locId: 'unknown-loc', firstFree: true } }
  };
  store.set(E.SAVE_KEY, JSON.stringify(old));
  const loaded = E.resumeRun();
  assert.ok(loaded);
  assert.equal(loaded.ui.stage.type, 'camp', '无效 site 阶段安全退回营地');
  assert.equal(loaded.stats.pointsExplored, 0);
  assert.equal(E.locSiteSeenCount(E.locationById('restaurant')), 1, '旧事件计入剧情点');
  assert.equal(E.totalSiteSeenCount(), 1);

  // 合法 site 阶段读档保留 firstFree
  old.ui.stage = { type: 'site', locId: 'mall', firstFree: false };
  store.set(E.SAVE_KEY, JSON.stringify(old));
  assert.equal(E.resumeRun().ui.stage.type, 'site');
});

test('UI 联动：地图显示 109 进度、出发准备确认后进站点、首点提示与返回、结算继续/耗尽按钮', () => {
  const game = makeGame();
  const st = E.getState();
  tapAct(game, 'map');
  const mapTexts = game.uiState.buttons.map(b => b.act);
  assert.ok(mapTexts.includes('mapSelect') && mapTexts.includes('mapGo'));
  const mapBtn = game.uiState.buttons.find(b => b.act === 'mapSelect' && b.locId === 'mall');
  const r = game.adapt;
  game.handleTap(r.ox + (mapBtn.x + mapBtn.w / 2) * r.k, game.safeArea.top + (mapBtn.y + mapBtn.h / 2) * r.k);
  tapAct(game, 'mapGo');
  assert.equal(game.uiState.mapConfirm, 'mall', '前往先弹二次确认');
  tapAct(game, 'mapConfirmGo');
  assert.equal(game.uiState.modal, 'depart', '二次确认后先打开出发准备弹窗');
  assert.equal(st.ui.stage.type, 'camp', '未确认出发前不扣行动点');
  assert.ok(game.uiState.buttons.some(b => b.act === 'departConfirm'));
  tapAct(game, 'departConfirm');
  assert.equal(st.ui.stage.type, 'site');
  const pointBtns = game.uiState.buttons.filter(b => b.act === 'sitePoint');
  assert.equal(pointBtns.length, 8, '商场 8 个探索点');
  assert.ok(game.uiState.buttons.some(b => b.act === 'siteLeave'));
  tapAct(game, 'sitePoint', 'mall-clothing');
  assert.equal(st.ui.stage.type, 'event');
  tapAct(game, 'choice');
  assert.equal(st.ui.stage.next, 'siteContinue');
  assert.ok(game.uiState.buttons.some(b => b.act === 'continue' && b.title.includes('继续探索')));
  assert.ok(game.uiState.buttons.some(b => b.act === 'siteLeave'));
  tapAct(game, 'continue');
  assert.equal(st.ui.stage.type, 'site');
  tapAct(game, 'sitePoint', 'mall-atrium');
  tapAct(game, 'choice');
  tapAct(game, 'continue');
  tapAct(game, 'sitePoint', 'mall-cinema');
  tapAct(game, 'choice');
  assert.equal(st.ap, 0);
  const contentBtns = game.uiState.buttons.filter(b => b.layer === 'content');
  assert.equal(contentBtns.length, 1);
  assert.equal(contentBtns[0].act, 'continue');
  assert.match(contentBtns[0].title, /行动点耗尽/);
});

test('IAA 协同：应急配给 +1 AP 可用于继续深入，且不破坏 AP 上限与守夜修复', () => {
  const game = makeGame();
  const st = E.getState();
  st.ads.energyDay = st.day;
  st.ads.energyRuns = 0;
  E.doExplore('mall'); // 3 -> 2
  E.chooseSitePoint('mall-clothing');
  E.chooseEventOption(0);
  E.leaveSite();
  st.ap = 0;
  assert.equal(grantEnergyAd(st), true);
  assert.equal(st.ap, 1);
  E.doExplore('mall'); // 1 -> 0，首点仍含在路程中
  assert.equal(st.ui.stage.type, 'site');
  E.chooseSitePoint('mall-atrium');
  assert.equal(st.ui.stage.type, 'event');
  assert.equal(st.ap, 0);
  // 原有 P0 修复仍在
  st.day = 7; st.phase = 'night'; st.ui.stage = { type: 'camp' }; st.ap = 1;
  E.doWatch();
  assert.equal(st.ui.stage.type, 'camp', '第七夜不可守夜绕过兽潮');
});
