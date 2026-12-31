/**
 * 从对标 HTML（ashwalker.html）抽取核心数据与规则引擎，生成 ESM 模块 src/game/engine.js。
 * 用法：node tools/sync-engine.mjs [源HTML路径]
 * 只做运行环境适配（localStorage / toast / render / hideMap / showEnd 注入 hooks），
 * 并叠加增量补丁：
 *   - IAA 广告化补丁（V3.0，5 处）
 *   - 地点深入探索补丁（V2.1，12 处）
 *   - 随机遭遇 / 武器合成 / 出发准备 / 行囊 / 绷带补丁（V2.2 + V2.3）
 *   - 黑市商人阶段补丁（V2.3）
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
/* V2.2 PATCH BEGIN · 随机遭遇 / 武器合成 / 出发准备（V2.2）与黑市商人（V2.3） */
import * as EXP from './expedition-engine.js';
import * as MER from './merchant-engine.js';
/* V2.2 PATCH END */
/* V2.10 PATCH BEGIN · 档案 / 深度 / 隐藏图 / 新出身规则层 */
import * as V10 from './v10-engine.js';
export { V10 };
/* V2.10 PATCH END */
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
  leaveSite, siteResultOptions, locRegularTotal, hasMerchantPoint, locCanEnter
} = SITE;
/* SITE PATCH END */

/* V2.2 PATCH BEGIN · 行囊 / 合成 / 战斗 / 黑市 规则函数透传 */
const {
  WEAPONS, WEAPON_ORDER, CRAFTABLE, CRAFT_RECIPE, MATERIAL_LABELS, MATERIAL_CAPS,
  BLUEPRINTS, BLUEPRINT_ORDER, MATERIAL_POOLS, ENEMIES, ENEMY_POOLS,
  weaponById, ownedWeapons, equippedWeaponId, bestOwnedWeapon, avail, returnPack, ensurePack,
  recommendedSelection, selectionTotal, departureInfo, confirmDeparture,
  recipeRows, recipeText, recipeMissingText, craftStatus, craftList, blueprintList, hasBlueprint,
  blueprintCount, craftWeapon, grantPointExtras, rollEnemy, startCombat, rollEncounter,
  combatView, combatAttack, combatHeal, combatRetreat, closeCombat, combatStopBleed, damageText, weaponLine,
  loadBlueprints, saveBlueprints, PACK_KEYS, BLUEPRINT_KEY, ownsWeapon, weaponPower, bandageHealAmount,
  encounterChance, retreatChance,
  /* V2.5 PATCH BEGIN · 属性 / 护甲 / 战斗数值 V2.5+V2.6 */
  ATTR_KEYS, ATTR_LABELS, ATTR_DESCS, ATTR_DEFAULTS, ATTR_CAPS, ATTR_POINTS_TOTAL,
  ARMORS, ARMOR_ORDER, ARMOR_CRAFTABLE, ARMOR_BY_POINT, OLD_CLOTH_LOCS, LEVEL_DODGE, FAMILY_LABELS,
  defaultAttrs, ensureAttrs, attrPointsOf, playerStats, allocAttr, attrView,
  armorById, ownedArmors, ownsArmor, equippedArmorId, bestOwnedArmor, armorLine, armorChoices,
  armorRecipeRows, armorRecipeText, armorCraftStatus, armorCraftList, craftArmor, grantArmorAtPoint,
  enemyDodge, playerHitChance, attackBaseDamage, critDamage, counterBaseDamage,
  basicAttackIntent, rollBossSkill, intentTypeLabel, intentDamageText, intentText,
  incomingDamagePerHit, previewIncoming, pct, normalizeSavedCombat
  /* V2.5 PATCH END */
} = EXP;
const {
  merchantPoint, isMerchantPoint, hasMerchant, syncMerchantDay, openMerchant, closeMerchant,
  itemBuyStatus, buyItem, itemHeld, itemSellStatus, sellItem,
  weaponBuyStatus, buyWeapon, weaponSellStatus, sellWeapon, merchantView,
  MERCHANT_ID, MERCHANT_LOC
} = MER;
/* V2.2 PATCH END */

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
  leaveSite, siteResultOptions, locRegularTotal, hasMerchantPoint, locCanEnter,
  /* SITE PATCH END */
  /* V2.2 PATCH BEGIN · V2.2 战斗 / 合成 / 行囊 + V2.3 黑市 / 绷带 */
  WEAPONS, WEAPON_ORDER, CRAFTABLE, CRAFT_RECIPE, MATERIAL_LABELS, MATERIAL_CAPS,
  BLUEPRINTS, BLUEPRINT_ORDER, MATERIAL_POOLS, ENEMIES, ENEMY_POOLS,
  weaponById, ownedWeapons, equippedWeaponId, bestOwnedWeapon, ownsWeapon,
  avail, returnPack, ensurePack, recommendedSelection, selectionTotal, departureInfo, confirmDeparture,
  recipeRows, recipeText, recipeMissingText, craftStatus, craftList, blueprintList, hasBlueprint,
  blueprintCount, craftWeapon, grantPointExtras, rollEnemy, startCombat, rollEncounter,
  combatView, combatAttack, combatHeal, combatRetreat, closeCombat, combatStopBleed, damageText, weaponLine,
  weaponPower, bandageHealAmount, loadBlueprints, saveBlueprints, PACK_KEYS, BLUEPRINT_KEY,
  encounterChance, retreatChance,
  /* V2.5 PATCH BEGIN · V2.5 属性 / 护甲 / 18 级怪物 + V2.6 数值 */
  ATTR_KEYS, ATTR_LABELS, ATTR_DESCS, ATTR_DEFAULTS, ATTR_CAPS, ATTR_POINTS_TOTAL,
  ARMORS, ARMOR_ORDER, ARMOR_CRAFTABLE, ARMOR_BY_POINT, OLD_CLOTH_LOCS, LEVEL_DODGE, FAMILY_LABELS,
  defaultAttrs, ensureAttrs, attrPointsOf, playerStats, allocAttr, attrView,
  armorById, ownedArmors, ownsArmor, equippedArmorId, bestOwnedArmor, armorLine, armorChoices,
  armorRecipeRows, armorRecipeText, armorCraftStatus, armorCraftList, craftArmor, grantArmorAtPoint,
  enemyDodge, playerHitChance, attackBaseDamage, critDamage, counterBaseDamage,
  basicAttackIntent, rollBossSkill, intentTypeLabel, intentDamageText, intentText,
  incomingDamagePerHit, previewIncoming, pct, normalizeSavedCombat,
  /* V2.5 PATCH END */
  merchantPoint, isMerchantPoint, hasMerchant, syncMerchantDay, openMerchant, closeMerchant,
  itemBuyStatus, buyItem, itemHeld, itemSellStatus, sellItem,
  weaponBuyStatus, buyWeapon, weaponSellStatus, sellWeapon, merchantView,
  MERCHANT_ID, MERCHANT_LOC
  /* V2.2 PATCH END */
};

export function getState() { return state; }
export function setState(st) { state = st; return state; }
export function startRun(originId, opts) { state = createState(originId, opts); return state; }
export function resumeRun() { state = loadGame(); return state; }
export function hasSave() { return Boolean(loadGame()); }

/* SITE PATCH BEGIN · 注入规则引擎内部依赖（零循环引用） */
SITE.initSiteEngine({
  ENGINE_HOOKS, LOCATIONS, OPT, OC,
  getState, locationById, getWeather, applyEffects, energyCost,
  addLog, saveGame, finishGame,
  /* V2.10 PATCH BEGIN · 抵达地点时标记 / 测绘员 / 折叠地图 */
  onLocationArrive: V10.markLocationOnArrive
  /* V2.10 PATCH END */
});
export { EXTRA_POINTS, RESOURCE_RULES, RESOURCE_TYPES } from './site-data.js';
/* SITE PATCH END */

/* V2.2 PATCH BEGIN · 注入 V2.2 / V2.3 规则引擎内部依赖 */
EXP.initExpeditionEngine({
  ENGINE_HOOKS, getState, getOrigin, locationById, getWeather, applyEffects, energyCost,
  addLog, saveGame, finishGame, randInt, clamp, doExplore,
  locSiteComplete: SITE.locSiteComplete, hasMerchant,
  /* V2.5 PATCH BEGIN · combat-engine 共享的图纸库依赖 */
  loadBlueprints, saveBlueprints,
  BLUEPRINTS: EXP.BLUEPRINTS, BLUEPRINT_ORDER: EXP.BLUEPRINT_ORDER,
  /* V2.5 PATCH END */
  /* V2.10 PATCH BEGIN · 战斗胜利归档 / 隐藏守卫 */
  noteCombatVictory: V10.noteCombatVictory
  /* V2.10 PATCH END */
});
MER.initMerchantEngine({ ENGINE_HOOKS, getState, getOrigin, addLog, saveGame, applyEffects });
export { EXP, MER };
/* V2.10 PATCH BEGIN · V2.7–V2.10 规则层依赖注入 */
V10.initV10Engine({
  ENGINE_HOOKS, getState, getOrigin, getWeather, locationById, applyEffects, energyCost,
  addLog, addLogTo, saveGame, finishGame, showResult,
  sitePointsOf: SITE.sitePointsOf, locSiteComplete: SITE.locSiteComplete,
  loadBlueprints, saveBlueprints,
  ORIGINS, LOCATIONS, ENEMIES: EXP.ENEMIES,
  BLUEPRINT_ORDER: EXP.BLUEPRINT_ORDER, BLUEPRINTS: EXP.BLUEPRINTS,
  startHiddenCombat: (mid, guardId, lv) => startCombat(lv, guardId, { hiddenMap: mid })
});
/* V2.10 PATCH END */
/* V2.2 PATCH END */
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

/**
 * V2.2 / V2.3 补丁：随机遭遇战斗、武器图纸合成、出发准备与行囊、绷带、黑市。
 * 只叠加新系统与资源容器口径，不改 30 段原事件、夜袭、营地与评分公式。
 */
function applyV22Patches(src) {
  const patches = [
    // 1) 资源标签：废料显示统一为废铁；新增 绷带 / 武器零件 / 铁管 / 木头
    [
      `const FX_LABEL = {
  hp: '生命', satiety: '饱食', hydration: '水分',
  food: '口粮', water: '净水', med: '急救包', ammo: '9mm',
  scrap: '废料', parts: '元件', caps: '瓶盖', wall: '围墙', ap: '行动点'
};
const FX_ORDER = ['hp', 'satiety', 'hydration', 'food', 'water', 'med', 'ammo', 'scrap', 'parts', 'caps', 'wall', 'ap'];
const KIT_LABELS = { food: '口粮', water: '净水', med: '急救包', ammo: '9mm', scrap: '废料', parts: '元件', caps: '瓶盖' };`,
      `/* V2.2 PATCH BEGIN · 新资源标签（废铁=原废料 scrap；新增 绷带 / 武器零件 / 铁管 / 木头） */
const FX_LABEL = {
  hp: '生命', satiety: '饱食', hydration: '水分',
  food: '口粮', water: '净水', med: '急救包', bandage: '绷带', ammo: '9mm',
  scrap: '废铁', parts: '元件', weaponParts: '武器零件', pipe: '铁管', wood: '木头',
  caps: '瓶盖', wall: '围墙', ap: '行动点'
};
const FX_ORDER = ['hp', 'satiety', 'hydration', 'food', 'water', 'med', 'bandage', 'ammo', 'scrap', 'parts', 'weaponParts', 'pipe', 'wood', 'caps', 'wall', 'ap'];
const KIT_LABELS = { food: '口粮', water: '净水', med: '急救包', bandage: '绷带', ammo: '9mm', scrap: '废铁', parts: '元件', weaponParts: '武器零件', pipe: '铁管', wood: '木头', caps: '瓶盖' };
/* V2.2 PATCH END */`
    ],
    // 2) createState 新字段
    [
      `    wall: 0,
    modules: { bench: false, collector: false, tower: false },
    prepBonus: 0,
    visited: {},`,
      `    wall: 0,
    /* V2.2 PATCH BEGIN · 武器库 / 制作材料 / 绷带 / 行囊 / 战斗 / 黑市（旧存档缺失走 loadGame 默认） */
    bandage: 0,
    craft: { weaponParts: 0, pipe: 0, wood: 0 },
    weapons: ['rustyPipe'],
    pack: null,
    combat: null,
    merchant: { day: 0, bought: {} },
    /* V2.2 PATCH END */
    modules: { bench: false, collector: false, tower: false },
    prepBonus: 0,
    visited: {},`
    ],
    // 3) saveGame：回到营地（stage=camp）时行囊自动归库
    [
      `function saveGame() {
  if (!state || state.over) return false;
  try { ENGINE_HOOKS.storage.setItem(SAVE_KEY, JSON.stringify(state)); return true; }`,
      `function saveGame() {
  if (!state || state.over) return false;
  /* V2.2 PATCH BEGIN · 回到营地（stage=camp）时行囊自动归库并清空（V2.2 §4.3-4） */
  if (state.pack && state.ui && state.ui.stage && state.ui.stage.type === 'camp') returnPack(state);
  /* V2.2 PATCH END */
  try { ENGINE_HOOKS.storage.setItem(SAVE_KEY, JSON.stringify(state)); return true; }`
    ],
    // 4) loadGame：旧存档字段默认 + 行囊/战斗/黑市归一化 + 旧存档行囊兜底
    [
      `    s.wall = Math.round(clamp(Number(s.wall) || 0, 0, WALL_MAX));`,
      `    /* V2.2 PATCH BEGIN · 旧存档兼容：武器库 / 材料 / 绷带 / 行囊 / 战斗 / 黑市 */
    s.bandage = Math.floor(clamp(Number(s.bandage) || 0, 0, 9));
    const rawCraft = s.craft && typeof s.craft === 'object' ? s.craft : {};
    s.craft = {
      weaponParts: Math.floor(clamp(Number(rawCraft.weaponParts) || 0, 0, 30)),
      pipe: Math.floor(clamp(Number(rawCraft.pipe) || 0, 0, 99)),
      wood: Math.floor(clamp(Number(rawCraft.wood) || 0, 0, 99))
    };
    const rawWeapons = Array.isArray(s.weapons) ? s.weapons.filter(id => WEAPONS[id] && id !== 'fists') : null;
    s.weapons = rawWeapons ? Array.from(new Set(rawWeapons)) : ['rustyPipe'];
    s.pack = s.pack && typeof s.pack === 'object' ? {
      weaponId: s.weapons.includes(s.pack.weaponId) ? s.pack.weaponId : (s.pack.weaponId === 'fists' ? 'fists' : 'rustyPipe'),
      food: Math.floor(clamp(Number(s.pack.food) || 0, 0, 9)),
      water: Math.floor(clamp(Number(s.pack.water) || 0, 0, 9)),
      med: Math.floor(clamp(Number(s.pack.med) || 0, 0, 5)),
      bandage: Math.floor(clamp(Number(s.pack.bandage) || 0, 0, 9))
    } : null;
    s.combat = s.combat && typeof s.combat === 'object' && ENEMIES[s.combat.enemyId] && stage.type === 'result' ? {
      enemyId: s.combat.enemyId,
      danger: Math.max(1, Math.min(5, Math.floor(Number(s.combat.danger) || 1))),
      enemyHp: Math.max(0, Math.floor(Number(s.combat.enemyHp) || 0)),
      maxHp: Math.max(1, Math.floor(Number(s.combat.maxHp) || ENEMIES[s.combat.enemyId].hp)),
      stage: ['fight', 'victory', 'retreat'].includes(s.combat.stage) ? s.combat.stage : 'fight',
      round: Math.max(1, Math.floor(Number(s.combat.round) || 1)),
      log: Array.isArray(s.combat.log) ? s.combat.log.slice(-40).map(x => String(x)) : [],
      loot: Array.isArray(s.combat.loot) ? s.combat.loot.map(x => String(x)) : []
    } : null;
    if (s.combat && s.combat.stage === 'fight' && s.combat.enemyHp <= 0) s.combat = null;
    const rawM = s.merchant && typeof s.merchant === 'object' ? s.merchant : {};
    s.merchant = {
      day: Math.max(0, Math.floor(Number(rawM.day) || 0)),
      bought: rawM.bought && typeof rawM.bought === 'object' ? rawM.bought : {}
    };
    if (s.pack && stage.type === 'camp') returnPack(s);
    /* 旧存档停在外出阶段但缺行囊：整体并入行囊（数量不变） */
    ensurePack(s);
    /* V2.2 PATCH END */
    s.wall = Math.round(clamp(Number(s.wall) || 0, 0, WALL_MAX));`
    ],
    // 5) applyEffects：行囊 / 材料容器感知 + 新字段上限
    [
      `  for (const k of FX_ORDER) {
    if (!(k in fx)) continue;
    const amt = fx[k];
    if (!amt) continue;
    const before = state[k];
    let after = before + amt;
    if (k === 'hp') after = clamp(after, 0, state.maxHp);
    else if (k === 'satiety' || k === 'hydration') after = clamp(after, 0, 100);
    else if (k === 'wall') after = clamp(after, 0, WALL_MAX);
    else if (k === 'ap') after = Math.max(0, after);
    else if (k === 'food' || k === 'water') after = clamp(after, 0, 9);
    else if (k === 'med') after = clamp(after, 0, 5);
    else if (k === 'ammo') after = clamp(after, 0, 30);
    else if (k === 'scrap' || k === 'parts') after = clamp(after, 0, 99);
    else if (k === 'caps') after = clamp(after, 0, 999);
    after = Math.round(after);
    state[k] = after;`,
      `  for (const k of FX_ORDER) {
    if (!(k in fx)) continue;
    const amt = fx[k];
    if (!amt) continue;
    /* V2.2 PATCH BEGIN · 野外补给写入行囊；制作材料写入 state.craft；其余写 state */
    let container = state;
    let before;
    if (k === 'weaponParts' || k === 'pipe' || k === 'wood') {
      container = state.craft;
      before = Number(container[k]) || 0;
    } else if (state.pack && (k === 'food' || k === 'water' || k === 'med' || k === 'bandage')) {
      container = state.pack;
      before = Number(container[k]) || 0;
    } else {
      before = state[k];
    }
    let after = before + amt;
    if (k === 'hp') after = clamp(after, 0, state.maxHp);
    else if (k === 'satiety' || k === 'hydration') after = clamp(after, 0, 100);
    else if (k === 'wall') after = clamp(after, 0, WALL_MAX);
    else if (k === 'ap') after = Math.max(0, after);
    else if (k === 'food' || k === 'water' || k === 'bandage') after = clamp(after, 0, 9);
    else if (k === 'med') after = clamp(after, 0, 5);
    else if (k === 'ammo') after = clamp(after, 0, 30);
    else if (k === 'scrap' || k === 'parts' || k === 'pipe' || k === 'wood') after = clamp(after, 0, 99);
    else if (k === 'weaponParts') after = clamp(after, 0, 30);
    else if (k === 'caps') after = clamp(after, 0, 999);
    after = Math.round(after);
    container[k] = after;
    /* V2.2 PATCH END */`
    ],
    // 6) chooseEventOption：完成点位后的图纸 / 材料池奖励与随机遭遇
    [
      `  if (state.hp <= 0) { finishGame('dead', res.death || \`倒在了「\${ev.title}」的搜索里\`); return; }
  const loc = ev.locId ? locationById(ev.locId) : null;`,
      `  if (state.hp <= 0) { finishGame('dead', res.death || \`倒在了「\${ev.title}」的搜索里\`); return; }
  /* V2.2 PATCH BEGIN · 固定图纸点必得 / 资源点深入材料池（先于结算展示） */
  const extra = grantPointExtras(ev, index, picked);
  /* V2.2 PATCH END */
  const loc = ev.locId ? locationById(ev.locId) : null;`
    ],
    [
      `  showResult({
    kind: res.kind, stamp: res.stamp || ev.stamp,
    eyebrow,
    title: res.title, text: res.text, chips: applied.chips
  }, {
    next: siteOpts ? siteOpts.next : 'camp',`,
      `  showResult({
    kind: res.kind, stamp: res.stamp || ev.stamp,
    eyebrow,
    title: res.title, text: res.text, /* V2.2 PATCH BEGIN */ chips: [...applied.chips, ...extra.chips] /* V2.2 PATCH END */
  }, {
    next: siteOpts ? siteOpts.next : 'camp',`
    ],
    [
      `    sitePointId: ev.sitePointId || ''
  });
  /* SITE PATCH END */
  saveGame(); ENGINE_HOOKS.render();
}`,
      `    sitePointId: ev.sitePointId || ''
  });
  /* SITE PATCH END */
  /* V2.2 PATCH BEGIN · 完成点位后按危险度掷随机遭遇（离开未完成不掷；AP=0 也先处理战斗） */
  if (!opt.leave) rollEncounter(ev);
  /* V2.2 PATCH END */
  saveGame(); ENGINE_HOOKS.render();
}`
    ],
    // 7) quickUse：行囊口径 + 绷带
    [
      `function quickUse(kind) {
  if (!state || state.over) return;
  let line = '';
  if (kind === 'eat') {
    if (state.food < 1) { ENGINE_HOOKS.toast('口粮袋已经空了。可以白天“就近搜寻”，或者去外面碰碰运气。'); return; }
    if (state.satiety >= 100) { ENGINE_HOOKS.toast('胃里已经装不下了。'); return; }
    const applied = applyEffects({ food: -1, satiety: 30 });
    line = '你撕开一袋压缩口粮，把它硬咽了下去。' + applied.chips.map(c => c.text).join('、') + '。';
  } else if (kind === 'drink') {
    if (state.water < 1) { ENGINE_HOOKS.toast('净水瓶已经空了。白天可以去“收集净水”，记得留一点行动点。'); return; }
    if (state.hydration >= 100) { ENGINE_HOOKS.toast('你已经喝不下了。'); return; }
    const applied = applyEffects({ water: -1, hydration: 35 });
    line = '你拧开瓶盖，小口小口地把水喝下去。' + applied.chips.map(c => c.text).join('、') + '。';
  } else if (kind === 'heal') {
    if (state.med < 1) { ENGINE_HOOKS.toast('急救包已经用完了。也许诊所能找到，或者建工作台自己做。'); return; }
    if (state.hp >= state.maxHp) { ENGINE_HOOKS.toast('你现在没有需要包扎的伤口。'); return; }
    const heal = 30 + (getOrigin().bonus.heal || 0);
    const applied = applyEffects({ med: -1, hp: heal });
    line = '你用酒精冲了伤口，把敷料缠紧。' + applied.chips.map(c => c.text).join('、') + '。';
  } else {
    return;
  }
  addLog(line, 'good');
  saveGame(); ENGINE_HOOKS.render();
}`,
      `function quickUse(kind) {
  if (!state || state.over) return;
  let line = '';
  /* V2.2 PATCH BEGIN · 野外只读行囊；新增绷带（缠绷带与包扎分开） */
  const outdoor = Boolean(state.pack);
  if (kind === 'eat') {
    if (avail(state, 'food') < 1) { ENGINE_HOOKS.toast(outdoor ? '行囊里没有口粮了。野外只能靠随身携带的，回营地才能取仓库的存粮。' : '口粮袋已经空了。可以白天“就近搜寻”，或者去外面碰碰运气。'); return; }
    if (state.satiety >= 100) { ENGINE_HOOKS.toast('胃里已经装不下了。'); return; }
    const applied = applyEffects({ food: -1, satiety: 30 });
    line = '你撕开一袋压缩口粮，把它硬咽了下去。' + applied.chips.map(c => c.text).join('、') + '。';
  } else if (kind === 'drink') {
    if (avail(state, 'water') < 1) { ENGINE_HOOKS.toast(outdoor ? '行囊里的净水喝完了。野外只能靠行囊，回营地才能取仓库的水。' : '净水瓶已经空了。白天可以去“收集净水”，记得留一点行动点。'); return; }
    if (state.hydration >= 100) { ENGINE_HOOKS.toast('你已经喝不下了。'); return; }
    const applied = applyEffects({ water: -1, hydration: 35 });
    line = '你拧开瓶盖，小口小口地把水喝下去。' + applied.chips.map(c => c.text).join('、') + '。';
  } else if (kind === 'heal') {
    if (avail(state, 'med') < 1) { ENGINE_HOOKS.toast(outdoor ? '行囊里没有急救包。野外只能用随身携带的，或回营地再包扎。' : '急救包已经用完了。也许诊所能找到，或者建工作台自己做。'); return; }
    if (state.hp >= state.maxHp) { ENGINE_HOOKS.toast('你现在没有需要包扎的伤口。'); return; }
    const heal = 30 + (getOrigin().bonus.heal || 0);
    const applied = applyEffects({ med: -1, hp: heal });
    line = '你用酒精冲了伤口，把敷料缠紧。' + applied.chips.map(c => c.text).join('、') + '。';
  } else if (kind === 'bandage') {
    if (avail(state, 'bandage') < 1) { ENGINE_HOOKS.toast(outdoor ? '行囊里没有绷带。黑市有卖，或回营地取仓库的。' : '绷带用完了。可以去 B4 黑市买一些。'); return; }
    if (state.hp >= state.maxHp) { ENGINE_HOOKS.toast('你现在没有需要缠绷带的伤口。'); return; }
    const heal = bandageHealAmount(state);
    const applied = applyEffects({ bandage: -1, hp: heal });
    line = '你把绷带一圈圈缠紧，血慢慢止住了。' + applied.chips.map(c => c.text).join('、') + '。';
  } else {
    return;
  }
  /* V2.2 PATCH END */
  addLog(line, 'good');
  saveGame(); ENGINE_HOOKS.render();
}`
    ],
    // 8) 黑市阶段加入白昼阶段校验与 handleContinue
    [
      `    if (stage.type === 'site' && (!LOCATIONS.some(l => l.id === stage.locId) || s.phase !== 'day')) stage = { type: 'camp' };\n    if (stage.type === 'site') stage.firstFree = Boolean(stage.firstFree);`,
      `    if (stage.type === 'site' && (!LOCATIONS.some(l => l.id === stage.locId) || s.phase !== 'day')) stage = { type: 'camp' };\n    if (stage.type === 'site') stage.firstFree = Boolean(stage.firstFree);\n    /* V2.3 PATCH BEGIN · 黑市交易阶段（仅 B4 帮派营地、白昼） */\n    if (stage.type === 'merchant' && (stage.locId !== 'gang' || s.phase !== 'day')) stage = { type: 'camp' };\n    /* V2.3 PATCH END */`
    ],
    [
      `    if (!['camp', 'dusk', 'site', 'event', 'result', 'raid'].includes(stage.type)) stage = { type: 'camp' };`,
      `    if (!['camp', 'dusk', 'site', 'event', 'result', 'raid', 'merchant'].includes(stage.type)) stage = { type: 'camp' };`
    ],
    [
      `      if (!['camp', 'site', 'event', 'result'].includes(stage.type)) stage = { type: 'camp' };\n      /* SITE PATCH END */`,
      `      /* V2.3 PATCH BEGIN · 白昼允许 merchant 阶段 */\n      if (!['camp', 'site', 'event', 'result', 'merchant'].includes(stage.type)) stage = { type: 'camp' };\n      /* V2.3 PATCH END */\n      /* SITE PATCH END */`
    ],
    [
      `    /* SITE PATCH BEGIN */
    if (stage.type === 'site') { SITE.leaveSite(); return; }
    /* SITE PATCH END */
    // 兜底面板/未知舞台：回到当前阶段应有的界面，而不是留下没有出口的文字。`,
      `    /* SITE PATCH BEGIN */
    if (stage.type === 'site') { SITE.leaveSite(); return; }
    /* SITE PATCH END */
    /* V2.3 PATCH BEGIN */
    if (stage.type === 'merchant') { closeMerchant(); return; }
    /* V2.3 PATCH END */
    // 兜底面板/未知舞台：回到当前阶段应有的界面，而不是留下没有出口的文字。`
    ],
    // 9) 文案：废料 → 废铁（界面统一显示名）
    [
      `    if (state.scrap < cost) { ENGINE_HOOKS.toast(\`废料不足：修这段墙需要 \${cost} 份废料。\`); return; }`,
      `    if (state.scrap < cost) { ENGINE_HOOKS.toast(\`废铁不足：修这段墙需要 \${cost} 份废铁。\`); return; }`
    ],
    [
      `  if (state.parts < 2 || state.scrap < 1) { ENGINE_HOOKS.toast('材料不足：制作急救包需要 2 份元件和 1 份废料。'); return; }`,
      `  if (state.parts < 2 || state.scrap < 1) { ENGINE_HOOKS.toast('材料不足：制作急救包需要 2 份元件和 1 份废铁。'); return; }`
    ]
  ];
  let out = src;
  for (const [from, to] of patches) {
    if (!out.includes(from)) throw new Error(`sync-engine: V2.2 补丁未命中，需人工核对源 HTML：${from.slice(0, 90)}`);
    out = out.replace(from, to);
  }
  return out;
}

/**
 * V2.5 / V2.6 补丁：四维属性、护甲库、旧布材料、每晨属性点、生命上限 = 出身基础 + 体质、
 * 存档迁移与战斗状态归一化。全部逻辑在 combat-engine.js，主引擎仅做状态字段与兼容。
 * 锚点按 IAA → SITE → V2.2 叠加后的文本精确匹配。
 */
function applyV25Patches(src) {
  const patches = [
    // 1) 资源标签：新增 旧布 oldCloth
    [
      `  scrap: '废铁', parts: '元件', weaponParts: '武器零件', pipe: '铁管', wood: '木头',
  caps: '瓶盖', wall: '围墙', ap: '行动点'
};
const FX_ORDER = ['hp', 'satiety', 'hydration', 'food', 'water', 'med', 'bandage', 'ammo', 'scrap', 'parts', 'weaponParts', 'pipe', 'wood', 'caps', 'wall', 'ap'];
const KIT_LABELS = { food: '口粮', water: '净水', med: '急救包', bandage: '绷带', ammo: '9mm', scrap: '废铁', parts: '元件', weaponParts: '武器零件', pipe: '铁管', wood: '木头', caps: '瓶盖' };`,
      `  scrap: '废铁', parts: '元件', weaponParts: '武器零件', pipe: '铁管', wood: '木头',
  /* V2.5 PATCH BEGIN · 旧布（生活区深入翻找掉落） */
  oldCloth: '旧布',
  /* V2.5 PATCH END */
  caps: '瓶盖', wall: '围墙', ap: '行动点'
};
const FX_ORDER = ['hp', 'satiety', 'hydration', 'food', 'water', 'med', 'bandage', 'ammo', 'scrap', 'parts', 'weaponParts', 'pipe', 'wood', 'oldCloth', 'caps', 'wall', 'ap'];
const KIT_LABELS = { food: '口粮', water: '净水', med: '急救包', bandage: '绷带', ammo: '9mm', scrap: '废铁', parts: '元件', weaponParts: '武器零件', pipe: '铁管', wood: '木头', oldCloth: '旧布', caps: '瓶盖' };`
    ],
    // 2) createState：出身初始四维 → 生命上限 = 出身基础 + 体质
    [
      `function createState(originId) {
  const o = ORIGINS[originId] || ORIGINS.scav;
  const st = {`,
      `function createState(originId) {
  const o = ORIGINS[originId] || ORIGINS.scav;
  /* V2.5 PATCH BEGIN · 出身初始四维（体质决定生命上限） */
  const baseAttrs = defaultAttrs(o.id);
  /* V2.5 PATCH END */
  const st = {`
    ],
    [
      `    hp: o.hp, maxHp: Math.max(100, o.hp), satiety: o.satiety, hydration: o.hydration,`,
      `    /* V2.5 PATCH BEGIN · 生命上限 = 出身基础 HP + 体质 */ hp: o.hp + baseAttrs.con, maxHp: Math.max(100, o.hp + baseAttrs.con), /* V2.5 PATCH END */ satiety: o.satiety, hydration: o.hydration,`
    ],
    // 3) createState 新字段：attrs / attrPoints / armors / craft.oldCloth
    [
      `    bandage: 0,
    craft: { weaponParts: 0, pipe: 0, wood: 0 },
    weapons: ['rustyPipe'],`,
      `    bandage: 0,
    /* V2.5 PATCH BEGIN · 四维属性 / 属性点 / 护甲库 / 旧布 */
    attrs: baseAttrs,
    attrPoints: 0,
    armors: [],
    /* V2.5 PATCH END */
    craft: { weaponParts: 0, pipe: 0, wood: 0, oldCloth: 0 },
    weapons: ['rustyPipe'],`
    ],
    // 4) loadGame：旧档迁移四维 / 属性点 / 护甲库，并按 出身基础 + 体质 重算生命上限
    [
      `    s.maxHp = Math.max(Number.isFinite(s.maxHp) ? s.maxHp : 100, 100, (ORIGINS[s.origin] && ORIGINS[s.origin].hp) || 100);`,
      `    /* V2.5 PATCH BEGIN · 旧档迁移：四维 / 属性点 / 护甲库；生命上限 = 出身基础 + 体质 */
    s.attrs = ensureAttrs(s);
    s.attrPoints = Math.floor(clamp(Number(s.attrPoints) || 0, 0, ATTR_POINTS_TOTAL));
    s.armors = Array.isArray(s.armors) ? Array.from(new Set(s.armors.filter(id => ARMORS[id]))) : [];
    s.maxHp = Math.max(100, ((ORIGINS[s.origin] && ORIGINS[s.origin].hp) || 100) + s.attrs.con);
    /* V2.5 PATCH END */`
    ],
    // 5) loadGame：材料容器新增 oldCloth
    [
      `      pipe: Math.floor(clamp(Number(rawCraft.pipe) || 0, 0, 99)),
      wood: Math.floor(clamp(Number(rawCraft.wood) || 0, 0, 99))
    };`,
      `      pipe: Math.floor(clamp(Number(rawCraft.pipe) || 0, 0, 99)),
      wood: Math.floor(clamp(Number(rawCraft.wood) || 0, 0, 99)),
      /* V2.5 PATCH BEGIN */
      oldCloth: Math.floor(clamp(Number(rawCraft.oldCloth) || 0, 0, 99))
      /* V2.5 PATCH END */
    };`
    ],
    // 6) loadGame：行囊新增护甲槽 armorId
    [
      `      bandage: Math.floor(clamp(Number(s.pack.bandage) || 0, 0, 9))
    } : null;`,
      `      bandage: Math.floor(clamp(Number(s.pack.bandage) || 0, 0, 9)),
      /* V2.5 PATCH BEGIN · 护甲槽（须为本局已拥有护甲，否则无甲） */
      armorId: s.armors.includes(s.pack.armorId) ? s.pack.armorId : ''
      /* V2.5 PATCH END */
    } : null;`
    ],
    // 7) loadGame：战斗状态归一化交给 combat-engine（意图 / 回合顺序）
    [
      `    s.combat = s.combat && typeof s.combat === 'object' && ENEMIES[s.combat.enemyId] && stage.type === 'result' ? {
      enemyId: s.combat.enemyId,
      danger: Math.max(1, Math.min(5, Math.floor(Number(s.combat.danger) || 1))),
      enemyHp: Math.max(0, Math.floor(Number(s.combat.enemyHp) || 0)),
      maxHp: Math.max(1, Math.floor(Number(s.combat.maxHp) || ENEMIES[s.combat.enemyId].hp)),
      stage: ['fight', 'victory', 'retreat'].includes(s.combat.stage) ? s.combat.stage : 'fight',
      round: Math.max(1, Math.floor(Number(s.combat.round) || 1)),
      log: Array.isArray(s.combat.log) ? s.combat.log.slice(-40).map(x => String(x)) : [],
      loot: Array.isArray(s.combat.loot) ? s.combat.loot.map(x => String(x)) : []
    } : null;
    if (s.combat && s.combat.stage === 'fight' && s.combat.enemyHp <= 0) s.combat = null;`,
      `    /* V2.5 PATCH BEGIN · 战斗状态归一化（意图 / 回合顺序 / 18 级怪物图鉴） */
    s.combat = normalizeSavedCombat(s.combat, stage.type === 'result');
    /* V2.5 PATCH END */`
    ],
    // 8) applyEffects：旧布写入 state.craft，上限 99
    [
      `    if (k === 'weaponParts' || k === 'pipe' || k === 'wood') {`,
      `    if (k === 'weaponParts' || k === 'pipe' || k === 'wood' || k === 'oldCloth') {`
    ],
    [
      `    else if (k === 'scrap' || k === 'parts' || k === 'pipe' || k === 'wood') after = clamp(after, 0, 99);`,
      `    else if (k === 'scrap' || k === 'parts' || k === 'pipe' || k === 'wood' || k === 'oldCloth') after = clamp(after, 0, 99);`
    ],
    // 9) advanceMorning：第 2–7 日每晨 +1 属性点
    [
      `  state.day += 1;
  state.phase = 'day';
  state.ap = AP_DAY;`,
      `  state.day += 1;
  state.phase = 'day';
  state.ap = AP_DAY;
  /* V2.5 PATCH BEGIN · 第 2–7 日每晨获得 1 点属性点（共 6 点，只能在白昼营地分配） */
  state.attrPoints = Math.min(ATTR_POINTS_TOTAL, (Number(state.attrPoints) || 0) + 1);
  addLog('清晨：获得 1 点属性点。回到营地后可打开「属性」分配。', 'good');
  /* V2.5 PATCH END */`
    ]
  ];
  let out = src;
  for (const [from, to] of patches) {
    if (!out.includes(from)) throw new Error(`sync-engine: V2.5 补丁未命中，需人工核对源 HTML：${from.slice(0, 90)}`);
    out = out.replace(from, to);
  }
  return out;
}


/**
 * V2.10 总整合补丁：流放深度 D1–D4、7 出身、107 档案 / R1–R10、整备协议、深层 23 夜袭与 8 段墙、
 * 隐藏图 H1–H5 阶段、软限制与结算钩子。逻辑主要落在 v10-engine.js，主引擎只做状态 / 调度接线。
 */
function applyV210Patches(src) {
  let out = src;
  const rep = (from, to) => {
    if (!out.includes(from)) throw new Error(`sync-engine: V2.10 补丁未命中：${from.slice(0, 100)}`);
    out = out.replace(from, to);
  };
  // 0) 夜袭表 7 → 30（NIGHT_RAIDS）
  out = out.replace(/const NIGHT_ENEMIES = \[[\s\S]*?\n\];/, 'const NIGHT_ENEMIES = V10.NIGHT_RAIDS;');
  // 1) 新四出身并入 ORIGINS / ORIGIN_ORDER
  rep(`const ORIGIN_ORDER = ['scav', 'deserter', 'medic'];`,
      `const ORIGIN_ORDER = ['scav', 'deserter', 'medic'];
/* V2.10 PATCH BEGIN · 新四出身（D1–D4 最终日解锁） */
Object.assign(ORIGINS, V10.ORIGINS_EXTRA);
for (const _id of V10.ORIGIN_ORDER_V10) if (!ORIGIN_ORDER.includes(_id)) ORIGIN_ORDER.push(_id);
/* V2.10 PATCH END */`);
  // 1b) 深层 9 地点并入 LOCATIONS（四层 23 地点）
  rep(`const LOCATIONS = [...LOCATIONS_A, ...LOCATIONS_B];`,
      `const LOCATIONS = [...LOCATIONS_A, ...LOCATIONS_B];
/* V2.10 PATCH BEGIN · 深层 9 地点并入地点表（E/F/G 三层） */
for (const _l of V10.DEEP_LOCATIONS) if (!LOCATIONS.some(x => x.id === _l.id)) LOCATIONS.push(_l);
/* V2.10 PATCH END */`);
  // 2) createState(originId, opts) + initRunState
  rep(`function createState(originId) {
  const o = ORIGINS[originId] || ORIGINS.scav;`,
      `function createState(originId, opts) {
  const o = ORIGINS[originId] || ORIGINS.scav;`);
  rep(`  addLogTo(st, '提示：点击按钮，或输入 1–9 选择；在下方输入 status、eat、help 等指令。', 'sys');
  return st;
}`,
      `  addLogTo(st, '提示：点击按钮，或输入 1–9 选择；在下方输入 status、eat、help 等指令。', 'sys');
  /* V2.10 PATCH BEGIN · 深度 / 协议 / 隐藏图局内状态 */
  V10.initRunState(st, opts);
  /* V2.10 PATCH END */
  return st;
}`);
  // 3) loadGame 深度上限 30、迁移、hidden 阶段、IAA 日戳上限
  rep(`if (!s || s.version !== 1 || !ORIGINS[s.origin] || !Number.isFinite(s.day) || s.day < 1 || s.day > MAX_DAY) return null;`,
      `if (!s || s.version !== 1 || !ORIGINS[s.origin] || !Number.isFinite(s.day) || s.day < 1 || s.day > 30) return null;`);
  rep(`    if (!['camp', 'dusk', 'site', 'event', 'result', 'raid', 'merchant'].includes(stage.type)) stage = { type: 'camp' };`,
      `    if (!['camp', 'dusk', 'site', 'event', 'result', 'raid', 'merchant', 'hidden'].includes(stage.type)) stage = { type: 'camp' };
    /* V2.10 PATCH BEGIN · 隐藏图阶段校验 */
    if (stage.type === 'hidden' && (!stage.mapId || !V10.HIDDEN_MAPS[stage.mapId] || s.phase !== 'day')) stage = { type: 'camp' };
    if (stage.type === 'hidden') stage.firstFree = Boolean(stage.firstFree);
    /* V2.10 PATCH END */`);
  rep(`      if (!['camp', 'site', 'event', 'result', 'merchant'].includes(stage.type)) stage = { type: 'camp' };`,
      `      if (!['camp', 'site', 'event', 'result', 'merchant', 'hidden'].includes(stage.type)) stage = { type: 'camp' };`);
  rep(`    s.modules = Object.assign({ bench: false, collector: false, tower: false }, s.modules || {});`,
      `    /* V2.10 PATCH BEGIN · 旧档迁移：depth / finalDay / protocols / hiddenRun / hiddenFlags */
    V10.migrateState(s);
    /* V2.10 PATCH END */
    s.modules = Object.assign({ bench: false, collector: false, tower: false }, s.modules || {});`);
  rep(`    s.wall = Math.round(clamp(Number(s.wall) || 0, 0, WALL_MAX));`,
      `    s.wall = Math.round(clamp(Number(s.wall) || 0, 0, V10.wallMax(s)));`);
  rep(`      energyDay: Math.floor(clamp(Number(ad.energyDay) || 0, 0, MAX_DAY)),`,
      `      energyDay: Math.floor(clamp(Number(ad.energyDay) || 0, 0, 30)),`);
  // 4) applyEffects 围墙上限按深度
  rep(`    else if (k === 'wall') after = clamp(after, 0, WALL_MAX);`,
      `    else if (k === 'wall') after = clamp(after, 0, V10.wallMax(state));`);
  // 5) doCraft 软限制（无工作台简易合成）
  rep(`  if (!state.modules.bench) { ENGINE_HOOKS.toast('需要先建造工作台。'); return; }
  if (state.med >= 5) { ENGINE_HOOKS.toast('急救包最多携带 5 个。'); return; }
  if (state.parts < 2 || state.scrap < 1) { ENGINE_HOOKS.toast('材料不足：制作急救包需要 2 份元件和 1 份废铁。'); return; }
  const applied = applyEffects(energyCost({ ap: -1, satiety: -2, hydration: -2, parts: -2, scrap: -1, med: 1 }));`,
      `  if (state.med >= 5) { ENGINE_HOOKS.toast('急救包最多携带 5 个。'); return; }
  /* V2.10 PATCH BEGIN · 无工作台可简易合成（原配方外废铁 ×3、木头 ×1） */
  const _kitExtra = V10.kitCraftExtra(state);
  const _needScrap = 1 + (_kitExtra.scrap || 0);
  const _needWood = _kitExtra.wood || 0;
  if (state.parts < 2 || state.scrap < _needScrap || ((state.craft && state.craft.wood) || 0) < _needWood) {
    ENGINE_HOOKS.toast('材料不足：制作急救包需要 2 份元件、' + _needScrap + ' 份废铁' + (_needWood ? '、' + _needWood + ' 份木头（无工作台简易合成）' : '') + '。'); return;
  }
  const _kitFx = { ap: -1, satiety: -2, hydration: -2, parts: -2, scrap: -_needScrap, med: 1 };
  if (_needWood) _kitFx.wood = -_needWood;
  const applied = applyEffects(energyCost(_kitFx));
  /* V2.10 PATCH END */`);
  // 6) 白昼/黑夜守夜产出界限（统一替换 state.day >= MAX_DAY）
  out = out.split('state.day >= MAX_DAY').join('V10.isFinalDay(state)');
  // 守夜生命消耗（长夜行者 4）
  rep(`  const applied = applyEffects(energyCost({ hp: -8, satiety: -12, hydration: -12 }));`,
      `  const applied = applyEffects(energyCost({ hp: -V10.watchHpCost(state), satiety: -12, hydration: -12 }));`);
  // 7) 修墙：动态上限与成本
  rep(`    if (state.wall >= WALL_MAX) { ENGINE_HOOKS.toast('围墙已经修到最高了。'); return; }
    const cost = WALL_COSTS[state.wall];`,
      `    if (state.wall >= V10.wallMax(state)) { ENGINE_HOOKS.toast('围墙已经修到最高了。'); return; }
    const cost = V10.wallCostAt(state);`);
  rep(`      title: state.wall >= WALL_MAX ? '围墙到顶了' : \`围墙 \${state.wall}/4 · 营地防御 \${def}\`,`,
      `      title: state.wall >= V10.wallMax(state) ? '围墙到顶了' : \`围墙 \${state.wall}/\${V10.wallMax(state)} · 营地防御 \${def}\`,`);
  rep(`      text: state.wall >= WALL_MAX`, `      text: state.wall >= V10.wallMax(state)`);
  // 8) 夜袭：机会、伙伴、编号
  rep(`  const chance = V10.isFinalDay(state) ? 1 : RAID_CHANCE[state.day - 1];
  if (Math.random() < chance) {`,
      `  const chance = V10.raidChance(state);
  if (Math.random() < chance) {`);
  rep(`function rollRaid() {
  const def = NIGHT_ENEMIES[state.day - 1];`,
      `function rollRaid() {
  const def = V10.nightEnemy(state.day);`);
  rep(`  return {
    day: state.day,
    name: def.name,`, `  return {
    day: state.day,
    id: def.id,
    name: def.name,`);
  // 9) 夜袭存活归档
  rep(`  addLog(\`\${raid.name}夜袭：\${title}。\`, kind === 'good' ? 'good' : kind === 'bad' ? 'bad' : 'warn');`,
      `  addLog(\`\${raid.name}夜袭：\${title}。\`, kind === 'good' ? 'good' : kind === 'bad' ? 'bad' : 'warn');
  V10.afterRaidSurvived(raid);`);
  // 9b) 最终夜守夜提示随深度 Boss 名；次日推进写入续行节界
  rep(`  if (V10.isFinalDay(state)) { ENGINE_HOOKS.toast('第七夜守不住：长夜兽潮必至，必须正面守住营地。'); return; }`,
      `  if (V10.isFinalDay(state)) { ENGINE_HOOKS.toast('最终夜守不住：' + V10.DEPTHS[V10.depthOf(state)].bossName + '必至，必须正面守住营地。'); return; }`);
  rep(`  state.day += 1;
  state.phase = 'day';
  state.ap = AP_DAY;`,
      `  state.day += 1;
  V10.onMorning(state, state.day - 1);
  state.phase = 'day';
  state.ap = AP_DAY;`);
  // 10) 结算：写档案 / 深层回执 / 解锁
  rep(`  st.outcome = outcome;
  clearSave();`, `  /* V2.10 PATCH BEGIN · 最终结算：档案 / 深度与出身解锁 / 深层回执 */
  V10.onRunFinished(st, kind, outcome);
  /* V2.10 PATCH END */
  st.outcome = outcome;
  clearSave();`);
  rep(`    { label: '围墙等级', value: st.wall, unit: '/ 4 段' },`,
      `    { label: '围墙等级', value: st.wall, unit: '/ ' + V10.wallMax(st) + ' 段' },`);
  // 11) 快用饮水：水站工 +5
  rep(`    const applied = applyEffects({ water: -1, hydration: 35 });`,
      `    const applied = applyEffects({ water: -1, hydration: 35 + V10.waterDrinkBonus(state) });`);
  // 12) 点位结算钩子：档案 / 无籍者记号 / 图纸
  rep(`  const extra = grantPointExtras(ev, index, picked);`,
      `  const extra = grantPointExtras(ev, index, picked);
  /* V2.10 PATCH BEGIN · 点位完成后：无籍者记号 / 地点档案 / 图纸归档 */
  const _v10 = opt.leave ? { chips: [] } : V10.afterPointResolved(ev);
  if (_v10.chips.length) extra.chips.push(..._v10.chips);
  /* V2.10 PATCH END */`);
  // 13) handleContinue 隐藏结算返回
  rep(`    if (stage.next === 'siteEnd') { SITE.leaveSite(); return; }`,
      `    if (stage.next === 'siteEnd') { SITE.leaveSite(); return; }
    /* V2.10 PATCH BEGIN · 隐藏图点位结算后返回隐藏探索 */
    if (stage.next === 'hiddenBack') { V10.backToHidden(); saveGame(); ENGINE_HOOKS.render(); return; }
    /* V2.10 PATCH END */`);
  // 14) raidPreview
  rep(`  const def = defenseOf();
  const enemy = NIGHT_ENEMIES[state.day - 1];
  const chance = V10.isFinalDay(state) ? 1 : RAID_CHANCE[state.day - 1];`,
      `  const def = defenseOf();
  const enemy = V10.nightEnemy(state.day);
  const chance = V10.raidChance(state);`);
  // 14b) 提示文案：围墙上限 / 最终夜随深度
  rep(`    if (s.wall < WALL_MAX && s.scrap >= WALL_COSTS[s.wall]) return '手里的废料够修下一段围墙（+8 防御）。`,
      `    if (s.wall < V10.wallMax(s) && s.scrap >= V10.wallCostAt(s)) return '手里的废料够修下一段围墙（+8 防御）。`);
  rep(`  return '白天探索，夜晚建造。撑过第 7 夜，让中继塔发出信号。';`,
      `  if (stage.type === 'hidden') return '隐藏地图的探索不扣主图点位；三个隐藏点走完后守卫才会出现，击败它才能打开宝箱。';
  return '白天探索，夜晚建造。撑过最终夜，让中继塔发出信号。';`);
  // 14c) 开局目标文案随深度（initRunState 随后会补写深度日志）
  rep(`  addLogTo(st, '目标：撑过第 7 夜，让中继塔发出信号。白天探索，入夜后建造。', 'you');`,
      `  addLogTo(st, '目标：撑过最终夜，让中继塔发出信号。白天探索，入夜后建造。', 'you');`);
  // 15–16) 依赖注入与 startRun 签名位于 EXPORTS 模板（见文件末尾 EXPORTS 定义），不在此处 patch
  return out;
}

body = applyIaaPatches(body);
body = applySitePatches(body);
body = applyV22Patches(body);
body = applyV25Patches(body);
body = applyV210Patches(body);
const output = HEADER + body + EXPORTS;
fs.writeFileSync(OUT, output, 'utf8');
console.log(`sync-engine: ${lines.length} 行源 HTML → ${OUT} (${output.split('\n').length} 行) + IAA 补丁 5 处 + SITE 补丁 12 处 + V2.2/V2.3 补丁 + V2.5/V2.6 补丁 9 处 + V2.10 补丁 + HEADER hooks`);
