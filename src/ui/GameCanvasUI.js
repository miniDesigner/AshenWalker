/**
 * 灰烬行者 · ASHEN WALKER — Canvas 完整玩法 UI
 * 对标 ashwalker.html 的 HUD / 阶段舞台 / 事件选项 / 夜袭 / 地图 / 日志 / 快捷补给 / 结局，
 * 全部文字走 TextLayout 自动换行，支持内容区滚动与触摸/鼠标命中。
 * 坐标系：430 × (innerH/k) 虚拟像素，与 Ardot Phase 0 契约同源。
 */
import {
  MAX_DAY, AP_DAY, AP_NIGHT, WALL_MAX, WALL_COSTS, ORIGIN_ORDER,
  LOCATIONS, BUILDINGS, FX_LABEL,
  getClock, getWeather, getOrigin, builtCount, defenseOf, locationById,
  getTip, raidPreview, calcFight, calcScareChance, calcHideDamage, missingText,
  locSeenCount, sitePointsOf, locSiteSeenCount, locSiteTotal, locSiteComplete,
  totalSiteCount, totalSiteSeenCount, siteResultOptions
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
  const di = Math.min(MAX_DAY - 1, Math.max(0, s.day - 1));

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
      { act: 'prep', num: 6, ico: '备', title: '保养武器', hint: noAp ? '行动点不足' : (s.prepBonus >= 4 ? '已保养 · 下次迎击 +4 生效中' : '1 行动点 · 下次迎击战力 +4'), disabled: noAp || s.prepBonus >= 4 }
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
      eyebrow: `白昼 · 第 ${s.day} 日 · ${c.clock}`, title: DAY_TITLES[di], stamp: '昼',
      narrative: DAY_NARRATIVES[di], chips: [], buttons,
      sections: [{ at: 2, label: '营地周边 · 消耗行动点' }, { at: 6, label: '广告补给 · 自愿观看 · 不消耗正常行动点' }]
    };
  }

  if (stage.type === 'camp' && (s.phase === 'night' || s.phase === 'dusk')) {
    const noAp = s.ap < 1;
    const built = builtCount(s);
    let wallDisabled = false, wallHint = '';
    if (s.wall >= WALL_MAX) { wallDisabled = true; wallHint = '围墙已升至最高（4/4）'; }
    else {
      const cost = WALL_COSTS[s.wall];
      if (noAp) { wallDisabled = true; wallHint = '行动点不足'; }
      else if (s.scrap < cost) { wallDisabled = true; wallHint = `废料不足（需要 ${cost}，现有 ${s.scrap}）`; }
      else wallHint = `1 行动点 · 废料 -${cost} · 营地防御 +8（${defenseOf(s)} → ${defenseOf(s) + 8}）`;
    }
    let fireDis = false, fireHint = '';
    if (noAp) { fireDis = true; fireHint = '行动点不足'; }
    else if (s.hp >= s.maxHp) { fireDis = true; fireHint = '生命已满，不需要烤火恢复'; }
    else fireHint = '1 行动点 · 生命 +8 · 饱食 -2 · 水分 -3';
    let craftDis = false, craftHint = '';
    if (!s.modules.bench) { craftDis = true; craftHint = '需要先建造工作台'; }
    else if (s.med >= 5) { craftDis = true; craftHint = '急救包已到携带上限（5）'; }
    else if (noAp) { craftDis = true; craftHint = '行动点不足'; }
    else if (s.parts < 2 || s.scrap < 1) { craftDis = true; craftHint = missingText({ parts: 2, scrap: 1 }); }
    else craftHint = '1 行动点 · 元件 -2 · 废料 -1 · 急救包 +1';
    return {
      eyebrow: `黑夜 · 第 ${s.day} 夜 · ${c.clock}`, title: NIGHT_TITLES[di], stamp: '夜',
      narrative: NIGHT_NARRATIVES[di], chips: [],
      buttons: [
        { act: 'wall', num: 1, ico: '垣', title: s.wall >= WALL_MAX ? '围墙已到顶' : '修筑围墙', hint: wallHint, disabled: wallDisabled },
        moduleAction(s, 'bench', 2, '台', '工作台'),
        moduleAction(s, 'collector', 3, '水', '集水器'),
        moduleAction(s, 'tower', 4, '塔', '瞭望塔'),
        { act: 'fire', num: 5, ico: '火', title: '烤火休整', hint: fireHint, disabled: fireDis },
        { act: 'craft', num: 6, ico: '制', title: '制作急救包', hint: craftHint, disabled: craftDis },
        { act: 'sleep', num: 7, ico: '眠', title: '入睡 · 结束夜晚', primary: true, hint: s.ap > 0 ? '剩余行动点将作废 · 可能遭遇夜袭' : '可能遭遇夜袭 · 守住了就有战利品' },
        { act: 'watch', num: 8, ico: '晓', title: isWatchAllowed(s) ? '守夜到天亮' : '第七夜 · 无法守夜',
          hint: isWatchAllowed(s)
            ? (noAp ? '行动点不足 · 今夜只能入睡' : '避开夜袭 · 生命 -8 · 饱食 -12 · 水分 -12 · 没有战利品')
            : '长夜兽潮必至 · 必须正面守住营地',
          disabled: noAp || !isWatchAllowed(s) }
      ],
      sections: [
        { at: 0, label: `营地整备 · 消耗行动点 · 防御 ${defenseOf(s)} / 模块 ${built} of 3` },
        { at: 6, label: '如何过夜' }
      ]
    };
  }

  if (stage.type === 'dusk') {
    const last = s.day >= MAX_DAY;
    return {
      eyebrow: `第 ${s.day} 日 · 暮色 · 18:40`, title: last ? '最后一夜，回营地去。' : '天黑了，回营地。', stamp: '暮',
      narrative: last
        ? '太阳沉进灰峡的肋骨之间，天色暗得比前几天都快。远处的中继塔亮着一点微弱的红光。你加快脚步——熬过这一夜，它就会替你说话。'
        : '太阳沉进灰峡的肋骨之间。远处传来一声不属于风的响动。你加快脚步，把白天的最后一点光关在身后。',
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
      const done = Boolean(s.visited[p.id]);
      const status = done ? '已探明 · 不可再次进入'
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
      eyebrow: `白昼 · 第 ${s.day} 日 · 深入探索 · ${c.clock}`,
      title: `${loc.name} · SITE ${loc.code}`, stamp: '昼',
      narrative: loc.desc,
      banner: firstFree
        ? '首站已包含在本次路程中 · 选择第一个探索点不额外消耗行动点'
        : `继续探索 · 每进入一处未探明点消耗 1 行动点 · 剩余 ${s.ap} 点`,
      chips: [
        { text: `危险 ${loc.danger}/5`, cls: loc.danger >= 4 ? 'minus' : 'neutral' },
        { text: `探索点 ${seen}/${total}`, cls: 'neutral' },
        { text: `剩余行动点 ${s.ap}`, cls: noAp ? 'minus' : 'plus' }
      ],
      buttons,
      sections: [
        { at: 0, label: `${loc.name}内部探索点 · 已探明点保留在列表中` },
        { at: points.length, label: '提前收手' }
      ]
    };
  }
  /* SITE PATCH END */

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
    const note = siteOpts
      ? (siteOpts.canContinue ? `剩余行动点 ${s.ap} · ${siteOpts.locName}还有 ${siteOpts.remaining} 处未探明`
        : s.ap < 1 ? '行动点耗尽，本次探索到此结束。' : `「${siteOpts.locName}」已全部探明，没有新的探索点。`)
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

  _drawHud(ctx, state, T, hudH, buttons, capsuleBox);
  _drawContent(ctx, state, uiState, T, contentTop, contentH, buttons);
  _drawFooter(ctx, state, T, VH - footerH, footerH, buttons);

  if (uiState.modal) {
    _drawModal(ctx, state, uiState, T, VH, buttons, capsuleBox);
  }
  return buttons;
}

function _drawHud(ctx, s, T, h, buttons, capsuleBox) {
  const c = getClock(s);
  const w = getWeather(s.weather);
  const loc = _locationFor(s);
  fillRound(ctx, 0, 0, VW, h, 0, T.bg);
  ctx.fillStyle = T.line;
  ctx.fillRect(0, h - 1, VW, 1);

  // 第一行：时钟 + 天数 + 天气
  text(ctx, `${c.glyph} 第 ${s.day} 日 · ${c.phase}`, 14, 8, 210, 15, T.amber, { weight: 'bold', mono: true, tight: true });
  // 仅当右上角时钟/天气与胶囊重叠时收缩其可用宽度，保持右对齐且不整体下移
  const clockRect = avoidCapsuleRect({ x: 224, y: 9, w: 192, h: 12 }, capsuleBox, { minX: 224, minW: 40 }).rect;
  text(ctx, `${c.clock} · ${w.name}`, clockRect.x, clockRect.y, clockRect.w, clockRect.h, T.muted, { align: 'right', mono: true, tight: true });
  text(ctx, loc[0], 14, 29, 250, 12, T.text, { weight: 'bold', tight: true });
  text(ctx, loc[1], 14, 45, 400, 10, T.dim, { mono: true, tight: true });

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

  // 物资一行
  const kit = [
    ['口粮', s.food], ['净水', s.water], ['急救', s.med],
    ['9mm', s.ammo], ['废料', s.scrap], ['元件', s.parts], ['瓶盖', s.caps]
  ];
  const colW = VW / kit.length;
  kit.forEach(([label, val], i) => {
    const x = i * colW;
    text(ctx, label, x + 2, 151, colW - 4, 9, T.dim, { align: 'center', tight: true });
    text(ctx, String(val), x + 2, 161, colW - 4, 12, val === 0 ? T.dim : T.text, { align: 'center', weight: 'bold', mono: true, tight: true });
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
    { act: 'quickEat', ico: '食', label: '进食', disabled: s.food < 1 || s.satiety >= 100 },
    { act: 'quickDrink', ico: '饮', label: '饮水', disabled: s.water < 1 || s.hydration >= 100 },
    { act: 'quickHeal', ico: '医', label: '包扎', disabled: s.med < 1 || s.hp >= s.maxHp },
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
  text(ctx, `第 ${s.day} 日 · 自动保存 · ${getOrigin(s).name}`, 10, y + 78, VW - 20, 10, T.dim, { mono: true, tight: true });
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
  const title = modal === 'map' ? '灰峡街区地图' : modal === 'log' ? `行动日志 · ${s.log.length} 条`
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
      '白天 3 点行动点：打开地图外出探索，或在营地搜寻、收集净水、休整、保养武器。',
      /* SITE PATCH BEGIN · 地点深入 */
      '地点深入：14 个地点共 108 个探索点，每处 6–10 个（危险度越高越多）。出发扣 1 行动点已含抵达后的首站；之后每进入一处再扣 1 行动点。',
      '结算页「继续探索」只回到点位列表、不预扣行动点；AP 耗尽后只可返回营地，提前返回则剩余行动点保留在营地。剧情点保留原有三选，资源点可选稳妥搜刮或深入翻找。',
      /* SITE PATCH END */
      '结束白昼后进入暮色与黑夜，黑夜 2 点行动点：修围墙、搭工作台 / 集水器 / 瞭望塔、烤火、制作急救包。',
      '入睡可能遭遇夜袭，迎击 / 驱赶 / 躲藏各有代价；守夜避开夜袭但消耗生命与饱食水分（第七夜兽潮必至，不可守夜）。',
      '口粮 +30 饱食、净水 +35 水分、急救包恢复生命（赤脚医生额外 +15），均不消耗行动点。',
      '撑过第 7 夜，让旧中继塔发出信号。'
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
    text(ctx, '再来一局（沿用上次出身） →', mx + 14, ly + 12, mw - 28, 14, loading ? T.dim : T.amber, { align: 'center', weight: 'bold' });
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
}

function _drawMapContent(ctx, s, uiState, T, x, y, w, h, buttons) {
  const colW = (w - 16) / 2;
  const tileH = 50;
  uiState.mapSelected = uiState.mapSelected || (s.flags && s.flags.lastMapLoc) || LOCATIONS[0].id;
  /* SITE PATCH BEGIN · 地图按 108 个探索点展示 */
  const totalSeen = totalSiteSeenCount();
  const totalPoints = totalSiteCount();
  const intro = `每个地点有 6–10 个探索点，危险度越高可进入的区域越多。抵达后首点已包含在路程中；继续探索每处再消耗 1 行动点。`;
  const introH = 16 + text(ctx, intro, x, y + 4, w, 10, T.dim, { tight: true, lineHeight: 14, maxLines: 2 });
  text(ctx, `探索进度 ${totalSeen} / ${totalPoints}`, x, y + introH + 2, w, 11, T.amber, { mono: true, tight: true, maxLines: 1 });
  let cy = y + introH + 20;
  LOCATIONS.forEach((loc, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const tx = x + col * (colW + 16), ty = cy + row * (tileH + 6);
    const selected = uiState.mapSelected === loc.id;
    const seen = locSiteSeenCount(loc), total = locSiteTotal(loc);
    const done = seen >= total;
    fillRound(ctx, tx, ty, colW, tileH, 5, selected ? 'rgba(255,191,102,0.16)' : T.panel2);
    strokeRound(ctx, tx, ty, colW, tileH, 5, selected ? T.amber : T.line, selected ? 1.5 : 1);
    text(ctx, `${loc.code} ${loc.name}`, tx + 8, ty + 6, colW - 16, 12, selected ? T.amber : T.text, { weight: 'bold', tight: true, maxLines: 1 });
    text(ctx, `危险 ${loc.danger}/5 · ${total} 个探索点`, tx + 8, ty + 22, colW - 16, 10, loc.danger >= 4 ? T.red : T.muted, { mono: true, tight: true, maxLines: 1 });
    text(ctx, done ? '全部探明' : `已探明 ${seen}/${total}`, tx + 8, ty + 35, colW - 16, 9, done ? T.green : T.dim, { tight: true, maxLines: 1 });
    buttons.push({ act: 'mapSelect', locId: loc.id, x: tx, y: ty - uiState.modalScrollY, w: colW, h: tileH, disabled: false, layer: 'modal' });
  });
  const detailY = cy + 7 * (tileH + 6) + 8;
  const loc = locationById(uiState.mapSelected) || LOCATIONS[0];
  const w2 = getWeather(s.weather);
  const satCost = 8 + (w2.extraSat || 0);
  const hydCost = 8 + (w2.extraHyd || 0);
  const seen = locSiteSeenCount(loc), total = locSiteTotal(loc);
  const done = seen >= total;
  const canGo = s.phase === 'day' && s.ap >= 1 && s.ui.stage.type === 'camp' && !done;
  const visitedNames = sitePointsOf(loc).filter(p => s.visited[p.id]).map(p => p.name);
  text(ctx, `${loc.name} · ${loc.en}`, x, detailY, w, 13, T.amber, { weight: 'bold', tight: true, maxLines: 1 });
  let dy = detailY + 20;
  dy += text(ctx, `危险 ${loc.danger}/5 · ${total} 个探索点`, x, dy, w, 11, loc.danger >= 4 ? T.red : T.amber, { mono: true, tight: true, maxLines: 1 }) + 6;
  dy += text(ctx, loc.desc, x, dy, w, 11, T.muted, { lineHeight: 16 }) + 8;
  dy += text(ctx, `探索记录 ${seen}/${total}：${visitedNames.length ? visitedNames.join('、') : `尚有 ${total} 处未探明`}`, x, dy, w, 10, T.dim, { tight: true, lineHeight: 15, maxLines: 3 }) + 8;
  dy += text(ctx, `消耗：1 行动点 · 饱食 -${satCost} · 水分 -${hydCost}${s.satiety <= 0 || s.hydration <= 0 ? ' · 饥渴透支 生命 -6/项' : ''}`, x, dy, w, 10, T.dim, { tight: true, maxLines: 1 }) + 4;
  dy += text(ctx, '首处探索点已包含在本次出发中；继续探索每处 −1 行动点', x, dy, w, 10, T.amber, { tight: true, maxLines: 1 }) + 8;
  buttons.push({ act: 'mapGo', locId: loc.id, x, y: dy - uiState.modalScrollY, w, h: 40, disabled: !canGo, layer: 'modal' });
  fillRound(ctx, x, dy, w, 40, 6, canGo ? 'rgba(255,191,102,0.16)' : 'rgba(255,255,255,0.03)');
  strokeRound(ctx, x, dy, w, 40, 6, canGo ? T.amber : T.line, 1);
  text(ctx, done ? '此处已探明' : canGo ? `前往「${loc.name}」 →` : '仅白昼且有行动点时可外出', x, dy + 11, w, 13, canGo ? T.amber : T.dim, { align: 'center', weight: 'bold' });
  return dy + 40;
  /* SITE PATCH END */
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
