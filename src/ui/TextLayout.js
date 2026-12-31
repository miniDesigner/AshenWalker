/**
 * Canvas 文字自动换行与排版引擎
 * 支持中文逐字断行、英文/数字按词断行、显式 \n、行首标点收敛、最大行数与省略号。
 * 被 Ardot spec 渲染器（SpecRenderer）与完整玩法 UI（GameCanvasUI）共用。
 */

export const DEFAULT_FONT_FAMILY = '"Microsoft YaHei UI", "PingFang SC", "Noto Sans SC", sans-serif';

export function fontString(fontSize, fontFamily = DEFAULT_FONT_FAMILY, fontWeight = 'normal') {
  return `${fontWeight} ${fontSize}px ${fontFamily}`;
}

function widthOf(ctx, str) {
  if (!str) return 0;
  return ctx && typeof ctx.measureText === 'function' ? (ctx.measureText(str).width || 0) : str.length * 10;
}

/** 将一段无换行文本拆成「词元」：连续 ASCII 单词/数字为一个词元，其余按单字（含中文）拆 */
function tokenize(paragraph) {
  const tokens = [];
  const re = /[A-Za-z0-9_./:%+-]+|\s+|./gu;
  let m;
  while ((m = re.exec(paragraph)) !== null) tokens.push(m[0]);
  return tokens;
}

const NO_LINE_START = new Set('，。、；：！？）》」』】·…,.!?:;)]}');

/**
 * 按最大宽度换行。
 * @returns {string[]} 行数组（不包含被省略号截断后的溢出内容）
 */
export function wrapText(ctx, text, maxWidth, font = null) {
  const src = String(text == null ? '' : text);
  if (font && ctx) ctx.font = font;
  const limit = Math.max(1, maxWidth || 1);
  const lines = [];
  for (const paragraph of src.split(/\r?\n/)) {
    if (paragraph === '') { lines.push(''); continue; }
    let cur = '';
    for (const token of tokenize(paragraph)) {
      const cand = cur + token;
      if (widthOf(ctx, cand) <= limit || cur === '') {
        // 单词本身超过宽度时，继续按字符拆
        if (widthOf(ctx, cand) > limit && cur === '' && token.length > 1) {
          for (const ch of token) {
            if (cur && widthOf(ctx, cur + ch) > limit) { lines.push(cur); cur = ch; }
            else cur += ch;
          }
        } else {
          cur = cand;
        }
        continue;
      }
      // 避免行首出现收尾标点：把上一行末尾的标点一起带下去
      if (token.length === 1 && NO_LINE_START.has(token) && cur.length > 1) {
        const last = cur.slice(-1);
        lines.push(cur.slice(0, -1));
        cur = last + token;
      } else {
        lines.push(cur.replace(/\s+$/, ''));
        cur = /^\s+$/.test(token) ? '' : token;
      }
    }
    lines.push(cur);
  }
  return lines.length ? lines : [''];
}

/** 按最大行数裁剪并加省略号 */
export function ellipsizeLines(ctx, lines, maxLines, maxWidth, font = null) {
  if (!maxLines || lines.length <= maxLines) return lines;
  const out = lines.slice(0, maxLines);
  if (font && ctx) ctx.font = font;
  let last = out[maxLines - 1].replace(/\s+$/, '');
  while (last.length > 0 && widthOf(ctx, last + '…') > maxWidth) {
    last = last.slice(0, -1);
  }
  out[maxLines - 1] = (last || '') + '…';
  return out;
}

/**
 * 计算排版结果。
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} text
 * @param {object} o
 * @param {number} o.x 文本框左边界（align=center/right 时文本在框内居中/右对齐）
 * @param {number} o.y 上边界
 * @param {number} o.maxWidth 最大行宽
 * @param {number} o.fontSize 字号
 * @param {number} [o.lineHeight] 行高（默认 fontSize * 1.42）
 * @param {number} [o.maxLines] 最大行数
 * @param {string} [o.fontFamily]
 * @param {string} [o.fontWeight]
 * @param {'left'|'center'|'right'} [o.align]
 * @param {'top'|'middle'|'bottom'} [o.verticalAlign]
 * @param {boolean} [o.ellipsis=true]
 */
/* 断行结果缓存：滚动等逐帧重绘时同一文案反复排版，
   每帧数千次 measureText 是微信小游戏端掉帧主因；缓存按「字号字体 + 行宽 + 最大行数 + 原文」命中。 */
const LAYOUT_CACHE = new Map();
const LAYOUT_CACHE_MAX = 1200;
export function clearTextLayoutCache() { LAYOUT_CACHE.clear(); }
export function textLayoutCacheSize() { return LAYOUT_CACHE.size; }

export function layoutText(ctx, text, o = {}) {
  const fontSize = o.fontSize || 14;
  const font = o.font || fontString(fontSize, o.fontFamily, o.fontWeight);
  const maxWidth = Math.max(1, o.maxWidth || 200);
  const lineHeight = o.lineHeight || fontSize * 1.42;
  const maxLines = o.maxLines || 0;
  const src = String(text == null ? '' : text);
  const key = `${maxLines}\u0001${maxWidth}\u0001${font}\u0001${src}`;
  let lines = LAYOUT_CACHE.get(key);
  if (!lines) {
    lines = wrapText(ctx, src, maxWidth, font);
    if (maxLines && lines.length > maxLines) {
      lines = ellipsizeLines(ctx, lines, maxLines, maxWidth, font);
    }
    if (LAYOUT_CACHE.size >= LAYOUT_CACHE_MAX) LAYOUT_CACHE.clear();
    LAYOUT_CACHE.set(key, lines);
  }
  const height = lines.length * lineHeight;
  const align = o.align || 'left';
  let y = o.y || 0;
  if (o.verticalAlign === 'middle') y -= height / 2;
  else if (o.verticalAlign === 'bottom') y -= height;
  const x = o.x || 0;
  return { lines, font, fontSize, lineHeight, maxWidth, x, y, width: maxWidth, height, align, color: o.color };
}

/** 绘制排版结果；返回实际占用高度 */
export function drawTextLayout(ctx, layout) {
  if (!ctx || !layout || !layout.lines.length) return 0;
  const prevFont = ctx.font;
  const prevAlign = ctx.textAlign;
  const prevBaseline = ctx.textBaseline;
  ctx.font = layout.font;
  ctx.textAlign = layout.align || 'left';
  ctx.textBaseline = 'top';
  const lh = layout.lineHeight;
  const drawX = layout.align === 'center' ? layout.x + layout.width / 2
    : layout.align === 'right' ? layout.x + layout.width : layout.x;
  for (let i = 0; i < layout.lines.length; i++) {
    if (layout.lines[i]) ctx.fillText(layout.lines[i], drawX, layout.y + i * lh);
  }
  ctx.font = prevFont;
  ctx.textAlign = prevAlign;
  ctx.textBaseline = prevBaseline;
  return layout.lines.length * lh;
}
