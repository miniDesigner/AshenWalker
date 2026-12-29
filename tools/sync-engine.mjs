/**
 * 从对标 HTML（ashwalker.html）抽取核心数据与规则引擎，生成 ESM 模块 src/game/engine.js。
 * 用法：node tools/sync-engine.mjs [源HTML路径]
 * 只做运行环境适配（localStorage / toast / render / hideMap / showEnd 注入 hooks），
 * 玩法、文案、数值与随机公式保持与源 HTML 100% 对标。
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
  showEnd: () => {}
};

export function configureEngine(opts = {}) {
  if (opts.storage) ENGINE_HOOKS.storage = opts.storage;
  if (opts.toast) ENGINE_HOOKS.toast = opts.toast;
  if (opts.render) ENGINE_HOOKS.render = opts.render;
  if (opts.hideMap) ENGINE_HOOKS.hideMap = opts.hideMap;
  if (opts.showEnd) ENGINE_HOOKS.showEnd = opts.showEnd;
}

`;

const EXPORTS = `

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
  resolveRaid, advanceMorning, finishGame, quickUse, handleContinue, raidPreview, getTip
};

export function getState() { return state; }
export function setState(st) { state = st; return state; }
export function startRun(originId) { state = createState(originId); return state; }
export function resumeRun() { state = loadGame(); return state; }
export function hasSave() { return Boolean(loadGame()); }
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

fs.writeFileSync(OUT, HEADER + body + EXPORTS, 'utf8');
console.log(`sync-engine: ${lines.length} 行源 HTML → ${OUT} (${(HEADER + body + EXPORTS).split('\n').length} 行)`);
