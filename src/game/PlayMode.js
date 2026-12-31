/**
 * 完整玩法模式：将 ashwalker.html 规则引擎与 Canvas 玩法 UI 接入 Game 主循环。
 * 起始三界面（loading / start / origin）仍由 Ardot spec 驱动；
 * 确认出身后进入本模块，并接入 IAA 广告桥（revive / energy / supply_next / replay / lobby / result）。
 */
import * as engine from './engine.js';
import { canRevive, canEnergyAd, grantEnergyAd, reviveFromAd, startNewRun, finalizePendingDeath, IAA_TEXT } from './engine-iaa.js';
import { AshenIAA } from '../ads/AshenIAA.js';
import { draw, drawPrep, hitTestButtons, VW } from '../ui/GameCanvasUI.js';
import { readLastOrigin } from '../ui/RuntimeState.js';
import * as V10 from './v10-engine.js';

const ORIGIN_MAP = {
  scavenger: 'scav', scav: 'scav', deserter: 'deserter', doctor: 'medic', medic: 'medic',
  waterworker: 'waterworker', rustrunner: 'rustrunner', surveyor: 'surveyor', nightwalker: 'nightwalker'
};
/* V2.2 PATCH BEGIN · 行囊道具中文名 */
const ITEM_LABEL = { food: '口粮', water: '净水', med: '急救包', bandage: '绷带' };
/* V2.2 PATCH END */

export function initPlayMode(game) {
  const storage = _wxStorage();
  const uiState = {
    scrollY: 0, modal: null, mapSelected: '', outcome: null,
    toastText: '', toastUntil: 0, buttons: [],
    adLoading: false, deathSource: '', pendingDeathSource: '',
    lastOrigin: readLastOrigin(),
    iaaState: { supplyClaimed: false, canSupply: false, mock: false, lastError: '', bannerHeight: 0 },
    /* V2.10：整备屏 / 地图页签 / 高威胁确认 / 隐藏图 */
    prep: null, prepScrollY: 0, prepScrollMax: 0, prepRect: null,
    mapTab: 'main', higherAsk: ''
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

/** V2.10：进入开局整备屏（深度 / 出身 / 协议），确认后才真正开局 */
export function enterPrep(game, originKey = null) {
  const ui = game.uiState;
  const arch = V10.loadArchive();
  const unlockedO = V10.unlockedOrigins(arch);
  const unlockedD = V10.unlockedDepths(arch);
  let origin = originKey || game.state.selectedOrigin || ui.lastOrigin || 'scavenger';
  origin = ORIGIN_MAP[origin] || (V10.ORIGINS_EXTRA[origin] ? origin : 'scav');
  if (!unlockedO.includes(origin)) origin = 'scav';
  const depth = unlockedD.length ? Math.max.apply(null, unlockedD) : 1;
  const prev = ui.prep;
  ui.prep = {
    origin,
    depth,
    protocols: prev && Array.isArray(prev.protocols) ? prev.protocols.slice() : [],
    step: 'depth',
    picker: false
  };
  ui.prepScrollY = 0;
  ui.prepScrollMax = 0;
  ui.modal = null;
  ui.outcome = null;
  ui.depart = null;
  ui.merchantConfirm = null;
  ui.scrollY = 0;
  ui.modalScrollY = 0;
  ui.combatScrollY = 0;
  ui.mapTab = 'main';
  ui.higherAsk = '';
  ui.mapSelected = '';
  game.play = true;
  game.engineState = engine.getState();
  game.stopBootLoop();
  game.iaa.syncBanner(null);
  game.render();
  return true;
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
  /* V2.2 / V2.3 PATCH BEGIN */
  game.uiState.depart = null;
  game.uiState.merchantConfirm = null;
  game.uiState.combatScrollY = 0;
  game.uiState.modalScrollY = 0;
  /* V2.2 / V2.3 PATCH END */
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
  const top = game.contentTop !== undefined ? game.contentTop : game.safeArea.top;
  const capsuleBox = game.capsuleBox ? {
    left: (game.capsuleBox.left - a.ox) / a.k,
    right: (game.capsuleBox.right - a.ox) / a.k,
    top: (game.capsuleBox.top - top) / a.k,
    bottom: (game.capsuleBox.bottom - top) / a.k
  } : null;
  /* V2.10：开局整备屏（尚未进入本局） */
  if (ui.prep) {
    ctx.save();
    ctx.translate(a.ox, top);
    ctx.scale(a.k, a.k);
    drawPrep(ctx, { w: VW, h: a.innerH / a.k }, ui.prep, ui, capsuleBox);
    ctx.restore();
    return { mode: 'play', scene: 'prep', day: 0 };
  }
  if (ui._lastModal !== ui.modal) { ui._lastModal = ui.modal; ui.modalScrollY = 0; }
  /* V2.2 / V2.3 PATCH BEGIN · 进入黑市舞台时重置面板滚动与确认浮层 */
  const stageKey = st && st.ui && st.ui.stage ? `${st.ui.stage.type}:${st.ui.stage.locId || ''}` : '';
  if (ui._lastStage !== stageKey) {
    ui._lastStage = stageKey;
    if (stageKey.startsWith('merchant')) { ui.modalScrollY = 0; ui.merchantConfirm = null; }
  }
  if (!st || !st.combat) ui.combatScrollY = 0;
  /* V2.2 / V2.3 PATCH END */
  game.engineState = st;
  ui.iaa = game.iaa;
  ui.iaaState.mock = game.iaa.mock;
  ui.iaaState.canSupply = true;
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

/* 拖动滚动按帧合并：touchmove 频率高于刷新率，逐事件同步重绘会掉帧；
   每帧最多重绘一次，点击前先把待绘帧同步落下，保证命中坐标最新。 */
function _rafFn() {
  if (typeof globalThis.requestAnimationFrame === 'function') return cb => globalThis.requestAnimationFrame(cb);
  const wx = globalThis.wx;
  if (wx && typeof wx.requestAnimationFrame === 'function') return cb => wx.requestAnimationFrame(cb);
  return null;
}
function _scheduleDragRender(game) {
  if (game._dragRaf) return;
  const raf = _rafFn();
  if (!raf) { game.render(); return; }
  const token = { done: false };
  game._dragRaf = token;
  raf(() => {
    if (token.done) return;
    token.done = true;
    if (game._dragRaf === token) game._dragRaf = null;
    if (game.play) game.render();
  });
}
function _flushDragRender(game) {
  const token = game._dragRaf;
  if (!token) return;
  token.done = true;
  game._dragRaf = null;
  if (game.play) game.render();
}

export function handlePlayTap(game, clientX, clientY) {
  // 广告播放与请求期间冻结游戏输入，防止状态错位
  if (game.uiState.adLoading || game.iaa.busy) return null;
  _flushDragRender(game);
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
  /* V2.10：整备屏滚动 */
  if (ui.prep) {
    const max = ui.prepScrollMax || 0;
    if (!max) return false;
    const before = ui.prepScrollY || 0;
    ui.prepScrollY = Math.max(0, Math.min(max, before - dy / game.adapt.k));
    if (ui.prepScrollY !== before) { _scheduleDragRender(game); return true; }
    return false;
  }
  /* V2.2 / V2.3 PATCH BEGIN · 战斗弹窗与黑市面板滚动 */
  const st = game.engineState || engine.getState();
  if (st && st.combat) {
    const max = ui.combatScrollMax || 0;
    if (!max) return false;
    const before = ui.combatScrollY || 0;
    ui.combatScrollY = Math.max(0, Math.min(max, before - dy / game.adapt.k));
    if (ui.combatScrollY !== before) { _scheduleDragRender(game); return true; }
    return false;
  }
  if (st && st.ui && st.ui.stage && st.ui.stage.type === 'merchant') {
    const max = ui.modalScrollMax || 0;
    if (!max) return false;
    const before = ui.modalScrollY || 0;
    ui.modalScrollY = Math.max(0, Math.min(max, before - dy / game.adapt.k));
    if (ui.modalScrollY !== before) { _scheduleDragRender(game); return true; }
    return false;
  }
  /* V2.2 / V2.3 PATCH END */
  if (ui.modal) {
    const max = ui.modalScrollMax || 0;
    if (!max) return false;
    const before = ui.modalScrollY || 0;
    ui.modalScrollY = Math.max(0, Math.min(max, before - dy / game.adapt.k));
    if (ui.modalScrollY !== before) { _scheduleDragRender(game); return true; }
    return false;
  }
  if (!ui.scrollMax) return false;
  const before = ui.scrollY;
  ui.scrollY = Math.max(0, Math.min(ui.scrollMax, ui.scrollY - dy / game.adapt.k));
  if (ui.scrollY !== before) { _scheduleDragRender(game); return true; }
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
  /* V2.10：再来一局先回整备屏（可改深度 / 出身 / 协议） */
  ui.modal = null;
  ui.outcome = null;
  ui.scrollY = 0;
  ui.deathSource = '';
  ui.pendingDeathSource = '';
  ui.depart = null;
  ui.merchantConfirm = null;
  ui.combatScrollY = 0;
  ui.modalScrollY = 0;
  ui.iaaState.supplyClaimed = false;
  enterPrep(game, ORIGIN_MAP[last] || 'scav');
}

function _layerGroupOf(loc) {
  const code = (loc && loc.code) || '';
  if (/^E/.test(code)) return { id: 'well' };
  if (/^F/.test(code)) return { id: 'corridor' };
  if (/^G/.test(code)) return { id: 'longnight' };
  return { id: 'surface' };
}
function _isHighThreatLoc(loc) { return _layerGroupOf(loc).id !== 'surface'; }

function dispatchAction(game, btn) {
  const ui = game.uiState;
  const act = btn.act;
  /* V2.10 PATCH BEGIN · 整备屏动作 */
  if (ui.prep) {
    const prep = ui.prep;
    if (act === 'prepDepth') {
      const arch = V10.loadArchive();
      if (btn.depth === prep.depth) { game.render(); return; }
      if (!V10.depthUnlocked(btn.depth, arch)) {
        const prevD = V10.DEPTHS[btn.depth - 1];
        showToast(game, `尚未解锁：需完成 ${prevD ? prevD.key + ' ' + prevD.name + ' 最终日成功' : '前序深度'}`);
        return;
      }
      prep.depth = btn.depth;
      game.render();
      return;
    }
    if (act === 'prepStep') {
      prep.step = btn.step === 'protocol' ? 'protocol' : 'depth';
      prep.picker = false;
      ui.prepScrollY = 0;
      game.render();
      return;
    }
    if (act === 'prepOriginOpen') {
      prep.picker = true;
      ui.prepScrollY = 0;
      game.render();
      return;
    }
    if (act === 'prepOriginClose') {
      prep.picker = false;
      ui.prepScrollY = 0;
      game.render();
      return;
    }
    if (act === 'prepOrigin') {
      const arch = V10.loadArchive();
      if (!V10.originUnlocked(btn.originId, arch)) {
        showToast(game, `尚未解锁：${V10.originUnlockText(btn.originId)}`);
        return;
      }
      prep.origin = btn.originId;
      prep.picker = false;
      ui.prepScrollY = 0;
      game.render();
      return;
    }
    if (act === 'prepProtocol') {
      const av = V10.archiveView();
      const item = av.protocols.find(p => p.id === btn.pid);
      if (!item) return;
      if (!item.unlocked) { showToast(game, `尚未解锁：${item.unlockText}`); return; }
      const idx = prep.protocols.indexOf(btn.pid);
      if (idx >= 0) prep.protocols.splice(idx, 1);
      else if (prep.protocols.length >= av.slots) { showToast(game, `整备位已满（R 级当前 ${av.slots} 位）`); return; }
      else prep.protocols.push(btn.pid);
      game.render();
      return;
    }
    if (act === 'prepBack') {
      if (prep.picker) { prep.picker = false; ui.prepScrollY = 0; game.render(); return; }
      if (prep.step !== 'depth') { prep.step = 'depth'; ui.prepScrollY = 0; game.render(); return; }
      ui.prep = null;
      game.play = false;
      game.state.scene = 'origin';
      game.state.briefingSeen = false;
      game.state.overlay = null;
      if (game.iaa) game.iaa.syncBanner('origin');
      game.render();
      return;
    }
    if (act === 'prepStart') {
      const p = prep;
      const st = startNewRun(game.iaa, p.origin, { depth: p.depth, protocols: p.protocols.slice() });
      if (!st) { showToast(game, '无法开始流放。'); return; }
      _rememberOrigin(game, p.origin);
      ui.prep = null;
      ui.modal = null;
      ui.outcome = null;
      ui.depart = null;
      ui.merchantConfirm = null;
      ui.scrollY = 0;
      ui.modalScrollY = 0;
      ui.combatScrollY = 0;
      ui.mapTab = 'main';
      ui.higherAsk = '';
      ui.mapSelected = '';
      ui.iaaState.supplyClaimed = false;
      game.engineState = st;
      game.render();
      return;
    }
    return;
  }
  /* V2.10 PATCH END */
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
  if (act === 'archive') { ui.modal = 'archive'; ui.modalScrollY = 0; game.render(); return; }
  if (act === 'map') {
    ui.modal = 'map'; ui.mapTab = 'main'; ui.higherAsk = '';
    ui.mapSelected = engine.getState().flags.lastMapLoc || engine.LOCATIONS[0].id;
    ui.modalScrollY = 0;
    game.render();
    return;
  }
  if (act === 'log') { ui.modal = 'log'; game.render(); return; }
  if (act === 'help') { ui.modal = 'help'; game.render(); return; }
  if (act === 'mapTab') { ui.mapTab = btn.tab === 'hidden' ? 'hidden' : 'main'; ui.higherAsk = ''; ui.modalScrollY = 0; game.render(); return; }
  if (act === 'mapSelect') { ui.mapSelected = btn.locId; ui.higherAsk = ''; game.render(); return; }
  if (act === 'higherBack') { ui.higherAsk = ''; game.render(); return; }
  if (act === 'higherGo') {
    const locId = btn.locId || ui.mapSelected;
    const loc = (engine.LOCATIONS || []).find(l => l.id === locId);
    const grp = loc ? _layerGroupOf(loc) : null;
    ui.higherAsk = '';
    if (loc && grp) {
      const st = engine.getState();
      if (!st.higherAck) st.higherAck = {};
      st.higherAck[grp.id] = true;
      engine.saveGame();
    }
    ui.modal = 'depart';
    ui.depart = engine.recommendedSelection(engine.getState(), locId);
    ui.modalScrollY = 0;
    game.render();
    return;
  }
  if (act === 'mapGo') {
    /* V2.2 PATCH BEGIN · 地图「前往」先打开出发准备，确认后才扣行动点 */
    /* V2.10：深层高威胁地点先弹确认卡（每层每局一次） */
    const _stMap = engine.getState();
    const _locGo = (engine.LOCATIONS || []).find(l => l.id === btn.locId);
    if (_locGo && _isHighThreatLoc(_locGo)) {
      const _grp = _layerGroupOf(_locGo);
      if (_grp && !(_stMap.higherAck && _stMap.higherAck[_grp.id])) {
        ui.higherAsk = _locGo.id;
        ui.mapSelected = _locGo.id;
        ui.modalScrollY = 0;
        game.render();
        return;
      }
    }
    ui.modal = 'depart';
    ui.depart = engine.recommendedSelection(engine.getState(), btn.locId);
    ui.modalScrollY = 0;
    game.render();
    return;
    /* V2.2 PATCH END */
  }
  /* V2.10 PATCH BEGIN · 隐藏地图动作 */
  if (act === 'hiddenEnter') {
    const r = V10.enterHidden(btn.mapId);
    if (!r.ok) { showToast(game, r.reason || '无法进入隐藏地图。'); return; }
    ui.modal = null;
    ui.scrollY = 0;
    ui.modalScrollY = 0;
    game.engineState = engine.getState();
    game.render();
    return;
  }
  if (act === 'hiddenPoint') {
    const r = V10.chooseHiddenPoint(btn.mapId, btn.index);
    if (!r.ok) { showToast(game, r.reason || '无法探索该点。'); return; }
    ui.modal = null;
    ui.scrollY = 0;
    game.render();
    return;
  }
  if (act === 'hiddenGuard') {
    const r = V10.hiddenGuard(btn.mapId);
    if (!r.ok) { showToast(game, r.reason || '无法开始战斗。'); return; }
    ui.combatScrollY = 0;
    game.engineState = engine.getState();
    game.render();
    return;
  }
  if (act === 'hiddenChest') {
    const r = V10.claimHiddenChest(btn.mapId);
    if (!r.ok) { showToast(game, r.reason || '无法打开宝箱。'); return; }
    showToast(game, r.cleared ? '宝箱已打开，隐藏地图本局已完整清空。' : '宝箱已打开。');
    game.render();
    return;
  }
  if (act === 'hiddenExclusive') {
    const r = V10.claimHiddenExclusive(btn.mapId);
    if (!r.ok) { showToast(game, r.reason || '无法领取专属选项。'); return; }
    showToast(game, '专属选项已领取。');
    game.render();
    return;
  }
  if (act === 'hiddenLeave') {
    V10.leaveHidden();
    ui.scrollY = 0;
    game.engineState = engine.getState();
    game.render();
    return;
  }
  /* V2.10 PATCH END */
  /* SITE PATCH BEGIN */
  if (act === 'sitePoint') {
    engine.chooseSitePoint(btn.pointId);
    ui.scrollY = 0;
    ui.modalScrollY = 0;
    ui.merchantConfirm = null;
    game.render();
    return;
  }
  if (act === 'siteLeave') { engine.leaveSite(); ui.scrollY = 0; game.render(); return; }
  /* SITE PATCH END */

  /* V2.2 PATCH BEGIN · 出发准备 / 工作台合成 */
  /* V2.5 PATCH BEGIN · 属性分配弹窗 / 护甲选择 / 护甲缝制 */
  if (act === 'attrMenu') { ui.modal = 'attr'; ui.modalScrollY = 0; game.render(); return; }
  if (act === 'allocAttr') {
    const r = engine.allocAttr(btn.key);
    if (!r.ok && r.reason) { showToast(game, r.reason); return; }
    game.render();
    return;
  }
  if (act === 'departArmor') {
    if (ui.depart) ui.depart.armorId = btn.armorId || '';
    game.render();
    return;
  }
  if (act === 'craftArmor') {
    const r = engine.craftArmor(btn.armorId);
    if (!r.ok && r.reason) { showToast(game, r.reason); return; }
    game.render();
    return;
  }
  /* V2.5 PATCH END */
  if (act === 'departWeapon') {
    if (ui.depart) ui.depart.weaponId = btn.weaponId;
    game.render();
    return;
  }
  if (act === 'departItemAdd' || act === 'departItemSub') {
    const d = ui.depart;
    if (!d || !btn.key) return;
    const st = engine.getState();
    const cur = Math.max(0, Math.floor(Number(d.items[btn.key]) || 0));
    if (act === 'departItemAdd') {
      if (engine.selectionTotal(d.items) >= 3) { showToast(game, '行囊只有 3 格：请先减少其他道具。'); return; }
      const stock = Math.max(0, Math.floor(Number(st[btn.key]) || 0));
      if (cur >= stock) { showToast(game, `仓库里的${ITEM_LABEL[btn.key] || btn.key}不够了。`); return; }
      d.items[btn.key] = cur + 1;
    } else {
      d.items[btn.key] = Math.max(0, cur - 1);
    }
    game.render();
    return;
  }
  if (act === 'departReset') {
    if (ui.depart) ui.depart = engine.recommendedSelection(engine.getState(), ui.depart.locId);
    game.render();
    return;
  }
  if (act === 'departCancel') {
    ui.modal = 'map';
    ui.modalScrollY = 0;
    game.render();
    return;
  }
  if (act === 'departConfirm') {
    if (!ui.depart) return;
    const r = engine.confirmDeparture(ui.depart);
    if (r.ok) {
      ui.modal = null;
      ui.depart = null;
      ui.scrollY = 0;
      ui.modalScrollY = 0;
      game.render();
    } else {
      showToast(game, r.reason || '无法出发。');
    }
    return;
  }
  if (act === 'craftMenu') { ui.modal = 'craft'; ui.modalScrollY = 0; game.render(); return; }
  if (act === 'craftWeapon') {
    const r = engine.craftWeapon(btn.weaponId);
    if (!r.ok && r.reason) showToast(game, r.reason);
    else game.render();
    return;
  }
  /* V2.2 PATCH END */

  /* V2.2 PATCH BEGIN · 二级战斗弹窗动作 */
  if (act === 'combatAttack' || act === 'combatFist') {
    const r = engine.combatAttack(act === 'combatFist');
    if (!r.ok && r.reason) { showToast(game, r.reason); return; }
    if (engine.getState().combat) ui.combatScrollY = 0;
    game.render();
    return;
  }
  if (act === 'combatHealMed' || act === 'combatHealBandage') {
    const r = engine.combatHeal(act === 'combatHealMed' ? 'med' : 'bandage');
    if (!r.ok && r.reason) { showToast(game, r.reason); return; }
    if (engine.getState().combat) ui.combatScrollY = 0;
    game.render();
    return;
  }
  /* V2.10：应急止血（每场 1 次 +4 HP，敌方立即行动） */
  if (act === 'combatStopBleed') {
    if (typeof engine.combatStopBleed !== 'function') { showToast(game, '当前版本不支持应急止血。'); return; }
    const r = engine.combatStopBleed();
    if (!r || !r.ok) { showToast(game, (r && r.reason) || '无法使用应急止血。'); return; }
    if (engine.getState().combat) ui.combatScrollY = 0;
    game.render();
    return;
  }
  if (act === 'combatRetreat') {
    const r = engine.combatRetreat();
    if (!r.ok && r.reason) { showToast(game, r.reason); return; }
    if (engine.getState().combat) ui.combatScrollY = 0;
    game.render();
    return;
  }
  if (act === 'combatClose') {
    engine.closeCombat();
    ui.combatScrollY = 0;
    ui.scrollY = 0;
    game.render();
    return;
  }
  /* V2.2 PATCH END */

  /* V2.3 PATCH BEGIN · 黑市商人交易面板动作 */
  if (act === 'closeMerchant') {
    ui.merchantConfirm = null;
    ui.modalScrollY = 0;
    ui.scrollY = 0;
    engine.closeMerchant();
    game.render();
    return;
  }
  if (act === 'merchantBuyItem') {
    const r = engine.buyItem(btn.key);
    showToast(game, r.ok ? `买入成功（−${r.price} 瓶盖）。` : (r.reason || '无法购买。'));
    return;
  }
  if (act === 'merchantSellItem') {
    const r = engine.sellItem(btn.key);
    showToast(game, r.ok ? `卖出成功（+${r.price} 瓶盖）。` : (r.reason || '无法卖出。'));
    return;
  }
  if (act === 'merchantBuyWeapon') {
    const r = engine.buyWeapon(btn.weaponId);
    showToast(game, r.ok ? `武器已入库（−${r.price} 瓶盖）。` : (r.reason || '无法购买。'));
    return;
  }
  if (act === 'merchantSellWeapon') {
    const st = engine.getState();
    const stt = engine.weaponSellStatus(st, btn.weaponId);
    if (!stt.canSell) { showToast(game, stt.reason || '无法卖出。'); return; }
    if (stt.needsConfirm) {
      ui.merchantConfirm = { weaponId: btn.weaponId };
      game.render();
      return;
    }
    const r = engine.sellWeapon(btn.weaponId);
    showToast(game, r.ok ? `已卖出「${stt.name}」（+${r.price} 瓶盖）。` : (r.reason || '无法卖出。'));
    return;
  }
  if (act === 'merchantCancelSell') { ui.merchantConfirm = null; game.render(); return; }
  if (act === 'merchantConfirmSell') {
    ui.merchantConfirm = null;
    const r = engine.sellWeapon(btn.weaponId);
    showToast(game, r.ok ? `已卖出（+${r.price} 瓶盖）。` : (r.reason || '无法卖出。'));
    return;
  }
  /* V2.3 PATCH END */

  switch (act) {
    case 'explore': ui.modal = 'map'; ui.mapSelected = engine.getState().flags.lastMapLoc || engine.LOCATIONS[0].id; break;
    case 'endDay': engine.endDay(); break;
    case 'search': engine.doSearch(); break;
    case 'water': engine.doGatherWater(); break;
    case 'rest': engine.doRest(); break;
    case 'prep': engine.doPrep(); break;
    case 'choice': {
      engine.chooseEventOption(btn.index);
      const stc = engine.getState();
      if (stc && stc.combat) ui.combatScrollY = 0;
      break;
    }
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
    case 'quickBandage': engine.quickUse('bandage'); break;
    default: break;
  }
  ui.scrollY = 0;
  game.render();
}
