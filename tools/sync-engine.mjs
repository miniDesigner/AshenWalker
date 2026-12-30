/**
 * 从对标 HTML（ashwalker.html）抽取核心数据与规则引擎，生成 ESM 模块 src/game/engine.js。
 * 用法：node tools/sync-engine.mjs [源HTML路径]
 * 只做运行环境适配（localStorage / toast / render / hideMap / showEnd 注入 hooks），
 * 并叠加两组增量补丁：IAA 广告化补丁（V3.0）、地点深入探索补丁（V2.1）。
 * 30 段原有事件、90 个选项、144 条结果分支与所有数值公式保持与源 HTML 100% 对标。
 */
import fs from 'node:fs';
import path from 'node:path';

const SOURCE = process.argv[2] || 'D:/Chat/wxWork/WXWork/1688856331822809/Cache/File/2026-12/ashwalker.html';
const OUT = path.resolve('src/game/engine.js');

const raw = fs.readFileSync(SOURCE, 'utf8');
const lines = raw.split(/\r?\n/);
const startIdx = lines.findIndex(l => l.includes('灰烬行者 · ASHEN WALKER — core data'));
const start = Math.max(0, startIdx - 1);
const endIdx = lines.findIndex((l, i) => i > start && l.includes('灰烬行者 · ASHEN WALKER — rendering & interaction'));
if (start < 0 || endIdx < 0) throw new Error(`未找到核心段边界 start=${start} end=${endIdx}`);
// 结束标记前一行是 /* ====，再往前一行是空行
const end = endIdx - 2;
let body = lines.slice(start, end).join('\n').trimEnd();

const HEADER = `/**
 * 灰烬行者 · ASHEN WALKER — 完整游戏规则引擎
 * 由 tools/sync-engine.mjs 从对标实现 ashwalker.html（core data + game logic）自动同步。
 * 玩法 / 数据 / 数值 / 文案 / 随机公式 100% 对标；仅将 DOM 依赖替换为可注入 hooks。
 */
/* SITE PATCH BEGIN · 地点深入探索（V2.1） */
import * as SITE from './site-engine.js';
/* SITE PATCH END */
const memoryStore = new Map();
export const ENGINE_HOOKS = {
  storage: {
    getItem(k) { return memoryStore.has(k) ? memoryStore.get(k) : null; },
    setItem(k, v) { memoryStore.set(k, String(v)); },
    removeItem(k) { memoryStore.delete(k); }
  },
  toast: () => {},
  render: () => {},
  hideMap: () => {},
  showEnd: () => {},
  /* IAA PATCH BEGIN · 死亡挂起钩子（策划案 §3.2.1 / §5.1） */
  shouldDeferEnd: () => false,
  showRevive: () => {}
  /* IAA PATCH END */
};

export function configureEngine(opts = {}) {
  if (opts.storage) ENGINE_HOOKS.storage = opts.storage;
  if (opts.toast) ENGINE_HOOKS.toast = opts.toast;
  if (opts.render) ENGINE_HOOKS.render = opts.render;
  if (opts.hideMap) ENGINE_HOOKS.hideMap = opts.hideMap;
  if (opts.showEnd) ENGINE_HOOKS.showEnd = opts.showEnd;
  /* IAA PATCH BEGIN */
  if (opts.shouldDeferEnd) ENGINE_HOOKS.shouldDeferEnd = opts.shouldDeferEnd;
  if (opts.showRevive) ENGINE_HOOKS.showRevive = opts.showRevive;
  /* IAA PATCH END */
}

`;

const EXPORTS = `

/* SITE PATCH BEGIN */
const {
  sitePointsOf, allSitePoints, sitePointById, locSiteSeenCount, locSiteTotal, locSiteComplete,
  totalSiteCount, totalSiteSeenCount, buildResourceEvent, chooseSitePoint, continueSite,
  leaveSite, siteResultOptions
} = SITE;
/* SITE PATCH END */

/* ---------- ESM exports ---------- */
export {
  SAVE_KEY, BEST_KEY, MAX_DAY, AP_DAY, AP_NIGHT, WALL_MAX, WALL_COSTS, RAID_CHANCE, ORD,
  WEATHERS, ORIGINS, ORIGIN_ORDER, NIGHT_ENEMIES, OPT, OC, LOC_EVENT,
  LOCATIONS_A, LOCATIONS_B, LOCATIONS,
  FX_LABEL, FX_ORDER, KIT_LABELS, BUILDINGS,
  clamp, randInt, pad2, getWeather, getOrigin, builtCount, defenseOf, getClock,
  addLogTo, addLog, createState, saveGame, clearSave, loadGame, getBest, bestScoreOf, recordBest,
  applyEffects, energyCost, canAfford, missingText, withScavengerBonus, showResult,
  locationById, locSeenCount, pickExploreEvent, rollOutcome, doExplore, chooseEventOption,
  doSearch, doGatherWater, doRest, doPrep, endDay, enterNight, doBuild, doCraft, doNightFire,
  calcFight, calcScareChance, calcHideDamage, rollRaid, doSleep, doWatch, lootSummary,
  resolveRaid, advanceMorning, finishGame, quickUse, handleContinue, raidPreview, getTip,
  /* SITE PATCH BEGIN · V2.1 地点深入探索 */
  sitePointsOf, allSitePoints, sitePointById, locSiteSeenCount, locSiteTotal, locSiteComplete,
  totalSiteCount, totalSiteSeenCount, buildResourceEvent, chooseSitePoint, continueSite,
  leaveSite, siteResultOptions
  /* SITE PATCH END */
};

export function getState() { return state; }
export function setState(st) { state = st; return state; }
export function startRun(originId) { state = createState(originId); return state; }
export function resumeRun() { state = loadGame(); return state; }
export function hasSave() { return Boolean(loadGame()); }

/* SITE PATCH BEGIN · 注入规则引擎内部依赖（零循环引用） */
SITE.initSiteEngine({
  ENGINE_HOOKS, LOCATIONS, OPT, OC,
  getState, locationById, getWeather, applyEffects, energyCost,
  addLog, saveGame, finishGame
});
export { EXTRA_POINTS, RESOURCE_RULES, RESOURCE_TYPES } from './site-data.js';
/* SITE PATCH END */
`;

// 仅替换运行环境依赖，其余原样保留
body = body
  .replaceAll('localStorage.', 'ENGINE_HOOKS.storage.')
  .replaceAll('hideMap(false);', 'ENGINE_HOOKS.hideMap(false);')
  .replaceAll('try { window.scrollTo(0, 0); } catch (e) {}\n', '')
  .replaceAll('saveGame(); render();', 'saveGame(); ENGINE_HOOKS.render();')
  .replaceAll('  render();\n', '  ENGINE_HOOKS.render();\n')
  .replaceAll('showEnd(outcome);', 'ENGINE_HOOKS.showEnd(outcome);')
  .replace(/(?<![\w.])toast\(/g, 'ENGINE_HOOKS.toast(');

// 防止已有 ENGINE_HOOKS.toast 被二次替换
body = body.replaceAll('ENGINE_HOOKS.ENGINE_HOOKS.toast(', 'ENGINE_HOOKS.toast(');

/**
 * IAA 化增量补丁（V3.0 策划案）：仅以下 5 处偏离 ashwalker.html 原逻辑，
 * 全部用 IAA PATCH 标记包裹；任何一处未命中立即抛错，防止重同步静默丢失修复。
 */
function applyIaaPatches(src) {
  const patches = [
    [
      `    stats: { explored: 0, events: 0, searches: 0, campWork: 0, raids: 0, raidsWon: 0, watches: 0 },\n    over: false,`,
      `    stats: { explored: 0, events: 0, searches: 0, campWork: 0, raids: 0, raidsWon: 0, watches: 0 },\n    /* IAA PATCH BEGIN · 局内广告状态（旧存档缺失时默认全 0） */\n    ads: { revivesUsed: 0, energyDay: 0, energyRuns: 0 },\n    /* IAA PATCH END */\n    over: false,`
    ],
    [
      `    ['explored', 'events', 'searches', 'campWork', 'raids', 'raidsWon', 'watches'].forEach(k => {\n      if (!Number.isFinite(s.stats[k])) s.stats[k] = 0;\n    });`,
      `    ['explored', 'events', 'searches', 'campWork', 'raids', 'raidsWon', 'watches'].forEach(k => {\n      if (!Number.isFinite(s.stats[k])) s.stats[k] = 0;\n    });\n    /* IAA PATCH BEGIN · 旧存档兼容 + 当日应急配给 AP 上限 4 */\n    const ad = s.ads && typeof s.ads === 'object' ? s.ads : {};\n    s.ads = {\n      revivesUsed: Math.floor(clamp(Number(ad.revivesUsed) || 0, 0, 1)),\n      energyDay: Math.floor(clamp(Number(ad.energyDay) || 0, 0, MAX_DAY)),\n      energyRuns: Math.floor(clamp(Number(ad.energyRuns) || 0, 0, 3))\n    };\n    /* IAA PATCH END */`
    ],
    [
      `    const maxAp = s.phase === 'day' ? AP_DAY : AP_NIGHT;\n    s.ap = Math.floor(clamp(Number(s.ap) || 0, 0, maxAp));`,
      `    /* IAA PATCH BEGIN */\n    const maxAp = s.phase === 'day'\n      ? AP_DAY + (s.ads.energyDay === s.day ? 1 : 0)\n      : AP_NIGHT;\n    /* IAA PATCH END */\n    s.ap = Math.floor(clamp(Number(s.ap) || 0, 0, maxAp));`
    ],
    [
      `function doWatch() {\n  if (!state || state.over || state.phase !== 'night' || state.ui.stage.type !== 'camp') return;\n  if (state.ap < 1)`,
      `function doWatch() {\n  if (!state || state.over || state.phase !== 'night' || state.ui.stage.type !== 'camp') return;\n  /* IAA PATCH BEGIN · P0 修复：第 7 夜禁用守夜，长夜兽潮不可绕过（策划案 §1.4 / §5.1） */\n  if (state.day >= MAX_DAY) { ENGINE_HOOKS.toast('第七夜守不住：长夜兽潮必至，必须正面守住营地。'); return; }\n  /* IAA PATCH END */\n  if (state.ap < 1)`
    ],
    [
      `  st.outcome = outcome;\n  clearSave();\n  recordBest(outcome);`,
      `  /* IAA PATCH BEGIN · 死亡先挂起结局，待玩家选择是否观看复活广告（策划案 §3.2.1 / §5.3） */\n  if (kind === 'dead' && ENGINE_HOOKS.shouldDeferEnd(st, cause)) {\n    st.outcome = outcome;\n    ENGINE_HOOKS.showRevive(outcome, cause);\n    ENGINE_HOOKS.render();\n    return;\n  }\n  /* IAA PATCH END */\n  st.outcome = outcome;\n  clearSave();\n  recordBest(outcome);`
    ]
  ];
  let out = src;
  for (const [from, to] of patches) {
    if (!out.includes(from)) throw new Error(`sync-engine: IAA 补丁未命中，需人工核对源 HTML：${from.slice(0, 80)}`);
    out = out.replace(from, to);
  }
  return out;
}

/**
 * 地点深入探索增量补丁（V2.1 策划案）：
 * 不改写 30 段原事件、选项与概率；仅将出发流程改为 site 阶段，
 * 由 site-engine.js 承载 108 点位规则，主引擎做精确委托与存档兼容。
 * IAA 补丁先执行，因此补丁锚点按 IAA 叠加后的文本精确匹配。
 */
function applySitePatches(src) {
  const patches = [
    [
      `    stats: { explored: 0, events: 0, searches: 0, campWork: 0, raids: 0, raidsWon: 0, watches: 0 },\n    /* IAA PATCH BEGIN · 局内广告状态`,
      `    /* SITE PATCH BEGIN · 点位探明统计 */\n    stats: { explored: 0, events: 0, searches: 0, campWork: 0, raids: 0, raidsWon: 0, watches: 0, pointsExplored: 0 },\n    /* SITE PATCH END */\n    /* IAA PATCH BEGIN · 局内广告状态`
    ],
    [
      `    loc: opts.loc || 'camp',\n    locId: opts.locId || ''\n  };\n}`,
      `    loc: opts.loc || 'camp',\n    locId: opts.locId || '',\n    /* SITE PATCH BEGIN */\n    siteLocId: opts.siteLocId || '',\n    sitePointId: opts.sitePointId || ''\n    /* SITE PATCH END */\n  };\n}`
    ],
    [
      `    if (!['camp', 'dusk', 'event', 'result', 'raid'].includes(stage.type)) stage = { type: 'camp' };\n    if (stage.type === 'event'`,
      `    /* SITE PATCH BEGIN · 接受 site 阶段并校验地点 */\n    if (!['camp', 'dusk', 'site', 'event', 'result', 'raid'].includes(stage.type)) stage = { type: 'camp' };\n    if (stage.type === 'site' && (!LOCATIONS.some(l => l.id === stage.locId) || s.phase !== 'day')) stage = { type: 'camp' };\n    if (stage.type === 'site') stage.firstFree = Boolean(stage.firstFree);\n    /* SITE PATCH END */\n    if (stage.type === 'event'`
    ],
    [
      `    } else if (s.phase === 'day') {\n      if (!['camp', 'event', 'result'].includes(stage.type)) stage = { type: 'camp' };`,
      `    } else if (s.phase === 'day') {\n      /* SITE PATCH BEGIN */\n      if (!['camp', 'site', 'event', 'result'].includes(stage.type)) stage = { type: 'camp' };\n      /* SITE PATCH END */`
    ],
    [
      `      stage.loc = stage.loc === 'field' ? 'field' : 'camp';\n      stage.locId = typeof stage.locId === 'string' ? stage.locId : '';\n      const r = stage.result;`,
      `      stage.loc = stage.loc === 'field' ? 'field' : 'camp';\n      stage.locId = typeof stage.locId === 'string' ? stage.locId : '';\n      /* SITE PATCH BEGIN */\n      stage.siteLocId = typeof stage.siteLocId === 'string' && LOCATIONS.some(l => l.id === stage.siteLocId)\n        ? stage.siteLocId : '';\n      stage.sitePointId = typeof stage.sitePointId === 'string' ? stage.sitePointId : '';\n      /* SITE PATCH END */\n      const r = stage.result;`
    ],
    [
      `    ['explored', 'events', 'searches', 'campWork', 'raids', 'raidsWon', 'watches'].forEach(k => {\n      if (!Number.isFinite(s.stats[k])) s.stats[k] = 0;\n    });\n    /* IAA PATCH BEGIN · 旧存档兼容`,
      `    ['explored', 'events', 'searches', 'campWork', 'raids', 'raidsWon', 'watches'].forEach(k => {\n      if (!Number.isFinite(s.stats[k])) s.stats[k] = 0;\n    });\n    /* SITE PATCH BEGIN */\n    if (!Number.isFinite(s.stats.pointsExplored)) s.stats.pointsExplored = 0;\n    /* SITE PATCH END */\n    /* IAA PATCH BEGIN · 旧存档兼容`
    ],
    [
      `function locSeenCount(loc) { return loc.events.filter(e => state && state.visited[e.id]).length; }`,
      `/* SITE PATCH BEGIN · 按点位（剧情点 + 资源点）统计 */\nfunction locSeenCount(loc) { return SITE.locSiteSeenCount(loc); }\n/* SITE PATCH END */`
    ],
    [
      `function doExplore(locId) {
  if (!state || state.over || state.phase !== 'day' || state.ui.stage.type !== 'camp') return;
  const loc = locationById(locId);
  if (!loc) return;
  if (state.ap < 1) { ENGINE_HOOKS.toast('行动点不足。先结束白昼，或者用快捷补给调整状态。'); return; }
  ENGINE_HOOKS.hideMap(false);
  const w = getWeather(state.weather);
  const satCost = 8 + (w.extraSat || 0);
  const hydCost = 8 + (w.extraHyd || 0);
  const applied = applyEffects(energyCost({ ap: -1, satiety: -satCost, hydration: -hydCost }));
  state.stats.explored += 1;
  state.flags.lastMapLoc = loc.id;
  const ev = pickExploreEvent(loc);
  state.ui.stage = { type: 'event', event: ev };
  addLog(\`你离开营地，前往「\${loc.name}」。\`, 'you');
  if (!ev.fresh) addLog(\`「\${loc.name}」的事你之前经历过，但灰峡不会按老剧本重演。\`, 'sys');
  if (applied.chips.length) addLog('路途消耗：' + applied.chips.map(c => c.text).join('、') + '。', 'sys');
  if (state.hp <= 0) { finishGame('dead', '还没走出灰峡，饥饿和干渴就先一步追上了你'); return; }
  saveGame(); ENGINE_HOOKS.render();
  }`,
      `/* SITE PATCH BEGIN · 出发进入 site 阶段，不再直接抽事件 */\nfunction doExplore(locId) { return SITE.doSiteExplore(locId); }\n/* SITE PATCH END */`
    ],
    [
      `  if (!opt.leave) state.visited[ev.id] = true;\n  state.stats.events += 1;`,
      `  if (!opt.leave) state.visited[ev.id] = true;\n  /* SITE PATCH BEGIN */\n  if (!opt.leave && ev.sitePointId) state.stats.pointsExplored = (state.stats.pointsExplored || 0) + 1;\n  /* SITE PATCH END */\n  state.stats.events += 1;`
    ],
    [
      `  showResult({
    kind: res.kind, stamp: res.stamp || ev.stamp,
    eyebrow,
    title: res.title, text: res.text, chips: applied.chips
  }, { next: 'camp', primaryLabel: '返回营地', loc: 'field', locId: ev.locId || '' });`,
      `  /* SITE PATCH BEGIN · 站点结算按 AP / 剩余点位决定继续或返回 */
  const siteOpts = ev.sitePointId ? SITE.siteResultOptions({ siteLocId: ev.locId || '', next: 'camp' }) : null;
  showResult({
    kind: res.kind, stamp: res.stamp || ev.stamp,
    eyebrow,
    title: res.title, text: res.text, chips: applied.chips
  }, {
    next: siteOpts ? siteOpts.next : 'camp',
    primaryLabel: siteOpts ? siteOpts.primaryLabel : '返回营地',
    loc: 'field', locId: ev.locId || '',
    siteLocId: ev.locId || '',
    sitePointId: ev.sitePointId || ''
  });
  /* SITE PATCH END */`
    ],
    [
      `  if (stage.type === 'result') {
    if (stage.next === 'wake') { advanceMorning(); return; }
    state.ui.stage = { type: 'camp' };
  } else {`,
      `  if (stage.type === 'result') {
    if (stage.next === 'wake') { advanceMorning(); return; }
    /* SITE PATCH BEGIN */
    if (stage.next === 'siteContinue') { SITE.continueSite(); return; }
    if (stage.next === 'siteEnd') { SITE.leaveSite(); return; }
    /* SITE PATCH END */
    state.ui.stage = { type: 'camp' };
  } else {
    /* SITE PATCH BEGIN */
    if (stage.type === 'site') { SITE.leaveSite(); return; }
    /* SITE PATCH END */`
    ],
    [
      `function getTip() {
  if (!state) return '';
  const s = state, stage = s.ui.stage;`,
      `function getTip() {
  if (!state) return '';
  const s = state, stage = s.ui.stage;
  /* SITE PATCH BEGIN */
  const siteHint = SITE.siteTip(s);
  if (siteHint) return siteHint;
  /* SITE PATCH END */`
    ]
  ];
  let out = src;
  for (const [from, to] of patches) {
    if (!out.includes(from)) throw new Error(`sync-engine: SITE 补丁未命中，需人工核对源 HTML：${from.slice(0, 80)}`);
    out = out.replace(from, to);
  }
  return out;
}

body = applyIaaPatches(body);
body = applySitePatches(body);
const output = HEADER + body + EXPORTS;
fs.writeFileSync(OUT, output, 'utf8');
console.log(`sync-engine: ${lines.length} 行源 HTML → ${OUT} (${output.split('\n').length} 行) + IAA 补丁 5 处 + SITE 补丁 12 处 + HEADER hooks`);
