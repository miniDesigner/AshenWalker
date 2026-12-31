/**
 * 灰烬行者 · ASHEN WALKER — V2.7–V2.10 规则层
 * 流放深度 D1–D4、档案 107 条 / R1–R10、整备协议、新出身解锁、隐藏图 H1–H5、
 * 软限制辅助与深层夜袭/围墙适配。所有引擎内部函数通过 initV10Engine(api) 注入，零循环依赖。
 */
import {
  DEPTHS, DEPTH_ORDER, ORIGINS_EXTRA, ORIGIN_ORDER_V10, INITIAL_ORIGINS, ORIGIN_UNLOCK_DEPTH,
  PROTOCOLS, PROTOCOL_ORDER, R_THRESHOLDS, R_META, ARCHIVE_LIBS, ARCHIVE_TOTAL_POINTS,
  DEEP_LOCATIONS, DEEP_ENEMIES, NIGHT_RAIDS, RAID_CHANCE_D1_SHORT, RAID_CHANCE_DEEP,
  WALL_COSTS_V10, WALL_MAX_V10, HIDDEN_MAPS, HIDDEN_ORDER, HIDDEN_MARKS, HIDDEN_MARK_IDS, SOFT,
  FIRST_WEEK_EXTRA, DEEP_POINTS
} from './v10-data.js';

let E = null;
export function initV10Engine(api) { E = api; }
function stt() { return E.getState(); }
function hooks() { return E.ENGINE_HOOKS; }
function int(n) { return Math.max(0, Math.floor(Number(n) || 0)); }

export const ARCHIVE_KEY = 'ashen-walker-archive-v2';
const DEEP_LOC_IDS = new Set(DEEP_LOCATIONS.map(l => l.id));
const DEEP_ENEMY_IDS = new Set(Object.keys(DEEP_ENEMIES));

/* ============================================================
   档案档（跨局持久）
   ============================================================ */
export function defaultArchive() {
  return {
    archiveXp: 0,
    entries: {},
    originRecords: { scav: false, deserter: false, medic: false, waterworker: false, rustrunner: false, surveyor: false, nightwalker: false },
    depth: { clearedByDepth: { 1: false, 2: false, 3: false, 4: false } },
    hiddenFound: { H1: false, H2: false, H3: false, H4: false, H5: false },
    lastSettledRunId: ''
  };
}
export function loadArchive() {
  const a = defaultArchive();
  try {
    const raw = E.ENGINE_HOOKS.storage.getItem(ARCHIVE_KEY);
    const o = raw ? JSON.parse(raw) : null;
    if (o && typeof o === 'object') {
      a.archiveXp = Math.max(0, Math.floor(Number(o.archiveXp) || 0));
      a.entries = o.entries && typeof o.entries === 'object' ? Object.fromEntries(Object.entries(o.entries).map(([k, v]) => [k, Boolean(v)])) : {};
      const or = o.originRecords && typeof o.originRecords === 'object' ? o.originRecords : {};
      for (const k of Object.keys(a.originRecords)) a.originRecords[k] = Boolean(or[k]);
      const cb = o.depth && o.depth.clearedByDepth ? o.depth.clearedByDepth : {};
      for (const d of DEPTH_ORDER) a.depth.clearedByDepth[d] = Boolean(cb[d]);
      const hf = o.hiddenFound && typeof o.hiddenFound === 'object' ? o.hiddenFound : {};
      for (const k of HIDDEN_ORDER) a.hiddenFound[k] = Boolean(hf[k]);
      a.lastSettledRunId = typeof o.lastSettledRunId === 'string' ? o.lastSettledRunId : '';
    }
  } catch (e) {}
  return a;
}
export function saveArchive(a) {
  try { E.ENGINE_HOOKS.storage.setItem(ARCHIVE_KEY, JSON.stringify(a)); return true; } catch (e) { return false; }
}

/* ---------- 归档等级 ---------- */
export function rankOf(xp) {
  const v = Math.max(0, Math.floor(Number(xp) || 0));
  let idx = 0;
  for (let i = 0; i < R_THRESHOLDS.length; i++) if (v >= R_THRESHOLDS[i]) idx = i;
  return idx + 1;
}
export function rankInfo(xp) {
  const rank = rankOf(xp);
  const meta = R_META[rank - 1];
  const cur = R_THRESHOLDS[rank - 1];
  const next = rank < 10 ? R_THRESHOLDS[rank] : null;
  return {
    rank, label: `R${rank}`, title: meta.title, note: meta.note, slots: meta.slot,
    xp: xp, cur: cur, next, toNext: next == null ? 0 : Math.max(0, next - xp),
    progress: next == null ? 1 : Math.min(1, (xp - cur) / Math.max(1, next - cur))
  };
}

/* ---------- 107 条条目 ---------- */
const ENDING_ENTRIES = [
  ['d1:legend', 'D1 荒原传奇'], ['d1:fort', 'D1 铁皮堡垒'], ['d1:hard', 'D1 命硬的拾荒人'], ['d1:breath', 'D1 只剩一口气'],
  ['d1:dead7', '第 7 日死亡 · 倒在黎明前'], ['d1:dead5', '第 5–6 日死亡 · 差一步的人'], ['d1:dead3', '第 3–4 日死亡 · 半截骨头'], ['d1:dead1', '第 1–2 日死亡 · 新来的尘土'],
  ['deep:d2', 'D2 深层回执'], ['deep:d3', 'D3 深层回执'], ['deep:d4', 'D4 深层回执']
];
export function entryPoints(id) {
  if (id.startsWith('loc:')) return DEEP_LOC_IDS.has(id.slice(4)) ? 30 : 25;
  if (id.startsWith('monster:')) return DEEP_ENEMY_IDS.has(id.slice(8)) ? 8 : 6;
  if (id.startsWith('raid:')) { const i = NIGHT_RAIDS.findIndex(r => r.id === id.slice(5)); return i >= 7 ? 8 : 6; }
  if (id.startsWith('ending:')) return id.startsWith('ending:deep:') ? 15 : 8;
  if (id.startsWith('origin:')) return INITIAL_ORIGINS.includes(id.slice(7)) ? 12 : 15;
  if (id.startsWith('bp:')) return 15;
  return 0;
}
function originName(id) {
  const o = (E.ORIGINS && E.ORIGINS[id]) || ORIGINS_EXTRA[id];
  return o ? o.name : id;
}
export function allArchiveEntries() {
  const out = [];
  for (const l of E.LOCATIONS) out.push({ id: 'loc:' + l.id, lib: 'loc', name: `${l.code} ${l.name}`, pts: DEEP_LOC_IDS.has(l.id) ? 30 : 25, deep: DEEP_LOC_IDS.has(l.id) });
  for (const e of Object.values(E.ENEMIES)) out.push({ id: 'monster:' + e.id, lib: 'monster', name: e.name, pts: DEEP_ENEMY_IDS.has(e.id) ? 8 : 6, deep: DEEP_ENEMY_IDS.has(e.id) });
  NIGHT_RAIDS.forEach((r, i) => out.push({ id: 'raid:' + r.id, lib: 'raid', name: r.name, pts: i >= 7 ? 8 : 6, deep: i >= 7 }));
  ENDING_ENTRIES.forEach(([id, name], i) => out.push({ id: 'ending:' + id, lib: 'ending', name, pts: i >= 8 ? 15 : 8, deep: i >= 8 }));
  for (const id of ORIGIN_ORDER_V10) out.push({ id: 'origin:' + id, lib: 'origin', name: originName(id), pts: INITIAL_ORIGINS.includes(id) ? 12 : 15, deep: !INITIAL_ORIGINS.includes(id) });
  for (const id of E.BLUEPRINT_ORDER) out.push({ id: 'bp:' + id, lib: 'bp', name: (E.BLUEPRINTS[id] && E.BLUEPRINTS[id].name) || id, pts: 15, deep: false });
  return out;
}
/** 首次达成即写入档案并给分；返回本次新增分值 */
export function noteEntry(id) {
  if (!id) return 0;
  const a = loadArchive();
  if (a.entries[id]) return 0;
  const pts = entryPoints(id);
  if (!pts) return 0;
  a.entries[id] = true;
  const before = a.archiveXp;
  a.archiveXp = before + pts;
  saveArchive(a);
  const rBefore = rankOf(before), rAfter = rankOf(a.archiveXp);
  if (rAfter > rBefore) {
    const note = `档案归档等级提升：R${rBefore} → R${rAfter}（${R_META[rAfter - 1].title}）。`;
    E.addLog(note, 'good');
  }
  return pts;
}
export function syncBlueprints() {
  try {
    const bp = E.loadBlueprints ? E.loadBlueprints() : {};
    for (const id of E.BLUEPRINT_ORDER) if (bp[id]) noteEntry('bp:' + id);
  } catch (e) {}
}

/* ============================================================
   深度 / 解锁 / 协议
   ============================================================ */
export function depthOf(st) { const d = Number(st && st.depth) || 1; return DEPTHS[d] ? d : 1; }
export function finalDayOf(st) { return DEPTHS[depthOf(st)].finalDay; }
export function isFinalDay(st) { return Boolean(st) && (Number(st.day) || 1) >= finalDayOf(st); }
export function isDeepRun(st) { return depthOf(st) > 1; }
export function originUnlocked(originId, arch) {
  const a = arch || loadArchive();
  if (INITIAL_ORIGINS.includes(originId)) return true;
  const d = ORIGIN_UNLOCK_DEPTH[originId];
  return Boolean(d && a.depth.clearedByDepth[d]);
}
export function depthUnlocked(depth, arch) {
  const a = arch || loadArchive();
  const d = Number(depth) || 1;
  return d === 1 || Boolean(a.depth.clearedByDepth[d - 1]);
}
export function unlockedOrigins(arch) { return ORIGIN_ORDER_V10.filter(id => originUnlocked(id, arch)); }
export function unlockedDepths(arch) { return DEPTH_ORDER.filter(d => depthUnlocked(d, arch)); }
export function protocolUnlocked(p, arch) {
  const a = arch || loadArchive();
  if (!p) return false;
  if (p.unlock.type === 'origin') return Boolean(a.originRecords[p.unlock.key]);
  return rankOf(a.archiveXp) >= Number(p.unlock.key);
}
export function protocolsUnlocked(arch) {
  const a = arch || loadArchive();
  return PROTOCOL_ORDER.map(id => PROTOCOLS[id]).filter(p => protocolUnlocked(p, a));
}
export function protocolSlots(arch) {
  const a = arch || loadArchive();
  return R_META[rankOf(a.archiveXp) - 1].slot;
}
export function protocolUnlockText(p) {
  if (!p) return '';
  return p.unlock.type === 'origin' ? `首次以${originName(p.unlock.key)}完成任一最终结局` : `R${p.unlock.key}`;
}
/** 校验并应用整备协议到新状态：先扣成本，再叠效果，最后按上限截断 */
export function applyProtocols(st, ids, arch) {
  const a = arch || loadArchive();
  const out = [];
  const slots = protocolSlots(a);
  const seen = new Set();
  for (const id of (Array.isArray(ids) ? ids : [])) {
    if (out.length >= slots) break;
    const p = PROTOCOLS[id];
    if (!p || seen.has(id) || !protocolUnlocked(p, a)) continue;
    let ok = true;
    for (const k of Object.keys(p.cost || {})) {
      const have = k === 'caps' ? int(st.caps) : k === 'water' ? int(st.water) : 0;
      if (have < p.cost[k]) ok = false;
    }
    if (!ok) continue;
    seen.add(id);
    for (const k of Object.keys(p.cost || {})) st[k] = Math.max(0, int(st[k]) - p.cost[k]);
    for (const k of Object.keys(p.fx || {})) {
      const v = p.fx[k];
      if (k === 'oldCloth') { st.craft = st.craft || {}; st.craft.oldCloth = Math.min(99, int(st.craft.oldCloth) + v); }
      else if (k === 'water') st.water = Math.min(9, int(st.water) + v);
      else if (k === 'ammo') st.ammo = Math.min(30, int(st.ammo) + v);
      else if (k === 'bandage') st.bandage = Math.min(9, int(st.bandage) + v);
      else if (k === 'food') st.food = Math.min(9, int(st.food) + v);
      else st[k] = int(st[k]) + v;
    }
    out.push(id);
  }
  st.protocols = out;
  return out;
}

/* ============================================================
   开局 / 读档钩子
   ============================================================ */
export function initRunState(st, opts) {
  opts = opts || {};
  const arc = loadArchive();
  let depth = Number(opts.depth) || 1;
  if (!DEPTHS[depth] || !depthUnlocked(depth, arc)) depth = 1;
  if (!originUnlocked(st.origin, arc)) { /* 锁定出身回退到拾荒客（由 UI 拦截） */ }
  st.depth = depth;
  st.finalDay = DEPTHS[depth].finalDay;
  st.runId = 'run-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1e6).toString(36);
  st.protocols = [];
  st.hiddenFlags = { C1_mailbox: false, B3_register: false, D3_activity: false };
  st.hiddenRun = { H1: null, H2: null, H3: null, H4: null, H5: null };
  st.higherAck = {};
  st.season = 0;
  st.windowState = { lastWindowDay: 0, renewed: false };
  st.protocols = applyProtocols(st, opts.protocols || [], arc);
  /* 高威胁层标记（UI 用） */
  st.flags = st.flags || {};
  st.flags.surveyMarks = st.flags.surveyMarks || {};
  addRunLog(st, `流放深度：${DEPTHS[depth].key} ${DEPTHS[depth].name} · ${DEPTHS[depth].finalDay} 日 · 最终夜 ${DEPTHS[depth].bossName}。`, 'sys');
  if (st.protocols.length) addRunLog(st, '整备协议：' + st.protocols.map(id => PROTOCOLS[id].name).join('、') + '。', 'good');
  return st;
}
function addRunLog(st, text, kind) {
  try { if (E.addLogTo) E.addLogTo(st, text, kind || 'sys'); } catch (e) {}
}
export function migrateState(s) {
  if (!s) return s;
  let depth = Number(s.depth) || 1;
  if (!DEPTHS[depth]) depth = 1;
  s.depth = depth;
  s.finalDay = DEPTHS[depth].finalDay;
  if (!s.runId) s.runId = 'legacy-' + Date.now().toString(36);
  s.protocols = Array.isArray(s.protocols) ? s.protocols.filter(id => PROTOCOLS[id]) : [];
  s.hiddenFlags = Object.assign({ C1_mailbox: false, B3_register: false, D3_activity: false }, s.hiddenFlags || {});
  if (!s.hiddenRun || typeof s.hiddenRun !== 'object') s.hiddenRun = { H1: null, H2: null, H3: null, H4: null, H5: null };
  s.higherAck = s.higherAck && typeof s.higherAck === 'object' ? s.higherAck : {};
  s.flags = s.flags || {};
  s.flags.surveyMarks = s.flags.surveyMarks && typeof s.flags.surveyMarks === 'object' ? s.flags.surveyMarks : {};
  s.windowState = s.windowState && typeof s.windowState === 'object' ? s.windowState : { lastWindowDay: 0, renewed: false };
  if (Number(s.day) > s.finalDay) s.day = s.finalDay;
  if (Number(s.attrPoints) > 29) s.attrPoints = 29;
  return s;
}

/* ============================================================
   深度 / 夜袭 / 围墙适配
   ============================================================ */
export function nightEnemy(day) {
  const idx = Math.max(0, Math.min(NIGHT_RAIDS.length - 1, (Number(day) || 1) - 1));
  return NIGHT_RAIDS[idx];
}
export function raidChance(st) {
  if (!st) return 0;
  const day = Number(st.day) || 1;
  if (day >= finalDayOf(st)) return 1;
  if (day === 7) return 1; // D1 终夜 / D2+ 自动续行节界
  if (day < 7) return RAID_CHANCE_D1_SHORT[day - 1];
  if (day <= 14) return RAID_CHANCE_DEEP[8][day - 8];
  if (day <= 21) return RAID_CHANCE_DEEP[15][day - 15];
  return RAID_CHANCE_DEEP[22][day - 22];
}
export function raidFinal(st, raid) { return Boolean(raid && raid.tag === 'final'); }
export function wallMax(st) { return depthOf(st) >= 2 && (Number(st.day) || 1) >= 8 ? WALL_MAX_V10 : 4; }
export function wallCostAt(st) { const i = Math.max(0, Math.min(WALL_COSTS_V10.length - 1, Number(st.wall) || 0)); return WALL_COSTS_V10[i]; }
export function watchHpCost(st) { const b = (E.getOrigin(st) && E.getOrigin(st).bonus) || {}; return b.watchHpCost || 8; }
export function kitCraftExtra(st) { return st && st.modules && st.modules.bench ? {} : { scrap: SOFT.craftNoBench.scrap, wood: SOFT.craftNoBench.wood }; }
export function waterDrinkBonus(st) { const b = (E.getOrigin(st) && E.getOrigin(st).bonus) || {}; return b.waterDrink || 0; }

/* ============================================================
   续行节界（D2+ 第 7/14/21 夜自动续行，不提前结算）
   ============================================================ */
export function onMorning(st, prevDay) {
  const s = st || stt();
  if (!s || s.over) return false;
  const d = Number(prevDay) || 0;
  const fd = finalDayOf(s);
  if (d > 0 && d % 7 === 0 && d < fd) {
    s.windowState = { lastWindowDay: d, renewed: true, nextDay: s.day };
    addRunLog(s, `第 ${d} 夜的长夜兽潮过去，接收季自动续行：本局最终日为第 ${fd} 日（${DEPTHS[depthOf(s)].bossName}）。`, 'sys');
    return true;
  }
  return false;
}

/* ============================================================
   结算（最终结算一次，写档案 + 深度/出身解锁）
   ============================================================ */
function endingCodeFromRank(rank) {
  const r = String(rank || '');
  if (r.startsWith('荒原传奇')) return 'd1:legend';
  if (r.startsWith('铁皮堡垒')) return 'd1:fort';
  if (r.startsWith('命硬的拾荒人')) return 'd1:hard';
  if (r.startsWith('只剩一口气')) return 'd1:breath';
  if (r.startsWith('倒在黎明前')) return 'd1:dead7';
  if (r.startsWith('差一步的人')) return 'd1:dead5';
  if (r.startsWith('半截骨头')) return 'd1:dead3';
  return 'd1:dead1';
}
export function onRunFinished(st, kind, outcome) {
  if (!st || !outcome) return null;
  const a = loadArchive();
  const depth = depthOf(st);
  const runId = st.runId || '';
  const out = { gain: 0, baseGain: 0, entries: [], xp: a.archiveXp, rank: rankOf(a.archiveXp), unlockedDepth: null, unlockedOrigin: null };
  const beforeXp = a.archiveXp;
  const beforeRank = rankOf(beforeXp);
  const addEntry = (id) => {
    if (!id || a.entries[id]) return;
    const pts = entryPoints(id);
    if (!pts) return;
    a.entries[id] = true; a.archiveXp += pts; out.entries.push({ id, name: (allArchiveEntries().find(e => e.id === id) || {}).name || id, pts });
  };
  if (runId && a.lastSettledRunId === runId) {
    /* 同一 runId 只结算一次 */
    outcome.archive = { gain: 0, xp: a.archiveXp, rank: rankOf(a.archiveXp), rankLabel: `R${rankOf(a.archiveXp)}`, entries: [], already: true };
    return out;
  }
  /* 结局 / 出身 / 图纸（首次写入给分） */
  if (kind === 'signal') {
    if (depth === 1) addEntry('ending:' + endingCodeFromRank(outcome.rank));
    else addEntry('ending:deep:d' + depth);
  } else if (depth === 1) {
    addEntry('ending:' + endingCodeFromRank(outcome.rank));
  }
  addEntry('origin:' + st.origin);
  /* 出身记录：以该出身完成任一最终结局（成功或死亡）即永久写入 */
  if (st.origin && st.origin in a.originRecords) a.originRecords[st.origin] = true;
  try {
    const bp = E.loadBlueprints ? E.loadBlueprints() : {};
    for (const id of E.BLUEPRINT_ORDER) if (bp[id]) addEntry('bp:' + id);
  } catch (e) {}
  /* 本局档案值：存活天数 ×5 + 击退夜袭 ×2 + 有效信号加成 15 */
  const baseGain = Math.max(0, Math.floor(st.day)) * 5 + int(st.stats && st.stats.raidsWon) * 2 + (kind === 'signal' ? 15 : 0);
  a.archiveXp += baseGain;
  out.baseGain = baseGain;
  /* 深度解锁 */
  if (kind === 'signal') {
    a.depth.clearedByDepth[depth] = true;
    if (depth < 4 && a.depth.clearedByDepth[depth]) {
      out.unlockedDepth = depth + 1;
      const nxt = DEPTHS[depth].unlocksOrigin;
      if (nxt) out.unlockedOrigin = nxt;
    }
    /* 新出身解锁（由解锁前置深度推导） */
    for (const id of Object.keys(ORIGIN_UNLOCK_DEPTH)) {
      if (a.depth.clearedByDepth[ORIGIN_UNLOCK_DEPTH[id]] && !out.unlockedOrigin) out.unlockedOrigin = id;
    }
  }
  a.lastSettledRunId = runId;
  saveArchive(a);
  out.xp = a.archiveXp;
  out.rank = rankOf(a.archiveXp);
  out.gain = a.archiveXp - beforeXp;
  out.rankAfter = out.rank;
  out.rankBefore = beforeRank;
  /* 深层结局文案覆盖 */
  if (depth > 1 && kind === 'signal') {
    const dep = DEPTHS[depth];
    outcome.kind = 'signal';
    outcome.rank = `深层回执 · ${dep.key} ${dep.name}`;
    outcome.kicker = `DEEP RECEIPT · ${dep.key} · DAY ${String(st.day).padStart(2, '0')}`;
    outcome.title = `${dep.key} 第 ${st.day} 日，信号送达东岸。`;
    outcome.lead = `不是第一次，也不是最后一次。${dep.name}的第 ${dep.finalDay} 夜过去了，你在中继塔下把记录送了出去。东岸按旧条款回执：收到，已记下。`;
    outcome.signal = `DEEP SIGNAL SENT · ${dep.key} · 第 ${st.day} 日`;
  }
  if (depth > 1 && kind !== 'signal' && outcome) {
    const dep = DEPTHS[depth];
    outcome.lead = String(outcome.lead || '').replace('第七夜', dep.key + '第 ' + dep.finalDay + ' 夜');
  }
  /* 附在 outcome 上供结算页展示 */
  outcome.archive = {
    gain: out.gain, baseGain, entries: out.entries, xp: out.xp, rank: `R${out.rank}`,
    rankLabel: `R${out.rank}`, unlockedDepth: out.unlockedDepth, unlockedOrigin: out.unlockedOrigin,
    total: ARCHIVE_TOTAL_POINTS
  };
  return out;
}

/* ============================================================
   点位 / 遭遇 归档钩子
   ============================================================ */
export function markLocationOnArrive(loc) {
  const s = stt();
  if (!s || !loc) return;
  s.flags = s.flags || {};
  s.flags.surveyMarks = s.flags.surveyMarks || {};
  if (s.flags.surveyMarks[loc.id]) return;
  const n = (s.origin === 'surveyor' ? 1 : 0) + ((s.protocols || []).includes('foldedMap') ? 2 : 0);
  if (n < 1) return;
  let pts = [];
  try { pts = E.sitePointsOf ? E.sitePointsOf(loc).filter(p => p.kind === 'resource' && !s.visited[p.id]) : []; } catch (e) {}
  if (!pts.length) return;
  const shuffled = pts.slice().sort(() => Math.random() - 0.5).slice(0, n);
  s.flags.surveyMarks[loc.id] = shuffled.map(p => p.id);
  E.addLog(`抵达「${loc.name}」：标记出 ${shuffled.length} 处资源点（${shuffled.map(p => p.type).join('、')}）。`, 'sys');
}
export function afterPointResolved(ev) {
  const s = stt();
  const res = { chips: [], mark: null };
  if (!s || !ev) return res;
  if (ev.sitePointId) {
    const mark = HIDDEN_MARKS.find(m => m.pointId === ev.sitePointId);
    if (mark && !s.hiddenFlags[mark.key]) {
      s.hiddenFlags[mark.key] = true;
      const cnt = HIDDEN_MARK_IDS.filter(k => s.hiddenFlags[k]).length;
      res.mark = { key: mark.key, name: mark.name, count: cnt };
      E.addLog(`在「${mark.name}」发现了无籍者记号（${cnt}/3）。`, 'good');
      res.chips.push({ text: `无籍者记号 ${cnt}/3`, cls: 'plus' });
    }
  }
  if (ev.locId) {
    const loc = E.locationById(ev.locId);
    if (loc) {
      let pts = [];
      try { pts = E.sitePointsOf ? E.sitePointsOf(loc).filter(p => p.kind !== 'merchant') : []; } catch (e) {}
      if (pts.length && pts.every(p => s.visited[p.id]) && !DEEP_LOC_IDS.has(loc.id)) {
        const gain = noteEntry('loc:' + loc.id);
        if (gain) { E.addLog(`旧城档案归档：「${loc.code} ${loc.name}」首次完整探明（+${gain}）。`, 'good'); res.chips.push({ text: `档案：${loc.name}`, cls: 'plus' }); }
      } else if (pts.length && pts.every(p => s.visited[p.id]) && DEEP_LOC_IDS.has(loc.id)) {
        const gain = noteEntry('loc:' + loc.id);
        if (gain) { E.addLog(`深层档案归档：「${loc.code} ${loc.name}」首次完整探明（+${gain}）。`, 'good'); res.chips.push({ text: `档案：${loc.name}`, cls: 'plus' }); }
      }
    }
  }
  syncBlueprints();
  return res;
}
export function afterRaidSurvived(raid) {
  if (!raid || !raid.id) return 0;
  const s = stt();
  if (s && (s.hp <= 0 || s.over)) return 0;
  return noteEntry('raid:' + raid.id);
}
export function noteCombatVictory(def, cb, s) {
  if (!def) return;
  const gain = noteEntry('monster:' + def.id);
  if (gain) E.addLog(`怪物图鉴归档：${def.name}（+${gain}）。`, 'good');
  syncBlueprints();
  if (cb && cb.context && cb.context.hiddenMap) {
    const hr = ensureHiddenRun(s || stt());
    const m = hr[cb.context.hiddenMap];
    if (m) { m.guardDefeated = true; }
  }
}

/* ============================================================
   隐藏图 H1–H5
   ============================================================ */
function ensureHiddenRun(s) {
  if (!s.hiddenRun || typeof s.hiddenRun !== 'object') s.hiddenRun = { H1: null, H2: null, H3: null, H4: null, H5: null };
  return s.hiddenRun;
}
export function hiddenMapState(s, mid) {
  const hr = ensureHiddenRun(s);
  if (!hr[mid]) hr[mid] = { entered: false, points: [false, false, false], guardDefeated: false, chestOpened: false, exclusiveTaken: false };
  const m = hr[mid];
  if (!Array.isArray(m.points)) m.points = [false, false, false];
  while (m.points.length < 3) m.points.push(false);
  return m;
}
export function hiddenCond(mid, s, arch) {
  const def = HIDDEN_MAPS[mid];
  if (!def) return { ok: false, reasons: [] };
  const a = arch || loadArchive();
  if (mid === 'H5') {
    const marked = HIDDEN_MARK_IDS.filter(k => s && s.hiddenFlags && s.hiddenFlags[k]).length;
    const remembered = Boolean(a.hiddenFound.H5);
    return {
      ok: remembered || marked >= 3,
      remembered, marks: marked,
      text: remembered ? '入口已永久记住（完整清空过一次）；每局仍需支付 1 AP 与天气。'
        : `本局无籍者记号 ${marked}/3（C1 公寓信箱间 · B3 医院挂号处 · D3 居民区活动室）`
    };
  }
  const hasRecord = Boolean(a.originRecords[def.origin]);
  const match = Boolean(s && s.origin === def.origin);
  return {
    ok: hasRecord && match, hasRecord, match,
    text: `当前出身：${originName(s && s.origin)}（${match ? '匹配' : '不匹配'}）· 出身记录：${hasRecord ? '已有' : '未有'}（${originName(def.origin)}）`
  };
}
export function hiddenView(s) {
  const a = loadArchive();
  const hr = ensureHiddenRun(s || {});
  const list = HIDDEN_ORDER.map(mid => {
    const def = HIDDEN_MAPS[mid];
    const cond = hiddenCond(mid, s, a);
    const m = (s && s.hiddenRun && s.hiddenRun[mid]) || { points: [false, false, false], guardDefeated: false, chestOpened: false };
    const pts = Array.isArray(m.points) ? m.points : [false, false, false];
    const doneCount = pts.filter(Boolean).length;
    return {
      id: mid, name: def.name, guardLabel: def.guardLabel, chestLabel: def.chestLabel, desc: def.desc,
      cond, available: cond.ok, pointsDone: doneCount, pointsTotal: 3, points: pts.slice(),
      guardDefeated: Boolean(m.guardDefeated), chestOpened: Boolean(m.chestOpened),
      cleared: Boolean(m.chestOpened && m.guardDefeated && doneCount >= 3),
      permanent: Boolean(a.hiddenFound[mid]), exclusive: def.exclusive, pointsNames: def.points
    };
  });
  const discovered = HIDDEN_ORDER.filter(k => a.hiddenFound[k]).length;
  return { list, discovered, total: 5, title: discovered >= 5 ? '寻秘者' : '' };
}
export function enterHidden(mid) {
  const s = stt();
  const def = HIDDEN_MAPS[mid];
  if (!s || s.over || !def) return { ok: false, reason: '无效的隐藏图' };
  if (s.phase !== 'day' || s.ui.stage.type !== 'camp') return { ok: false, reason: '只能在白昼营地出发' };
  if (s.ap < 1) return { ok: false, reason: '行动点不足' };
  const cond = hiddenCond(mid, s);
  if (!cond.ok) return { ok: false, reason: cond.text };
  const m = hiddenMapState(s, mid);
  if (m.chestOpened && m.guardDefeated && m.points.every(Boolean)) {
    return { ok: false, reason: '本局已完整清空，不再生成奖励' };
  }
  const w = E.getWeather(s.weather);
  const applied = E.applyEffects(E.energyCost({ ap: -1, satiety: -(8 + (w.extraSat || 0)), hydration: -(8 + (w.extraHyd || 0)) }));
  m.entered = true;
  s.ui.stage = { type: 'hidden', mapId: mid, firstFree: true };
  E.addLog(`你进入隐藏地图「${def.name}」。`, 'you');
  if (applied && applied.chips && applied.chips.length) E.addLog('路途消耗：' + applied.chips.map(c => c.text).join('、') + '。', 'sys');
  if (s.hp <= 0) { E.finishGame('dead', `还没摸到「${def.name}」的深处，饥饿和干渴先找到了你`); return { ok: true, dead: true }; }
  E.saveGame();
  return { ok: true };
}
export function hiddenPointCount(s, mid) { const m = hiddenMapState(s, mid); return m.points.filter(Boolean).length; }
export function chooseHiddenPoint(mid, idx) {
  const s = stt();
  const def = HIDDEN_MAPS[mid];
  if (!s || s.over || !def) return { ok: false, reason: '无效' };
  const stage = s.ui.stage;
  if (!stage || stage.type !== 'hidden' || stage.mapId !== mid) return { ok: false, reason: '不在隐藏图中' };
  const m = hiddenMapState(s, mid);
  if (idx < 0 || idx > 2 || m.points[idx]) return { ok: false, reason: '此点已探明' };
  if (!stage.firstFree) {
    if (s.ap < 1) return { ok: false, reason: '行动点不足，本次探索到此结束' };
    E.applyEffects(E.energyCost({ ap: -1 }));
    if (s.hp <= 0) { E.finishGame('dead', '继续深入隐藏通道时耗尽了最后力气'); return { ok: true, dead: true }; }
  }
  m.points[idx] = true;
  const done = m.points.filter(Boolean).length;
  const text = done >= 3
    ? `你走完了「${def.name}」的最后一处。通道尽头传来沉重的呼吸声——守卫（${def.guardLabel}）挡在宝箱前。`
    : `你在「${def.name}」的「${def.points[idx]}」留下记号。还剩 ${3 - done} 处才能找到守卫守着的东西。`;
  E.showResult({
    kind: 'info', stamp: '隐', eyebrow: `隐藏地图 · ${def.name} · ${done}/3`,
    title: `「${def.points[idx]}」已探明`, text, chips: []
  }, { next: 'hiddenBack', primaryLabel: '返回隐藏探索', loc: 'field' });
  if (s.ui.stage) { s.ui.stage.hiddenMap = mid; s.ui.stage.next = 'hiddenBack'; }
  E.addLog(`隐藏探索：${def.name} · ${def.points[idx]}（${done}/3）。`, 'sys');
  E.saveGame();
  return { ok: true, done };
}
export function backToHidden() {
  const s = stt();
  if (!s || s.over) return false;
  const stage = s.ui.stage;
  const mid = stage && stage.hiddenMap;
  if (!HIDDEN_MAPS[mid]) { s.ui.stage = { type: 'camp' }; return false; }
  s.ui.stage = { type: 'hidden', mapId: mid, firstFree: false };
  E.saveGame();
  return true;
}
/** 隐藏图中途返回营地（已探明点 / 守卫 / 宝箱进度保留在本局） */
export function leaveHidden() {
  const s = stt();
  if (!s || s.over) return false;
  if (s.ui.stage && s.ui.stage.type === 'hidden') {
    s.ui.stage = { type: 'camp' };
    E.saveGame();
    return true;
  }
  return false;
}
export function hiddenGuard(mid) {
  const s = stt();
  const def = HIDDEN_MAPS[mid];
  if (!s || s.over || !def) return { ok: false, reason: '无效' };
  if (s.combat) return { ok: false, reason: '正在战斗中' };
  const m = hiddenMapState(s, mid);
  if (!m.points.every(Boolean)) return { ok: false, reason: '先探明 3 个隐藏点' };
  if (m.guardDefeated) return { ok: false, reason: '守卫已击败' };
  const enemy = E.ENEMIES[def.guard];
  if (!enemy) return { ok: false, reason: '守卫数据缺失' };
  const ok = E.startHiddenCombat(mid, def.guard, enemy.level);
  return ok ? { ok: true } : { ok: false, reason: '无法开始战斗' };
}
function finishHiddenIfClear(s, mid, m) {
  if (!(m.chestOpened && m.guardDefeated && m.points.every(Boolean))) return false;
  const a = loadArchive();
  if (!a.hiddenFound[mid]) {
    a.hiddenFound[mid] = true;
    saveArchive(a);
    const n = HIDDEN_ORDER.filter(k => a.hiddenFound[k]).length;
    E.addLog(`隐藏地图「${HIDDEN_MAPS[mid].name}」首次完整清空！隐藏发现 ${n}/5${n >= 5 ? ' · 获得称号「寻秘者」' : ''}。`, 'good');
  }
  return true;
}
export function claimHiddenChest(mid) {
  const s = stt();
  const def = HIDDEN_MAPS[mid];
  if (!s || s.over || !def) return { ok: false, reason: '无效' };
  const m = hiddenMapState(s, mid);
  if (!m.guardDefeated) return { ok: false, reason: '先击败守卫' };
  if (m.chestOpened) return { ok: false, reason: '宝箱已打开' };
  E.applyEffects(def.chest);
  m.chestOpened = true;
  finishHiddenIfClear(s, mid, m);
  E.addLog(`打开「${def.name}」的宝箱：${def.chestLabel}。`, 'good');
  E.saveGame();
  return { ok: true, cleared: m.chestOpened && m.guardDefeated && m.points.every(Boolean) };
}
export function hiddenExclusiveAvailable(mid, s) {
  const def = HIDDEN_MAPS[mid];
  if (!def || !def.exclusive) return false;
  const st = s || stt();
  const a = loadArchive();
  return Boolean(st && st.origin === def.exclusive.origin && a.originRecords[def.exclusive.origin]);
}
export function claimHiddenExclusive(mid) {
  const s = stt();
  const def = HIDDEN_MAPS[mid];
  if (!s || !def || !def.exclusive) return { ok: false, reason: '没有专属选项' };
  const m = hiddenMapState(s, mid);
  if (!m.chestOpened) return { ok: false, reason: '先击败守卫并打开宝箱' };
  if (!hiddenExclusiveAvailable(mid, s)) return { ok: false, reason: '需要本局为对应出身且账号已有该出身记录' };
  if (m.exclusiveTaken) return { ok: false, reason: '本局已领取' };
  E.applyEffects(def.exclusive.fx);
  m.exclusiveTaken = true;
  E.addLog(`隐藏专属选项：${def.exclusive.label}（${def.exclusive.desc}）。`, 'good');
  E.saveGame();
  return { ok: true };
}

/* ============================================================
   档案视图（UI 用）
   ============================================================ */
export function archiveView() {
  const a = loadArchive();
  const all = allArchiveEntries().map(e => ({ ...e, done: Boolean(a.entries[e.id]) }));
  const libs = ARCHIVE_LIBS.map(lib => {
    const items = all.filter(e => e.lib === lib.key);
    return { ...lib, items, done: items.filter(i => i.done).length, total: items.length, pts: items.reduce((n, i) => n + (i.done ? i.pts : 0), 0) };
  });
  const ri = rankInfo(a.archiveXp);
  return {
    xp: a.archiveXp, totalPoints: ARCHIVE_TOTAL_POINTS, rank: ri,
    ranks: R_META.map(m => ({ ...m, reached: ri.rank >= m.rank, need: R_THRESHOLDS[m.rank - 1] })),
    libs, totalDone: all.filter(e => e.done).length, total: all.length,
    originRecords: a.originRecords, clearedByDepth: a.depth.clearedByDepth,
    protocols: PROTOCOL_ORDER.map(id => ({ ...PROTOCOLS[id], unlocked: protocolUnlocked(PROTOCOLS[id], a), unlockText: protocolUnlockText(PROTOCOLS[id]) })),
    slots: protocolSlots(a), hiddenFound: a.hiddenFound, hiddenDiscovered: HIDDEN_ORDER.filter(k => a.hiddenFound[k]).length
  };
}
export function originUnlockText(originId) {
  if (INITIAL_ORIGINS.includes(originId)) return '初始出身';
  const d = ORIGIN_UNLOCK_DEPTH[originId];
  return d ? `完成 ${DEPTHS[d].key} ${DEPTHS[d].name}最终日后解锁` : '未解锁';
}

export {
  DEPTHS, DEPTH_ORDER, PROTOCOLS, PROTOCOL_ORDER, ORIGINS_EXTRA, ORIGIN_ORDER_V10, INITIAL_ORIGINS, ORIGIN_UNLOCK_DEPTH,
  DEEP_LOCATIONS, DEEP_POINTS, DEEP_ENEMIES, HIDDEN_MAPS, HIDDEN_ORDER, HIDDEN_MARKS, HIDDEN_MARK_IDS, NIGHT_RAIDS, SOFT,
  R_THRESHOLDS, R_META, ARCHIVE_LIBS, ARCHIVE_TOTAL_POINTS, RAID_CHANCE_D1_SHORT, RAID_CHANCE_DEEP, WALL_COSTS_V10, WALL_MAX_V10
};
