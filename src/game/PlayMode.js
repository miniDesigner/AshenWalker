/**
 * 完整玩法模式：将 ashwalker.html 规则引擎与 Canvas 玩法 UI 接入 Game 主循环。
 * 起始三界面（loading / start / origin）仍由 Ardot spec 驱动；
 * 确认出身后进入本模块，并接入 IAA 广告桥（revive / energy / supply_next / replay / lobby / result）。
 */
import * as engine from './engine.js';
import { canRevive, canEnergyAd, grantEnergyAd, reviveFromAd, startNewRun, finalizePendingDeath, IAA_TEXT } from './engine-iaa.js';
import { AshenIAA } from '../ads/AshenIAA.js';
import { draw, hitTestButtons, VW } from '../ui/GameCanvasUI.js';
import { readLastOrigin } from '../ui/RuntimeState.js';

const ORIGIN_MAP = { scavenger: 'scav', scav: 'scav', deserter: 'deserter', doctor: 'medic', medic: 'medic' };

export function initPlayMode(game) {
  const storage = _wxStorage();
  const uiState = {
    scrollY: 0, modal: null, mapSelected: '', outcome: null,
    toastText: '', toastUntil: 0, buttons: [],
    adLoading: false, deathSource: '', pendingDeathSource: '',
    lastOrigin: readLastOrigin(),
    iaaState: { supplyClaimed: false, canSupply: false, mock: false, lastError: '', bannerHeight: 0 }
  };
  game.uiState = uiState;
  game.play = false;

  game.iaa = new AshenIAA({
    storage,
    toast: msg => showToast(game, msg),
    onBannerChange: info => {
      uiState.iaaState.bannerHeight = info.height || 0;
      if (game.play) game.render();
    }
  });
  game.iaa.init();
  uiState.iaa = game.iaa;

  engine.configureEngine({
    storage,
    toast: msg => showToast(game, msg),
    render: () => { if (game.play) game.render(); },
    hideMap: () => { uiState.modal = null; },
    shouldDeferEnd: st => {
      if (st.outcome && st.outcome.kind === 'signal') return false;
      if (st.ads && st.ads.revivesUsed >= game.iaa.config.caps.revivePerRun) return false;
      uiState.pendingDeathSource = st.ui && st.ui.stage && st.ui.stage.type === 'raid' ? 'raid' : 'other';
      return true;
    },
    showRevive: () => {
      uiState.deathSource = uiState.pendingDeathSource;
      uiState.modal = 'revive';
      uiState.adLoading = false;
      uiState.iaaState.lastError = '';
      uiState.modalScrollY = 0;
    },
    showEnd: outcome => {
      uiState.modal = 'end';
      uiState.outcome = outcome;
      uiState.scrollY = 0;
      uiState.modalScrollY = 0;
      uiState.iaaState.supplyClaimed = false;
      uiState.iaaState.canSupply = true;
      uiState.iaaState.lastError = '';
      game.iaa.markRunCompleted();
      game.iaa.syncBanner('end');
    }
  });
  return game;
}

function showToast(game, msg) {
  game.uiState.toastText = msg;
  game.uiState.toastUntil = Date.now() + 2600;
  game.render();
}

function _wxStorage() {
  const wx = globalThis.wx;
  if (wx && typeof wx.getStorageSync === 'function' && typeof wx.setStorageSync === 'function') {
    return {
      getItem(k) { try { return wx.getStorageSync(k) || null; } catch { return null; } },
      setItem(k, v) { try { wx.setStorageSync(k, v); } catch {} },
      removeItem(k) { try { wx.removeStorageSync(k); } catch {} }
    };
  }
  try {
    if (typeof localStorage !== 'undefined') return localStorage;
  } catch {}
  return null;
}

function _rememberOrigin(game, originKey) {
  const key = ORIGIN_MAP[originKey] ? originKey : 'scavenger';
  game.uiState.lastOrigin = key;
  try { game.iaa.storage.setItem(LAST_ORIGIN_KEY, key); } catch {}
  return ORIGIN_MAP[key];
}

export function enterPlay(game, originKey = null) {
  const fromKey = originKey || game.state.selectedOrigin || game.uiState.lastOrigin;
  const originId = originKey
    ? (ORIGIN_MAP[originKey] || 'scav')
    : null;
  const st = originId ? startNewRun(game.iaa, originId) : engine.resumeRun();
  if (!st) return false;
  if (originId) _rememberOrigin(game, fromKey);
  game.play = true;
  game.engineState = st;
  game.stopBootLoop();
  game.uiState.scrollY = 0;
  game.uiState.modal = null;
  game.uiState.outcome = null;
  game.uiState.adLoading = false;
  game.uiState.deathSource = '';
  game.uiState.pendingDeathSource = '';
  game.iaa.syncBanner(null);
  game.render();
  return true;
}

export function hasSavedRun() { return engine.hasSave(); }

export function exitPlay(game) {
  game.play = false;
  game.uiState.modal = null;
  game.uiState.outcome = null;
  game.uiState.adLoading = false;
  game.iaa.syncBanner('start');
  game.state.scene = 'start';
  game.render();
}

export function renderPlay(game) {
  const ctx = game.ctx;
  const a = game.adapt;
  const ui = game.uiState;
  const st = engine.getState();
  if (ui._lastModal !== ui.modal) { ui._lastModal = ui.modal; ui.modalScrollY = 0; }
  game.engineState = st;
  ui.iaa = game.iaa;
  ui.iaaState.mock = game.iaa.mock;
  ui.iaaState.canSupply = true;
  const top = game.contentTop !== undefined ? game.contentTop : game.safeArea.top;
  // 把屏幕胶囊避让盒换算到玩法画布局部坐标；仅重叠的 HUD / 弹窗控件使用
  const capsuleBox = game.capsuleBox ? {
    left: (game.capsuleBox.left - a.ox) / a.k,
    right: (game.capsuleBox.right - a.ox) / a.k,
    top: (game.capsuleBox.top - top) / a.k,
    bottom: (game.capsuleBox.bottom - top) / a.k
  } : null;
  ctx.save();
  ctx.translate(a.ox, top);
  ctx.scale(a.k, a.k);
  draw(ctx, { w: VW, h: a.innerH / a.k }, st, ui, capsuleBox);
  if (ui.toastText && Date.now() < ui.toastUntil) {
    const tw = Math.min(VW - 32, Math.max(160, ui.toastText.length * 12 + 32));
    const tx = (VW - tw) / 2;
    const ty = a.innerH / a.k - 140;
    ctx.fillStyle = 'rgba(12,18,14,0.96)';
    ctx.fillRect(tx, ty, tw, 42);
    ctx.strokeStyle = '#ffbf66';
    ctx.lineWidth = 1;
    ctx.strokeRect(tx, ty, tw, 42);
    ctx.fillStyle = '#ffbf66';
    ctx.font = '12px "Microsoft YaHei UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ui.toastText, VW / 2, ty + 21, tw - 20);
  }
  ctx.restore();
  return { mode: 'play', scene: st ? st.ui.stage.type : 'camp', day: st ? st.day : 1 };
}

export function handlePlayTap(game, clientX, clientY) {
  // 广告播放与请求期间冻结游戏输入，防止状态错位
  if (game.uiState.adLoading || game.iaa.busy) return null;
  const a = game.adapt;
  const x = (clientX - a.ox) / a.k;
  const top = game.contentTop !== undefined ? game.contentTop : game.safeArea.top;
  const y = (clientY - top) / a.k;
  const ui = game.uiState;
  const btn = hitTestButtons(ui.buttons, x, y, ui.contentRect, ui.modalRect);
  if (!btn) return null;
  dispatchAction(game, btn);
  return btn;
}

export function handlePlayDrag(game, dy) {
  const ui = game.uiState;
  if (ui.adLoading || game.iaa.busy) return false;
  if (ui.modal) {
    const max = ui.modalScrollMax || 0;
    if (!max) return false;
    const before = ui.modalScrollY || 0;
    ui.modalScrollY = Math.max(0, Math.min(max, before - dy / game.adapt.k));
    if (ui.modalScrollY !== before) { game.render(); return true; }
    return false;
  }
  if (!ui.scrollMax) return false;
  const before = ui.scrollY;
  ui.scrollY = Math.max(0, Math.min(ui.scrollMax, ui.scrollY - dy / game.adapt.k));
  if (ui.scrollY !== before) { game.render(); return true; }
  return false;
}

async function _requestReward(game, placement, { eligible, grant, successText, failureText }) {
  const ui = game.uiState;
  if (ui.adLoading) return { completed: false, granted: false, reason: 'busy' };
  ui.adLoading = true;
  ui.iaaState.lastError = '';
  game.render();
  try {
    const res = await game.iaa.requestReward(placement, {
      eligible,
      grant,
      ctx: { day: engine.getState() ? engine.getState().day : 0, phase: engine.getState() ? engine.getState().phase : '' }
    });
    if (res.granted) {
      if (successText) showToast(game, successText);
      if (placement === 'revive') {
        ui.modal = null;
        ui.outcome = null;
        ui.deathSource = '';
        ui.pendingDeathSource = '';
        ui.scrollY = 0;
      } else if (placement === 'supply_next') {
        ui.iaaState.supplyClaimed = true;
      }
      ui.iaaState.lastError = '';
    } else if (res.reason === 'not_supported') {
      ui.iaaState.lastError = IAA_TEXT.unconfigured;
      showToast(game, IAA_TEXT.unconfigured);
    } else if (res.reason === 'no_fill' || res.reason === 'error' || res.reason === 'timeout') {
      ui.iaaState.lastError = IAA_TEXT.noFill;
      showToast(game, IAA_TEXT.noFill);
    } else if (res.reason === 'closed_early' || res.reason === 'ineligible') {
      ui.iaaState.lastError = failureText || IAA_TEXT.earlyClose;
      showToast(game, failureText || IAA_TEXT.earlyClose);
    }
    return res;
  } finally {
    ui.adLoading = false;
    game.render();
  }
}

async function _handleReplay(game) {
  const ui = game.uiState;
  const last = ui.lastOrigin || 'scavenger';
  ui.adLoading = true;
  game.render();
  try {
    await game.iaa.maybeShowInterstitial('replay', { ctx: 1 });
  } finally {
    ui.adLoading = false;
  }
  await game.iaa.hideAllBanners();
  startNewRun(game.iaa, ORIGIN_MAP[last] || 'scav');
  _rememberOrigin(game, last);
  ui.modal = null;
  ui.outcome = null;
  ui.scrollY = 0;
  ui.deathSource = '';
  ui.pendingDeathSource = '';
  ui.iaaState.supplyClaimed = false;
  game.render();
}

function dispatchAction(game, btn) {
  const ui = game.uiState;
  const act = btn.act;
  if (act === 'closeModal') {
    if (ui.modal !== 'end' && ui.modal !== 'revive') ui.modal = null;
    game.render();
    return;
  }
  if (act === 'restart') {
    engine.clearSave();
    game.iaa.hideAllBanners();
    exitPlay(game);
    return;
  }
  if (act === 'replay') { _handleReplay(game); return; }
  if (act === 'endHelp') { ui.modal = 'help'; ui.modalScrollY = 0; game.render(); return; }
  if (act === 'giveUpRevive') {
    ui.modal = null;
    ui.deathSource = '';
    ui.pendingDeathSource = '';
    ui.iaaState.lastError = '';
    finalizePendingDeath();
    game.render();
    return;
  }
  if (act === 'adRevive') {
    const source = ui.pendingDeathSource || 'other';
    _requestReward(game, 'revive', {
      eligible: () => canRevive(engine.getState(), game.iaa),
      grant: () => reviveFromAd(game.iaa, source),
      successText: '重连成功。别让同一处长夜再收走你一次。',
      failureText: '未完成观看，未恢复行动。仍可选择放弃重连查看结算。'
    });
    return;
  }
  if (act === 'adEnergy') {
    _requestReward(game, 'energy', {
      eligible: () => canEnergyAd(engine.getState(), game.iaa),
      grant: () => grantEnergyAd(engine.getState()),
      successText: '应急配给已送达：行动点 +1。',
      failureText: IAA_TEXT.earlyClose
    });
    return;
  }
  if (act === 'adSupply') {
    _requestReward(game, 'supply_next', {
      eligible: () => !ui.iaaState.supplyClaimed && !game.iaa.getProfile().pendingSupply.food && !game.iaa.getProfile().pendingSupply.water,
      grant: () => game.iaa.grantPendingSupply(),
      successText: '启程补给已存入下一局：口粮 +1、净水 +1。',
      failureText: IAA_TEXT.earlyClose
    });
    return;
  }
  if (act === 'map') { ui.modal = 'map'; ui.mapSelected = engine.getState().flags.lastMapLoc || engine.LOCATIONS[0].id; game.render(); return; }
  if (act === 'log') { ui.modal = 'log'; game.render(); return; }
  if (act === 'help') { ui.modal = 'help'; game.render(); return; }
  if (act === 'mapSelect') { ui.mapSelected = btn.locId; game.render(); return; }
  if (act === 'mapGo') { ui.modal = null; engine.doExplore(btn.locId); ui.scrollY = 0; game.render(); return; }
  /* SITE PATCH BEGIN */
  if (act === 'sitePoint') { engine.chooseSitePoint(btn.pointId); ui.scrollY = 0; game.render(); return; }
  if (act === 'siteLeave') { engine.leaveSite(); ui.scrollY = 0; game.render(); return; }
  /* SITE PATCH END */

  switch (act) {
    case 'explore': ui.modal = 'map'; ui.mapSelected = engine.getState().flags.lastMapLoc || engine.LOCATIONS[0].id; break;
    case 'endDay': engine.endDay(); break;
    case 'search': engine.doSearch(); break;
    case 'water': engine.doGatherWater(); break;
    case 'rest': engine.doRest(); break;
    case 'prep': engine.doPrep(); break;
    case 'choice': engine.chooseEventOption(btn.index); break;
    case 'continue': engine.handleContinue(); break;
    case 'enterNight': engine.enterNight(); break;
    case 'wall': case 'bench': case 'collector': case 'tower': engine.doBuild(act); break;
    case 'fire': engine.doNightFire(); break;
    case 'craft': engine.doCraft(); break;
    case 'sleep': engine.doSleep(); break;
    case 'watch': engine.doWatch(); break;
    case 'raidAct': engine.resolveRaid(btn.raidAct); break;
    case 'quickEat': engine.quickUse('eat'); break;
    case 'quickDrink': engine.quickUse('drink'); break;
    case 'quickHeal': engine.quickUse('heal'); break;
    default: break;
  }
  ui.scrollY = 0;
  game.render();
}
