/**
 * 完整玩法模式：将 ashwalker.html 规则引擎与 Canvas 玩法 UI 接入 Game 主循环。
 * 起始三界面（loading / start / origin）仍由 Ardot spec 驱动；
 * 确认出身后进入本模块，画面、文案、按钮动作与对标 HTML 一致。
 */
import * as engine from './engine.js';
import { draw, hitTestButtons, VW } from '../ui/GameCanvasUI.js';

const ORIGIN_MAP = { scavenger: 'scav', scav: 'scav', deserter: 'deserter', doctor: 'medic', medic: 'medic' };

export function initPlayMode(game) {
  const storage = _wxStorage();
  engine.configureEngine({
    storage,
    toast: msg => { game.uiState.toastText = msg; game.uiState.toastUntil = Date.now() + 2600; game.render(); },
    render: () => { if (game.play) game.render(); },
    hideMap: () => { game.uiState.modal = null; },
    showEnd: outcome => {
      game.uiState.modal = 'end';
      game.uiState.outcome = outcome;
      game.uiState.scrollY = 0;
    }
  });
  game.uiState = { scrollY: 0, modal: null, mapSelected: '', outcome: null, toastText: '', toastUntil: 0, buttons: [] };
  game.play = false;
  return game;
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
  return null; // engine 内置内存 storage
}

export function enterPlay(game, originKey = null) {
  const st = originKey ? engine.startRun(ORIGIN_MAP[originKey] || 'scav') : engine.resumeRun();
  if (!st) return false;
  game.play = true;
  game.engineState = st;
  game.stopBootLoop();
  game.uiState.scrollY = 0;
  game.uiState.modal = null;
  game.uiState.outcome = null;
  game.render();
  return true;
}

export function hasSavedRun() { return engine.hasSave(); }

export function exitPlay(game) {
  game.play = false;
  game.uiState.modal = null;
  game.uiState.outcome = null;
  game.state.scene = 'start';
  game.render();
}

export function renderPlay(game) {
  const ctx = game.ctx;
  const a = game.adapt;
  const ui = game.uiState;
  if (ui._lastModal !== ui.modal) { ui._lastModal = ui.modal; ui.modalScrollY = 0; }
  game.engineState = engine.getState();
  ctx.save();
  ctx.translate(a.ox, game.safeArea.top);
  ctx.scale(a.k, a.k);
  draw(ctx, { w: VW, h: a.innerH / a.k }, engine.getState(), ui);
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
  return { mode: 'play', scene: engine.getState().ui.stage.type, day: engine.getState().day };
}

export function handlePlayTap(game, clientX, clientY) {
  const a = game.adapt;
  const x = (clientX - a.ox) / a.k;
  const y = (clientY - game.safeArea.top) / a.k;
  const ui = game.uiState;
  const btn = hitTestButtons(ui.buttons, x, y, ui.contentRect, ui.modalRect);
  if (!btn) return null;
  dispatchAction(game, btn);
  return btn;
}

export function handlePlayDrag(game, dy) {
  const ui = game.uiState;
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

function dispatchAction(game, btn) {
  const ui = game.uiState;
  const act = btn.act;
  if (act === 'closeModal') {
    if (ui.modal !== 'end') ui.modal = null;
    game.render();
    return;
  }
  if (act === 'restart') {
    engine.clearSave();
    exitPlay(game);
    return;
  }
  if (act === 'map') { ui.modal = 'map'; ui.mapSelected = engine.getState().flags.lastMapLoc || engine.LOCATIONS[0].id; game.render(); return; }
  if (act === 'log') { ui.modal = 'log'; game.render(); return; }
  if (act === 'help') { ui.modal = 'help'; game.render(); return; }
  if (act === 'mapSelect') { ui.mapSelected = btn.locId; game.render(); return; }
  if (act === 'mapGo') { ui.modal = null; engine.doExplore(btn.locId); ui.scrollY = 0; game.render(); return; }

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
