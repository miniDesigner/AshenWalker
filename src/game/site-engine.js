/**
 * 灰烬行者 · ASHEN WALKER — 地点深入探索规则（玩法更新 V2.1）
 * 由 site-data.js 提供 78 个资源点，30 个原剧情点直接复用引擎 LOCATIONS.events。
 * 通过 initSiteEngine() 接收 engine.js 的内部函数注入，保持零循环依赖。
 */
import { EXTRA_POINTS as EXTRA_POINTS_BASE, RESOURCE_RULES, RESOURCE_TYPES } from './site-data.js';
/* V2.10 PATCH BEGIN · 深层 9 地点资源点并入 */
import { DEEP_POINTS } from './v10-data.js';
const EXTRA_POINTS = { ...EXTRA_POINTS_BASE, ...DEEP_POINTS };
/* V2.10 PATCH END */
/* V2.3 PATCH BEGIN · 黑市商人特殊探索点 */
import { merchantPoint, openMerchant } from './merchant-engine.js';
/* V2.3 PATCH END */

let E = null;

export function initSiteEngine(api) { E = api; }

function hooks() { return E.ENGINE_HOOKS; }
function st() { return E.getState(); }

/** 某地点的全部探索点：30 个原剧情点 + 资源点 + （B4）黑市商人，顺序剧情在前、资源在后、特殊点垫底 */
export function sitePointsOf(loc) {
  if (!loc) return [];
  const story = (loc.events || []).map(ev => ({
    id: ev.id, name: ev.title, icon: ev.title[0],
    kind: 'story', eventId: ev.id,
    typeLabel: '剧情遭遇 · 完整三选'
  }));
  /* V2.10 PATCH BEGIN · 资源点显示折叠地图 / 测绘员的已标记主资源类型 */
  const s0 = st();
  const marks = s0 && s0.flags && s0.flags.surveyMarks && s0.flags.surveyMarks[loc.id] ? s0.flags.surveyMarks[loc.id] : [];
  const extra = (EXTRA_POINTS[loc.id] || []).map(p => ({
    id: p.id, name: p.name, icon: p.name[0],
    kind: 'resource', type: p.type, desc: p.desc,
    survey: marks.includes(p.id), surveyType: p.type,
    typeLabel: `资源点 · ${marks.includes(p.id) ? '已标记：' + RESOURCE_TYPES[p.type].label : '未知主资源'}`
  }));
  /* V2.10 PATCH END */
  /* V2.3 PATCH BEGIN · B4 帮派营地第 10 个特殊点：黑市商人（不计入 5+危险度 常规公式） */
  const special = loc.id === 'gang' ? [merchantPoint()] : [];
  return [...story, ...extra, ...special];
  /* V2.3 PATCH END */
}

export function allSitePoints() {
  return E.LOCATIONS.flatMap(loc => sitePointsOf(loc).map(p => ({ ...p, locId: loc.id, locName: loc.name })));
}

export function sitePointById(loc, pointId) {
  return sitePointsOf(loc).find(p => p.id === pointId) || null;
}

/** 按点位统计已探明数（原剧情事件 id + 新资源点 id 共用 state.visited） */
export function locSiteSeenCount(loc) {
  const s = st();
  return sitePointsOf(loc).filter(p => s && s.visited[p.id]).length;
}

export function locSiteTotal(loc) {
  return sitePointsOf(loc).length;
}

export function locSiteComplete(loc) {
  return locSiteSeenCount(loc) >= locSiteTotal(loc);
}

/* V2.3 PATCH BEGIN · 常规点 / 黑市点拆分：B4 为 9 常规 + 1 黑市 = 10 */
export function locRegularTotal(loc) {
  return sitePointsOf(loc).filter(p => p.kind !== 'merchant').length;
}
export function hasMerchantPoint(loc) {
  return Boolean(loc && sitePointsOf(loc).some(p => p.kind === 'merchant'));
}
/** 地点是否可进入：V2.10 起全清后仍可进入（只是本局无新点、无奖励） */
export function locCanEnter(loc) {
  return Boolean(loc);
}
/* V2.3 PATCH END */

export function totalSiteCount() {
  return E.LOCATIONS.reduce((n, loc) => n + locSiteTotal(loc), 0);
}

export function totalSiteSeenCount() {
  const s = st();
  if (!s) return 0;
  return allSitePoints().filter(p => s.visited[p.id]).length;
}

/** 资源点双选项事件生成器；复用 OPT / OC / withScavengerBonus / applyEffects 口径 */
export function buildResourceEvent(loc, point, firstFree = false) {
  const rule = RESOURCE_RULES[loc.danger] || RESOURCE_RULES[2];
  const label = RESOURCE_TYPES[point.type].label;
  const verb = RESOURCE_TYPES[point.type].verb;
  const p = rule.success;
  const failP = Number((1 - p).toFixed(2));

  const successFx = { [point.type]: 2 };
  successFx.caps = (successFx.caps || 0) + rule.bonusCaps;
  const failFx = { [point.type]: 1, hp: -rule.damage };

  const safeText = `你只在「${point.name}」表层翻了翻，够得到的${verb}收进包里，没去碰更深的地方。`;
  const deepGoodText = `你把「${point.name}」里层也撬开了，里面压着的东西比表层更实在：两份${verb}${rule.bonusCaps ? '，还摸到几枚当零钱收的瓶盖' : ''}。`;
  const deepBadText = `「${point.name}」里层比看上去更松。你抓到了一份${verb}，却被塌下来的杂物划伤，带着疼退了出去。`;

  let options;
  if (point.id === 'mall-clothing') {
    // 策划案 §3.4 成稿示例一：C3 商场 · 二楼服装店
    options = [
      E.OPT('只翻收银抽屉和挂在外面的衣兜', `100% 获得瓶盖 ×1 · 无风险`, [
        E.OC(1, 'info', '稳', '表层零钱', '你拿走了表层能碰到的几枚瓶盖，没去掀帘子。衣架又响了一声，可能只是风。', { caps: 1 })
      ]),
      E.OPT('掀开试衣间的帘子，翻后面的挡板', `约 ${Math.round(p * 100)}% 得瓶盖 ×${2 + rule.bonusCaps}；失败得瓶盖 ×1、生命 −${rule.damage}`, [
        E.OC(p, 'good', '深', '帘子后面还有一只钱箱', '挡板后面卡着一只铁皮零钱箱，锁扣早锈断了。你抓了一把瓶盖，又把倒在一旁的旧衣架拆成几截能换水的废铁。', successFx),
        E.OC(failP, 'bad', '伤', '倒下的衣架砸中了手背', '你刚把挡板撬开，整排衣架就跟着倒下来。零钱箱里只摸到一枚瓶盖，手背被挂出一道血口。', failFx)
      ])
    ];
  } else if (point.id === 'sch-library') {
    // 策划案 §3.4 成稿示例二：B1 学校 · 图书馆阅览室
    options = [
      E.OPT('拿走柜顶背包里看得到的东西', `100% 获得口粮 ×1 · 无风险`, [
        E.OC(1, 'info', '稳', '柜顶的旧背包', '背包里是几包没受潮的压缩饼干。你没有去碰柜子里的东西，退回了走廊。', { food: 1 })
      ]),
      E.OPT('撬开最里层的书柜，看后面有没有藏东西', `约 ${Math.round(p * 100)}% 得口粮 ×2、瓶盖 +${rule.bonusCaps}；失败得口粮 ×1、生命 −${rule.damage}`, [
        E.OC(p, 'good', '深', '书柜后面塞着一只应急口粮箱', '柜子后挡板一撬就开了，里面有一只封着的应急口粮箱和几枚当作书签的瓶盖。你把能吃的和能换水的都装进包里。', successFx),
        E.OC(failP, 'bad', '伤', '书柜倒下压住了脚背', '你刚撬开一角，整只书柜就向前翻倒。口粮袋被划破了一只，你只来得及捡起剩下的那包，脚背疼得发麻。', failFx)
      ])
    ];
  } else {
    options = [
      E.OPT(`稳妥搜刮 · 只拿${point.name}表层`, `100% 获得${label} ×1 · 无风险`, [
        E.OC(1, 'info', '稳', `表层${verb}`, safeText, { [point.type]: 1 })
      ]),
      E.OPT(`深入翻找 · 撬开${point.name}里层`, `约 ${Math.round(p * 100)}% 得${label} ×2 + 瓶盖 ${rule.bonusCaps}；失败得${label} ×1、生命 −${rule.damage}`, [
        E.OC(p, 'good', '深', `里层藏着${verb}`, deepGoodText, successFx),
        E.OC(failP, 'bad', '伤', '里层塌了', deepBadText, failFx)
      ])
    ];
  }

  return {
    id: point.id, kind: 'loc', locId: loc.id,
    sitePointId: point.id, pointKind: 'resource', firstFree,
    stamp: label[0], category: 'scavenge',
    eyebrow: `${loc.name} · ${point.name} · 资源点`,
    title: point.name, narrative: point.desc, options
  };
}

/** 原剧情事件原样进入探索点，仅附加 site 标识字段 */
export function buildSiteEventFromExisting(loc, def, firstFree = false) {
  const ev = JSON.parse(JSON.stringify(def));
  ev.kind = 'loc';
  ev.locId = loc.id;
  ev.sitePointId = def.id;
  ev.pointKind = 'story';
  ev.firstFree = firstFree;
  return ev;
}

/** 从地图出发：扣 1 AP + 天气消耗，进入 site 阶段而不是直接抽事件 */
export function doSiteExplore(locId) {
  const s = st();
  if (!s || s.over || s.phase !== 'day' || s.ui.stage.type !== 'camp') return;
  const loc = E.locationById(locId);
  if (!loc) return;
  if (s.ap < 1) { hooks().toast('行动点不足。先结束白昼，或者用快捷补给调整状态。'); return; }
  /* V2.10：地点全清后仍可进入，只是本局不再有新点（不再拦截） */
  hooks().hideMap(false);
  const w = E.getWeather(s.weather);
  const satCost = 8 + (w.extraSat || 0);
  const hydCost = 8 + (w.extraHyd || 0);
  const applied = E.applyEffects(E.energyCost({ ap: -1, satiety: -satCost, hydration: -hydCost }));
  s.stats.explored += 1;
  s.flags.lastMapLoc = loc.id;
  s.ui.stage = { type: 'site', locId: loc.id, firstFree: true };
  if (E.onLocationArrive) E.onLocationArrive(loc);
  E.addLog(`你离开营地，前往「${loc.name}」，抵达内部探索点。`, 'you');
  if (applied.chips.length) E.addLog('路途消耗：' + applied.chips.map(c => c.text).join('、') + '。', 'sys');
  if (s.hp <= 0) { E.finishGame('dead', '还没走出灰峡，饥饿和干渴就先一步追上了你'); return; }
  E.saveGame(); hooks().render();
}

/** 在目的地探索点列表选择点位：首点 0 额外 AP，后续 -1 AP；扣至 0 仍完整进入事件 */
export function chooseSitePoint(pointId) {
  const s = st();
  if (!s || s.over || s.phase !== 'day' || !s.ui.stage || s.ui.stage.type !== 'site') return;
  const stage = s.ui.stage;
  const loc = E.locationById(stage.locId);
  if (!loc) { s.ui.stage = { type: 'camp' }; return; }
  const point = sitePointById(loc, pointId);
  if (!point) { hooks().toast('这里没有这个探索点。'); return; }
  /* V2.3 PATCH BEGIN · 黑市商人为可重复进入的特殊点 */
  if (s.visited[point.id] && !point.repeatable) { hooks().toast('这处已经探明了。'); return; }
  const usedFree = Boolean(stage.firstFree);
  if (!usedFree) {
    if (s.ap < 1) { hooks().toast('行动点不足，本次探索到此结束。'); return; }
    E.applyEffects(E.energyCost({ ap: -1 }));
    // 先扣 AP；若饥渴透支致命，按现稿死亡流程停止；否则即使 AP=0 也继续进入事件
    if (s.hp <= 0) { E.finishGame('dead', '你在继续深入时耗尽了最后力气'); return; }
  }
  if (point.kind === 'merchant') {
    // 安全交易点：不进入事件、不掷随机遭遇；打开交易面板
    E.addLog(`你走进「${loc.name} · ${point.name}」${usedFree ? '（首站已含在路程中）' : '（消耗 1 行动点）'}。`, 'you');
    openMerchant(loc.id);
    hooks().render();
    return;
  }
  /* V2.3 PATCH END */
  const ev = point.kind === 'story'
    ? buildSiteEventFromExisting(loc, loc.events.find(e => e.id === point.id), usedFree)
    : buildResourceEvent(loc, point, usedFree);
  s.ui.stage = { type: 'event', event: ev };
  E.addLog(`进入「${loc.name} · ${point.name}」${usedFree ? '（首点已含在路程中）' : '（消耗 1 行动点）'}。`, 'you');
  E.saveGame(); hooks().render();
}

/** 结算页按钮状态：继续只回列表不预扣 AP；AP=0 或全清时只留返回 */
export function siteResultOptions(resultStage) {
  const s = st();
  const locId = resultStage && resultStage.siteLocId;
  const loc = locId ? E.locationById(locId) : null;
  if (!s || !loc) return null;
  const remaining = locSiteTotal(loc) - locSiteSeenCount(loc);
  if (s.ap >= 1 && remaining > 0) {
    return {
      next: 'siteContinue',
      primaryLabel: `继续探索「${loc.name}」 · 下一处 −1 行动点`,
      secondaryLabel: '带收获返回营地',
      canContinue: true, remaining, locName: loc.name
    };
  }
  if (s.ap < 1) {
    return {
      next: 'siteEnd',
      primaryLabel: '行动点耗尽 · 返回营地',
      secondaryLabel: '', canContinue: false, remaining, locName: loc.name
    };
  }
  /* V2.3 PATCH BEGIN · B4 全清后仍提示黑市开放 */
  return {
    next: 'siteEnd',
    primaryLabel: hasMerchantPoint(loc) ? '全部探明 · 黑市仍开放 · 返回营地' : '本局已全部探明 · 返回营地',
    secondaryLabel: '', canContinue: false, remaining, locName: loc.name
  };
  /* V2.3 PATCH END */
}

/** 结算页「继续探索」：仅回到点位列表，不预扣 AP */
export function continueSite() {
  const s = st();
  if (!s || s.over || s.phase !== 'day') return;
  const stage = s.ui.stage;
  if (!stage || stage.type !== 'result' || stage.next !== 'siteContinue') return;
  const loc = E.locationById(stage.siteLocId);
  if (!loc || s.ap < 1 || locSiteComplete(loc)) {
    s.ui.stage = { type: 'camp' };
    E.saveGame(); hooks().render();
    return;
  }
  s.ui.stage = { type: 'site', locId: loc.id, firstFree: false };
  E.saveGame(); hooks().render();
}

/** 从点位列表或站点结算页返回营地，剩余 AP 保留 */
export function leaveSite() {
  const s = st();
  if (!s || s.over) return;
  s.ui.stage = { type: 'camp' };
  E.saveGame(); hooks().render();
}

export function siteTip(s = st()) {
  if (!s) return '';
  const stage = s.ui.stage;
  if (stage.type === 'site') {
    const loc = E.locationById(stage.locId);
    if (stage.firstFree) return `行动点够时再决定要不要继续往里走；第一个点已经算在来的路上。剩余 ${s.ap} 点行动点，${loc ? loc.name : '此处'}还有未探明的区域。`;
    if (s.ap < 1) return '行动点已耗尽，本次探索到此结束；带收获回营地，剩下的点数留给明天。';
    return `每进入一处未探明点消耗 1 行动点；现在还能深入 ${s.ap} 处，也可以随时带收获返回营地。`;
  }
  if (stage.type === 'result' && stage.siteLocId) {
    if (s.ap < 1) return '行动点已用尽，当前结果已完整结算。回营地准备过夜吧。';
    return '「继续探索」只回到点位列表，不先扣行动点；真正选下一处时才消耗 1 点。';
  }
  return '';
}
