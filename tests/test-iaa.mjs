// IAA 改造守护测试：依据《灰烬行者_IAA小游戏优化与广告接入策划案》V3.0 §3 / §4 / §7.2
import test from 'node:test';
import assert from 'node:assert/strict';
import { AshenIAA } from '../src/ads/AshenIAA.js';
import { AD_PROFILE_KEY, DEFAULT_AD_CONFIG, isPlaceholderUnitId } from '../src/ads/config.js';
import * as E from '../src/game/engine.js';
import * as IA from '../src/game/engine-iaa.js';
import { Game } from '../src/game/Game.js';
import { mockCtx } from './helpers/mock-canvas.mjs';

function store() {
  const m = new Map();
  return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), _map: m };
}

function makeIaa(opts = {}) {
  const s = opts.storage || store();
  let clock = opts.startAt || 1000000;
  return new AshenIAA({
    storage: s,
    now: opts.now || (() => clock),
    config: opts.config,
    host: opts.host,
    mock: opts.mock,
    provider: opts.provider,
    toast: opts.toast || (() => {}),
    onBannerChange: opts.onBannerChange || (() => {}),
    wx: opts.wx,
    track: opts.track
  });
}

function configure(mem = store(), hooks = {}) {
  E.configureEngine({
    storage: mem,
    toast: () => {},
    render: () => {},
    hideMap: () => {},
    showEnd: () => {},
    shouldDeferEnd: () => false,
    ...hooks
  });
}

function makeGame(w = 375, h = 812, top = 44, bottom = 812) {
  return new Game({ ctx: mockCtx(), screenWidth: w, screenHeight: h, safeArea: { top, bottom }, renderDpr: 3 });
}

/** 点击当前 uiState.buttons 中指定 act（必要时滚动内容区） */
function tapAct(game, act) {
  let btn = game.uiState.buttons.find(b => b.act === act && !b.disabled);
  assert.ok(btn, `按钮 ${act} 不存在或禁用`);
  const r = game.adapt;
  const cr = game.uiState.contentRect;
  if (btn.layer === 'content') {
    const origY = btn.y + game.uiState.scrollY;
    const delta = origY + btn.h / 2 - (cr.y + cr.h / 2);
    if (Math.abs(delta) > 4) {
      game.handleDrag(-delta * r.k);
      btn = game.uiState.buttons.find(b => b.act === act && !b.disabled);
    }
  }
  const hit = game.handleTap(r.ox + (btn.x + btn.w / 2) * r.k, game.safeArea.top + (btn.y + btn.h / 2) * r.k);
  assert.ok(hit, `点击 ${act} 未命中`);
  return hit;
}

const flush = () => new Promise(r => setTimeout(r, 0));

test('默认 host 且宿主/真实广告位缺失：全部广告位禁用，不伪接入', async () => {
  const iaa = makeIaa();
  await iaa.init();
  assert.equal(iaa.provider, 'disabled');
  assert.equal(iaa.enabled, false);
  for (const key of Object.keys(DEFAULT_AD_CONFIG.placements)) {
    assert.ok(isPlaceholderUnitId(iaa.config.placements[key].unitId));
    assert.equal(iaa.isAvailable(key), false, `${key} 不应可用`);
  }
  const reward = await iaa.requestReward('energy', {});
  assert.equal(reward.granted, false);
  assert.equal(reward.reason, 'not_supported');
});

test('注入宿主 + 真实 unitId 时启用；mock 必须显式开启并带标识', async () => {
  const host = {
    async showRewarded() { return { completed: true }; },
    async showInterstitial() { return { shown: true }; },
    async showBanner() { return { shown: true }; }
  };
  const cfg = { placements: { energy: { unitId: 'REAL-ENERGY-001' } } };
  const iaa = makeIaa({ host, config: cfg });
  assert.equal(iaa.provider, 'host');
  assert.equal(iaa.isAvailable('energy'), true);
  assert.equal(iaa.isAvailable('revive'), false);

  const mock = makeIaa({ mock: true });
  assert.equal(mock.provider, 'mock');
  assert.equal(mock.mock, true);
  const res = await mock.requestReward('energy', {});
  assert.equal(res.granted, true);
  assert.equal(res.mock, true);
});

test('激励视频：仅 completed=true 发奖一次；提前关闭 / 无填充 / 错误不扣次数', async () => {
  let mode = 'completed';
  const host = {
    async showRewarded() {
      if (mode === 'completed') return { completed: true };
      if (mode === 'no_fill') return { completed: false, reason: 'no_fill' };
      if (mode === 'error') return { completed: false, reason: 'error' };
      return { completed: false, reason: 'closed_early' };
    }
  };
  const iaa = makeIaa({ host, config: { placements: { energy: { unitId: 'REAL-ENERGY' } } } });
  let grants = 0;
  const eligible = () => grants === 0;
  const run = () => iaa.requestReward('energy', { eligible, grant: () => { grants += 1; } });

  mode = 'closed_early';
  let r = await run();
  assert.equal(r.granted, false);
  assert.equal(grants, 0);
  mode = 'no_fill';
  r = await run();
  assert.equal(r.reason, 'no_fill');
  assert.equal(grants, 0);
  mode = 'error';
  r = await run();
  assert.equal(r.reason, 'error');
  assert.equal(grants, 0);

  mode = 'completed';
  r = await run();
  assert.equal(r.granted, true);
  assert.equal(grants, 1);
  // 重复请求被 eligible 幂等拦截
  r = await run();
  assert.equal(r.granted, false);
  assert.equal(r.reason, 'ineligible');
  assert.equal(grants, 1);
  assert.equal(iaa.getProfile().totalRewardedCompleted, 1);
});

test('忙碌锁与广告期间输入冻结：并发只产生一次请求与一次发奖', async () => {
  let calls = 0;
  let resolveShow;
  const host = {
    showRewarded() { calls += 1; return new Promise(r => { resolveShow = r; }); }
  };
  const iaa = makeIaa({ host, config: { placements: { energy: { unitId: 'REAL-ENERGY' } } } });
  let grants = 0;
  const p1 = iaa.requestReward('energy', { grant: () => { grants += 1; } });
  const p2 = iaa.requestReward('energy', { grant: () => { grants += 1; } });
  assert.equal(iaa.busy, true);
  assert.equal(p2 === undefined, false);
  resolveShow({ completed: true });
  const [r1, r2] = await Promise.all([p1, p2]);
  assert.equal(r1.granted, true);
  assert.equal(r2.reason, 'busy');
  assert.equal(calls, 1);
  assert.equal(grants, 1);

  const game = makeGame();
  game.play = true;
  game.uiState.adLoading = true;
  assert.equal(game.handleTap(100, 100), null);
});

test('插屏硬频控：至少 2 局、每 2 局最多 1 次、间隔 >= 120 秒', async () => {
  let shown = 0;
  const host = {
    async showInterstitial() { shown += 1; return { shown: true }; }
  };
  const iaa = makeIaa({
    host,
    config: { placements: { replay: { unitId: 'REAL-REPLAY' } } },
    startAt: 1000000
  });
  assert.equal((await iaa.maybeShowInterstitial('replay')).reason, 'min_runs');
  iaa.markRunCompleted(); // 第 1 局
  assert.equal((await iaa.maybeShowInterstitial('replay')).reason, 'min_runs');
  iaa.markRunCompleted(); // 第 2 局
  assert.equal((await iaa.maybeShowInterstitial('replay')).shown, true);
  assert.equal(shown, 1);
  // 同局再次点击不重复
  assert.equal((await iaa.maybeShowInterstitial('replay')).reason, 'min_games_between');
  // 第 3 局仍不展示
  iaa.markRunCompleted();
  assert.equal((await iaa.maybeShowInterstitial('replay')).reason, 'min_games_between');
  // 第 4 局但间隔不足 120 秒
  iaa.markRunCompleted();
  assert.equal((await iaa.maybeShowInterstitial('replay')).reason, 'interval');
  assert.equal(shown, 1);
});

test('Banner 生命周期：仅 lobby / result，无填充隐藏，离开立即隐藏', async () => {
  const shownPlacements = [];
  const host = {
    async showBanner({ placement }) {
      if (placement === 'result') return { shown: false, reason: 'no_fill' };
      shownPlacements.push(placement);
      return { shown: true, bannerHeight: 50 };
    },
    async hideBanner({ placement }) { shownPlacements.push(`hide:${placement}`); }
  };
  const iaa = makeIaa({
    host,
    config: { placements: { lobby: { unitId: 'REAL-LOBBY' }, result: { unitId: 'REAL-RESULT' } } }
  });
  let height = 0;
  iaa.onBannerChange = info => { height = info.height; };
  await iaa.syncBanner('start');
  assert.equal(height, 50);
  await iaa.syncBanner('origin');
  assert.equal(height, 0);
  await iaa.syncBanner('end');
  assert.equal(height, 0); // 无填充不留空容器
  await iaa.hideAllBanners();
  assert.deepEqual(shownPlacements, ['lobby', 'hide:lobby']);
});

test('第 7 夜守夜被禁用，第 1–6 夜保持原规则', () => {
  configure();
  const st = E.createState('scav');
  st.phase = 'night';
  st.ui.stage = { type: 'camp' };
  st.ap = 2;
  st.day = 6;
  E.setState(st);
  assert.equal(IA.isWatchAllowed(st), true);
  E.doWatch();
  assert.equal(st.ui.stage.type, 'result');

  E.setState(E.createState('scav'));
  const st7 = E.getState();
  st7.day = 7;
  st7.phase = 'night';
  st7.ui.stage = { type: 'camp' };
  st7.ap = 2;
  E.doWatch();
  assert.equal(st7.ui.stage.type, 'camp');
  assert.equal(IA.isWatchAllowed(st7), false);
  assert.equal(st7.ap, 2);
});

test('应急配给：AP 上限临时 4、读档保留、次日回 3、每日 1 次 / 每局 3 次', () => {
  const mem = store();
  configure(mem);
  const iaa = makeIaa({ storage: mem, mock: true });
  E.setState(E.createState('scav'));
  const st = E.getState();
  assert.equal(IA.canEnergyAd(st, iaa), true);
  IA.grantEnergyAd(st);
  assert.equal(st.ap, 4);
  assert.equal(IA.effectiveMaxAp(st), 4);
  assert.equal(IA.canEnergyAd(st, iaa), false);
  const loaded = E.loadGame();
  assert.equal(loaded.ap, 4);
  assert.equal(loaded.ads.energyDay, 1);
  assert.equal(loaded.ads.energyRuns, 1);

  st.ap = 0;
  E.endDay();
  E.enterNight();
  E.advanceMorning(); // 确定性天亮，避免 doSleep 夜袭随机分支
  assert.equal(E.getState().day, 2);
  assert.equal(E.getState().ap, 3);
  assert.equal(IA.effectiveMaxAp(E.getState()), 3);
  assert.equal(IA.canEnergyAd(E.getState(), iaa), true);

  IA.grantEnergyAd(E.getState());
  assert.equal(E.getState().ads.energyRuns, 2);
  E.getState().day = 3;
  IA.grantEnergyAd(E.getState());
  assert.equal(E.getState().ads.energyRuns, 3);
  assert.match(IA.energyAdStatus(E.getState(), iaa).text, /本局补给次数已用完/);
});

test('复活分流：非夜袭回营地 AP>=1；夜袭直接天亮；每局仅 1 次；放弃走最终结算', () => {
  const mem = store();
  let ended = 0;
  configure(mem, {
    shouldDeferEnd: st => st.ads.revivesUsed < 1,
    showEnd: () => { ended += 1; }
  });
  const iaa = makeIaa({ storage: mem, mock: true });
  E.setState(E.createState('scav'));
  const st = E.getState();
  st.hp = 0;
  st.satiety = 5;
  st.hydration = 5;
  st.ap = 0;
  E.finishGame('dead', '饥渴');
  assert.equal(ended, 0); // 挂起，未最终结算
  assert.equal(mem.getItem(E.SAVE_KEY), null); // over=true 不写盘
  assert.equal(IA.canRevive(st, iaa), true);
  assert.equal(IA.reviveFromAd(iaa, 'other'), true);
  assert.equal(st.over, false);
  assert.equal(st.outcome, null);
  assert.equal(st.hp, Math.ceil(st.maxHp * 0.40));
  assert.equal(st.satiety, 30);
  assert.equal(st.hydration, 30);
  assert.equal(st.ap, 1);
  assert.equal(st.ui.stage.type, 'camp');
  assert.equal(IA.canRevive(st, iaa), false);

  // 第二次死亡直接最终结算
  E.finishGame('dead', '再次倒下');
  assert.equal(ended, 1);

  // 夜袭来源：直接天亮结算，不发战利品、不重掷
  configure(mem, { shouldDeferEnd: () => true, showEnd: () => { ended += 1; } });
  E.setState(E.createState('scav'));
  const st2 = E.getState();
  st2.day = 4;
  st2.phase = 'night';
  st2.ui.stage = { type: 'raid', raid: { name: '掠夺者', power: 30 } };
  st2.hp = 0;
  E.finishGame('dead', '夜袭');
  assert.equal(IA.reviveFromAd(iaa, 'raid'), true);
  assert.equal(st2.ui.stage.type, 'result');
  assert.equal(st2.ui.stage.next, 'wake');
  assert.equal(ended, 1);

  // 放弃复活：走最终结算并记录最佳成绩
  configure(mem, { shouldDeferEnd: () => true, showEnd: () => { ended += 1; } });
  E.setState(E.createState('scav'));
  E.getState().hp = 0;
  E.finishGame('dead', '放弃测试');
  assert.equal(IA.finalizePendingDeath(), true);
  assert.equal(ended, 2);
  assert.ok(mem.getItem(E.BEST_KEY));
});

test('启程补给：结算领取 1 次、下一局新开局生效、9 上限截断、恢复旧存档不消耗', () => {
  const mem = store();
  configure(mem);
  const iaa = makeIaa({ storage: mem, mock: true });
  iaa.grantPendingSupply();
  assert.deepEqual(iaa.getProfile().pendingSupply, { food: 1, water: 1 });
  assert.equal(iaa.getProfile().totalRewardedCompleted, 0);
  // 不叠加
  iaa.grantPendingSupply();
  assert.deepEqual(iaa.getProfile().pendingSupply, { food: 1, water: 1 });

  E.setState(E.createState('scav'));
  E.getState().food = 9;
  E.getState().water = 8;
  E.saveGame();
  const resumed = E.resumeRun();
  assert.equal(resumed.food, 9); // 恢复旧局不消耗 pendingSupply
  assert.deepEqual(iaa.getProfile().pendingSupply, { food: 1, water: 1 });

  const fresh = IA.startNewRun(iaa, 'scav');
  assert.equal(fresh.food, 3); // scav 初始口粮 2 + 启程补给 1
  assert.equal(fresh.water, 3); // scav 初始净水 2 + 启程补给 1
  assert.deepEqual(iaa.getProfile().pendingSupply, { food: 0, water: 0 });
  // 9 上限截断由 engine.applyEffects 保证
  E.setState(IA.startNewRun(iaa, 'scav'));
  E.applyEffects({ food: 9, water: 9 });
  assert.equal(E.getState().food, 9);
  assert.equal(E.getState().water, 9);
  assert.equal(IA.startNewRun(iaa, 'scav').water, 2);
});

test('端到端 Canvas 点击：白昼应急配给按钮可见可点，广告完成后 AP=4', async () => {
  const game = makeGame();
  game.iaa = makeIaa({ mock: true, config: { mock: { durationMs: 1 } }, onBannerChange: () => {} });
  game.enterPlay('scavenger');
  const btn = game.uiState.buttons.find(b => b.act === 'adEnergy');
  assert.ok(btn, '白昼营地应存在 adEnergy 广告按钮');
  assert.equal(btn.ad, true);
  tapAct(game, 'adEnergy');
  assert.equal(game.uiState.adLoading, true);
  for (let i = 0; i < 40 && game.uiState.adLoading; i++) await flush();
  assert.equal(game.uiState.adLoading, false);
  assert.equal(E.getState().ap, 4);
  assert.equal(E.getState().ads.energyRuns, 1);
});

test('无真实广告位时三处激励入口仍可点击，仅提示未接入、不发奖不扣次数', async () => {
  const game = makeGame();
  game.iaa = makeIaa(); // 默认 host + REPLACE 占位符，provider=disabled
  await game.iaa.init();
  game.enterPlay('scavenger');

  // 白昼营地：应急配给
  const btn = game.uiState.buttons.find(b => b.act === 'adEnergy');
  assert.ok(btn && !btn.disabled, '未接入时应急配给按钮应可点击');
  const { buildStageModel } = await import('../src/ui/GameCanvasUI.js');
  const modelBtn = buildStageModel(E.getState(), game.uiState).buttons.find(b => b.act === 'adEnergy');
  assert.match(modelBtn.hint, /暂未接入/);
  tapAct(game, 'adEnergy');
  await flush();
  assert.equal(game.uiState.adLoading, false);
  assert.equal(E.getState().ap, 3);
  assert.equal(E.getState().ads.energyRuns, 0);
  assert.match(game.uiState.toastText, /广告暂未接入/);

  // 死亡复活面板：复活入口可点但无效，仍可放弃进入最终结算
  E.getState().hp = 0;
  E.finishGame('dead', '未接入复活测试');
  assert.equal(game.uiState.modal, 'revive');
  const reviveBtn = game.uiState.buttons.find(b => b.act === 'adRevive');
  assert.ok(reviveBtn && !reviveBtn.disabled, '未接入时复活广告按钮应可点击');
  tapAct(game, 'adRevive');
  await flush();
  assert.equal(game.uiState.modal, 'revive');
  assert.equal(E.getState().over, true);
  assert.match(game.uiState.toastText, /广告暂未接入/);
  tapAct(game, 'giveUpRevive');
  assert.equal(game.uiState.modal, 'end');

  // 最终结算页：启程补给入口可点但无效
  const supplyBtn = game.uiState.buttons.find(b => b.act === 'adSupply');
  assert.ok(supplyBtn && !supplyBtn.disabled, '未接入时启程补给按钮应可点击');
  tapAct(game, 'adSupply');
  await flush();
  assert.equal(game.uiState.iaaState.supplyClaimed, false);
  assert.deepEqual(game.iaa.getProfile().pendingSupply, { food: 0, water: 0 });
  assert.match(game.uiState.toastText, /广告暂未接入/);
});

test('匿名埋点与存档降级：事件齐全、无 PII；损坏档案不白屏', async () => {
  const mem = store();
  mem.setItem(AD_PROFILE_KEY, '{broken');
  const iaa = makeIaa({ storage: mem, mock: true });
  assert.equal(iaa.getProfile().runsCompleted, 0);
  await iaa.init();
  await iaa.requestReward('revive', {});
  await iaa.syncBanner('start');
  await iaa.syncBanner('origin');
  const names = iaa.events.map(e => e.event);
  for (const key of ['ads_ready', 'ad_request', 'ad_reward_completed', 'reward_granted', 'banner_shown', 'banner_hidden']) {
    assert.ok(names.includes(key), `缺少埋点 ${key}`);
  }
  assert.ok(iaa.events.every(e => !('openid' in e) && !('nickName' in e)));
});
