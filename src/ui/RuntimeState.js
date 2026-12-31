// Phase 3 · 运行态注入（§6.4 契约二：运行时值优先于 spec 静态占位）
// 命中白名单与状态分派同源：只有 INTERACTIVE_BINDINGS 中的节点才是按钮，
// HUD 展示型 bind:* 与按钮内文字 txt:* 不得抢占点击。
import { HEALTH_ADVICE_LINES } from '../system/ComplianceSystem.js';
import { ICP_FILING_NO, ICP_ENTITY } from '../system/IcpFiling.js';
import { createGameplayState, explore, campAction, useSupply, advanceTime } from '../game/Gameplay.js';
import { ORIGINS as RUN_ORIGINS, ATTR_DEFAULTS } from '../game/engine.js';
import * as V10 from '../game/v10-engine.js';

/* V2.10：出身选择页展示 7 名出身（3 名初始 + 4 名深度解锁），
   运行态只保留一份顺序 / 绑定名 / 解锁查询口径，spec 与代码同源。 */
export const ORIGIN_ORDER_UI = Object.freeze([
  'scavenger', 'deserter', 'doctor', 'waterworker', 'rustrunner', 'surveyor', 'nightwalker'
]);
/** 页面 key → 引擎（v10）key */
const ORIGIN_TO_V10 = Object.freeze({
  scavenger: 'scav', deserter: 'deserter', doctor: 'medic',
  waterworker: 'waterworker', rustrunner: 'rustrunner', surveyor: 'surveyor', nightwalker: 'nightwalker'
});
/** 页面 key → spec 交互节点名（7 行） */
const ORIGIN_BINDING = Object.freeze({
  scavenger: 'bind:originScavenger', deserter: 'bind:originDeserter', doctor: 'bind:originDoctor',
  waterworker: 'bind:originWaterworker', rustrunner: 'bind:originRustrunner',
  surveyor: 'bind:originSurveyor', nightwalker: 'bind:originNightwalker'
});
/** 旧存档 / 旧出身页写法（scav / medic）与页面 key 互认 */
const ORIGIN_ALIAS = Object.freeze({
  scav: 'scavenger', scavenger: 'scavenger',
  deserter: 'deserter',
  medic: 'doctor', doctor: 'doctor',
  waterworker: 'waterworker', rustrunner: 'rustrunner',
  surveyor: 'surveyor', nightwalker: 'nightwalker'
});
/** 页面 key → Gameplay 轻量状态机仅认识的 3 个初始 key */
const ORIGIN_TO_LEGACY = Object.freeze({
  scavenger: 'scavenger', deserter: 'deserter', doctor: 'doctor',
  waterworker: 'scavenger', rustrunner: 'scavenger', surveyor: 'scavenger', nightwalker: 'scavenger'
});

export const INTERACTIVE_BINDINGS = Object.freeze([
  'bind:startBtn',
  ...ORIGIN_ORDER_UI.map(k => ORIGIN_BINDING[k]),
  'bind:originConfirmBtn',
  'bind:navMap', 'bind:navCamp', 'bind:navBag', 'bind:navLog', 'bind:navSettings'
]);

/** IAA §2.1：默认预选「拾荒客」，并记住上次出身 */
export const LAST_ORIGIN_KEY = 'ashen-walker-last-origin-v1';
let _memoryLastOrigin = null;

export function normalizeOriginKey(v) {
  return ORIGIN_ALIAS[v] || '';
}

export function readLastOrigin() {
  let raw = null;
  try {
    const wx = globalThis.wx;
    raw = wx && wx.getStorageSync ? wx.getStorageSync(LAST_ORIGIN_KEY)
      : (typeof localStorage !== 'undefined' ? localStorage.getItem(LAST_ORIGIN_KEY) : _memoryLastOrigin);
  } catch { raw = _memoryLastOrigin; }
  return normalizeOriginKey(raw) || 'scavenger';
}

export function rememberOrigin(id) {
  const key = normalizeOriginKey(id);
  if (!key) return;
  _memoryLastOrigin = key;
  try {
    const wx = globalThis.wx;
    if (wx && wx.setStorageSync) wx.setStorageSync(LAST_ORIGIN_KEY, key);
    else if (typeof localStorage !== 'undefined') localStorage.setItem(LAST_ORIGIN_KEY, key);
  } catch {}
}

export function defaultState() {
  const key = readLastOrigin();
  const st = createGameplayState(ORIGIN_TO_LEGACY[key] || 'scavenger');
  st.selectedOrigin = key;
  return st;
}

/** 出身展示数据：姓名 / 引语 / 四维 / 生命三值 / 被动（初始三与新增四同口径） */
function _originView(key) {
  const v10 = ORIGIN_TO_V10[key];
  const o = v10 && RUN_ORIGINS[v10];
  if (!o) return null;
  const a = o.attrs || ATTR_DEFAULTS[v10] || { con: 5, str: 5, agi: 6, per: 5 };
  return { name: o.name, quote: o.quote, hp: o.hp, satiety: o.satiety, hydration: o.hydration, a };
}

/** 返回 { nameOrId: patch }；patch 覆盖 spec 静态值 */
export function overridesFor(state) {
  const o = {};
  if (state.scene === 'loading') {
    o['txt:progressPct'] = { content: `${Math.round(state.loadingProgress * 100)}%` };
    o['frame:progressBarFill'] = { scaleX: state.loadingProgress };
    o['txt:icpFiling'] = { content: ICP_FILING_NO };
    o['txt:icpEntity'] = { content: ICP_ENTITY };
    HEALTH_ADVICE_LINES.forEach((line, i) => {
      o[`txt:healthAdvice${i + 1}`] = { content: line };
    });
  }
  if (state.scene === 'start') {
    o['txt:roverStatus'] = { content: `ROVER-7 · ${state.displayName} · 状态：存活` };
    o['4:56;4:55'] = { content: '开始求生' };
  }
  if (state.scene === 'origin') {
    const arch = V10.loadArchive();
    const chosenV10 = ORIGIN_TO_V10[state.selectedOrigin];
    const chosenOk = Boolean(state.selectedOrigin && chosenV10 && V10.originUnlocked(chosenV10, arch));
    for (const key of ORIGIN_ORDER_UI) {
      const v10 = ORIGIN_TO_V10[key];
      const locked = !V10.originUnlocked(v10, arch);
      const selected = chosenOk && state.selectedOrigin === key;
      o[ORIGIN_BINDING[key]] = {
        strokeOpacity: locked ? 0.25 : selected ? 1 : 0.5,
        textStroke: locked ? '#3e4540' : selected ? '#f2b85c' : '#c79c5c',
        strokeWidth: selected ? 8 : 2,
        fillHex: locked ? '#101214' : selected ? '#2b2116' : '#141718',
        fillOpacity: locked ? 0.7 : 1,
        opacity: locked ? 0.62 : 1
      };
      const view = _originView(key);
      if (!view) continue;
      o[`txt:originName_${v10}`] = { fillHex: locked ? '#6f7a72' : selected ? '#ffba66' : '#f0e6d2' };
      o[`txt:originQuote_${v10}`] = { fillHex: locked ? '#68726b' : '#e8d8bc' };
      o[`txt:originStats_${v10}`] = { fillHex: locked ? '#626b65' : '#c8c4bc' };
      o[`txt:originPassive_${v10}`] = { fillHex: locked ? '#7d6240' : '#d98a3c' };
      o[`txt:originState_${v10}`] = {
        content: selected ? '● 已选' : locked ? '未解锁' : '○ 可选',
        fillHex: selected ? '#ffba66' : locked ? '#a86a52' : '#9eaf98'
      };
      o[`txt:originLock_${v10}`] = {
        content: locked ? `未解锁：${V10.originUnlockText(v10)}` : '已解锁 · 可直接选择',
        fillHex: locked ? '#b07a5e' : '#6f8371'
      };
    }
    o['bind:originConfirmBtn'] = {
      fillHex: chosenOk ? '#c7823b' : '#5c4a36',
      fillOpacity: chosenOk ? 1 : 0.65
    };
    o['6:1;4:55'] = { content: chosenOk ? '确认选择 · 进入整备' : '请先选择一段过去' };
    if (state.originHint) o['txt:originDesc'] = { content: state.originHint };
  }
  if (state.scene === 'camp') {
    const r = state.resources;
    o['txt:dayPhase'] = { content: `第 ${String(state.day).padStart(2, '0')} 日 · ${state.phase} · ${state.ending ? '已记录' : '无籍'}` };
    o['bind:ap'] = { content: `行动点 ${state.ap} / ${state.apMax}` };
    o['bind:vitals'] = { content: `生命 ${state.hp}/${state.hpMax} · 饱食 ${state.food} · 水分 ${state.water}` };
    // 7 项资源完整显示，字号由 28 降至 22 以免超出 620px 设计宽度
    o['bind:resourceBar'] = {
      content: `口粮 ${r.ration} · 净水 ${r.cleanWater} · 药品 ${r.med} · 9mm ${r.ammo9} · 废料 ${r.scrap} · 元件 ${r.parts} · 水筹 ${r.waterToken}`,
      fontSize: 22
    };
    o['bind:wallStatus'] = {
      content: `围墙 ${state.wall}/${state.wallMax} 段 · 工作台 ${state.facilities.bench ? '已建' : '未建'} · 集水器 ${state.facilities.collector ? '已建' : '未建'} · 瞭望塔 ${state.facilities.tower ? '已建' : '未建'}`
    };
    for (let i = 0; i < 4; i++) {
      o[`txt:log${i + 1}`] = { content: state.logs[i] || '' };
    }
    if (state.ending) {
      o['txt:campTitle'] = { content: state.ending.title };
      o['txt:campHint'] = { content: `${state.ending.kind === 'success' ? '已记录' : '无籍'} · 评级：${state.ending.rating}` };
    } else {
      o['txt:campHint'] = { content: state.notice || '火还亮着。今晚还属于自己的地方。' };
    }
  }
  return o;
}

/** 将命中节点 translate 为状态变更；返回是否有消费 */
export function applyHitToState(state, hit) {
  if (!hit) return false;
  const { node, scrimConsumed } = hit;
  const name = node.name || '';
  if (state.scene === 'loading') return false;
  if (state.overlay) {
    if (scrimConsumed || name === 'scrim:modal') { state.overlay = null; return true; }
    return true; // 弹窗层内点击不透传底层
  }
  if (state.scene === 'start' && name === 'bind:startBtn') {
    state.scene = 'origin';
    state.originHint = '';
    return true;
  }
  if (state.scene === 'origin') {
    // 确认按钮必须先于出身卡判定，避免被前缀吞掉
    if (name === 'bind:originConfirmBtn') {
      const chosen = state.selectedOrigin;
      if (!chosen) {
        state.originHint = '请先选择一段过去，再点击「确认选择」。';
        return true;
      }
      const v10 = ORIGIN_TO_V10[chosen];
      if (!v10 || !V10.originUnlocked(v10, V10.loadArchive())) {
        state.originHint = `尚未解锁：${v10 ? V10.originUnlockText(v10) : '该出身不可用'}`;
        return true;
      }
      rememberOrigin(chosen);
      const fresh = createGameplayState(ORIGIN_TO_LEGACY[chosen] || 'scavenger', state.displayName);
      fresh.scene = 'camp';
      fresh.selectedOrigin = chosen;
      fresh.originHint = '';
      fresh.briefingSeen = true;
      Object.assign(state, fresh);
      state.overlay = 'briefing'; // 首次进营地弹出生存简报，点任意处关闭
      return true;
    }
    const cardKey = Object.keys(ORIGIN_BINDING).find(k => ORIGIN_BINDING[k] === name);
    if (cardKey) {
      const v10 = ORIGIN_TO_V10[cardKey];
      if (!V10.originUnlocked(v10, V10.loadArchive())) {
        state.originHint = `尚未解锁：${V10.originUnlockText(v10)}`;
        return true;
      }
      state.selectedOrigin = cardKey;
      state.originHint = '';
      return true;
    }
  }
  if (state.scene === 'camp') {
    if (name === 'bind:navSettings') { state.overlay = 'settings'; return true; }
    if (state.ending) {
      // 结局后点击任意玩法按钮重开，回到出身选择
      const prevKey = normalizeOriginKey(state.selectedOrigin) || 'scavenger';
      const fresh = createGameplayState(ORIGIN_TO_LEGACY[prevKey] || 'scavenger', state.displayName);
      fresh.scene = 'origin';
      fresh.selectedOrigin = prevKey;
      Object.assign(state, fresh);
      return true;
    }
    if (name === 'bind:navMap') return explore(state);
    if (name === 'bind:navCamp') return campAction(state);
    if (name === 'bind:navBag') return useSupply(state);
    if (name === 'bind:navLog') return advanceTime(state);
  }
  return false;
}
