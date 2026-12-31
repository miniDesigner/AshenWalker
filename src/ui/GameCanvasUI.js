/**
 * 灰烬行者 · ASHEN WALKER — Canvas 完整玩法 UI
 * 对标 ashwalker.html 的 HUD / 阶段舞台 / 事件选项 / 夜袭 / 地图 / 日志 / 快捷补给 / 结局，
 * 全部文字走 TextLayout 自动换行，支持内容区滚动与触摸/鼠标命中。
 * 坐标系：430 × (innerH/k) 虚拟像素，与 Ardot Phase 0 契约同源。
 */
import {
  MAX_DAY, AP_DAY, AP_NIGHT, WALL_MAX, WALL_COSTS, ORIGIN_ORDER, ORIGINS,
  LOCATIONS, BUILDINGS, FX_LABEL,
  getClock, getWeather, getOrigin, builtCount, defenseOf, locationById,
  getTip, raidPreview, calcFight, calcScareChance, calcHideDamage, missingText,
  locSeenCount, sitePointsOf, locSiteSeenCount, locSiteTotal, locSiteComplete,
  totalSiteCount, totalSiteSeenCount, siteResultOptions,
  /* V2.2 PATCH BEGIN · 行囊 / 合成 / 战斗 / 黑市 */
  avail, equippedWeaponId, weaponById, selectionTotal, departureInfo, craftList,
  recipeText, recipeRows, blueprintCount, combatView, encounterChance, retreatChance,
  hasMerchantPoint, locCanEnter, WEAPONS,
  /* V2.2 PATCH END */
  /* V2.5 PATCH BEGIN · 属性 / 护甲 / 固定伤害战斗面板 */
  playerStats, attrView, armorChoices, armorCraftList, armorRecipeText, armorLine,
  equippedArmorId, ARMORS, ATTR_KEYS, ATTR_LABELS, ATTR_POINTS_TOTAL, ATTR_DEFAULTS, pct,
  /* V2.5 PATCH END */
  merchantView, syncMerchantDay,
  V10
} from '../game/engine.js';
import { fontString, layoutText, drawTextLayout } from './TextLayout.js';
import { effectiveMaxAp, isWatchAllowed, energyAdStatus, IAA_TEXT } from '../game/engine-iaa.js';
import { avoidCapsuleRect } from '../system/CapsuleSafe.js';

export const VW = 430;
const FONT = '"Microsoft YaHei UI", "PingFang SC", "Noto Sans SC", sans-serif';
const MONO = '"Cascadia Mono", "Consolas", "Microsoft YaHei UI", monospace';

const DAY_TITLES = [
  '天亮着，别浪费。', '再挣一天。', '趁天色还早。', '脚印在变多。',
  '还剩三天。', '最后两个白天。', '最后一夜之前。'
];
const DAY_NARRATIVES = [
  'ROVER-7 的蜂鸣把你叫醒。风从破窗里灌进来，带着铁锈和烧焦塑料的味道。你在灰峡营地醒来——水、盐、子弹，今天也得一样一样挣。',
  '第二个早晨。昨晚的动静还留在耳朵里，但太阳照常升起来了。检查一遍装备，趁天色还早出去转转。',
  '第 3 日。远处的中继塔在热浪里微微发抖。你开始习惯这种醒来就清点物资的日子。',
  '第 4 日。营地外的灰里多了几行陌生的脚印，在围墙根下停了一会儿，又折回去了。它们还会回来。',
  '第 5 日。还剩三天。你把日历刻在铁皮上，ROVER-7 的电池图标比昨天又短了一截。',
  '第 6 日。风里有雨的味道，但云始终没落下来。最后两个白天——该加固的加固，该囤的囤。',
  '第 7 日。最后一天。中继塔的指示灯在你醒来时闪了一下，像在催你。今晚无论来什么，守到天亮就行。'
];
const NIGHT_TITLES = [
  '夜色落下来了。', '火堆是唯一的灯。', '墙外有东西在走。', '又熬过一个白昼。',
  '把营地收得更紧一点。', '倒数第二夜。', '最后一夜。'
];
const NIGHT_NARRATIVES = [
  '风在围墙外打转。你有 2 点行动点，把营地收拾得更像一座堡垒；也可以在火边坐一会儿。准备好就入睡——它们通常会在后半夜来。',
  '火堆烧得不高，只够照亮围墙以内。白天带回来的东西摊在地上，够修一段墙，或者搭个台子。今晚别睡得太沉。',
  '远处传来一声不属于风的响动，然后又安静了。围墙能挡住的东西比你想象的多；前提是它足够高。',
  '你的手已经比第一天稳了。趁夜色把该钉的钉子钉好——明天出去，未必还能像今天这样全须全尾地回来。',
  '铁皮上的刻痕已经数到了五。还有三个夜晚。你可以赌它不来，也可以把每一晚都当作最后一晚。',
  '倒数第二夜。中继塔的指示灯在很远的地方亮着。把能做的准备都做完，然后决定：睡，还是守。',
  '最后一夜。没有明天可以再补救了。检查围墙、子弹和急救包；然后躺下，或者抱着枪守到天亮。中继塔在等你。'
];

const THEME = {
  day: {
    bg: '#0b100c', panel: '#0e1611', panel2: '#121c15', line: 'rgba(188,214,166,0.16)',
    text: '#e7f0db', muted: '#9eaf98', dim: '#6f8371', amber: '#ffbf66', green: '#a8e07f',
    red: '#ff7c66', cyan: '#9ed9e8', skyA: '#0c1c19', skyB: '#3a4531', skyC: '#8d643b'
  },
  night: {
    bg: '#070d12', panel: '#0a141c', panel2: '#0e1b25', line: 'rgba(158,217,232,0.16)',
    text: '#dfeaf0', muted: '#90a4b3', dim: '#5b7385', amber: '#ffbf66', green: '#a8e07f',
    red: '#ff7c66', cyan: '#9ed9e8', skyA: '#02060d', skyB: '#081725', skyC: '#1f3241'
  }
};

function costText(cost) {
  return Object.keys(cost || {}).map(k => `${FX_LABEL[k]} ${cost[k]}`).join(' / ');
}

/* ============================================================
   V2.10 深度 / 层 / 日程辅助
   ============================================================ */
function _depthOf(s) { return V10.depthOf(s); }
function _finalDay(s) { return V10.finalDayOf(s); }
function _isFinalDay(s) { return V10.isFinalDay(s); }
const LAYER_GROUPS = [
  { id: 'surface', name: '地表旧城', sub: 'Lv1–Lv5 · 14 地点 · 108 常规点', test: l => !/^[EFG]/.test(l.code || '') },
  { id: 'well', name: '深井层', sub: 'Lv6–Lv7 · 3 地点 · 35 常规点 · 建议成长 第 8 日晨', test: l => /^E/.test(l.code || '') },
  { id: 'corridor', name: '回廊层', sub: 'Lv8–Lv9 · 3 地点 · 40 常规点 · 建议成长 第 15 日晨', test: l => /^F/.test(l.code || '') },
  { id: 'longnight', name: '长夜层', sub: 'Lv9–Lv10 · 3 地点 · 44 常规点 · 建议成长 第 22 日晨', test: l => /^G/.test(l.code || '') }
];
function layerOfLoc(loc) {
  return LAYER_GROUPS.find(g => g.test(loc || {})) || LAYER_GROUPS[0];
}
function isHighThreat(loc) { return layerOfLoc(loc).id !== 'surface'; }
function dayTitleOf(s) {
  const d = s.day;
  if (d <= 7) return DAY_TITLES[d - 1];
  if (_isFinalDay(s)) return '最后一个白昼。';
  const left = _finalDay(s) - d;
  if (left <= 1) return '只剩一个白昼。';
  return `第 ${d} 日，还活着。`;
}
function dayNarrativeOf(s) {
  const d = s.day;
  const dep = V10.DEPTHS[_depthOf(s)];
  if (d <= 7) {
    const base = DAY_NARRATIVES[d - 1];
    return _depthOf(s) > 1 ? base.replace('还剩三天', `最终日还有 ${Math.max(0, dep.finalDay - d)} 天`).replace('最后两个白天', '距离最终日还早') : base;
  }
  if (_isFinalDay(s)) return `${dep.key} ${dep.name}的第 ${dep.finalDay} 日。今晚${dep.bossName}必至，中继塔的指示灯已经亮起。把能做的准备都做完，守到天亮，把记录送出去。`;
  return `第 ${d} 日。${dep.key} ${dep.name}的最终夜在第 ${dep.finalDay} 日，还有 ${dep.finalDay - d} 天。继续往高处走也好，先把营地和补给稳住也好——${dep.bossName}不会提前来，也不会缺席。`;
}
function nightTitleOf(s) {
  const d = s.day;
  if (d <= 7) {
    if (_depthOf(s) > 1 && d === 7) return '第一次续行节界。';
    if (_depthOf(s) > 1 && _isFinalDay(s)) return '最终夜。';
    return NIGHT_TITLES[d - 1];
  }
  if (_isFinalDay(s)) return '最终夜。';
  return `第 ${d} 夜。`;
}
function nightNarrativeOf(s) {
  const d = s.day;
  const dep = V10.DEPTHS[_depthOf(s)];
  if (d <= 7) return NIGHT_NARRATIVES[d - 1];
  if (_isFinalDay(s)) return `最后一夜。${dep.bossName}必至，守夜已经挡不住它。检查围墙、12 段工事、子弹与急救包，然后正面守住营地。`;
  if (d % 7 === 0) return `第 ${d} 夜。七夜一季的节界，${dep.bossName}会准时来撞门；撑过这一夜，接收季自动续行。`;
  return `第 ${d} 夜。离${dep.name}的最终夜还有 ${dep.finalDay - d} 天。夜色里总有什么在围墙外走动，先把今晚熬过去。`;
}
function hiddenMarksOf(s) {
  const hf = s.hiddenFlags || {};
  return ['C1_mailbox', 'B3_register', 'D3_activity'].filter(k => hf[k]).length;
}

function roundedPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function fillRound(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = color;
  roundedPath(ctx, x, y, w, h, r);
  ctx.fill();
}

function strokeRound(ctx, x, y, w, h, r, color, lw = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  roundedPath(ctx, x, y, w, h, r);
  ctx.stroke();
}

function text(ctx, str, x, y, maxW, size, color, opts = {}) {
  const layout = layoutText(ctx, str, {
    x, y, maxWidth: maxW, fontSize: size, font: fontString(size, opts.mono ? MONO : FONT, opts.weight || 'normal'),
    lineHeight: opts.lineHeight || size * (opts.tight ? 1.32 : 1.48),
    align: opts.align || 'left', verticalAlign: opts.verticalAlign || 'top',
    maxLines: opts.maxLines || 0
  });
  ctx.fillStyle = color;
  return drawTextLayout(ctx, layout);
}

/** V2.2 通用小按钮：绘制 + 命中登记（强调用 / 次要用 / 禁用） */
function _miniBtn(ctx, buttons, T, x, y, w, h, opts = {}) {
  const { title = '', hint = '', enabled = true, primary = false, act = '', payload = null, scroll = 0, layer = 'modal' } = opts;
  if (enabled) buttons.push({ act, ...(payload || {}), x, y: y - scroll, w, h, disabled: false, layer });
  fillRound(ctx, x, y, w, h, 5, !enabled ? 'rgba(255,255,255,0.03)' : primary ? 'rgba(255,191,102,0.18)' : 'rgba(255,255,255,0.07)');
  strokeRound(ctx, x, y, w, h, 5, !enabled ? T.line : primary ? T.amber : 'rgba(255,191,102,0.35)', primary && enabled ? 1.5 : 1);
  const th = measureHeight(ctx, title, w - 10, 12, { weight: 'bold', tight: true, lineHeight: 15 });
  const hh = hint ? measureHeight(ctx, hint, w - 10, 9, { tight: true, lineHeight: 12 }) : 0;
  const ty = y + Math.max(4, (h - th - hh) / 2);
  text(ctx, title, x + 5, ty, w - 10, 12, enabled ? (primary ? T.amber : T.text) : T.dim, { align: 'center', weight: 'bold', tight: true, lineHeight: 15 });
  if (hint) text(ctx, hint, x + 5, ty + th + 1, w - 10, 9, enabled ? T.muted : T.dim, { align: 'center', tight: true, lineHeight: 12 });
}

function measureHeight(ctx, str, maxW, size, opts = {}) {
  const layout = layoutText(ctx, str, {
    x: 0, y: 0, maxWidth: maxW, fontSize: size,
    font: fontString(size, opts.mono ? MONO : FONT, opts.weight || 'normal'),
    lineHeight: opts.lineHeight || size * (opts.tight ? 1.32 : 1.48)
  });
  return layout.lines.length * layout.lineHeight;
}

/* ============================================================
   阶段模型：100% 对标 HTML renderDayCamp / renderNightCamp / renderStage
   ============================================================ */
function craftMenuButton(s) {
  const bench = Boolean(s.modules && s.modules.bench);
  const ct = (s && s.craft) || { weaponParts: 0, pipe: 0, wood: 0, oldCloth: 0 };
  const soft = bench ? '' : '无工作台可简易合成（配方外废铁 +3、木头 +1）· ';
  return {
    act: 'craftMenu', ico: '工', title: '合成 · 武器 / 护甲',
    hint: `${soft}不耗行动点 · 图纸 ${blueprintCount()}/5 · 零件 ${ct.weaponParts} · 铁管 ${ct.pipe} · 木头 ${ct.wood} · 旧布 ${ct.oldCloth || 0} · 废铁 ${s.scrap}`
  };
}

function moduleAction(st, kind, num, ico, name) {
  const b = BUILDINGS[kind];
  if (st.modules[kind]) {
    return { act: kind, num, ico, title: `${name} · 已建成`, hint: `已建成 · ${b.desc}`, disabled: true };
  }
  let disabled = false, hint = '';
  if (b.requires && !st.modules[b.requires]) {
    disabled = true; hint = `需要先建造${BUILDINGS[b.requires].name} · ${costText(b.cost)}`;
  } else if (st.ap < 1) {
    disabled = true; hint = '行动点不足';
  } else {
    const miss = missingText(b.cost);
    if (miss) { disabled = true; hint = miss; }
    else hint = `1 行动点 · ${costText(b.cost)} · ${b.desc}`;
  }
  return { act: kind, num, ico, title: '建造' + name, hint, disabled };
}

export function buildStageModel(state, uiState = {}) {
  const s = state;
  const c = getClock(s);
  const stage = s.ui.stage;

  if (stage.type === 'camp' && s.phase === 'day') {
    const w = getWeather(s.weather);
    const satCost = 8 + (w.extraSat || 0);
    const hydCost = 8 + (w.extraHyd || 0);
    const wear = (s.satiety <= 0 ? 6 : 0) + (s.hydration <= 0 ? 6 : 0);
    const noAp = s.ap < 1;
    const buttons = [
      {
        act: 'explore', num: 1, ico: '野', title: '外出探索', primary: true, disabled: noAp,
        hint: noAp ? '行动点不足 · 先结束白昼'
          : `打开街区地图 · 1 行动点 · 饱食 -${satCost} · 水分 -${hydCost}${wear ? ` · 饥渴透支 生命 -${wear}` : ''}`
      },
      { act: 'endDay', num: 2, ico: '暮', title: '结束白昼', hint: '回营地准备过夜 · 未用行动点会作废' },
      { act: 'search', num: 3, ico: '拾', title: '就近搜寻', hint: noAp ? '行动点不足' : '1 行动点 · 饱食 -5 · 水分 -5 · 随机资源', disabled: noAp },
      { act: 'water', num: 4, ico: '汲', title: '收集净水', hint: noAp ? '行动点不足' : (s.water >= 9 ? '净水瓶已装满（9/9）' : '1 行动点 · 水分 -4 · 净水瓶 +1'), disabled: noAp || s.water >= 9 },
      { act: 'rest', num: 5, ico: '憩', title: '原地休整', hint: noAp ? '行动点不足' : (s.hp >= s.maxHp ? '生命已满，不需要休整' : `1 行动点 · 生命 +${10 + (getOrigin(s).bonus.dayRest || 0)} · 饱食 -3 · 水分 -3`), disabled: noAp || s.hp >= s.maxHp },
      { act: 'prep', num: 6, ico: '备', title: '保养武器', hint: noAp ? '行动点不足' : (s.prepBonus >= 4 ? '已保养 · 下次迎击 +4 生效中' : '1 行动点 · 下次迎击战力 +4'), disabled: noAp || s.prepBonus >= 4 },
      /* V2.5 PATCH BEGIN · 庇护所属性点分配入口 */
      {
        act: 'attrMenu', num: 7, ico: '属', title: '属性 · 分配属性点',
        hint: s.attrPoints > 0
          ? `剩余 ${s.attrPoints} 点可分配 · 体质 / 力量 / 敏捷 / 感知（仅白昼营地）`
          : '暂无属性点 · 第 2–7 日每晨 +1 点，回到营地即可分配'
      },
      /* V2.5 PATCH END */
      craftMenuButton(s),
      (() => {
        const av = V10.archiveView();
        return {
          act: 'archive', ico: '档', title: '档案室 · 记录 / 协议',
          hint: `${av.rank.label} ${av.rank.title} · 已归档 ${av.totalDone}/${av.total} 条 · 档案值 ${av.xp}/${av.totalPoints} · 整备位 ${av.slots}`
        };
      })()
    ];
    const iaa = uiState.iaa;
    const es = energyAdStatus(s, iaa);
    const loading = Boolean(uiState.adLoading);
    buttons.push({
      act: 'adEnergy', num: '▶', ico: '援', ad: true,
      title: loading ? '正在接入补给链路…' : '▶ 观看广告 · 应急配给 +1 行动点',
      hint: loading ? '广告加载中，请稍候' : (es.text || '暂无可用广告'),
      disabled: loading || !es.available
    });
    return {
      eyebrow: `白昼 · D${_depthOf(s)} ${V10.DEPTHS[_depthOf(s)].key} ${V10.DEPTHS[_depthOf(s)].name} · 第 ${s.day}/${_finalDay(s)} 日 · ${c.clock}`,
      title: dayTitleOf(s), stamp: '昼',
      narrative: dayNarrativeOf(s), chips: [], buttons,
      sections: [
        { at: 2, label: '营地周边 · 消耗行动点' },
        { at: 6, label: '庇护所 · 属性点与合成（不消耗行动点）' },
        { at: 8, label: '档案与记录（跨局永久）' },
        { at: 9, label: '广告补给 · 自愿观看 · 不消耗正常行动点' }
      ]
    };
  }

  if (stage.type === 'camp' && (s.phase === 'night' || s.phase === 'dusk')) {
    const noAp = s.ap < 1;
    const built = builtCount(s);
    const wallMax = V10.wallMax(s);
    const wallCost = V10.wallCostAt(s);
    let wallDisabled = false, wallHint = '';
    if (s.wall >= wallMax) { wallDisabled = true; wallHint = `围墙已升至当前上限（${wallMax}/${wallMax}）${wallMax < 8 ? ' · 深层第 8 日起可扩至 8 段' : ''}`; }
    else {
      const cost = wallCost;
      if (noAp) { wallDisabled = true; wallHint = '行动点不足'; }
      else if (s.scrap < cost) { wallDisabled = true; wallHint = `废料不足（需要 ${cost}，现有 ${s.scrap}）`; }
      else wallHint = `1 行动点 · 废料 -${cost} · 营地防御 +8（${defenseOf(s)} → ${defenseOf(s) + 8}）· ${s.wall + 1}/${wallMax} 段`;
    }
    let fireDis = false, fireHint = '';
    if (noAp) { fireDis = true; fireHint = '行动点不足'; }
    else if (s.hp >= s.maxHp) { fireDis = true; fireHint = '生命已满，不需要烤火恢复'; }
    else fireHint = '1 行动点 · 生命 +8 · 饱食 -2 · 水分 -3';
    /* V2.10：无工作台可简易合成（原配方外废铁 +3、木头 +1） */
    const bench = Boolean(s.modules.bench);
    const kitScrap = bench ? 1 : 4;
    const kitWood = bench ? 0 : 1;
    let craftDis = false, craftHint = '';
    if (s.med >= 5) { craftDis = true; craftHint = '急救包已到携带上限（5）'; }
    else if (noAp) { craftDis = true; craftHint = '行动点不足'; }
    else if (s.parts < 2 || s.scrap < kitScrap || ((s.craft && s.craft.wood) || 0) < kitWood) {
      craftDis = true;
      craftHint = missingText({ parts: 2, scrap: kitScrap });
    } else craftHint = `1 行动点 · 元件 -2 · 废铁 -${kitScrap}${kitWood ? ` · 木头 -${kitWood}` : ''} · 急救包 +1${bench ? '' : ' · 无工作台简易合成（+3 废铁 +1 木头）'}`;
    const watchHp = V10.watchHpCost(s);
    const dep = V10.DEPTHS[_depthOf(s)];
    return {
      eyebrow: `黑夜 · D${_depthOf(s)} ${dep.key} ${dep.name} · 第 ${s.day}/${_finalDay(s)} 夜 · ${c.clock}`, title: nightTitleOf(s), stamp: '夜',
      narrative: nightNarrativeOf(s), chips: [],
      buttons: [
        { act: 'wall', num: 1, ico: '垣', title: s.wall >= wallMax ? '围墙已到当前上限' : `修筑围墙 ${s.wall}/${wallMax}`, hint: wallHint, disabled: wallDisabled },
        moduleAction(s, 'bench', 2, '台', '工作台'),
        moduleAction(s, 'collector', 3, '水', '集水器'),
        moduleAction(s, 'tower', 4, '塔', '瞭望塔'),
        { act: 'fire', num: 5, ico: '火', title: '烤火休整', hint: fireHint, disabled: fireDis },
        { act: 'craft', num: 6, ico: '制', title: '制作急救包', hint: craftHint, disabled: craftDis },
        craftMenuButton(s),
        { act: 'sleep', num: 7, ico: '眠', title: '入睡 · 结束夜晚', primary: true, hint: s.ap > 0 ? '剩余行动点将作废 · 可能遭遇夜袭' : '可能遭遇夜袭 · 守住了就有战利品' },
        { act: 'watch', num: 8, ico: '晓', title: isWatchAllowed(s) ? '守夜到天亮' : `${dep.key} 最终夜 · 无法守夜`,
          hint: isWatchAllowed(s)
            ? (noAp ? '行动点不足 · 今夜只能入睡' : `避开夜袭 · 生命 -${watchHp} · 饱食 -12 · 水分 -12 · 没有战利品`)
            : `${dep.bossName}必至（战力 ${dep.bossPower}）· 必须正面守住营地`,
          disabled: noAp || !isWatchAllowed(s) }
      ],
      sections: [
        { at: 0, label: `营地整备 · 消耗行动点 · 防御 ${defenseOf(s)} / 模块 ${built} of 3` },
        { at: 6, label: '合成 · 武器 / 护甲（不消耗行动点 · 无工作台可简易合成）' },
        { at: 7, label: '如何过夜' }
      ]
    };
  }

  if (stage.type === 'dusk') {
    const last = _isFinalDay(s);
    const dep = V10.DEPTHS[_depthOf(s)];
    return {
      eyebrow: `第 ${s.day}/${_finalDay(s)} 日 · 暮色 · 18:40`, title: last ? '最后一夜，回营地去。' : '天黑了，回营地。', stamp: '暮',
      narrative: last
        ? `太阳沉进灰峡的肋骨之间，天色暗得比前几天都快。${dep.bossName}会在今夜到来，撑过这一夜，中继塔就会替你说话。`
        : `太阳沉进灰峡的肋骨之间。远处传来一声不属于风的响动。你加快脚步，把白天的最后一点光关在身后。${dep.name}的最终夜是第 ${dep.finalDay} 日。`,
      chips: [],
      buttons: [{ act: 'enterNight', num: 1, ico: '→', title: '进入营地 · 夜晚整备', hint: '进入夜晚 · 2 点行动点', primary: true, wide: true }]
    };
  }

  /* SITE PATCH BEGIN · 目的地探索点列表（stage.type = 'site'） */
  if (stage.type === 'site') {
    const loc = locationById(stage.locId) || LOCATIONS[0];
    const points = sitePointsOf(loc);
    const seen = locSiteSeenCount(loc);
    const total = points.length;
    const firstFree = Boolean(stage.firstFree);
    const noAp = s.ap < 1;
    const buttons = points.map((p, i) => {
      const done = Boolean(s.visited[p.id]) && !p.repeatable;
      const reopened = Boolean(s.visited[p.id]) && Boolean(p.repeatable);
      const status = done ? '已探明 · 不可再次进入'
        : reopened ? '黑市仍开放 · 可重复进入 · 不触发遭遇'
        : firstFree ? '首站已含在路程中 · 不额外消耗行动点'
        : noAp ? '行动点不足'
        : '进入此处 −1 行动点';
      return {
        act: 'sitePoint', pointId: p.id, locId: loc.id,
        num: (i + 1) % 10, ico: p.icon,
        title: p.name,
        hint: `${p.typeLabel} · ${status}`,
        disabled: done || (!firstFree && noAp), choice: true
      };
    });
    buttons.push({
      act: 'siteLeave', num: 0, ico: '归',
      title: '带当前收获返回营地',
      hint: `不消耗行动点 · 剩余 ${s.ap} 点行动点保留在营地`, wide: true
    });
    return {
      eyebrow: `白昼 · 第 ${s.day}/${_finalDay(s)} 日 · 深入探索 · ${c.clock}`,
      title: `${loc.name} · SITE ${loc.code}`, stamp: '昼',
      narrative: loc.desc,
      banner: firstFree
        ? '首站已包含在本次路程中 · 选择第一个探索点不额外消耗行动点'
        : `继续探索 · 每进入一处未探明点消耗 1 行动点 · 剩余 ${s.ap} 点`,
      chips: [
        { text: `危险 ${loc.danger}/10`, cls: loc.danger >= 6 ? 'minus' : loc.danger >= 4 ? 'warn' : 'neutral' },
        { text: `探索点 ${seen}/${total}`, cls: 'neutral' },
        { text: `剩余行动点 ${s.ap}`, cls: noAp ? 'minus' : 'plus' },
        ...(isHighThreat(loc) ? [{ text: layerOfLoc(loc).name, cls: 'warn' }] : [])
      ],
      buttons,
      sections: [
        { at: 0, label: `${loc.name}内部探索点 · 已探明点保留在列表中${isHighThreat(loc) ? ' · 高威胁区域' : ''}` },
        { at: points.length, label: '提前收手' }
      ]
    };
  }
  /* SITE PATCH END */

  /* V2.10 隐藏地图探索（stage.type = 'hidden'） */
  if (stage.type === 'hidden') {
    const hid = V10.hiddenView(s);
    const item = hid.list.find(x => x.id === stage.mapId) || hid.list[0];
    const m = (s.hiddenRun && s.hiddenRun[stage.mapId]) || { points: [false, false, false], guardDefeated: false, chestOpened: false, exclusiveTaken: false };
    const pts = Array.isArray(m.points) ? m.points : [false, false, false];
    const doneCount = pts.filter(Boolean).length;
    const noAp = s.ap < 1;
    const buttons = [];
    item.pointsNames.forEach((name, i) => {
      const done = Boolean(pts[i]);
      const firstUndone = pts.indexOf(false);
      const freeNow = Boolean(stage.firstFree) && firstUndone === i;
      buttons.push({
        act: 'hiddenPoint', index: i, mapId: stage.mapId,
        num: i + 1, ico: '隐', title: name,
        hint: done ? '已探明' : freeNow ? '首点已含在进入费用中 · 不额外消耗行动点'
          : noAp ? '行动点不足 · 可回营次日再来（本局进度保留）' : '进入此处 −1 行动点',
        disabled: done || (!freeNow && noAp), choice: true
      });
    });
    if (doneCount >= 3 && !m.guardDefeated) {
      buttons.push({ act: 'hiddenGuard', mapId: stage.mapId, ico: '卫', title: `挑战守卫 · ${item.guardLabel}`, hint: '守卫挡在宝箱前 · 战斗不消耗行动点', primary: true, disabled: Boolean(s.combat) });
    }
    if (m.guardDefeated && !m.chestOpened) {
      buttons.push({ act: 'hiddenChest', mapId: stage.mapId, ico: '箱', title: `打开宝箱 · ${item.chestLabel}`, hint: '局内资源 · 每局一次', primary: true });
    }
    if (m.chestOpened && item.exclusive && V10.hiddenExclusiveAvailable(stage.mapId, s) && !m.exclusiveTaken) {
      buttons.push({ act: 'hiddenExclusive', mapId: stage.mapId, ico: '专', title: `专属选项 · ${item.exclusive.label}`, hint: item.exclusive.desc, primary: true });
    }
    buttons.push({ act: 'hiddenLeave', ico: '归', title: '返回营地', hint: '已探明的隐藏点、守卫与宝箱进度保留在本局', wide: true });
    return {
      eyebrow: `白昼 · 第 ${s.day}/${_finalDay(s)} 日 · 隐藏地图 · ${item.id}`, title: `${item.id} ${item.name}`, stamp: '隐',
      narrative: item.desc,
      chips: [
        { text: `隐藏点 ${doneCount}/3`, cls: doneCount >= 3 ? 'plus' : 'neutral' },
        { text: m.guardDefeated ? '守卫已击败' : '守卫未击败', cls: m.guardDefeated ? 'plus' : 'warn' },
        { text: m.chestOpened ? '宝箱已开' : '宝箱未开', cls: m.chestOpened ? 'plus' : 'neutral' },
        { text: `剩余行动点 ${s.ap}`, cls: noAp ? 'minus' : 'plus' }
      ],
      buttons,
      sections: [
        { at: 0, label: '隐藏点位 · 3 处 · 首点含在进入费用中' },
        ...(buttons.some(b => b.act === 'hiddenGuard' || b.act === 'hiddenChest' || b.act === 'hiddenExclusive') ? [{ at: 3, label: '守卫 / 宝箱 / 专属' }] : []),
        { at: buttons.length - 1, label: '离开' }
      ]
    };
  }

  /* V2.3 PATCH BEGIN · 黑市交易面板由 _drawMerchant 独立绘制，本分支仅作模型兜底 */
  if (stage.type === 'merchant') {
    return {
      eyebrow: `白昼 · D${_depthOf(s)} ${V10.DEPTHS[_depthOf(s)].key} ${V10.DEPTHS[_depthOf(s)].name} · 第 ${s.day}/${_finalDay(s)} 日 · ${c.clock}`, title: 'B4 帮派营地 · 黑市商人', stamp: '市',
      narrative: '帆布后伸出一只手，把秤盘推到你面前。“水筹放桌上，货都能谈。”', chips: [], buttons: []
    };
  }
  /* V2.3 PATCH END */

  if (stage.type === 'event') {
    const ev = stage.event;
    /* SITE PATCH BEGIN */
    const siteLoc = ev.sitePointId && ev.locId ? locationById(ev.locId) : null;
    const siteProgress = siteLoc ? ` · 点位 ${sitePointsOf(siteLoc).findIndex(p => p.id === ev.sitePointId) + 1}/${sitePointsOf(siteLoc).length}` : '';
    /* SITE PATCH END */
    return {
      eyebrow: `${ev.eyebrow} · 第 ${s.day} 日${siteProgress}`, title: ev.title, stamp: ev.stamp || '遇',
      narrative: ev.narrative, chips: [],
      buttons: ev.options.map((opt, i) => {
        const miss = opt.cost ? missingText(opt.cost) : '';
        return { act: 'choice', index: i, num: i + 1, ico: String(i + 1), title: opt.text, hint: miss || opt.hint || '', disabled: Boolean(miss), choice: true };
      })
    };
  }

  if (stage.type === 'result') {
    const r = stage.result;
    /* SITE PATCH BEGIN */
    const siteOpts = stage.siteLocId ? siteResultOptions(stage) : null;
    const siteLocObj = stage.siteLocId ? locationById(stage.siteLocId) : null;
    const merchantOpen = Boolean(siteLocObj && hasMerchantPoint(siteLocObj));
    const note = siteOpts
      ? (siteOpts.canContinue ? `剩余行动点 ${s.ap} · ${siteOpts.locName}还有 ${siteOpts.remaining} 处未探明`
        : s.ap < 1 ? '行动点耗尽，本次探索到此结束。'
        : merchantOpen ? `「${siteOpts.locName}」全部探明 · 黑市仍开放（可再次进入找黑市商人）`
        : `「${siteOpts.locName}」本局已全部探明 · 仍可再次进入，但无新点、无奖励。`)
      : '';
    const buttons = siteOpts
      ? [
          { act: 'continue', num: 1, ico: '→', title: siteOpts.primaryLabel, hint: '', primary: true, wide: true },
          ...(siteOpts.secondaryLabel ? [{ act: 'siteLeave', num: 2, ico: '归', title: siteOpts.secondaryLabel, hint: '不消耗行动点', wide: true }] : [])
        ]
      : [{ act: 'continue', num: 1, ico: '→', title: stage.primaryLabel || '继续', hint: '', primary: true, wide: true }];
    /* SITE PATCH END */
    return {
      eyebrow: r.eyebrow || '结算', title: r.title, stamp: r.stamp || '结',
      narrative: r.text, chips: r.chips || [],
      /* SITE PATCH BEGIN */
      note,
      /* SITE PATCH END */
      buttons
    };
  }

  if (stage.type === 'raid') {
    const raid = stage.raid;
    const c = calcFight(s);
    const p = calcScareChance(s);
    const hideDmg = calcHideDamage(s, raid);
    const scareDmg = Math.max(4, Math.ceil(raid.power * 0.28));
    const prep = s.prepBonus || 0;
    return {
      eyebrow: `夜半 · 夜袭 · 第 ${s.day} 夜`, title: `${raid.name}摸到了墙外`, stamp: '袭',
      narrative: raid.narrative,
      chips: [
        { text: `敌方战力 ${raid.power}`, cls: 'warn' },
        { text: `营地防御 ${defenseOf(s)}`, cls: 'neutral' },
        { text: `迎击预估 ${c.eff}`, cls: c.eff >= raid.power ? 'plus' : 'minus' },
        ...(prep ? [{ text: `保养 +${prep}`, cls: 'plus' }] : [])
      ],
      buttons: [
        { act: 'raidAct', raidAct: 'fight', num: 1, ico: '战', title: '依托工事，正面迎击', hint: `${c.hasAmmo ? '消耗 1 发 9mm · ' : '没有子弹，只能近身 · '}预计战力 ${c.eff}${prep ? `（含保养 +${prep}）` : ''} vs 敌方 ${raid.power} · ${c.eff >= raid.power ? '有把握守住' : '会受伤'}`, choice: true },
        { act: 'raidAct', raidAct: 'scare', num: 2, ico: '驱', title: '点起火把，敲铁桶驱赶', hint: `约 ${Math.round(p * 100)}% 概率无伤驱离 · 失败约受 ${scareDmg} 点伤`, choice: true },
        { act: 'raidAct', raidAct: 'hide', num: 3, ico: '躲', title: '缩进庇护所，护住要害', hint: `预计生命 -${hideDmg}${(s.caps > 0 || s.food > 0 || s.water > 0) ? ' · 可能会丢些物资' : ''}`, choice: true }
      ]
    };
  }

  return {
    eyebrow: 'ROVER-7', title: '界面同步', stamp: '复',
    narrative: 'ROVER-7 的界面同步卡了一下。营地还在，先回营地重新校准。', chips: [],
    buttons: [{ act: 'continue', num: 1, ico: '→', title: '回到营地', hint: '', primary: true, wide: true }]
  };
}

/* ============================================================
   绘制主入口
   ============================================================ */
export function draw(ctx, view, state, uiState = {}, capsuleBox = null) {
  const mode = state.phase === 'day' ? 'day' : 'night';
  const T = THEME[mode];
  const VH = view.h;
  const buttons = [];
  uiState.buttons = buttons;
  uiState.view = { w: VW, h: VH };

  // 背景：废土天际渐变
  const bg = ctx.createLinearGradient(0, 0, 0, VH);
  bg.addColorStop(0, T.skyA);
  bg.addColorStop(0.42, T.skyB);
  bg.addColorStop(0.8, T.bg);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VW, VH);

  // 顶部 HUD + 物资栏 + 底部快捷栏的固定高度；Banner 展示时底部上移避免遮挡
  const hudH = 168;
  const footerH = 108 + Math.max(0, Number(uiState.bannerHeight) || 0);
  const contentTop = hudH;
  const contentH = Math.max(120, VH - hudH - footerH);
  uiState.contentRect = { x: 0, y: contentTop, w: VW, h: contentH };

  const stage = state.ui && state.ui.stage;
  /* V2.3 PATCH BEGIN · 黑市交易面板占满舞台，不绘制常规内容与底栏 */
  if (stage && stage.type === 'merchant') {
    buttons.length = 0;
    _drawMerchant(ctx, state, uiState, T, VH, buttons, capsuleBox);
    return buttons;
  }
  /* V2.3 PATCH END */
  /* V2.2 PATCH BEGIN · 二级战斗弹窗 / 模态面板展示时只保留浮层按钮，避免穿透点击底层 */
  /* 滚动性能：战斗与全屏弹窗自带暗幕与不透明面板，底层舞台、HUD 与底栏每帧重绘纯属浪费
     （地图拖动时省下约百次 fillText 与整套营地内容排版），直接只绘制浮层 */
  if (state.combat) {
    buttons.length = 0;
    _drawCombat(ctx, state, uiState, T, VH, buttons, capsuleBox);
    return buttons;
  }
  if (uiState.modal) {
    buttons.length = 0;
    _drawModal(ctx, state, uiState, T, VH, buttons, capsuleBox);
    return buttons;
  }
  /* V2.2 PATCH END */
  _drawHud(ctx, state, T, hudH, buttons, capsuleBox);
  _drawContent(ctx, state, uiState, T, contentTop, contentH, buttons);
  _drawFooter(ctx, state, T, VH - footerH, footerH, buttons);
  return buttons;
}

function _drawHud(ctx, s, T, h, buttons, capsuleBox) {
  const c = getClock(s);
  const w = getWeather(s.weather);
  const loc = _locationFor(s);
  fillRound(ctx, 0, 0, VW, h, 0, T.bg);
  ctx.fillStyle = T.line;
  ctx.fillRect(0, h - 1, VW, 1);

  // 第一行：深度 + 天数进度 + 时段
  const dep = V10.DEPTHS[_depthOf(s)];
  text(ctx, `${c.glyph} D${_depthOf(s)} ${dep.key} ${dep.name} · 第 ${s.day}/${_finalDay(s)} 日 · ${c.phase}`, 14, 9, 272, 13, T.amber, { weight: 'bold', mono: true, tight: true });
  // 仅当右上角时钟/天气与胶囊重叠时收缩其可用宽度，保持右对齐且不整体下移
  const clockRect = avoidCapsuleRect({ x: 224, y: 9, w: 192, h: 12 }, capsuleBox, { minX: 224, minW: 40 }).rect;
  text(ctx, `${c.clock} · ${w.name}`, clockRect.x, clockRect.y, clockRect.w, clockRect.h, T.muted, { align: 'right', mono: true, tight: true });
  text(ctx, loc[0], 14, 29, 250, 12, T.text, { weight: 'bold', tight: true });
  /* V2.2 PATCH BEGIN · 行囊 / 装备状态显示在副标题 */
  const packTag = s.pack ? ` · ${weaponById(equippedWeaponId(s)).name}${equippedArmorId(s) ? ' + ' + ARMORS[equippedArmorId(s)].name : ''} · 行囊 ${selectionTotal(s.pack)}/3` : '';
  text(ctx, loc[1] + packTag, 14, 45, 400, 10, T.dim, { mono: true, tight: true, maxLines: 1 });
  /* V2.2 PATCH END */

  // AP 圆点：第 4 点为应急配给临时加成
  const maxAp = effectiveMaxAp(s);
  text(ctx, '行动点', 14, 62, 60, 11, T.muted, { tight: true });
  for (let i = 0; i < maxAp; i++) {
    const x = 68 + i * 20;
    const bonus = s.phase === 'day' && i >= AP_DAY;
    ctx.beginPath();
    ctx.arc(x + 5, 68, 5, 0, Math.PI * 2);
    ctx.fillStyle = i < s.ap ? (bonus ? T.green : T.amber) : 'rgba(255,191,102,0.16)';
    ctx.fill();
  }
  text(ctx, `${s.ap}/${maxAp}`, 68 + maxAp * 20 + 4, 62, 60, 11, T.muted, { mono: true, tight: true });
  const rp = raidPreview(s);
  text(ctx, `防御 ${rp.defense} · 袭击 ${rp.chancePct}%`, 190, 62, 226, 11, rp.level === 'high' ? T.red : T.muted, { align: 'right', mono: true, tight: true });

  // 生命 / 饱食 / 水分 条
  _bar(ctx, 14, 84, '生命', s.hp, s.maxHp, T, T.red);
  _bar(ctx, 14, 107, '饱食', s.satiety, 100, T, T.green);
  _bar(ctx, 14, 130, '水分', s.hydration, 100, T, T.cyan);

  // 物资一行（V2.2：野外读取行囊；新增绷带 / 零件 / 铁管 / 木头；V2.5：护甲值 / 旧布）
  const ct = s.craft || { weaponParts: 0, pipe: 0, wood: 0, oldCloth: 0 };
  const ps = playerStats(s);
  const kit = [
    ['口粮', avail(s, 'food')], ['净水', avail(s, 'water')], ['急救', avail(s, 'med')], ['绷带', avail(s, 'bandage')],
    ['9mm', s.ammo], ['废料', s.scrap], ['元件', s.parts], ['零件', ct.weaponParts],
    ['铁管', ct.pipe], ['木头', ct.wood], ['旧布', ct.oldCloth || 0], ['护甲', ps ? ps.armorTotal : 0], ['瓶盖', s.caps]
  ];
  const colW = VW / kit.length;
  kit.forEach(([label, val], i) => {
    const x = i * colW;
    text(ctx, label, x + 1, 151, colW - 2, 9, T.dim, { align: 'center', tight: true });
    text(ctx, String(val), x + 1, 161, colW - 2, 12, val === 0 ? T.dim : T.text, { align: 'center', weight: 'bold', mono: true, tight: true });
  });
}

function _bar(ctx, x, y, label, val, max, T, color) {
  text(ctx, label, x, y, 40, 11, T.muted, { tight: true });
  const bx = x + 44, bw = 210, bh = 9;
  fillRound(ctx, bx, y + 2, bw, bh, 4, 'rgba(255,255,255,0.07)');
  const pct = Math.max(0, Math.min(1, val / Math.max(1, max)));
  if (pct > 0) fillRound(ctx, bx, y + 2, Math.max(3, bw * pct), bh, 4, val <= 25 ? T.red : color);
  text(ctx, `${val}/${max}`, bx + bw + 8, y, 148, 11, val <= 25 ? T.red : T.text, { mono: true, tight: true });
}

function _locationFor(s) {
  const stage = s.ui.stage;
  if (s.phase === 'dusk') return ['归途', 'RETURN TO CAMP'];
  if (stage.type === 'camp') return ['灰峡营地', s.phase === 'night' ? 'NIGHT CAMP · 夜间整备' : 'GREY GORGE · 白天营地'];
  if (stage.type === 'site') {
    const siteLoc = locationById(stage.locId);
    return siteLoc ? [siteLoc.name, `SITE ${siteLoc.code} · 地点深入`] : ['灰峡荒原', 'SITE'];
  }
  if (stage.type === 'merchant') return ['B4 帮派营地', 'BLACK MARKET · 黑市交易'];
  if (stage.type === 'hidden') {
    const hd = V10.HIDDEN_MAPS[stage.mapId];
    return [hd ? hd.name : '隐藏地图', `HIDDEN ${stage.mapId || '?'} · 隐藏探索`];
  }
  if (stage.type === 'event') {
    const evLoc = stage.event && stage.event.locId ? locationById(stage.event.locId) : null;
    return evLoc ? [evLoc.name, `SITE ${evLoc.code} · 探索`] : ['灰峡荒原', 'RANDOM ENCOUNTER'];
  }
  if (stage.type === 'raid') return ['灰峡营地', 'NIGHT RAID · 夜袭'];
  if (stage.type === 'result') {
    const resLoc = stage.locId ? locationById(stage.locId) : null;
    return stage.loc === 'field' ? [resLoc ? resLoc.name : '灰峡荒原', 'AFTERMATH · 结算'] : ['灰峡营地', 'AFTERMATH · 结算'];
  }
  return ['灰峡营地', 'GREY GORGE'];
}

function _drawContent(ctx, s, uiState, T, top, height, buttons) {
  const pad = 12;
  const innerW = VW - pad * 2;
  const model = buildStageModel(s, uiState);
  const blocks = _layoutContent(ctx, model, s, innerW, T);
  const maxScroll = Math.max(0, blocks.totalH - (height - 12));
  uiState.scrollMax = maxScroll;
  if (uiState.scrollY === undefined || !Number.isFinite(uiState.scrollY)) uiState.scrollY = 0;
  uiState.scrollY = Math.max(0, Math.min(maxScroll, uiState.scrollY));

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, top, VW, height);
  ctx.clip();

  let y = top + 6 - uiState.scrollY;
  for (const b of blocks.items) {
    if (b.type === 'card') {
      const h = b.h;
      fillRound(ctx, pad, y, innerW, h, 8, T.panel);
      strokeRound(ctx, pad, y, innerW, h, 8, T.line, 1);
      _drawCard(ctx, b, pad, y, innerW, T, buttons);
      y += h;
    } else if (b.type === 'tip') {
      fillRound(ctx, pad, y, innerW, b.h, 6, T.panel2);
      text(ctx, 'ROVER-7', pad + 10, y + 6, 80, 10, T.amber, { mono: true, tight: true });
      text(ctx, b.text, pad + 10, y + 20, innerW - 20, 11, T.muted, { tight: true, maxLines: 3 });
      y += b.h;
    } else if (b.type === 'log') {
      fillRound(ctx, pad, y, innerW, b.h, 6, T.panel);
      text(ctx, '行动日志 · 最近 3 条', pad + 10, y + 6, innerW - 20, 10, T.dim, { mono: true, tight: true });
      let ly = y + 21;
      for (const line of b.lines) {
        ly += text(ctx, `${line.t} ${line.text}`, pad + 10, ly, innerW - 20, 10, line.kind === 'bad' ? T.red : T.muted, { tight: true, maxLines: 1 }) + 1;
      }
      y += b.h;
    }
    y += 8;
  }
  ctx.restore();

  // 滚动条
  if (maxScroll > 0) {
    const trackX = VW - 4;
    const thumbH = Math.max(24, height * (height / blocks.totalH));
    const ty = top + (height - thumbH) * (uiState.scrollY / maxScroll);
    fillRound(ctx, trackX, ty, 2, thumbH, 1, 'rgba(255,191,102,0.45)');
  }
}

function _layoutContent(ctx, model, s, innerW, T) {
  const items = [];
  const padX = 12;
  const cardW = innerW - padX * 2;
  let totalH = 0;

  const card = { type: 'card', model, parts: [], h: 0 };
  // 头部
  const eyebrowH = 15;
  const titleH = measureHeight(ctx, model.title, cardW - 54, 18, { weight: 'bold', tight: true, lineHeight: 24 });
  const narH = measureHeight(ctx, model.narrative, cardW, 13, { lineHeight: 20 });
  card.parts.push({ type: 'head', h: eyebrowH + titleH + 10 });
  card.h += eyebrowH + titleH + 10;
  card.parts.push({ type: 'narrative', h: narH + 10 });
  card.h += narH + 10;
  if (model.chips && model.chips.length) {
    const chipH = 26;
    card.parts.push({ type: 'chips', h: chipH + 6 });
    card.h += chipH + 6;
  }
  /* SITE PATCH BEGIN */
  if (model.banner) {
    const bannerH = 16 + measureHeight(ctx, model.banner, cardW - 20, 11, { tight: true, lineHeight: 16, maxLines: 2 });
    card.parts.push({ type: 'banner', text: model.banner, h: bannerH + 8 });
    card.h += bannerH + 8;
  }
  if (model.note) {
    const noteH = 14 + measureHeight(ctx, model.note, cardW, 11, { tight: true, lineHeight: 15, maxLines: 2 });
    card.parts.push({ type: 'note', text: model.note, h: noteH + 4 });
    card.h += noteH + 4;
  }
  /* SITE PATCH END */
  const bySection = new Map();
  (model.sections || []).forEach(sec => bySection.set(sec.at, sec.label));
  let btnIndex = 0;
  for (const btn of model.buttons) {
    if (bySection.has(btnIndex)) {
      const label = bySection.get(btnIndex);
      const h = 22;
      card.parts.push({ type: 'section', label, h });
      card.h += h;
    }
    const titleH2 = measureHeight(ctx, btn.title, cardW - (btn.ad ? 112 : 66), 13, { weight: 'bold', tight: true, lineHeight: 18 });
    const hintH = btn.hint ? measureHeight(ctx, btn.hint, cardW - 66, 10, { tight: true, lineHeight: 14 }) : 0;
    const bh = Math.max(46, 12 + titleH2 + hintH + 8);
    card.parts.push({ type: 'button', btn, h: bh, titleH: titleH2, hintH });
    card.h += bh + 7;
    btnIndex++;
  }
  card.h += 8;
  items.push(card);
  totalH += card.h + 8;

  // 动态提示
  const tip = getTip();
  if (tip) {
    const tipH = 20 + measureHeight(ctx, tip, innerW - 20, 11, { tight: true, lineHeight: 16, maxLines: 3 }) + 8;
    items.push({ type: 'tip', text: tip, h: tipH });
    totalH += tipH + 8;
  }
  // 最近日志
  const lines = (s.log || []).slice(-3);
  if (lines.length) {
    const logH = 22 + lines.length * 13;
    items.push({ type: 'log', lines, h: logH });
    totalH += logH + 8;
  }
  return { items, totalH };
}

function _drawCard(ctx, card, x, y, w, T, buttons) {
  const padX = 12;
  const cw = w - padX * 2;
  let cy = y + 10;
  for (const part of card.parts) {
    if (part.type === 'head') {
      const m = card.model;
      text(ctx, `● ${m.eyebrow}`, x + padX, cy, cw - 46, 10, T.amber, { mono: true, tight: true });
      text(ctx, m.title, x + padX, cy + 15, cw - 54, 18, T.text, { weight: 'bold', tight: true, lineHeight: 24 });
      fillRound(ctx, x + w - 48, cy + 4, 36, 36, 4, 'rgba(255,191,102,0.12)');
      strokeRound(ctx, x + w - 48, cy + 4, 36, 36, 4, T.amber, 1);
      text(ctx, m.stamp, x + w - 48, cy + 11, 36, 18, T.amber, { align: 'center', weight: 'bold' });
      cy += part.h;
    } else if (part.type === 'narrative') {
      text(ctx, card.model.narrative, x + padX, cy, cw, 13, T.muted, { lineHeight: 20 });
      cy += part.h;
    } else if (part.type === 'chips') {
      let cx = x + padX;
      for (const chip of card.model.chips) {
        const cw2 = Math.min(cw, Math.max(58, chip.text.length * 10 + 16));
        if (cx + cw2 > x + padX + cw) break;
        const col = chip.cls === 'plus' ? T.green : chip.cls === 'minus' ? T.red : T.amber;
        fillRound(ctx, cx, cy, cw2, 20, 3, 'rgba(255,255,255,0.06)');
        text(ctx, chip.text, cx + 6, cy + 4, cw2 - 12, 10, col, { mono: true, tight: true, maxLines: 1 });
        cx += cw2 + 6;
      }
      cy += part.h;
    /* SITE PATCH BEGIN */
    } else if (part.type === 'banner') {
      fillRound(ctx, x + padX, cy, cw, part.h - 8, 5, 'rgba(255,191,102,0.10)');
      strokeRound(ctx, x + padX, cy, cw, part.h - 8, 5, T.amber, 1);
      text(ctx, part.text, x + padX + 10, cy + 7, cw - 20, 11, T.amber, { tight: true, lineHeight: 16, maxLines: 2 });
      cy += part.h;
    } else if (part.type === 'note') {
      text(ctx, part.text, x + padX, cy + 4, cw, 11, T.amber, { tight: true, lineHeight: 15, maxLines: 2 });
      cy += part.h;
    /* SITE PATCH END */
    } else if (part.type === 'section') {
      text(ctx, part.label, x + padX, cy, cw, 10, T.dim, { mono: true, tight: true, maxLines: 1 });
      cy += part.h;
    } else if (part.type === 'button') {
      const btn = part.btn;
      const disabled = btn.disabled === true;
      const bg = disabled ? 'rgba(255,255,255,0.025)' : btn.ad ? 'rgba(255,191,102,0.11)' : btn.primary ? 'rgba(255,191,102,0.14)' : 'rgba(255,255,255,0.055)';
      const border = disabled ? T.line : btn.primary || btn.ad ? T.amber : T.line;
      fillRound(ctx, x + padX, cy, cw, part.h, 6, bg);
      strokeRound(ctx, x + padX, cy, cw, part.h, 6, border, btn.primary || btn.ad ? 1.5 : 1);
      const icoBg = disabled ? 'rgba(255,255,255,0.04)' : btn.primary || btn.ad ? T.amber : 'rgba(255,191,102,0.16)';
      fillRound(ctx, x + padX + 8, cy + 8, 30, 30, 4, icoBg);
      text(ctx, btn.ico, x + padX + 8, cy + 13, 30, 14, disabled ? T.dim : btn.primary || btn.ad ? '#1a1106' : T.amber, { align: 'center', weight: 'bold' });
      const tx = x + padX + 46;
      const tw = cw - (btn.ad ? 112 : 66);
      text(ctx, btn.title, tx, cy + 7, tw, 13, disabled ? T.dim : T.text, { weight: 'bold', tight: true, lineHeight: 18 });
      if (btn.hint) text(ctx, btn.hint, tx, cy + 7 + part.titleH, tw, 10, disabled ? T.dim : T.muted, { tight: true, lineHeight: 14 });
      if (btn.ad && !disabled) {
        fillRound(ctx, x + padX + cw - 48, cy + 8, 38, 16, 3, 'rgba(255,191,102,0.22)');
        text(ctx, '广告', x + padX + cw - 48, cy + 10, 38, 10, T.amber, { align: 'center', tight: true });
      }
      if (!disabled) {
        if (!btn.ad) text(ctx, String(btn.num || ''), x + padX + cw - 18, cy + 9, 12, 11, T.dim, { align: 'right', mono: true });
        /* SITE PATCH BEGIN */
        buttons.push({ act: btn.act, index: btn.index, raidAct: btn.raidAct, ad: btn.ad,
          pointId: btn.pointId, locId: btn.locId, num: btn.num, title: btn.title, hint: btn.hint,
          x: x + padX, y: cy, w: cw, h: part.h, disabled: false, layer: 'content' });
        /* SITE PATCH END */
      }
      cy += part.h + 7;
    }
  }
}

function _drawFooter(ctx, s, T, y, h, buttons) {
  fillRound(ctx, 0, y, VW, h, 0, T.bg);
  ctx.fillStyle = T.line;
  ctx.fillRect(0, y, VW, 1);
  const items = [
    { act: 'quickEat', ico: '食', label: '进食', disabled: avail(s, 'food') < 1 || s.satiety >= 100 },
    { act: 'quickDrink', ico: '饮', label: '饮水', disabled: avail(s, 'water') < 1 || s.hydration >= 100 },
    { act: 'quickHeal', ico: '医', label: '急救', disabled: avail(s, 'med') < 1 || s.hp >= s.maxHp },
    /* V2.2 PATCH BEGIN · 绷带快捷使用 */
    { act: 'quickBandage', ico: '绷', label: '绷带', disabled: avail(s, 'bandage') < 1 || s.hp >= s.maxHp },
    /* V2.2 PATCH END */
    { act: 'archive', ico: '档', label: '档案', disabled: false },
    { act: 'map', ico: '图', label: '地图', disabled: false },
    { act: 'log', ico: '志', label: '日志', disabled: false },
    { act: 'help', ico: '?', label: '帮助', disabled: false }
  ];
  const gap = 6, bw = (VW - 20 - gap * (items.length - 1)) / items.length;
  items.forEach((it, i) => {
    const x = 10 + i * (bw + gap);
    fillRound(ctx, x, y + 10, bw, 58, 6, it.disabled ? 'rgba(255,255,255,0.025)' : T.panel2);
    strokeRound(ctx, x, y + 10, bw, 58, 6, it.disabled ? T.line : 'rgba(255,191,102,0.35)', 1);
    text(ctx, it.ico, x, y + 17, bw, 18, it.disabled ? T.dim : T.amber, { align: 'center', weight: 'bold' });
    text(ctx, it.label, x, y + 42, bw, 11, it.disabled ? T.dim : T.muted, { align: 'center', tight: true });
    if (!it.disabled) buttons.push({ act: it.act, x, y: y + 10, w: bw, h: 58, disabled: false, layer: 'footer' });
  });
  text(ctx, `D${_depthOf(s)} ${V10.DEPTHS[_depthOf(s)].name} · 第 ${s.day}/${_finalDay(s)} 日 · 自动保存 · ${getOrigin(s).name}`, 10, y + 78, VW - 20, 10, T.dim, { mono: true, tight: true });
}

/* ============================================================
   弹窗：地图 / 日志 / 帮助 / 结局
   ============================================================ */
function _drawModal(ctx, s, uiState, T, VH, buttons, capsuleBox) {
  const modal = uiState.modal;
  ctx.fillStyle = 'rgba(0,0,0,0.76)';
  ctx.fillRect(0, 0, VW, VH);
  const mx = 12, my = 24, mw = VW - 24, mh = VH - 48;
  fillRound(ctx, mx, my, mw, mh, 10, T.panel);
  strokeRound(ctx, mx, my, mw, mh, 10, T.amber, 1);

  // 仅调整与胶囊重叠的右上角关闭按钮；标题宽度随之让位，面板主体不动
  const closeRect = avoidCapsuleRect(
    { x: mx + mw - 48, y: my + 8, w: 40, h: 28 },
    capsuleBox, { minX: mx + 14, minW: 40, maxY: VH - 24 }
  ).rect;
  const title = modal === 'map' ? '灰峡街区地图 · 主地图 / 隐藏' : modal === 'depart' ? '出发准备' : modal === 'craft' ? '合成 · 武器 / 护甲（工作台原价 / 简易合成 / 试制）'
    : modal === 'attr' ? '属性 · 庇护所分配'
    : modal === 'archive' ? '档案室 · 107 条主档 / R1–R10 / 整备协议'
    : modal === 'log' ? `行动日志 · ${s.log.length} 条`
    : modal === 'help' ? '操作说明' : modal === 'revive' ? 'ROVER-7 · 链路重连' : '结局';
  text(ctx, title, mx + 14, my + 12, Math.max(80, closeRect.x - (mx + 14) - 8), 16, T.amber, { weight: 'bold', tight: true });
  buttons.push({ act: 'closeModal', x: closeRect.x, y: closeRect.y, w: closeRect.w, h: closeRect.h, disabled: false, layer: 'modal' });
  fillRound(ctx, closeRect.x, closeRect.y, closeRect.w, closeRect.h, 4, 'rgba(255,255,255,0.07)');
  text(ctx, '关闭', closeRect.x, closeRect.y + 6, closeRect.w, 12, T.text, { align: 'center', tight: true });

  const top = my + 46;
  const bodyH = mh - 58;
  uiState.modalRect = { x: mx + 8, y: top, w: mw - 16, h: bodyH };
  if (!Number.isFinite(uiState.modalScrollY)) uiState.modalScrollY = 0;
  uiState.modalScrollMax = 0;
  let contentBottom = top;
  ctx.save();
  ctx.beginPath();
  ctx.rect(mx + 8, top, mw - 16, bodyH);
  ctx.clip();
  ctx.translate(0, -uiState.modalScrollY);

  if (modal === 'map') {
    contentBottom = _drawMapContent(ctx, s, uiState, T, mx + 12, top, mw - 24, bodyH, buttons);
  /* V2.2 PATCH BEGIN · 出发准备 / 工作台合成 */
  } else if (modal === 'depart') {
    contentBottom = _drawDepartContent(ctx, s, uiState, T, mx, top, mw, buttons);
  } else if (modal === 'craft') {
    contentBottom = _drawCraftContent(ctx, s, uiState, T, mx, top, mw, buttons);
  /* V2.2 PATCH END */
  /* V2.5 PATCH BEGIN · 属性分配弹窗 */
  } else if (modal === 'attr') {
    contentBottom = _drawAttrContent(ctx, s, uiState, T, mx, top, mw, buttons);
  /* V2.5 PATCH END */
  } else if (modal === 'archive') {
    contentBottom = _drawArchiveContent(ctx, s, uiState, T, mx, top, mw, buttons);
  } else if (modal === 'log') {
    let ly = top;
    const lines = s.log.slice().reverse();
    for (const e of lines) {
      const h = measureHeight(ctx, `${e.t} ${e.text}`, mw - 28, 11, { tight: true, lineHeight: 15 }) + 4;
      text(ctx, `${e.t} ${e.text}`, mx + 14, ly, mw - 28, 11, e.kind === 'bad' ? T.red : e.kind === 'good' ? T.green : T.muted, { tight: true, lineHeight: 15 });
      ly += h;
    }
    contentBottom = ly;
  } else if (modal === 'help') {
    const help = [
      "白天 3 点行动点：打开地图外出探索，或在营地搜寻、收集净水、休整、保养武器、分配属性点。",
      "流放深度 D1–D4：D1 第 7 日、D2 第 14 日、D3 第 21 日、D4 第 30 日；第 7/14/21 夜自动续行不提前结算，撑过当前层最终日才结算并解锁下一深度（与新出身）。D2 起每晨 +1 属性点（共 29 点）。",
      "四层 23 个地点 228 常规探索点（深层 18 剧情 + 101 资源）：地表旧城 14 地点 · 深井层 3 地点 · 回廊层 3 地点 · 长夜层 3 地点。从第 1 日起全部可进；地图选地点点「前往」先弹居中确认弹窗（显示消耗，取消不扣资源），确认后才进入出发准备。深层为高威胁区，首次前往的确认弹窗会额外显示高威胁警告（同层本局只警告一次），不是门票；全清后仍可进入但无新点、无奖励。B4 帮派营地另含黑市商人。",
      "出发准备：从地图点「前往」后选武器（1 把，可空手）与护甲（不占道具格，可选无甲），再选最多 3 件随身道具（口粮 / 净水 / 急救包 / 绷带）。出发时从仓库扣入行囊，野外只读行囊，回营自动归库；9mm 为全局弹药池。",
      "开局整备分两步：第 1 步在同一页选择流放深度（1–4 层）与整备协议（R2/R3/R4 解锁，整备位 R1 1 位、R5 2 位、R7 3 位；出身物资 → 协议先扣成本再叠加 → 启程补给 → 上限截断），顶部一行是当前出身摘要，需要改时点「更换」进入出身选择层（7 名：初始拾荒客 / 逃兵 / 赤脚医生；水站工 D1、铁锈帮逃徒 D2、测绘员 D3、长夜行者 D4 最终日成功后解锁）；第 2 步进入出发页面，显示深度、出身、协议与初始物资的出发摘要，点「确认出发」后进入第 1 日。",
      "随机遭遇：每完成一个点位按地点危险度掷遭遇（10% + 危险度×3%），Lv1–Lv10 共 31 个具名敌人（Lv1–Lv5 地表 21 个 + Lv6–Lv10 深层 10 个）；闪避随等级 8%–36%。",
      "四维属性：体质（每点 +1 生命上限、+1 护甲）、力量（每点 +1 近战，格挡率 5% + 力量×2%，上限 40%）、敏捷（先手 = 敏捷 + 护甲修正，闪避与反击 5% + 敏捷×2%，上限 35% / 30%）、感知（每点 +1 远程，暴击 / 爆头 5% + 感知×2%，上限 35%）。第 2 日起每晨 +1 点（总计 29 点），只能在白昼营地分配。",
      "护甲：总护甲值 = 护甲装备值 + 体质。布甲（+2）、废料甲（+4，先手 −2）可缝制；合金甲（+8，先手 −3，D2 药物实验室首次完成）与军用防弹衣（+6，先手 −1，远程最终伤害额外 −2 最低 1，D1 军械库门口首次完成）不可制作、不可买卖。",
      "战斗规则：每轮先公示敌方意图（首领按权重抽技能）；先手值高者先行动、相同玩家先；每位存活者每轮行动一次。普通攻击按武器固定伤害 + 属性（近战 + 力量，火器 + 感知），命中 100% − 敌人闪避，命中后掷暴击 / 爆头 ×1.5；火器未命中仍耗弹。被攻击时先掷闪避，近战可再掷格挡（成功伤害 0 并可反击）。急救包 / 绷带 / 撤退 / 应急止血都消耗本轮主动作，敌方随后按其意图行动一次。",
      "软限制（不卡死）：无治疗品时每场战斗可用 1 次「应急止血」（+4 生命，敌方立即行动）；无工作台仍可营地简易合成（原配方外废铁 +3、木头 +1）；无图纸可试制（额外废铁 +2、木头 +1，产物相同但不解锁图纸），两者叠加 +5 废铁 +2 木头；黑市无图纸武器可按 ×1.5 取整到 5 瓶盖的价格溢价买成品（不解锁图纸）。",
      "黑市商人（B4 帮派营地）：可重复进入，不触发遭遇，按规则扣行动点。每日库存次日刷新；铁锈帮逃徒买口粮 / 净水 / 绷带 / 武器零件单价 −1（最低 1）；卖出补给优先扣行囊，卖当前装备或图纸武器需二次确认，图纸永久保留。",
      "黑夜 2 点行动点：修围墙、搭工作台 / 集水器 / 瞭望塔、烤火、制作急救包。围墙首周 4 段（2/2/3/3 废铁）；深层第 8 日起可扩至 8 段（共 2/2/3/3/4/4/5/5 废铁）。",
      "入睡可能遭遇夜袭（30 种：首周 7 夜 + 深层 23 夜，每层第 7/14/21/30 夜为最终夜必至且不可守夜），迎击 / 驱赶 / 躲藏各有代价；守夜避开夜袭但消耗生命与饱食水分（长夜行者 8 → 4）。",
      "口粮 +30 饱食、净水 +35 水分（水站工 +5）、急救包恢复 30（赤脚医生 +15）、绷带 15（赤脚医生 +5），均不消耗行动点。",
      "档案室（107 条主档：地点 23 + 怪物 31 + 夜袭 30 + 结局 11 + 出身 7 + 图纸 5）：跨局永久。档案值 = 存活天数×5 + 击退夜袭×2 + 有效信号 15；R1–R10 阈值 0/60/160/300/480/720/1050/1400/1800/2300，R2/R3/R4 解锁整备协议，R5/R7 扩整备位。",
      "隐藏地图 H1–H5：主地图「隐藏」页签进入，每图 3 点 + 守卫 + 宝箱 + 专属选项，首点含在 1 AP 进入费中；H1–H4 需当前出身匹配且账号已有该出身记录，H5 需本局 3 处无籍者记号或曾完整清空一次；5 图全清获称号「寻秘者」。",
      "撑过当前深度的最终夜，让旧中继塔发出信号。"
    ];
    let ly = top;
    for (const p of help) {
      ly += text(ctx, p, mx + 14, ly, mw - 28, 12, T.muted, { lineHeight: 19 }) + 10;
    }
    contentBottom = ly;
  } else if (modal === 'revive') {
    const o = uiState.outcome || {};
    const adState = uiState.iaaState || {};
    const loading = Boolean(uiState.adLoading);
    let ly = top;
    ly += text(ctx, IAA_TEXT.reviveTitle, mx + 14, ly, mw - 28, 16, T.amber, { weight: 'bold', tight: true }) + 10;
    ly += text(ctx, `你停在了第 ${s.day} 日${uiState.deathSource === 'raid' ? ' · 夜袭' : ''}。`, mx + 14, ly, mw - 28, 12, T.red, { tight: true }) + 10;
    ly += text(ctx, IAA_TEXT.reviveHint, mx + 14, ly, mw - 28, 12, T.muted, { lineHeight: 18 }) + 12;
    ly += text(ctx, IAA_TEXT.adDisclosure, mx + 14, ly, mw - 28, 10, T.dim, { lineHeight: 15 }) + 12;
    if (adState.lastError) {
      ly += text(ctx, adState.lastError, mx + 14, ly, mw - 28, 11, T.amber, { lineHeight: 16 }) + 10;
    }
    if (loading) {
      ly += text(ctx, IAA_TEXT.loading, mx + 14, ly, mw - 28, 13, T.amber, { weight: 'bold' }) + 12;
    } else {
      buttons.push({ act: 'adRevive', x: mx + 14, y: ly - uiState.modalScrollY, w: mw - 28, h: 46, disabled: false, layer: 'modal', ad: true });
      fillRound(ctx, mx + 14, ly, mw - 28, 46, 6, 'rgba(255,191,102,0.18)');
      strokeRound(ctx, mx + 14, ly, mw - 28, 46, 6, T.amber, 1.5);
      text(ctx, IAA_TEXT.revivePrimary, mx + 14, ly + 13, mw - 28, 14, T.amber, { align: 'center', weight: 'bold' });
      ly += 54;
    }
    buttons.push({ act: 'giveUpRevive', x: mx + 14, y: ly - uiState.modalScrollY, w: mw - 28, h: 42, disabled: false, layer: 'modal' });
    fillRound(ctx, mx + 14, ly, mw - 28, 42, 6, T.panel2);
    strokeRound(ctx, mx + 14, ly, mw - 28, 42, 6, T.line, 1);
    text(ctx, IAA_TEXT.reviveSecondary, mx + 14, ly + 12, mw - 28, 13, T.text, { align: 'center' });
    ly += 50;
    if (adState.mock) {
      ly += text(ctx, IAA_TEXT.mockBadge, mx + 14, ly, mw - 28, 10, T.amber, { lineHeight: 14 }) + 6;
    }
    contentBottom = ly;
  } else if (modal === 'end') {
    const o = uiState.outcome || {};
    const adState = uiState.iaaState || {};
    const loading = Boolean(uiState.adLoading);
    let ly = top;
    ly += text(ctx, o.kicker || 'SURVIVAL REPORT', mx + 14, ly, mw - 28, 10, T.dim, { mono: true, tight: true }) + 6;
    ly += text(ctx, o.title || '行程结束', mx + 14, ly, mw - 28, 20, o.kind === 'signal' ? T.amber : T.red, { weight: 'bold', tight: true }) + 12;
    ly += text(ctx, o.lead || '', mx + 14, ly, mw - 28, 12, T.muted, { lineHeight: 18 }) + 14;
    ly += text(ctx, `评级：${o.rank || '—'}`, mx + 14, ly, mw - 28, 13, T.amber, { weight: 'bold' }) + 10;
    for (const row of (Array.isArray(o.stats) ? o.stats : [])) {
      ly += text(ctx, `${row.label}　${row.value}${row.unit || ''}`, mx + 14, ly, mw - 28, 11, T.muted, { mono: true, tight: true }) + 3;
    }
    const arc = o.archive;
    if (arc) {
      ly += 8;
      fillRound(ctx, mx + 14, ly, mw - 28, 78, 6, 'rgba(255,191,102,0.07)');
      strokeRound(ctx, mx + 14, ly, mw - 28, 78, 6, 'rgba(255,191,102,0.45)', 1);
      text(ctx, '档案结算 · ARCHIVE', mx + 24, ly + 7, mw - 48, 10, T.amber, { mono: true, tight: true });
      text(ctx, `档案值 +${arc.gain} ${arc.baseGain != null ? '（本局存活/夜袭/信号 ' + arc.baseGain + '）' : ''} · 当前 ${arc.xp}/${arc.total || 0} · ${arc.rankLabel || arc.rank || ''}`, mx + 24, ly + 22, mw - 48, 10.5, T.text, { tight: true, lineHeight: 14, maxLines: 2 });
      const entryLine = arc.already ? '本局档案已结算过。' : (arc.entries && arc.entries.length ? `新归档 ${arc.entries.length} 条：${arc.entries.map(e => e.name + ' +' + e.pts).join('、')}` : '本局无新增档案条目。');
      text(ctx, entryLine, mx + 24, ly + 40, mw - 48, 9.5, T.muted, { tight: true, lineHeight: 13, maxLines: 2 });
      const unlockBits = [];
      if (arc.unlockedDepth) unlockBits.push(`解锁深度 D${arc.unlockedDepth}`);
      if (arc.unlockedOrigin && ORIGINS[arc.unlockedOrigin]) unlockBits.push(`新出身 ${ORIGINS[arc.unlockedOrigin].name}`);
      text(ctx, unlockBits.length ? unlockBits.join(' · ') : '下一局可在整备屏查看档案 / 协议 / 解锁进度', mx + 24, ly + 62, mw - 48, 9.5, unlockBits.length ? T.green : T.dim, { tight: true, maxLines: 1 });
      ly += 86;
    }
    ly += 10;
    if (!adState.supplyClaimed && adState.canSupply && !loading) {
      buttons.push({ act: 'adSupply', x: mx + 14, y: ly - uiState.modalScrollY, w: mw - 28, h: 44, disabled: false, layer: 'modal', ad: true });
      fillRound(ctx, mx + 14, ly, mw - 28, 44, 6, 'rgba(255,191,102,0.14)');
      strokeRound(ctx, mx + 14, ly, mw - 28, 44, 6, T.amber, 1.5);
      text(ctx, IAA_TEXT.supplyTitle, mx + 14, ly + 7, mw - 28, 12, T.amber, { align: 'center', weight: 'bold', tight: true, lineHeight: 16 });
      ly += 52;
    } else if (adState.supplyClaimed) {
      ly += text(ctx, '启程补给已存入下一局（口粮 +1、净水 +1）', mx + 14, ly, mw - 28, 11, T.green, { tight: true }) + 8;
    } else if (adState.lastError) {
      ly += text(ctx, adState.lastError, mx + 14, ly, mw - 28, 10, T.amber, { lineHeight: 14 }) + 8;
    }
    buttons.push({ act: 'replay', x: mx + 14, y: ly - uiState.modalScrollY, w: mw - 28, h: 44, disabled: loading, layer: 'modal' });
    fillRound(ctx, mx + 14, ly, mw - 28, 44, 6, loading ? 'rgba(255,255,255,0.04)' : 'rgba(255,191,102,0.16)');
    strokeRound(ctx, mx + 14, ly, mw - 28, 44, 6, loading ? T.line : T.amber, 1);
    text(ctx, '再来一局（回整备屏选深度 / 出身 / 协议） →', mx + 14, ly + 12, mw - 28, 14, loading ? T.dim : T.amber, { align: 'center', weight: 'bold' });
    ly += 52;
    buttons.push({ act: 'restart', x: mx + 14, y: ly - uiState.modalScrollY, w: mw - 28, h: 40, disabled: false, layer: 'modal' });
    fillRound(ctx, mx + 14, ly, mw - 28, 40, 6, T.panel2);
    strokeRound(ctx, mx + 14, ly, mw - 28, 40, 6, T.line, 1);
    text(ctx, '更换出身', mx + 14, ly + 11, mw - 28, 13, T.text, { align: 'center' });
    ly += 48;
    buttons.push({ act: 'endHelp', x: mx + 14, y: ly - uiState.modalScrollY, w: mw - 28, h: 38, disabled: false, layer: 'modal' });
    fillRound(ctx, mx + 14, ly, mw - 28, 38, 6, T.panel2);
    strokeRound(ctx, mx + 14, ly, mw - 28, 38, 6, T.line, 1);
    text(ctx, '查看操作手册', mx + 14, ly + 10, mw - 28, 12, T.muted, { align: 'center' });
    ly += 46;
    if (adState.mock) {
      ly += text(ctx, IAA_TEXT.mockBadge, mx + 14, ly, mw - 28, 10, T.amber, { lineHeight: 14 }) + 6;
    }
    contentBottom = ly;
  }
  ctx.restore();
  uiState.modalScrollMax = Math.max(0, contentBottom - top - bodyH);
  uiState.modalScrollY = Math.max(0, Math.min(uiState.modalScrollMax, uiState.modalScrollY));
  if (uiState.modalScrollMax > 0) {
    const thumbH = Math.max(24, bodyH * (bodyH / contentBottom));
    const ty = top + (bodyH - thumbH) * (uiState.modalScrollY / uiState.modalScrollMax);
    fillRound(ctx, mx + mw - 10, ty, 2, thumbH, 1, 'rgba(255,191,102,0.45)');
  }
  if (modal === 'map' && uiState.mapConfirm) {
    _drawMapConfirm(ctx, s, uiState, T, mx, my, mw, mh, top, bodyH, buttons);
  }
}

/* V2.10：探索地图选择地点的二次确认弹窗（居中，不随内容滚动） */
function _drawMapConfirm(ctx, s, uiState, T, mx, my, mw, mh, top, bodyH, buttons) {
  const loc = locationById(uiState.mapConfirm) || LOCATIONS[0];
  const grp = layerOfLoc(loc);
  const high = isHighThreat(loc);
  const warn = high && !(s.higherAck && s.higherAck[grp.id]);
  const pts = sitePointsOf(loc);
  const seen = pts.filter(p => s.visited && s.visited[p.id]).length;
  const w2 = getWeather(s.weather);
  const satCost = 8 + (w2.extraSat || 0);
  const hydCost = 8 + (w2.extraHyd || 0);
  const ps = playerStats(s);
  const enemyLv = grp.id === 'well' ? 'Lv6–Lv7' : grp.id === 'corridor' ? 'Lv8–Lv9' : 'Lv9–Lv10';
  const titleStr = warn ? `高威胁区域 · ${grp.name}` : `确认前往「${loc.name}」？`;
  const subStr = warn
    ? `确认前往「${loc.name}」？危险 ${loc.danger}/10 · 已探明 ${seen}/${pts.length}`
    : `${grp.name} · 危险 ${loc.danger}/10 · 已探明 ${seen}/${pts.length}${loc.danger >= 6 ? ' · 高危' : ''}`;
  const infoStr = warn
    ? `敌人 ${enemyLv} · ${highTag(grp)} · 当前生命 ${s.hp}/${s.maxHp} · 属性合计 ${ps ? ps.con + ps.str + ps.agi + ps.per : '?'}`
    : '';
  const noteStr = warn
    ? '确认不扣行动点、不触发战斗；本局同层只需确认一次。'
    : '确认后进入出发准备，可选武器、护甲与最多 3 件道具；确认前不扣行动点。';
  const costStr = `本次消耗：1 行动点 · 饱食 -${satCost} · 水分 -${hydCost}${s.satiety <= 0 || s.hydration <= 0 ? ' · 饥渴透支 生命 -6/项' : ''}`;
  const padW = mw - 40 - 24;
  const hT = measureHeight(ctx, titleStr, padW, 14, { weight: 'bold', tight: true, lineHeight: 19 });
  const hS = measureHeight(ctx, subStr, padW, 10.5, { tight: true, lineHeight: 15 });
  const hI = infoStr ? measureHeight(ctx, infoStr, padW, 10, { tight: true, lineHeight: 14 }) : 0;
  const hN = measureHeight(ctx, noteStr, padW, 9.5, { tight: true, lineHeight: 13 });
  const hC = measureHeight(ctx, costStr, padW, 10.5, { tight: true, lineHeight: 14 });
  const ph = 12 + hT + 4 + hS + 3 + (hI ? hI + 3 : 0) + hN + 3 + hC + 10 + 42 + 12;
  const pw = mw - 40, px = mx + 20;
  const py = top + Math.max(4, (bodyH - ph) / 2);
  ctx.fillStyle = 'rgba(0,0,0,0.78)';
  ctx.fillRect(mx, my, mw, mh);
  fillRound(ctx, px, py, pw, ph, 8, T.panel2);
  strokeRound(ctx, px, py, pw, ph, 8, warn ? T.red : T.amber, 1.5);
  let ly = py + 12;
  ly += text(ctx, titleStr, px + 12, ly, padW, 14, warn ? T.red : T.amber, { weight: 'bold', tight: true, lineHeight: 19 }) + 4;
  ly += text(ctx, subStr, px + 12, ly, padW, 10.5, T.text, { tight: true, lineHeight: 15, maxLines: 2 }) + 3;
  if (infoStr) ly += text(ctx, infoStr, px + 12, ly, padW, 10, T.muted, { tight: true, lineHeight: 14, maxLines: 2 }) + 3;
  ly += text(ctx, noteStr, px + 12, ly, padW, 9.5, T.dim, { tight: true, lineHeight: 13, maxLines: 2 }) + 3;
  text(ctx, costStr, px + 12, ly, padW, 10.5, T.amber, { mono: true, tight: true, lineHeight: 14, maxLines: 2 });
  const by = py + ph - 54;
  const half = (padW - 10) / 2;
  const ov = [];
  _miniBtn(ctx, ov, T, px + 12, by, half, 42, { title: warn ? '先回地表' : '取消', enabled: true, act: 'mapConfirmCancel', payload: {}, scroll: 0, layer: 'modal' });
  _miniBtn(ctx, ov, T, px + 12 + half + 10, by, half, 42, { title: warn ? '仍然进入' : '进入准备', enabled: true, primary: true, act: 'mapConfirmGo', payload: { locId: loc.id }, scroll: 0, layer: 'modal' });
  buttons.length = 0;
  buttons.push(...ov);
}

function _drawMapContent(ctx, s, uiState, T, x, y, w, h, buttons) {
  const sc = uiState.modalScrollY || 0;
  /* 滚动性能：ctx 已 translate(0, -sc)，用可视上下边界裁剪视口外地块绘制；
     点位/探明/黑市状态每帧只汇总一次，避免 23 张卡各自重算 sitePointsOf 与全图点数 */
  const visTop = y + sc, visBot = visTop + h;
  const inView = (top, height) => top + height >= visTop && top <= visBot;
  /* V2.10：地图页签 [主地图] [隐藏] */
  const tab = uiState.mapTab === 'hidden' ? 'hidden' : 'main';
  const stats = new Map();
  let totalPoints = 0;
  const visited = s.visited || {};
  for (const l of LOCATIONS) {
    const pts = sitePointsOf(l);
    let seen = 0;
    for (const p of pts) if (visited[p.id]) seen++;
    stats.set(l.id, { seen, total: pts.length, merchant: pts.some(p => p.kind === 'merchant'), pts });
    totalPoints += pts.length;
  }
  const arch0 = V10.loadArchive();
  const hiddenN = V10.HIDDEN_ORDER.filter(k => arch0.hiddenFound && arch0.hiddenFound[k]).length;
  const tabW = (w - 8) / 2, tabH = 32;
  const tabs = [
    { id: 'main', label: `主地图 · 23 地点 / ${totalPoints} 点` },
    { id: 'hidden', label: `隐藏 · 发现 ${hiddenN}/5` }
  ];
  tabs.forEach((t, i) => {
    const tx = x + i * (tabW + 8);
    const on = tab === t.id;
    fillRound(ctx, tx, y, tabW, tabH, 5, on ? 'rgba(255,191,102,0.18)' : T.panel2);
    strokeRound(ctx, tx, y, tabW, tabH, 5, on ? T.amber : T.line, on ? 1.5 : 1);
    text(ctx, t.label, tx, y + 9, tabW, 11, on ? T.amber : T.muted, { align: 'center', weight: 'bold', tight: true, maxLines: 1 });
    buttons.push({ act: 'mapTab', tab: t.id, x: tx, y: y - sc, w: tabW, h: tabH, disabled: false, layer: 'modal' });
  });
  const y0 = y + tabH + 10;
  if (tab === 'hidden') return _drawHiddenTab(ctx, s, uiState, T, x, y0, w, h, buttons);

  let totalSeen = 0;
  for (const v of stats.values()) totalSeen += v.seen;
  let ly = y0;
  ly += text(ctx, '四层 23 个地点从第 1 日起全部可进；深层只作高威胁确认，不是门票。全清后仍可进入，但本局无新点、无奖励。', x, ly, w, 10, T.dim, { tight: true, lineHeight: 14, maxLines: 3 }) + 2;
  ly += text(ctx, `本局探索进度 ${totalSeen} / ${totalPoints}${s.ap < 1 ? ' · 行动点不足，先结束白昼' : ''}`, x, ly, w, 11, T.amber, { mono: true, tight: true, maxLines: 1 }) + 8;
  if (!uiState.mapSelected) uiState.mapSelected = (s.flags && s.flags.lastMapLoc) || LOCATIONS[0].id;
  const colW = (w - 10) / 2, tileH = 52;
  for (const grp of LAYER_GROUPS) {
    const locs = LOCATIONS.filter(grp.test);
    if (!locs.length) continue;
    const high = grp.id !== 'surface';
    text(ctx, `${grp.name} · ${grp.sub}`, x, ly, w, 10.5, high ? T.red : T.amber, { weight: 'bold', tight: true, maxLines: 1 });
    ly += 16;
    locs.forEach((loc, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const tx = x + col * (colW + 10), ty = ly + row * (tileH + 6);
      const selected = uiState.mapSelected === loc.id;
      const st = stats.get(loc.id) || { seen: 0, total: 0, merchant: false };
      const seen = st.seen, total = st.total;
      const done = seen >= total;
      const merchantHere = st.merchant;
      /* 命中登记不受裁剪影响：滑出屏幕的点位照常参与命中，滑回即可点 */
      buttons.push({ act: 'mapSelect', locId: loc.id, x: tx, y: ty - sc, w: colW, h: tileH, disabled: false, layer: 'modal' });
      if (!inView(ty, tileH)) return;
      fillRound(ctx, tx, ty, colW, tileH, 5, selected ? 'rgba(255,191,102,0.16)' : T.panel2);
      strokeRound(ctx, tx, ty, colW, tileH, 5, selected ? T.amber : (high ? 'rgba(255,124,102,0.35)' : T.line), selected ? 1.5 : 1);
      text(ctx, `${loc.code} ${loc.name}`, tx + 8, ty + 6, colW - 16, 12, selected ? T.amber : T.text, { weight: 'bold', tight: true, maxLines: 1 });
      text(ctx, `危险 ${loc.danger}/10 · ${total} 点${high ? ' · 高威胁' : ''}`, tx + 8, ty + 22, colW - 16, 9.5, loc.danger >= 6 ? T.red : loc.danger >= 4 ? T.amber : T.muted, { mono: true, tight: true, maxLines: 1 });
      text(ctx, done ? (merchantHere ? '全部探明 · 黑市仍开放' : '本局已全部探明') : `已探明 ${seen}/${total}${high ? ' · ' + highTag(grp) : ''}`, tx + 8, ty + 36, colW - 16, 9, done ? T.green : T.dim, { tight: true, maxLines: 1 });
    });
    ly += Math.ceil(locs.length / 2) * (tileH + 6) + 8;
  }

  const loc = locationById(uiState.mapSelected) || LOCATIONS[0];
  const w2 = getWeather(s.weather);
  const satCost = 8 + (w2.extraSat || 0);
  const hydCost = 8 + (w2.extraHyd || 0);
  const stSel = stats.get(loc.id) || { seen: 0, total: 0, merchant: false };
  const selPts = stSel.pts;
  const seen = stSel.seen, total = stSel.total;
  const done = seen >= total;
  const merchantHere = stSel.merchant;
  const high = isHighThreat(loc);
  const grp = layerOfLoc(loc);
  fillRound(ctx, x, ly, w, 1, 0, T.line);
  ly += 8;
  text(ctx, `${loc.name} · ${loc.en}`, x, ly, w, 13, T.amber, { weight: 'bold', tight: true, maxLines: 1 });
  ly += 20;
  ly += text(ctx, `危险 ${loc.danger}/10 · ${total} 个常规探索点${merchantHere ? '（另含黑市商人）' : ''}${high ? ` · ${grp.name} · ${highTag(grp)}` : ''}`, x, ly, w, 10.5, loc.danger >= 6 ? T.red : T.amber, { mono: true, tight: true, lineHeight: 15, maxLines: 2 }) + 4;
  ly += text(ctx, loc.desc, x, ly, w, 11, T.muted, { lineHeight: 16 }) + 6;
  const visitedNames = (selPts || sitePointsOf(loc)).filter(p => visited[p.id]).map(p => p.name);
  ly += text(ctx, `探索记录 ${seen}/${total}：${visitedNames.length ? visitedNames.join('、') : `尚有 ${total} 处未探明`}`, x, ly, w, 10, T.dim, { tight: true, lineHeight: 15, maxLines: 3 }) + 6;
  ly += text(ctx, `消耗：1 行动点 · 饱食 -${satCost} · 水分 -${hydCost}${s.satiety <= 0 || s.hydration <= 0 ? ' · 饥渴透支 生命 -6/项' : ''}`, x, ly, w, 10, T.dim, { tight: true, maxLines: 1 }) + 3;
  ly += text(ctx, '首处探索点已包含在本次出发中；继续探索每处 −1 行动点 · 出发前可携带至多 3 件道具', x, ly, w, 10, T.amber, { tight: true, maxLines: 2 }) + 8;

  const canGo = s.phase === 'day' && s.ap >= 1 && s.ui.stage.type === 'camp';
  /* V2.10：二次确认改为居中弹窗（_drawMapConfirm），内容区不再内嵌确认块 */
  buttons.push({ act: 'mapGo', locId: loc.id, x, y: ly - sc, w, h: 40, disabled: !canGo, layer: 'modal' });
  fillRound(ctx, x, ly, w, 40, 6, canGo ? 'rgba(255,191,102,0.16)' : 'rgba(255,255,255,0.03)');
  strokeRound(ctx, x, ly, w, 40, 6, canGo ? T.amber : T.line, 1);
  const goLabel = canGo ? (high ? `前往「${loc.name}」（高威胁 · 需确认） →` : `前往「${loc.name}」 →`)
    : (done ? '本局已全部探明（仍需白昼且有行动点）' : '仅白昼且有行动点时可外出');
  text(ctx, goLabel, x, ly + 11, w, 13, canGo ? T.amber : T.dim, { align: 'center', weight: 'bold' });
  return ly + 40;
}

function highTag(grp) {
  if (grp.id === 'well') return '建议成长 第 8 日晨';
  if (grp.id === 'corridor') return '建议成长 第 15 日晨';
  return '建议成长 第 22 日晨';
}

function _drawHiddenTab(ctx, s, uiState, T, x, y, w, h, buttons) {
  const sc = uiState.modalScrollY || 0;
  const hv = V10.hiddenView(s);
  let ly = y;
  ly += text(ctx, '隐藏地图是主图之外的独立探索线：5 图 / 15 点 / 5 守卫 / 5 宝箱，不计入 107 条主档与 R 级，只给局内资源与隐藏发现。', x, ly, w, 10, T.dim, { tight: true, lineHeight: 14 }) + 3;
  ly += text(ctx, `隐藏发现 ${hv.discovered}/5${hv.title ? ' · 称号「' + hv.title + '」' : ' · 五图全清授予「寻秘者」'} · 本局无籍者记号 ${hiddenMarksOf(s)}/3`, x, ly, w, 10.5, hv.discovered >= 5 ? T.green : T.amber, { tight: true, lineHeight: 15 }) + 8;
  const canEnterBase = s.phase === 'day' && s.ap >= 1 && s.ui.stage.type === 'camp';
  const visTop = y + sc, visBot = visTop + h;
  for (const it of hv.list) {
    const h = 118;
    const btnEnabled = it.available && canEnterBase && !it.cleared;
    if (ly + h >= visTop && ly <= visBot) {
      fillRound(ctx, x, ly, w, h, 6, it.available ? 'rgba(255,191,102,0.07)' : 'rgba(255,255,255,0.025)');
      strokeRound(ctx, x, ly, w, h, 6, it.available ? 'rgba(255,191,102,0.5)' : T.line, 1);
      text(ctx, it.available ? `${it.id} ${it.name}` : `${it.id} · 未解锁`, x + 10, ly + 7, w - 108, 12.5, it.available ? T.amber : T.dim, { weight: 'bold', tight: true, maxLines: 1 });
      text(ctx, it.available ? `守卫 ${it.guardLabel} · 宝箱 ${it.chestLabel}` : '条件未满足（不剧透守卫与奖励）', x + 10, ly + 24, w - 108, 9.5, it.available ? T.muted : T.dim, { tight: true, maxLines: 1 });
      text(ctx, it.available ? it.desc : it.cond.text, x + 10, ly + 40, w - 108, 9.5, it.available ? T.muted : T.amber, { tight: true, lineHeight: 13, maxLines: 2 });
      const progress = `隐藏点 ${it.pointsDone}/3 · 守卫${it.guardDefeated ? '已击败' : '未击败'} · 宝箱${it.chestOpened ? '已开' : '未开'}${it.cleared ? ' · 本局已清空' : ''}${it.permanent ? ' · 已永久记录' : ''}`;
      text(ctx, progress, x + 10, ly + 74, w - 20, 9, it.cleared ? T.green : T.dim, { tight: true, maxLines: 1 });
      if (!it.available) text(ctx, it.cond.text, x + 10, ly + 90, w - 20, 9.5, T.amber, { tight: true, lineHeight: 13, maxLines: 2 });
      _miniBtn(ctx, buttons, T, x + w - 96, ly + 38, 86, 40, {
        title: it.cleared ? '已清空' : it.available ? (canEnterBase ? '进入 · 1 AP' : '需白昼 AP') : '未解锁',
        hint: btnEnabled ? '首点含在进入费用中' : '',
        enabled: btnEnabled, primary: btnEnabled, act: 'hiddenEnter', payload: { mapId: it.id }, scroll: sc
      });
    } else if (btnEnabled) {
      buttons.push({ act: 'hiddenEnter', mapId: it.id, x: x + w - 96, y: ly + 38 - sc, w: 86, h: 40, disabled: false, layer: 'modal' });
    }
    ly += h + 8;
  }
  return ly;
}

/* ============================================================
   V2.10 档案室弹窗（modal = 'archive'）
   ============================================================ */
function _drawArchiveContent(ctx, s, uiState, T, mx, top, mw, buttons) {
  const av = V10.archiveView();
  const padX = mx + 14, cw = mw - 28;
  let ly = top;
  ly += text(ctx, `${av.rank.label} ${av.rank.title} · 档案值 ${av.xp} / ${av.totalPoints} · 已归档 ${av.totalDone}/${av.total} 条`, padX, ly, cw, 12, T.amber, { weight: 'bold', tight: true, lineHeight: 16 }) + 2;
  ly += text(ctx, av.rank.next != null ? `下一级需 ${av.rank.next} 分，还差 ${av.rank.toNext} 分 · 本局整备位 ${av.slots}` : '已达成 R10 · 长夜归档员', padX, ly, cw, 10, T.muted, { tight: true, lineHeight: 15 }) + 6;
  fillRound(ctx, padX, ly, cw, 8, 4, 'rgba(255,255,255,0.07)');
  fillRound(ctx, padX, ly, Math.max(3, cw * av.rank.progress), 8, 4, T.amber);
  ly += 16;

  ly += text(ctx, '六库收藏（首次归档给分；107 条 / 1332 分）', padX, ly, cw, 11, T.amber, { weight: 'bold', tight: true }) + 4;
  for (const lib of av.libs) {
    ly += text(ctx, `${lib.name} ${lib.done}/${lib.total} · 已得 ${lib.pts} 分`, padX, ly, cw, 10.5, lib.done >= lib.total ? T.green : T.text, { weight: 'bold', tight: true }) + 2;
    for (const e of lib.items) {
      ly += text(ctx, `${e.done ? '■' : '□'} ${e.name}${e.deep ? '（深层）' : ''} · ${e.pts} 分`, padX + 8, ly, cw - 8, 9.5, e.done ? T.muted : T.dim, { tight: true, lineHeight: 13, maxLines: 1 });
    }
    ly += 6;
  }

  ly += text(ctx, 'R1–R10 阈值与解锁（全部从首日可见，未达成显示未归档）', padX, ly, cw, 11, T.amber, { weight: 'bold', tight: true }) + 4;
  for (const r of av.ranks) {
    ly += text(ctx, `${r.reached ? '●' : '○'} R${r.rank} ${r.title} · ${r.need} 分 · ${r.note}`, padX + 2, ly, cw - 4, 9.5, r.reached ? T.green : T.dim, { tight: true, lineHeight: 14 }) + 1;
  }
  ly += 8;

  ly += text(ctx, `整备协议（新局整备时选择 · 当前整备位 ${av.slots} 个 · 每种每局最多 1 个）`, padX, ly, cw, 11, T.amber, { weight: 'bold', tight: true, lineHeight: 16 }) + 4;
  for (const p of av.protocols) {
    ly += text(ctx, `${p.unlocked ? '●' : '○'} ${p.name}：${p.desc}（${p.costDesc}）· ${p.unlocked ? '已解锁' : '未解锁：' + p.unlockText}`, padX + 2, ly, cw - 4, 9.5, p.unlocked ? T.muted : T.dim, { tight: true, lineHeight: 14 }) + 2;
  }
  ly += 8;

  const cleared = V10.DEPTH_ORDER.filter(d => av.clearedByDepth[d]);
  ly += text(ctx, `已通过最终日：${cleared.length ? cleared.map(d => `${V10.DEPTHS[d].key} ${V10.DEPTHS[d].name}`).join('、') : '尚无'}`, padX, ly, cw, 10, T.muted, { tight: true, lineHeight: 15 }) + 2;
  const recs = V10.ORIGIN_ORDER_V10.filter(id => av.originRecords[id]).map(id => (ORIGINS[id] || V10.ORIGINS_EXTRA[id] || {}).name || id);
  ly += text(ctx, `出身记录：${recs.length ? recs.join('、') : '尚无（以某出身完成任一最终结局后写入）'}`, padX, ly, cw, 10, T.muted, { tight: true, lineHeight: 15, maxLines: 2 }) + 2;
  const hid = V10.HIDDEN_ORDER.filter(k => av.hiddenFound[k]);
  ly += text(ctx, `隐藏发现 ${av.hiddenDiscovered}/5：${hid.length ? hid.map(k => `${k} ${V10.HIDDEN_MAPS[k].name}`).join('、') : '尚无'}`, padX, ly, cw, 10, T.muted, { tight: true, lineHeight: 15, maxLines: 2 }) + 8;
  return ly;
}

/* ============================================================
   V2.10 开局整备屏（uiState.prep）：7 出身 / D1–D4 / 整备协议
   ============================================================ */
export function drawPrep(ctx, view, prep, uiState = {}, capsuleBox = null) {
  const VH = view.h;
  const T = THEME.day;
  const buttons = [];
  uiState.buttons = buttons;
  uiState.view = { w: VW, h: VH };
  const bg = ctx.createLinearGradient(0, 0, 0, VH);
  bg.addColorStop(0, T.skyA);
  bg.addColorStop(0.42, T.skyB);
  bg.addColorStop(0.8, T.bg);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VW, VH);

  const arch = V10.loadArchive();
  const av = V10.archiveView();
  if (!V10.depthUnlocked(prep.depth, arch)) prep.depth = 1;
  if (!V10.originUnlocked(prep.origin, arch)) prep.origin = 'scav';
  const slots = av.slots;
  if (prep.protocols.length > slots) prep.protocols = prep.protocols.slice(0, slots);
  prep.protocols = prep.protocols.filter(pid => {
    const p = V10.PROTOCOLS[pid];
    return p && V10.protocolUnlocked(p, arch);
  });

  /* V2.10 流程修正二轮：第 1 步同屏选深度 + 协议，第 2 步进入出发页面（摘要 + 确认出发）；出身只在独立的选择层出现 */
  const picker = Boolean(prep.picker);
  const step = prep.step === 'depart' ? 'depart' : 'setup';
  const o = ORIGINS[prep.origin];
  const dep = V10.DEPTHS[prep.depth];

  text(ctx, picker ? '更换出身 · CHANGE ORIGIN' : step === 'setup' ? '出发前整备 · 第 1 / 2 步 · 深度与协议' : '出发前整备 · 第 2 / 2 步 · 确认出发', 14, 12, VW - 28, 10, T.amber, { mono: true, tight: true });
  text(ctx, picker ? '更换出身' : step === 'setup' ? '选择深度与整备协议' : '出发确认', 14, 26, VW - 28, 18, T.text, { weight: 'bold', tight: true });
  text(ctx, `${av.rank.label} ${av.rank.title} · 档案值 ${av.xp} · 整备位 ${slots}`, 14, 52, VW - 28, 10, T.muted, { mono: true, tight: true, maxLines: 1 });

  const bodyTop = 72;
  const footerH = 76;
  const bodyH = VH - bodyTop - footerH;
  uiState.prepRect = { x: 0, y: bodyTop, w: VW, h: bodyH };
  if (!Number.isFinite(uiState.prepScrollY)) uiState.prepScrollY = 0;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, bodyTop, VW, bodyH);
  ctx.clip();
  ctx.translate(0, -uiState.prepScrollY);
  const sc = uiState.prepScrollY;
  const px = 12, cw = VW - 24;
  let ly = bodyTop + 4;

  if (picker) {
    /* ---------- 更换出身（独立选择层，7 名） ---------- */
    let unlockedCount = 0;
    for (const id of V10.ORIGIN_ORDER_V10) if (V10.originUnlocked(id, arch)) unlockedCount += 1;
    text(ctx, `已解锁 ${unlockedCount} / 7 · 点名即切换并回到整备；未解锁的出身完成对应深度最终日后可选`, px, ly, cw, 10, T.muted, { tight: true, lineHeight: 14, maxLines: 2 });
    ly += 26;
    for (const id of V10.ORIGIN_ORDER_V10) {
      const item = ORIGINS[id];
      if (!item) continue;
      const unlocked = V10.originUnlocked(id, arch);
      const sel = prep.origin === id;
      const h = 62;
      fillRound(ctx, px, ly, cw, h, 6, sel ? 'rgba(255,191,102,0.16)' : unlocked ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.02)');
      strokeRound(ctx, px, ly, cw, h, 6, sel ? T.amber : T.line, sel ? 1.5 : 1);
      text(ctx, `${sel ? '●' : '○'} ${item.name}${unlocked ? '' : ' · 未解锁'}`, px + 10, ly + 7, cw - 20, 12, sel ? T.amber : unlocked ? T.text : T.dim, { weight: 'bold', tight: true, maxLines: 1 });
      const a = item.attrs || ATTR_DEFAULTS[id] || { con: 5, str: 5, agi: 6, per: 5 };
      const sub1 = unlocked ? `体${a.con} 力${a.str} 敏${a.agi} 感${a.per} · 生命 ${item.hp + a.con} · 被动 ${item.perkName || ''}` : V10.originUnlockText(id);
      text(ctx, sub1, px + 10, ly + 26, cw - 20, 9.5, unlocked ? T.muted : T.dim, { tight: true, maxLines: 1 });
      text(ctx, unlocked ? (item.perkDesc || '') : '完成对应深度后可选', px + 10, ly + 41, cw - 20, 8.5, T.dim, { tight: true, lineHeight: 11, maxLines: 1 });
      buttons.push({ act: 'prepOrigin', originId: id, x: px, y: ly - sc, w: cw, h, disabled: false, layer: 'prep' });
      ly += h + 6;
    }
  } else if (step === 'setup') {
    /* ---------- 第 1 步：流放深度 + 整备协议（同屏选择，顶部为出身摘要） ---------- */
    const a = (o && o.attrs) || ATTR_DEFAULTS[prep.origin] || { con: 5, str: 5, agi: 6, per: 5 };
    const cardH = 54;
    fillRound(ctx, px, ly, cw, cardH, 6, 'rgba(255,255,255,0.04)');
    strokeRound(ctx, px, ly, cw, cardH, 6, T.line, 1);
    text(ctx, `出身 · ${o ? o.name : ''}`, px + 10, ly + 6, cw - 84, 12, T.text, { weight: 'bold', tight: true, maxLines: 1 });
    text(ctx, `体${a.con} 力${a.str} 敏${a.agi} 感${a.per} · 生命 ${(o ? o.hp : 100) + (a.con || 0)} · 被动 ${(o && o.perkName) || ''}`, px + 10, ly + 26, cw - 84, 9.5, T.muted, { tight: true, maxLines: 1 });
    const chg = '更换 →';
    text(ctx, chg, px + cw - 72, ly + 18, 62, 10, T.amber, { align: 'center', weight: 'bold', tight: true });
    buttons.push({ act: 'prepOriginOpen', x: px, y: ly - sc, w: cw, h: cardH, disabled: false, layer: 'prep' });
    ly += cardH + 10;

    text(ctx, '流放深度 · 前一层最终日成功后解锁下一层；第 7 / 14 / 21 夜自动续行，不在中途结算', px, ly, cw, 10, T.muted, { tight: true, lineHeight: 14, maxLines: 2 });
    ly += 22;
    for (const d of V10.DEPTH_ORDER) {
      const d2 = V10.DEPTHS[d];
      const unlocked = V10.depthUnlocked(d, arch);
      const sel = prep.depth === d;
      const h = 58;
      fillRound(ctx, px, ly, cw, h, 6, sel ? 'rgba(255,191,102,0.16)' : unlocked ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.02)');
      strokeRound(ctx, px, ly, cw, h, 6, sel ? T.amber : T.line, sel ? 1.5 : 1);
      text(ctx, `${sel ? '●' : '○'} D${d} ${d2.name} · ${d2.finalDay} 日`, px + 10, ly + 6, cw - 20, 12.5, sel ? T.amber : unlocked ? T.text : T.dim, { weight: 'bold', tight: true, maxLines: 1 });
      const sub = unlocked
        ? `最终夜 ${d2.bossName}（战力 ${d2.bossPower}）· 已解锁`
        : `未解锁：完成 ${V10.DEPTHS[d - 1].key} ${V10.DEPTHS[d - 1].name} 最终日成功`;
      text(ctx, sub, px + 10, ly + 28, cw - 20, 9.5, unlocked ? T.muted : T.dim, { tight: true, maxLines: 2 });
      buttons.push({ act: 'prepDepth', depth: d, x: px, y: ly - sc, w: cw, h, disabled: false, layer: 'prep' });
      ly += h + 6;
    }

    ly += 6;
    text(ctx, `整备协议（可选）· 已选 ${prep.protocols.length}/${slots} · 整备位 R1:1 / R5:2 / R7:3`, px, ly, cw, 10, T.muted, { tight: true, maxLines: 1 });
    ly += 18;
    for (const p of av.protocols) {
      const sel = prep.protocols.includes(p.id);
      const h = 46;
      fillRound(ctx, px, ly, cw, h, 5, sel ? 'rgba(255,191,102,0.14)' : 'rgba(255,255,255,0.03)');
      strokeRound(ctx, px, ly, cw, h, 5, sel ? T.amber : T.line, sel ? 1.5 : 1);
      text(ctx, `${sel ? '■' : '□'} ${p.name} · ${p.desc}（${p.costDesc}）`, px + 10, ly + 7, cw - 20, 10.5, p.unlocked ? (sel ? T.amber : T.text) : T.dim, { weight: 'bold', tight: true, maxLines: 1 });
      const sub = p.unlocked ? (sel ? '已选 · 再次点击取消' : '点击选择') : `未解锁：${p.unlockText}`;
      text(ctx, sub, px + 10, ly + 25, cw - 20, 9, p.unlocked ? T.muted : T.dim, { tight: true, maxLines: 1 });
      buttons.push({ act: 'prepProtocol', pid: p.id, x: px, y: ly - sc, w: cw, h, disabled: false, layer: 'prep' });
      ly += h + 5;
    }
    ly += 2;
    text(ctx, '协议先扣成本再叠加效果；点「下一步」查看出发摘要并确认出发。', px, ly, cw, 9.5, T.dim, { tight: true, lineHeight: 13, maxLines: 2 });
    ly += 20;
  } else {
    /* ---------- 第 2 步：出发页面（出发摘要 + 确认出发） ---------- */
    fillRound(ctx, px, ly, cw, 46, 6, 'rgba(255,191,102,0.10)');
    strokeRound(ctx, px, ly, cw, 46, 6, T.amber, 1);
    text(ctx, `${dep.key} ${dep.name} · ${dep.finalDay} 日`, px + 10, ly + 6, cw - 20, 12.5, T.amber, { weight: 'bold', tight: true, maxLines: 1 });
    text(ctx, `最终夜 ${dep.bossName}（战力 ${dep.bossPower}）· 开局第 1 日`, px + 10, ly + 25, cw - 20, 9.5, T.muted, { tight: true, maxLines: 1 });
    ly += 46 + 8;

    if (o) {
      const a = o.attrs || ATTR_DEFAULTS[prep.origin] || { con: 5, str: 5, agi: 6, per: 5 };
      fillRound(ctx, px, ly, cw, 62, 6, 'rgba(255,255,255,0.04)');
      strokeRound(ctx, px, ly, cw, 62, 6, T.line, 1);
      text(ctx, `出身 · ${o.name}`, px + 10, ly + 6, cw - 20, 11.5, T.text, { weight: 'bold', tight: true, maxLines: 1 });
      text(ctx, `体${a.con} 力${a.str} 敏${a.agi} 感${a.per} · 生命 ${o.hp + a.con} · 被动 ${o.perkName}`, px + 10, ly + 24, cw - 20, 9.5, T.muted, { tight: true, maxLines: 1 });
      text(ctx, `${o.perkDesc}`, px + 10, ly + 41, cw - 20, 8.5, T.dim, { tight: true, maxLines: 1 });
      ly += 62 + 8;
    }

    const picked = prep.protocols.map(pid => V10.PROTOCOLS[pid]).filter(Boolean);
    const listH = 28 + Math.max(1, picked.length) * 30;
    fillRound(ctx, px, ly, cw, listH, 6, 'rgba(255,255,255,0.04)');
    strokeRound(ctx, px, ly, cw, listH, 6, T.line, 1);
    text(ctx, `整备协议 · 已选 ${picked.length}/${slots}`, px + 10, ly + 7, cw - 20, 11, T.amber, { weight: 'bold', tight: true, maxLines: 1 });
    if (!picked.length) {
      text(ctx, '未选协议（可在上一步点「返回修改」选择）', px + 10, ly + 30, cw - 20, 9.5, T.dim, { tight: true, maxLines: 1 });
    } else {
      let py = ly + 28;
      for (const pr of picked) {
        text(ctx, `· ${pr.name}（${pr.costDesc}）`, px + 10, py, cw - 20, 10, T.text, { weight: 'bold', tight: true, maxLines: 1 });
        text(ctx, pr.desc, px + 10, py + 13, cw - 20, 8.5, T.muted, { tight: true, maxLines: 1 });
        py += 30;
      }
    }
    ly += listH + 8;

    if (o) {
      const kit = { ...(o.kit || {}) };
      for (const pr of picked) {
        for (const k of Object.keys(pr.cost || {})) kit[k] = Math.max(0, (kit[k] || 0) - pr.cost[k]);
        for (const k of Object.keys(pr.fx || {})) {
          if (k === 'oldCloth') continue;
          kit[k] = Math.min(k === 'water' ? 9 : k === 'ammo' ? 30 : 9, (kit[k] || 0) + pr.fx[k]);
        }
      }
      fillRound(ctx, px, ly, cw, 76, 6, T.panel2);
      strokeRound(ctx, px, ly, cw, 76, 6, T.line, 1);
      text(ctx, '出发摘要 · 初始物资（协议成本已扣除）', px + 10, ly + 7, cw - 20, 10.5, T.amber, { weight: 'bold', tight: true, maxLines: 1 });
      text(ctx, `口粮 ${kit.food || 0} · 净水 ${kit.water || 0} · 急救包 ${kit.med || 0} · 9mm ${kit.ammo || 0} · 废铁 ${kit.scrap || 0} · 元件 ${kit.parts || 0} · 瓶盖 ${kit.caps || 0} · 生锈铁管 / 无甲`, px + 10, ly + 26, cw - 20, 9.5, T.muted, { tight: true, lineHeight: 13, maxLines: 2 });
      text(ctx, '确认出发后立即进入第 1 日白昼营地；每日清晨自动保存。', px + 10, ly + 55, cw - 20, 8.5, T.dim, { tight: true, maxLines: 1 });
      ly += 76 + 4;
    }
  }
  ctx.restore();
  uiState.prepScrollMax = Math.max(0, ly - bodyTop - bodyH);
  uiState.prepScrollY = Math.max(0, Math.min(uiState.prepScrollMax, uiState.prepScrollY));
  if (uiState.prepScrollMax > 0) {
    const thumbH = Math.max(24, bodyH * (bodyH / (ly - bodyTop)));
    const ty = bodyTop + (bodyH - thumbH) * (uiState.prepScrollY / uiState.prepScrollMax);
    fillRound(ctx, VW - 4, ty, 2, thumbH, 1, 'rgba(255,191,102,0.45)');
  }
  const fy = VH - 64;
  fillRound(ctx, 0, VH - footerH, VW, footerH, 0, T.bg);
  ctx.fillStyle = T.line;
  ctx.fillRect(0, VH - footerH, VW, 1);
  if (picker) {
    _miniBtn(ctx, buttons, T, 12, fy, VW - 24, 46, { title: '返回整备', hint: '保持当前出身不变', enabled: true, act: 'prepOriginClose', payload: {}, scroll: 0, layer: 'prep' });
  } else if (step === 'setup') {
    _miniBtn(ctx, buttons, T, 12, fy, 96, 46, { title: '返回', hint: '回到出身选择', enabled: true, act: 'prepBack', payload: {}, scroll: 0, layer: 'prep' });
    _miniBtn(ctx, buttons, T, 116, fy, VW - 128, 46, {
      title: '下一步 · 出发确认 →',
      hint: `${dep.key} ${dep.name} · ${dep.finalDay} 日 · 协议 ${prep.protocols.length}/${slots}`,
      enabled: true, primary: true, act: 'prepStep', payload: { step: 'depart' }, scroll: 0, layer: 'prep'
    });
  } else {
    _miniBtn(ctx, buttons, T, 12, fy, 96, 46, { title: '← 返回修改', hint: '调整深度 / 协议', enabled: true, act: 'prepStep', payload: { step: 'setup' }, scroll: 0, layer: 'prep' });
    _miniBtn(ctx, buttons, T, 116, fy, VW - 128, 46, {
      title: `确认出发 · ${dep.key} ${dep.name} →`,
      hint: `${o ? o.name : ''} · 协议 ${prep.protocols.length}/${slots} · 进入第 1 日`,
      enabled: true, primary: true, act: 'prepStart', payload: {}, scroll: 0, layer: 'prep'
    });
  }
  return buttons;
}

/* ============================================================
   V2.5 属性 · 庇护所分配弹窗内容（modal = 'attr'）
   ============================================================ */
function _drawAttrContent(ctx, s, uiState, T, mx, top, mw, buttons) {
  const v = attrView(s);
  if (!v) return top;
  const padX = mx + 14, cw = mw - 28;
  const sc = uiState.modalScrollY || 0;
  let ly = top;
  ly += text(ctx, `剩余属性点 ${v.points} / 每晨 1 点（第 2–7 日，共 ${v.pointsTotal} 点）`, padX, ly, cw, 12, v.points > 0 ? T.amber : T.muted, { weight: 'bold', tight: true }) + 4;
  ly += text(ctx, v.canAlloc
    ? '在此分配 1 点：体质提升生命上限与护甲；力量提升近战与格挡；敏捷提升先手、闪避与反击；感知提升远程与暴击 / 爆头。'
    : '当前不可分配：属性点只能在白昼营地、非战斗状态下分配。', padX, ly, cw, 10, T.muted, { tight: true, lineHeight: 15 }) + 8;
  for (const a of v.attrs) {
    const rh = 76;
    fillRound(ctx, padX, ly, cw, rh, 5, 'rgba(255,255,255,0.035)');
    strokeRound(ctx, padX, ly, cw, rh, 5, T.line, 1);
    text(ctx, `${a.label}  ${a.value}`, padX + 8, ly + 6, cw - 100, 13, T.text, { weight: 'bold', tight: true });
    text(ctx, a.desc, padX + 8, ly + 25, cw - 92, 9.5, T.muted, { tight: true, lineHeight: 13, maxLines: 3 });
    _miniBtn(ctx, buttons, T, padX + cw - 72, ly + 19, 64, 38, {
      title: '+1', hint: a.canAdd ? '' : (v.points > 0 ? '不可分配' : '无点数'), enabled: a.canAdd, primary: a.canAdd,
      act: 'allocAttr', payload: { key: a.key }, scroll: sc
    });
    ly += rh + 8;
  }
  const st = v.stats;
  ly += 4;
  ly += text(ctx, `当前战斗面板：生命 ${st.maxHp} · 护甲 ${st.armorTotal}（体质 ${st.con} + 装备 ${st.armorValue}） · 先手 ${st.initiative} · 近战 +${st.meleeBonus} · 远程 +${st.rangedBonus}`, padX, ly, cw, 10, T.muted, { tight: true, lineHeight: 15 }) + 3;
  ly += text(ctx, `闪避 ${pct(st.dodge)} · 格挡 ${pct(st.block)} · 反击 ${pct(st.counter)} · 暴击 / 爆头 ${pct(st.crit)}（装备护甲的加成在出发准备中体现）`, padX, ly, cw, 10, T.dim, { tight: true, lineHeight: 15 }) + 8;
  return ly;
}

/* ============================================================
   V2.2 出发准备弹窗内容（modal = 'depart'）
   ============================================================ */
function _drawDepartContent(ctx, s, uiState, T, mx, top, mw, buttons) {
  const d = uiState.depart;
  if (!d) return top;
  const info = departureInfo(d.locId, s);
  if (!info) return top;
  const padX = mx + 14, cw = mw - 28;
  const sc = uiState.modalScrollY || 0;
  let ly = top;
  ly += text(ctx, `${info.locCode} ${info.locName} · 危险度 ${info.danger}/5`, padX, ly, cw, 15, T.text, { weight: 'bold', tight: true }) + 5;
  ly += text(ctx, `出发消耗：1 行动点 · 饱食 -${info.satCost} · 水分 -${info.hydCost} · 当前 AP ${info.ap} · 9mm ${info.ammo}`, padX, ly, cw, 10, T.muted, { tight: true, lineHeight: 15 }) + 3;
  ly += text(ctx, `点位完成后遭遇概率 ${Math.round(encounterChance(info.danger) * 100)}% · 战斗撤退成功率 ${Math.round(retreatChance(info.danger) * 100)}%`, padX, ly, cw, 10, T.dim, { tight: true, lineHeight: 15 }) + 8;
  /* V2.5 PATCH BEGIN · 属性与战斗面板摘要（随护甲选择实时刷新） */
  const base = info.stats;
  const selArmorObj = d.armorId ? ARMORS[d.armorId] : null;
  const armorVal = selArmorObj ? selArmorObj.armor : 0;
  const initMod = selArmorObj ? (selArmorObj.init || 0) : 0;
  ly += text(ctx, `当前属性：体质 ${base.con} · 力量 ${base.str} · 敏捷 ${base.agi} · 感知 ${base.per}（总 ${base.total}）`, padX, ly, cw, 10, T.muted, { tight: true, lineHeight: 15 }) + 2;
  ly += text(ctx, `战斗面板：生命 ${base.maxHp} · 护甲 ${base.con + armorVal}（体质 ${base.con} + 装备 ${armorVal}） · 先手 ${base.agi + initMod} · 闪避 ${pct(base.dodge)} · 格挡 ${pct(base.block)} · 反击 ${pct(base.counter)} · 暴击 / 爆头 ${pct(base.crit)}`, padX, ly, cw, 10, T.dim, { tight: true, lineHeight: 15 }) + 10;
  /* V2.5 PATCH END */

  ly += text(ctx, '携带武器（卡槽 1 把 · 可空手）', padX, ly, cw, 11, T.amber, { weight: 'bold', tight: true }) + 4;
  const weaponChoices = info.weapons.map(w => ({ id: w.id, name: w.name, line: w.line }));
  weaponChoices.push({ id: 'fists', name: '空手', line: '近战固定 3 + 力量 · 不耗弹 · 保底动作，不占武器位' });
  for (const w of weaponChoices) {
    const sel = d.weaponId === w.id;
    fillRound(ctx, padX, ly, cw, 40, 5, sel ? 'rgba(255,191,102,0.16)' : 'rgba(255,255,255,0.04)');
    strokeRound(ctx, padX, ly, cw, 40, 5, sel ? T.amber : T.line, sel ? 1.5 : 1);
    text(ctx, `${sel ? '● ' : '○ '}${w.name}`, padX + 8, ly + 5, cw - 16, 12, sel ? T.amber : T.text, { weight: 'bold', tight: true });
    text(ctx, w.line, padX + 8, ly + 21, cw - 16, 9.5, T.muted, { tight: true, maxLines: 1 });
    buttons.push({ act: 'departWeapon', weaponId: w.id, x: padX, y: ly - sc, w: cw, h: 40, disabled: false, layer: 'modal' });
    ly += 44;
  }

  /* V2.5 PATCH BEGIN · 护甲选择（不占三格道具位；无甲也可选） */
  ly += 6;
  ly += text(ctx, '携带护甲（不占道具格 · 总护甲 = 装备 + 体质）', padX, ly, cw, 11, T.amber, { weight: 'bold', tight: true }) + 4;
  const armorList = [{ id: '', name: '无甲', line: '护甲 +0 · 先手 +0' }, ...info.armors];
  for (const a of armorList) {
    const sel = (d.armorId || '') === a.id;
    fillRound(ctx, padX, ly, cw, 38, 5, sel ? 'rgba(255,191,102,0.16)' : 'rgba(255,255,255,0.04)');
    strokeRound(ctx, padX, ly, cw, 38, 5, sel ? T.amber : T.line, sel ? 1.5 : 1);
    text(ctx, `${sel ? '● ' : '○ '}${a.name}`, padX + 8, ly + 5, cw - 16, 12, sel ? T.amber : T.text, { weight: 'bold', tight: true });
    text(ctx, a.line, padX + 8, ly + 21, cw - 16, 9.5, T.muted, { tight: true, maxLines: 1 });
    buttons.push({ act: 'departArmor', armorId: a.id, x: padX, y: ly - sc, w: cw, h: 38, disabled: false, layer: 'modal' });
    ly += 42;
  }
  if (!info.armors.length) {
    ly += text(ctx, '护甲库为空：工作台可缝制布甲 / 废料甲；合金甲来自 D2 药物实验室，军用防弹衣来自 D1 军械库门口（均需首次完成）。', padX, ly, cw, 9.5, T.dim, { tight: true, lineHeight: 14 }) + 6;
  }
  /* V2.5 PATCH END */

  ly += 6;
  const total = selectionTotal(d.items);
  ly += text(ctx, `随身道具 · 行囊 ${total}/3 格（可重复携带，从仓库扣入行囊）`, padX, ly, cw, 11, T.amber, { weight: 'bold', tight: true }) + 4;
  const defs = [
    ['food', '口粮', '饱食 +30'], ['water', '净水', '水分 +35'],
    ['med', '急救包', '生命 +30（医生 +45）'], ['bandage', '绷带', '生命 +15（医生 +20）']
  ];
  for (const [key, label, effect] of defs) {
    const stock = info.stock[key]; const cur = d.items[key] || 0;
    fillRound(ctx, padX, ly, cw, 38, 5, 'rgba(255,255,255,0.035)');
    strokeRound(ctx, padX, ly, cw, 38, 5, T.line, 1);
    text(ctx, label, padX + 8, ly + 6, 80, 12, T.text, { weight: 'bold', tight: true });
    text(ctx, `${effect} · 仓库 ${stock}`, padX + 8, ly + 22, cw - 116, 9.5, T.muted, { tight: true, maxLines: 1 });
    const stepW = 34;
    const minusX = padX + cw - 104, cntX = minusX + stepW, plusX = padX + cw - stepW;
    _miniBtn(ctx, buttons, T, minusX, ly + 6, stepW, 26, { title: '−', enabled: cur > 0, act: 'departItemSub', payload: { key }, scroll: sc });
    text(ctx, String(cur), cntX, ly + 10, 36, 12, cur > 0 ? T.amber : T.dim, { align: 'center', weight: 'bold', mono: true, tight: true });
    _miniBtn(ctx, buttons, T, plusX, ly + 6, stepW, 26, { title: '+', enabled: total < 3 && cur < stock, act: 'departItemAdd', payload: { key }, scroll: sc });
    ly += 42;
  }

  ly += 6;
  _miniBtn(ctx, buttons, T, padX, ly, 150, 32, { title: '恢复推荐配置', enabled: true, act: 'departReset', payload: {}, scroll: sc });
  ly += 40;
  const half = (cw - 8) / 2;
  _miniBtn(ctx, buttons, T, padX, ly, half, 46, { title: '取消', hint: '不消耗任何资源', enabled: true, act: 'departCancel', payload: {}, scroll: sc });
  _miniBtn(ctx, buttons, T, padX + half + 8, ly, half, 46, {
    title: '确认出发', hint: info.ap >= 1 ? '扣除 1 行动点与天气消耗' : '行动点不足',
    enabled: info.ap >= 1, primary: info.ap >= 1, act: 'departConfirm', payload: {}, scroll: sc
  });
  ly += 54;
  return ly;
}

/* ============================================================
   V2.2 工作台 · 武器合成弹窗内容（modal = 'craft'）
   ============================================================ */
function _drawCraftContent(ctx, s, uiState, T, mx, top, mw, buttons) {
  const padX = mx + 14, cw = mw - 28;
  const sc = uiState.modalScrollY || 0;
  let ly = top;
  ly += text(ctx, `统一配方：${recipeText(s)}`, padX, ly, cw, 11, T.amber, { weight: 'bold', tight: true, lineHeight: 16 }) + 4;
  ly += text(ctx, `图纸 ${blueprintCount()}/5（跨局永久保存）· 不消耗行动点；每种武器本局限一把。无工作台可简易合成（废铁 +3、木头 +1）；无图纸可试制（废铁 +2、木头 +1，产物相同但不解锁图纸），两者叠加 +5 废铁 +2 木头。`, padX, ly, cw, 10, T.muted, { tight: true, lineHeight: 15 }) + 8;
  const list = craftList(s);
  for (const it of list) {
    const ok = it.status.ok;
    const locked = Boolean(it.status.locked);
    const rh = 74;
    fillRound(ctx, padX, ly, cw, rh, 5, ok ? 'rgba(255,191,102,0.06)' : 'rgba(255,255,255,0.03)');
    strokeRound(ctx, padX, ly, cw, rh, 5, ok ? 'rgba(255,191,102,0.55)' : T.line, 1);
    text(ctx, it.name, padX + 8, ly + 6, cw - 100, 12, ok ? T.text : T.dim, { weight: 'bold', tight: true });
    text(ctx, it.line, padX + 8, ly + 22, cw - 100, 9.5, T.muted, { tight: true, maxLines: 1 });
    const modeTag = (it.status.simple && it.status.trial) ? '营地简易试制' : it.status.simple ? '营地简易合成' : it.status.trial ? '试制（未用图纸）' : '工作台原价';
    const costTag = it.status.cost ? ` · 废铁 ${it.status.cost.scrap} / 木头 ${it.status.cost.wood}` : '';
    const statusText = (ok ? `可制作 · ${modeTag}${costTag}` : `${it.status.reason} · ${modeTag}${costTag}`);
    text(ctx, statusText, padX + 8, ly + 39, cw - 100, 9.5, ok ? T.green : (locked ? T.amber : T.dim), { tight: true, lineHeight: 13, maxLines: 2 });
    const btnLabel = it.status.owned ? '已拥有' : (it.status.trial ? '试制' : '制作');
    _miniBtn(ctx, buttons, T, padX + cw - 86, ly + 18, 78, 38, {
      title: btnLabel, hint: ok ? '消耗配方材料' : '', enabled: ok, primary: ok,
      act: 'craftWeapon', payload: { weaponId: it.id }, scroll: sc
    });
    ly += rh + 8;
  }
  /* V2.5 PATCH BEGIN · 护甲缝制（布甲 / 废料甲） */
  ly += 8;
  ly += text(ctx, '护甲 · 工作台缝制（不耗行动点 · 每种限一件 · 不占道具格）', padX, ly, cw, 11, T.amber, { weight: 'bold', tight: true, lineHeight: 16 }) + 4;
  for (const it of armorCraftList(s)) {
    const ok = it.status.ok;
    const rh = 78;
    fillRound(ctx, padX, ly, cw, rh, 5, ok ? 'rgba(255,191,102,0.06)' : 'rgba(255,255,255,0.03)');
    strokeRound(ctx, padX, ly, cw, rh, 5, ok ? 'rgba(255,191,102,0.55)' : T.line, 1);
    text(ctx, it.name, padX + 8, ly + 6, cw - 100, 12, ok ? T.text : T.dim, { weight: 'bold', tight: true });
    text(ctx, it.line, padX + 8, ly + 22, cw - 100, 9.5, T.muted, { tight: true, maxLines: 1 });
    text(ctx, `配方：${it.recipe}`, padX + 8, ly + 37, cw - 100, 9.5, T.muted, { tight: true, maxLines: 1 });
    const armorSoft = Boolean(it.soft);
    const statusText = (ok ? `可制作 · ${armorSoft ? '营地简易合成（废铁 +3、木头 +1）' : '工作台原价'}` : `${it.status.reason}${armorSoft ? ' · 简易合成另计 +3 废铁 +1 木头' : ''}`);
    text(ctx, statusText, padX + 8, ly + 52, cw - 100, 9.5, ok ? T.green : (it.status.owned ? T.dim : T.amber), { tight: true, maxLines: 2 });
    _miniBtn(ctx, buttons, T, padX + cw - 86, ly + 20, 78, 38, {
      title: it.status.owned ? '已拥有' : '缝制', enabled: ok, primary: ok,
      act: 'craftArmor', payload: { armorId: it.id }, scroll: sc
    });
    ly += rh + 8;
  }
  ly += text(ctx, `不可制作、不可买卖：${ARMORS.alloy.name}（${ARMORS.alloy.source}）；${ARMORS.flakVest.name}（${ARMORS.flakVest.source}）。`, padX, ly, cw, 9.5, T.dim, { tight: true, lineHeight: 14 }) + 6;
  /* V2.5 PATCH END */
  return ly;
}

/* ============================================================
   V2.2 二级战斗弹窗（state.combat，叠加在结算页之上）
   ============================================================ */
function _combatBar(ctx, x, y, label, val, max, color, T) {
  const w = 166, bh = 8;
  text(ctx, label, x, y, w, 10, T.text, { mono: true, tight: true, maxLines: 1 });
  fillRound(ctx, x, y + 14, w, bh, 4, 'rgba(255,255,255,0.07)');
  const pct = Math.max(0, Math.min(1, val / Math.max(1, max)));
  if (pct > 0) fillRound(ctx, x, y + 14, Math.max(3, w * pct), bh, 4, color);
}

function _drawCombat(ctx, s, uiState, T, VH, buttons, capsuleBox) {
  const v = combatView(s);
  if (!v) return;
  const fighting = v.stage === 'fight';
  ctx.fillStyle = 'rgba(0,0,0,0.80)';
  ctx.fillRect(0, 0, VW, VH);
  const mx = 12, my = 24, mw = VW - 24, mh = VH - 48;
  fillRound(ctx, mx, my, mw, mh, 10, T.panel);
  strokeRound(ctx, mx, my, mw, mh, 10, T.red, 1.5);
  const isHiddenFight = Boolean(v.context && v.context.hiddenMap);
  const head = fighting ? (isHiddenFight ? `隐藏守卫战 · 第 ${v.round} 回合` : `随机遭遇 · 第 ${v.round} 回合`) : (isHiddenFight ? '隐藏守卫战' : '遭遇战') + (v.stage === 'victory' ? ' · 胜利' : ' · 撤退成功');
  text(ctx, head, mx + 14, my + 10, mw - 28, 16, fighting ? T.red : T.amber, { weight: 'bold', tight: true });
  const charName = fighting ? `${v.enemyName} · ${v.levelLabel} ${v.familyLabel}` : v.stage === 'victory' ? `${v.enemyName} · 已击倒` : `${v.enemyName} · 已甩开`;
  text(ctx, `${charName} · 危险度 ${v.danger}/10 · 威胁 ${v.threat}`, mx + 14, my + 32, mw - 28, 11, T.muted, { tight: true, maxLines: 1 });

  const top = my + 52;
  const bodyH = mh - 66;
  uiState.combatRect = { x: mx + 8, y: top, w: mw - 16, h: bodyH };
  uiState.modalRect = uiState.combatRect;
  if (!Number.isFinite(uiState.combatScrollY)) uiState.combatScrollY = 0;
  ctx.save();
  ctx.beginPath();
  ctx.rect(mx + 8, top, mw - 16, bodyH);
  ctx.clip();
  ctx.translate(0, -uiState.combatScrollY);
  const sc = uiState.combatScrollY;
  const px = mx + 14, cw = mw - 28;
  let ly = top + 2;

  _combatBar(ctx, px, ly, `敌方 ${v.enemyHp}/${v.maxHp}`, v.enemyHp, v.maxHp, T.red, T);
  _combatBar(ctx, px + cw / 2 + 6, ly, `自身 ${v.hp}/${v.maxHp}`, v.hp, v.maxHp, T.green, T);
  ly += 26;
  ly += text(ctx, `先手 ${v.enemyInit} · 闪避 ${pct(v.enemyDodge)} · 攻击 ${v.enemyAttackText} · 特性：${v.trait}`, px, ly, cw, 10, T.dim, { tight: true, lineHeight: 14 }) + 4;

  /* V2.5 PATCH BEGIN · 本回合意图公示（玩家行动前可见） */
  if (fighting && v.intent) {
    const arrow = v.intent.canBlock
      ? (v.intent.canCounter ? '可格挡 · 格挡成功可反击' : '可格挡')
      : '不可格挡';
    const armorNote = v.intent.armorRule === 'half' ? '酸液：护甲减半（向下取整）'
      : v.intent.armorRule === 'ignore' ? '无视护甲（防弹衣仍 −2）'
        : '普通减法（攻击 − 总护甲）';
    const perHit = v.intent.hits > 1 ? `每段 ${v.intent.previewPer} × ${v.intent.hits}` : `单段 ${v.intent.previewPer}`;
    const ibH = 62;
    fillRound(ctx, px, ly, cw, ibH, 5, 'rgba(255,124,102,0.10)');
    strokeRound(ctx, px, ly, cw, ibH, 5, T.red, 1);
    text(ctx, `本回合意图：${v.intent.name} ${v.intent.damageText}（${v.intent.typeLabel}）`, px + 8, ly + 5, cw - 16, 11, T.red, { weight: 'bold', tight: true, maxLines: 1 });
    text(ctx, `${arrow} · ${armorNote}`, px + 8, ly + 21, cw - 16, 9.5, T.muted, { tight: true, maxLines: 1 });
    text(ctx, `预计受击 ${v.intent.previewTotal}（${perHit}）· ${v.playerFirst ? '你先行动' : '敌方先手，已先行动'}`, px + 8, ly + 36, cw - 16, 9.5, T.amber, { tight: true, maxLines: 1 });
    ly += ibH + 8;
  }
  /* V2.5 PATCH END */

  /* V2.5 PATCH BEGIN · 玩家战斗面板（四维 / 护甲 / 概率） */
  const pl1 = `你：护甲 ${v.armorTotal}（体质 ${v.attrs.con} + ${v.armorName} ${v.armorValue}）· 先手 ${v.initiative} · 闪避 ${pct(v.dodge)} · 格挡 ${pct(v.block)} · 反击 ${pct(v.counter)} · 暴击 / 爆头 ${pct(v.crit)}`;
  ly += text(ctx, pl1, px, ly, cw, 9.5, T.muted, { tight: true, lineHeight: 14, maxLines: 2 }) + 2;
  const pl2 = `属性：体质 ${v.attrs.con} · 力量 ${v.attrs.str} · 敏捷 ${v.attrs.agi} · 感知 ${v.attrs.per}（总 ${v.attrs.con + v.attrs.str + v.attrs.agi + v.attrs.per}）`;
  ly += text(ctx, pl2, px, ly, cw, 9.5, T.dim, { tight: true, lineHeight: 14, maxLines: 1 }) + 6;
  /* V2.5 PATCH END */

  const wline = `当前武器：${v.weaponName} · ${v.weaponLine}`;
  ly += text(ctx, wline, px, ly, cw, 10, T.muted, { tight: true, lineHeight: 14, maxLines: 2 }) + 2;
  const hline = `命中率 ${pct(v.hitChance)}（${v.levelLabel} 闪避 ${pct(v.enemyDodge)}）· 普通伤害 ${v.attackDamage} · 暴击 / 爆头 ${v.attackCritDamage}`;
  ly += text(ctx, hline, px, ly, cw, 10, T.amber, { tight: true, lineHeight: 14, maxLines: 2 }) + 8;

  if (v.stage === 'victory') {
    fillRound(ctx, px, ly, cw, 48, 5, 'rgba(168,224,127,0.10)');
    strokeRound(ctx, px, ly, cw, 48, 5, T.green, 1);
    text(ctx, '战利品已收入仓库 / 材料池', px + 8, ly + 5, cw - 16, 11, T.green, { weight: 'bold', tight: true });
    text(ctx, v.loot.length ? v.loot.join('、') : '只有一点碎屑', px + 8, ly + 22, cw - 16, 10, T.muted, { tight: true, maxLines: 2 });
    ly += 56;
  }
  if (v.stage === 'retreat') {
    ly += text(ctx, '你成功脱离战斗，未获得战利品。', px, ly, cw, 11, T.muted, { tight: true, lineHeight: 16 }) + 8;
  }

  // 战斗日志（最近 8 条）
  const lines = v.log.slice(-8);
  const hs = lines.map(line => measureHeight(ctx, line, cw - 16, 10, { tight: true, lineHeight: 14 }) + 3);
  const logH = 10 + hs.reduce((a, b) => a + b, 0) + 4;
  fillRound(ctx, px, ly, cw, logH, 5, 'rgba(255,255,255,0.035)');
  strokeRound(ctx, px, ly, cw, logH, 5, T.line, 1);
  let ly2 = ly + 8;
  for (let i = 0; i < lines.length; i++) {
    const isYou = lines[i].startsWith('你');
    const isHead = lines[i].startsWith('第 ');
    text(ctx, lines[i], px + 8, ly2, cw - 16, 10, isYou ? T.text : (isHead ? T.amber : T.red), { tight: true, lineHeight: 14 });
    ly2 += hs[i];
  }
  ly += logH + 10;

  if (fighting) {
    _miniBtn(ctx, buttons, T, px, ly, cw, 50, {
      title: `攻击 · ${v.attackLabel}（命中 ${pct(v.hitChance)} · 伤害 ${v.attackDamage} / 暴击 ${v.attackCritDamage}）`,
      hint: v.canAttack ? `${v.weaponLine} · 每个回合一次主动作` : v.attackReason,
      enabled: v.canAttack, primary: v.canAttack, act: 'combatAttack', payload: {}, scroll: sc
    });
    ly += 58;
    if (v.weaponId !== 'fists') {
      _miniBtn(ctx, buttons, T, px, ly, cw, 44, {
        title: `空手挥击（命中 ${pct(v.hitChance)} · 伤害 ${v.fistDamage} / 暴击 ${v.fistCritDamage}）`,
        hint: '近战固定 3 + 力量 · 不耗弹 · 每个回合一次主动作',
        enabled: v.canFist, act: 'combatFist', payload: {}, scroll: sc
      });
      ly += 52;
    }
    const half = (cw - 8) / 2;
    _miniBtn(ctx, buttons, T, px, ly, half, 48, {
      title: `急救包（剩 ${v.medCount}）· +${v.medHeal}`,
      hint: v.medReason || '消耗本轮行动 · 敌方按意图行动',
      enabled: v.canMed, act: 'combatHealMed', payload: {}, scroll: sc
    });
    _miniBtn(ctx, buttons, T, px + half + 8, ly, half, 48, {
      title: `绷带（剩 ${v.bandageCount}）· +${v.bandageHeal}`,
      hint: v.bandageReason || '消耗本轮行动 · 敌方按意图行动',
      enabled: v.canBandage, act: 'combatHealBandage', payload: {}, scroll: sc
    });
    ly += 56;
    _miniBtn(ctx, buttons, T, px, ly, cw, 42, {
      title: v.stopBleedUsed ? '应急止血（本场已用）' : `应急止血 · +${v.stopBleedHeal || 4} 生命`,
      hint: v.stopBleedUsed ? '每场战斗只能应急止血一次' : (v.stopBleedReason || '消耗本轮行动 · 敌方立即行动 · 每场 1 次'),
      enabled: Boolean(v.canStopBleed), act: 'combatStopBleed', payload: {}, scroll: sc
    });
    ly += 50;
    _miniBtn(ctx, buttons, T, px, ly, cw, 44, {
      title: `撤退 · 成功率 ${Math.round(v.retreatChance * 100)}%`,
      hint: '消耗本轮行动 · 失败后敌方按意图行动', enabled: v.canRetreat, act: 'combatRetreat', payload: {}, scroll: sc
    });
    ly += 52;
  } else {
    _miniBtn(ctx, buttons, T, px, ly, cw, 46, {
      title: v.stage === 'victory' ? '收起战利品 · 继续' : '返回 · 继续',
      hint: '', enabled: true, primary: true, act: 'combatClose', payload: {}, scroll: sc
    });
    ly += 54;
  }
  ctx.restore();
  uiState.combatScrollMax = Math.max(0, ly - top - bodyH);
  uiState.combatScrollY = Math.max(0, Math.min(uiState.combatScrollMax, uiState.combatScrollY));
  if (uiState.combatScrollMax > 0) {
    const thumbH = Math.max(24, bodyH * (bodyH / (ly - top)));
    const ty = top + (bodyH - thumbH) * (uiState.combatScrollY / uiState.combatScrollMax);
    fillRound(ctx, mx + mw - 10, ty, 2, thumbH, 1, 'rgba(255,191,102,0.45)');
  }
}

/* ============================================================
   V2.3 黑市交易面板（stage.type = 'merchant'）
   ============================================================ */
function _drawMerchant(ctx, s, uiState, T, VH, buttons, capsuleBox) {
  const mv = merchantView(s);
  if (!mv) return;
  ctx.fillStyle = 'rgba(3,7,5,0.94)';
  ctx.fillRect(0, 0, VW, VH);
  const mx = 10, my = 18, mw = VW - 20, mh = VH - 36;
  fillRound(ctx, mx, my, mw, mh, 10, T.panel);
  strokeRound(ctx, mx, my, mw, mh, 10, T.amber, 1);
  const closeRect = avoidCapsuleRect({ x: mx + mw - 82, y: my + 8, w: 74, h: 28 }, capsuleBox, { minX: mx + 140, minW: 56, maxY: VH - 20 }).rect;
  text(ctx, '黑市商人', mx + 12, my + 8, Math.max(80, closeRect.x - (mx + 12) - 8), 16, T.amber, { weight: 'bold', tight: true });
  text(ctx, `B4 帮派营地 · 第 ${mv.day} 日 · 瓶盖 ${mv.caps}`, mx + 12, my + 27, mw - 24, 10, T.muted, { mono: true, tight: true, maxLines: 1 });
  text(ctx, `今日库存：${mv.stockLine}`, mx + 12, my + 41, mw - 24, 9, T.dim, { mono: true, tight: true, maxLines: 1 });
  buttons.push({ act: 'closeMerchant', x: closeRect.x, y: closeRect.y, w: closeRect.w, h: closeRect.h, disabled: false, layer: 'merchant' });
  fillRound(ctx, closeRect.x, closeRect.y, closeRect.w, closeRect.h, 4, 'rgba(255,255,255,0.07)');
  text(ctx, '离开黑市', closeRect.x, closeRect.y + 6, closeRect.w, 12, T.text, { align: 'center', tight: true });

  const top = my + 58;
  const bodyH = mh - 68;
  uiState.modalRect = { x: mx + 8, y: top, w: mw - 16, h: bodyH };
  if (!Number.isFinite(uiState.modalScrollY)) uiState.modalScrollY = 0;
  ctx.save();
  ctx.beginPath();
  ctx.rect(mx + 8, top, mw - 16, bodyH);
  ctx.clip();
  ctx.translate(0, -uiState.modalScrollY);
  const sc = uiState.modalScrollY;
  const px = mx + 12, cw = mw - 24;
  let ly = top + 2;

  // 补给与材料
  ly += text(ctx, '补给与材料 · 每日库存 · 交易即时存档', px, ly, cw, 10, T.amber, { weight: 'bold', tight: true }) + 6;
  for (const g of mv.goods) {
    const rh = 62;
    fillRound(ctx, px, ly, cw, rh, 5, 'rgba(255,255,255,0.035)');
    strokeRound(ctx, px, ly, cw, rh, 5, T.line, 1);
    text(ctx, g.name, px + 8, ly + 6, 110, 12, T.text, { weight: 'bold', tight: true });
    text(ctx, g.desc, px + 8, ly + 22, cw - 206, 9, T.dim, { tight: true, maxLines: 1 });
    text(ctx, `今日库存 ${g.left}/${g.dailyStock} · 持有 ${g.held}`, px + 8, ly + 38, cw - 206, 9.5, T.muted, { mono: true, tight: true, maxLines: 1 });
    const bw = 92, gap = 6;
    const buyX = px + cw - bw * 2 - gap - 6, sellX = px + cw - bw - 6;
    _miniBtn(ctx, buttons, T, buyX, ly + 9, bw, 44, {
      title: `买入 −${g.buy}`, hint: g.buyStatus.canBuy ? `剩 ${g.left} 份` : g.buyStatus.reason,
      enabled: g.buyStatus.canBuy, primary: g.buyStatus.canBuy, act: 'merchantBuyItem', payload: { key: g.key }, scroll: sc
    });
    _miniBtn(ctx, buttons, T, sellX, ly + 9, bw, 44, {
      title: `卖出 +${g.sell}`, hint: g.sellStatus.canSell ? `持有 ${g.held}` : g.sellStatus.reason,
      enabled: g.sellStatus.canSell, act: 'merchantSellItem', payload: { key: g.key }, scroll: sc
    });
    ly += rh + 6;
  }

  // 武器购买
  ly += 4;
  ly += text(ctx, '武器 · 本局每种限一把 · 有图纸按原价；无图纸可溢价买成品（×1.5 取整到 5 瓶盖，不解锁图纸）', px, ly, cw, 10, T.amber, { weight: 'bold', tight: true, lineHeight: 14, maxLines: 2 }) + 6;
  for (const w of mv.buyWeapons) {
    const st = w.status;
    const locked = Boolean(st.locked);
    const markup = Boolean(st.markup);
    const rh = 58;
    fillRound(ctx, px, ly, cw, rh, 5, locked ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.035)');
    strokeRound(ctx, px, ly, cw, rh, 5, T.line, 1);
    text(ctx, w.name, px + 8, ly + 5, cw - 130, 12, locked ? T.dim : T.text, { weight: 'bold', tight: true });
    text(ctx, w.line, px + 8, ly + 21, cw - 130, 9, T.muted, { tight: true, maxLines: 1 });
    const statusLine = st.canBuy ? `${markup ? '无图纸溢价（成品）' : '可买'} · −${st.price} 瓶盖${w.blueprintSource ? ' · 图纸来源：' + w.blueprintSource : ''}` : `${st.reason}${w.blueprintSource ? ` · 来源：${w.blueprintSource}` : ''}`;
    text(ctx, statusLine, px + 8, ly + 35, cw - 130, 9, st.canBuy ? (markup ? T.amber : T.green) : (st.owned || st.blockedToday ? T.dim : T.amber), { tight: true, lineHeight: 12, maxLines: 2 });
    _miniBtn(ctx, buttons, T, px + cw - 112, ly + 10, 104, 38, {
      title: st.canBuy ? (markup ? `溢价 −${st.price}` : `买入 −${st.price}`) : (st.owned ? '已拥有' : (st.blockedToday ? '今日已买' : `买入 −${st.price}`)),
      hint: st.canBuy ? (markup ? '无图纸 · 溢价成品' : '本局永久持有') : (st.reason || ''),
      enabled: st.canBuy, primary: st.canBuy, act: 'merchantBuyWeapon', payload: { weaponId: w.id }, scroll: sc
    });
    ly += rh + 6;
  }

  // 出售武器
  ly += 4;
  ly += text(ctx, '出售武器 · 已拥有武器（图纸永久保留）', px, ly, cw, 10, T.amber, { weight: 'bold', tight: true }) + 6;
  if (!mv.sellWeapons.length) {
    ly += text(ctx, '暂无可出售的武器。', px, ly, cw, 10, T.dim, { tight: true }) + 8;
  }
  for (const w of mv.sellWeapons) {
    const st = w.status;
    const rh = 58;
    fillRound(ctx, px, ly, cw, rh, 5, 'rgba(255,255,255,0.035)');
    strokeRound(ctx, px, ly, cw, rh, 5, T.line, 1);
    text(ctx, `${w.name}${st.equipped ? ' · 当前装备' : ''}`, px + 8, ly + 5, cw - 130, 12, st.equipped ? T.amber : T.text, { weight: 'bold', tight: true });
    text(ctx, w.line, px + 8, ly + 21, cw - 130, 9, T.muted, { tight: true, maxLines: 1 });
    text(ctx, `回收价 +${st.price} 瓶盖${st.blueprint ? ' · 图纸保留' : ''}`, px + 8, ly + 35, cw - 130, 9, T.dim, { tight: true, maxLines: 1 });
    _miniBtn(ctx, buttons, T, px + cw - 112, ly + 10, 104, 38, {
      title: `卖出 +${st.price}`, hint: st.needsConfirm ? '需二次确认' : '回收武器',
      enabled: st.canSell, act: 'merchantSellWeapon', payload: { weaponId: w.id }, scroll: sc
    });
    ly += rh + 6;
  }
  ly += 4;
  ly += text(ctx, '规则：卖出补给 / 材料优先扣行囊、再扣仓库；卖回不增加商人库存；卖当前装备后自动切换到最高固定伤害武器，同值保留原类型，否则空手。', px, ly, cw, 9.5, T.dim, { tight: true, lineHeight: 14 }) + 10;
  ctx.restore();
  uiState.modalScrollMax = Math.max(0, ly - top - bodyH);
  uiState.modalScrollY = Math.max(0, Math.min(uiState.modalScrollMax, uiState.modalScrollY));
  if (uiState.modalScrollMax > 0) {
    const thumbH = Math.max(24, bodyH * (bodyH / (ly - top)));
    const ty = top + (bodyH - thumbH) * (uiState.modalScrollY / uiState.modalScrollMax);
    fillRound(ctx, mx + mw - 10, ty, 2, thumbH, 1, 'rgba(255,191,102,0.45)');
  }

  // 二次确认浮层（卖当前装备 / 图纸武器）
  const cf = uiState.merchantConfirm;
  if (cf && cf.weaponId) {
    const w = mv.sellWeapons.find(x => x.id === cf.weaponId);
    if (w) {
      const st = w.status;
      ctx.fillStyle = 'rgba(0,0,0,0.74)';
      ctx.fillRect(mx, my, mw, mh);
      const pw = mw - 36, ph = 190, pxx = mx + 18, pyy = Math.max(my + 40, my + (mh - ph) / 2);
      fillRound(ctx, pxx, pyy, pw, ph, 8, T.panel2);
      strokeRound(ctx, pxx, pyy, pw, ph, 8, T.amber, 1.5);
      text(ctx, `确认卖出「${w.name}」？`, pxx + 12, pyy + 12, pw - 24, 14, T.amber, { weight: 'bold', tight: true });
      let ty2 = pyy + 38;
      const msg = `回收价 +${st.price} 瓶盖。`
        + (st.equipped ? '这是当前装备，卖出后会自动切换到最高固定伤害武器（同值保留原类型），没有其他武器则空手。' : '')
        + (st.blueprint ? '图纸永久保留，之后仍可在工作台重新制作。' : '');
      ty2 += text(ctx, msg, pxx + 12, ty2, pw - 24, 11, T.muted, { tight: true, lineHeight: 16 }) + 12;
      const half2 = (pw - 36) / 2;
      const ov = [];
      _miniBtn(ctx, ov, T, pxx + 12, ty2, half2, 44, { title: '取消', enabled: true, act: 'merchantCancelSell', payload: {}, scroll: 0, layer: 'merchant' });
      _miniBtn(ctx, ov, T, pxx + 12 + half2 + 12, ty2, half2, 44, { title: `确认卖出 +${st.price}`, enabled: true, primary: true, act: 'merchantConfirmSell', payload: { weaponId: w.id }, scroll: 0, layer: 'merchant' });
      buttons.length = 0;
      buttons.push(...ov);
    }
  }
}

/** 命中：顶/底栏与弹窗按钮直接判定；内容区按钮需同时落在内容区并可见 */
export function hitTestButtons(buttons, x, y, contentRect, modalRect) {
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (b.disabled) continue;
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      if (b.layer === 'content' && contentRect) {
        if (y < contentRect.y || y > contentRect.y + contentRect.h) continue;
      }
      if (b.layer === 'modal' && b.act !== 'closeModal' && modalRect) {
        if (y < modalRect.y || y > modalRect.y + modalRect.h) continue;
      }
      return b;
    }
  }
  return null;
}
