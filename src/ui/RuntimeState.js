// Phase 3 · 运行态注入（§6.4 契约二：运行时值优先于 spec 静态占位）
// 命中白名单与状态分派同源：只有 INTERACTIVE_BINDINGS 中的节点才是按钮，
// HUD 展示型 bind:* 与按钮内文字 txt:* 不得抢占点击。
import { HEALTH_ADVICE_LINES } from '../system/ComplianceSystem.js';
import { ICP_FILING_NO, ICP_ENTITY } from '../system/IcpFiling.js';
import { createGameplayState, explore, campAction, useSupply, advanceTime, ORIGINS } from '../game/Gameplay.js';

export const INTERACTIVE_BINDINGS = Object.freeze([
  'bind:startBtn',
  'bind:originScavenger', 'bind:originDeserter', 'bind:originDoctor', 'bind:originConfirmBtn',
  'bind:navMap', 'bind:navCamp', 'bind:navBag', 'bind:navLog', 'bind:navSettings'
]);

/** IAA §2.1：默认预选「拾荒客」，并记住上次出身 */
export const LAST_ORIGIN_KEY = 'ashen-walker-last-origin-v1';
let _memoryLastOrigin = null;

export function readLastOrigin() {
  try {
    const wx = globalThis.wx;
    const v = wx && wx.getStorageSync ? wx.getStorageSync(LAST_ORIGIN_KEY)
      : (typeof localStorage !== 'undefined' ? localStorage.getItem(LAST_ORIGIN_KEY) : _memoryLastOrigin);
    return ORIGINS[v] ? v : 'scavenger';
  } catch { return _memoryLastOrigin || 'scavenger'; }
}

export function rememberOrigin(id) {
  if (!ORIGINS[id]) return;
  _memoryLastOrigin = id;
  try {
    const wx = globalThis.wx;
    if (wx && wx.setStorageSync) wx.setStorageSync(LAST_ORIGIN_KEY, id);
    else if (typeof localStorage !== 'undefined') localStorage.setItem(LAST_ORIGIN_KEY, id);
  } catch {}
}

export function defaultState() {
  const st = createGameplayState(readLastOrigin());
  return st;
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
    for (const id of state.originIds || Object.keys(ORIGINS)) {
      const selected = state.selectedOrigin === id;
      o[`bind:origin${id[0].toUpperCase()}${id.slice(1)}`] = {
        strokeOpacity: selected ? 1 : 0.22,
        textStroke: selected ? '#f2b85c' : '#5a4830',
        strokeWidth: selected ? 8 : 2,
        fillHex: selected ? '#2b2116' : '#141718',
        fillOpacity: selected ? 1 : 0.9
      };
    }
    o['bind:originConfirmBtn'] = {
      fillHex: state.selectedOrigin ? '#c7823b' : '#5c4a36',
      fillOpacity: state.selectedOrigin ? 1 : 0.65
    };
    o['6:1;4:55'] = { content: state.selectedOrigin ? '确认选择 · 进入灰峡' : '请先选择一段过去' };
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
    return true;
  }
  if (state.scene === 'origin') {
    // 确认按钮必须先于 bind:origin* 判定，避免被出身卡前缀吞掉
    if (name === 'bind:originConfirmBtn') {
      if (!state.selectedOrigin) {
        state.originHint = '请先选择一段过去，再点击「确认选择」。';
        return true;
      }
      rememberOrigin(state.selectedOrigin);
      const fresh = createGameplayState(state.selectedOrigin, state.displayName);
      fresh.scene = 'camp';
      fresh.notice = `出身：${ORIGINS[state.selectedOrigin].name} · 被动：${ORIGINS[state.selectedOrigin].passive}。点击「地图」出闸探索。`;
      fresh.briefingSeen = true;
      Object.assign(state, fresh);
      state.overlay = 'briefing'; // 首次进营地弹出生存简报，点任意处关闭
      return true;
    }
    if (name.startsWith('bind:origin')) {
      state.selectedOrigin = name.slice('bind:origin'.length).toLowerCase();
      state.originHint = '';
      return true;
    }
  }
  if (state.scene === 'camp') {
    if (name === 'bind:navSettings') { state.overlay = 'settings'; return true; }
    if (state.ending) {
      // 结局后点击任意玩法按钮重开，回到出身选择
      const fresh = createGameplayState(state.selectedOrigin, state.displayName);
      fresh.scene = 'origin';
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
