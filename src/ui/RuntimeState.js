// Phase 3 · 运行态注入（§6.4 契约二：运行时值优先于 spec 静态占位）
import { HEALTH_ADVICE_LINES } from '../system/ComplianceSystem.js';
import { ICP_FILING_NO, ICP_ENTITY } from '../system/IcpFiling.js';
import { DEFAULT_GUEST_NAME } from '../meta/PlayerProfile.js';

export function defaultState() {
  return {
    scene: 'loading',
    overlay: null,
    loadingProgress: 0,
    displayName: DEFAULT_GUEST_NAME,
    day: 1,
    phase: '白昼',
    ap: 3,
    apMax: 3,
    hp: 100,
    hpMax: 100,
    food: 65,
    water: 65,
    resources: { scrap: 3, parts: 1, med: 1, waterToken: 12, ammo9: 4 },
    wall: 0,
    wallMax: 4,
    facilities: { bench: false, collector: false, tower: false },
    logs: [
      'ROVER-7 重启完成。流放者 A-07，状态：存活。',
      '目标：撑过第 7 夜，让东岸接收站收到你的记录。',
      '提示：点击按钮，或输入 1–9 选择；你也可以在下方输入 status、eat、help。',
      '出闸时间：烬历二百年，第七号排水闸。回城许可：无。东岸窗口：第七夜。'
    ],
    selectedOrigin: null,
    originHint: '',
    originIds: ['scavenger', 'deserter', 'doctor']
  };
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
    for (const id of state.originIds) {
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
    o['txt:dayPhase'] = { content: `第 ${String(state.day).padStart(2, '0')} 日 · ${state.phase}` };
    o['bind:ap'] = { content: `行动点 ${state.ap} / ${state.apMax}` };
    o['bind:vitals'] = { content: `生命 ${state.hp}/${state.hpMax} · 饱食 ${state.food} · 水分 ${state.water}` };
    o['bind:resourceBar'] = { content: `废料 ${r.scrap} · 元件 ${r.parts} · 药品 ${r.med} · 水筹 ${r.waterToken} · 9mm ${r.ammo9}` };
    o['bind:wallStatus'] = {
      content: `围墙 ${state.wall}/${state.wallMax} 段 · 工作台 ${state.facilities.bench ? '已建' : '未建'} · 集水器 ${state.facilities.collector ? '已建' : '未建'} · 瞭望塔 ${state.facilities.tower ? '已建' : '未建'}`
    };
    for (let i = 0; i < 4; i++) {
      o[`txt:log${i + 1}`] = { content: state.logs[i] || '' };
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
    return true; // 弹窗内点击由业务层进一步处理，不透传底层
  }
  if (state.scene === 'start' && (name === 'bind:startBtn' || name === 'txt:buttonLabel')) {
    state.scene = 'origin';
    return true;
  }
  if (state.scene === 'origin') {
    // 确认按钮必须先于 bind:origin* 判定，避免被出身卡前缀吞掉
    if (name === 'bind:originConfirmBtn' || name === 'txt:buttonLabel') {
      if (!state.selectedOrigin) {
        state.originHint = '请先选择一段过去，再点击「确认选择」。';
        return true;
      }
      state.originHint = '';
      state.scene = 'camp';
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
    if (name === 'bind:navMap') { state.overlay = 'briefing'; return true; }
    if (name === 'bind:navCamp' || name === 'bind:navBag' || name === 'bind:navLog') return true;
  }
  return false;
}
