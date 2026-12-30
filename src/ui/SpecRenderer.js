// Phase 3 · spec 驱动渲染与命中同源（§6.2 ~ §6.4）
// 几何 / 素材 / 文案来自 ui-spec；动态数值、交互态、进度由运行时 override 注入
import { CONTRACT, computeAdapt, nodeRect, coordDomainOf } from './Adapt.js';
import { fontString, layoutText, drawTextLayout } from './TextLayout.js';
import { avoidCapsuleRect } from '../system/CapsuleSafe.js';

export const CANONICAL_FONT_FAMILY = 'SourceHanSansSC';
export const DEFAULT_STROKE_DESIGN_PX = 2;

function isFiniteNumber(v) {
  return typeof v === 'number' && Number.isFinite(v);
}

/** 覆盖优先级：运行时值 > spec 静态值 > 默认值（§6.4 契约二） */
export function resolveNode(specNode, overrides = {}) {
  const patch = overrides[specNode.name] || overrides[specNode.id] || null;
  if (!patch) return specNode;
  const out = { ...specNode, ...patch };
  if (patch.scaleX !== undefined && isFiniteNumber(specNode.w)) {
    out.w = specNode.w * Math.max(0, Math.min(1, patch.scaleX));
  }
  return out;
}

/** 渐变方向由 gradientTransform 前两列 (a,b) 决定，投影四角求起止点 */
function gradientEndpoints(transform, rect) {
  const a = transform && transform[0] && transform[0][0];
  const b = transform && transform[0] && transform[0][1];
  let dx = (a || 0) * rect.w;
  let dy = (b || 0) * rect.h;
  if (Math.abs(dx) < 1e-6 && Math.abs(dy) < 1e-6) {
    dx = 0; dy = rect.h;
  }
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const corners = [
    [rect.x, rect.y], [rect.x + rect.w, rect.y],
    [rect.x, rect.y + rect.h], [rect.x + rect.w, rect.y + rect.h]
  ];
  let min = Infinity, max = -Infinity;
  for (const [cx, cy] of corners) {
    const t = (cx - rect.x) * ux + (cy - rect.y) * uy;
    if (t < min) min = t;
    if (t > max) max = t;
  }
  return { x0: rect.x + ux * min, y0: rect.y + uy * min, x1: rect.x + ux * max, y1: rect.y + uy * max };
}

function hexToRgba(hex, alpha) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return `rgba(0,0,0,${alpha})`;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

const CAPSULE_EXEMPT_PREFIX = /^(bg:|screen:|scrim:|panel:|group:)/;

function capsuleExempt(node, rect, adapt) {
  if (!node.name || CAPSULE_EXEMPT_PREFIX.test(node.name)) return true;
  if (rect.w >= adapt.screenWidth * 0.92 && rect.h >= adapt.screenHeight * 0.9) return true;
  // 大尺寸底板/装饰不因胶囊变形，只调整信息文本与交互控件
  if (!/^bind:/.test(node.name) && node.type !== 'TEXT' &&
      rect.w >= adapt.screenWidth * 0.7 && rect.h >= 120) return true;
  return false;
}

function estimateTextWidth(str, fontPx) {
  let units = 0;
  for (const ch of String(str || '')) {
    if (ch === '\n') break;
    units += /[\u2e80-\uffff]/.test(ch) ? 1 : 0.55;
  }
  return units * fontPx;
}

function textOverlapsCapsule(node, rect, box, scale) {
  const tw = estimateTextWidth(node.content, (node.fontSize || 12) * scale);
  const align = node.textAlignHorizontal || 'LEFT';
  const left = align === 'CENTER' ? rect.x + (rect.w - tw) / 2
    : align === 'RIGHT' ? rect.x + rect.w - tw : rect.x;
  return left + tw > box.left + 8 && left < box.right;
}

export class SpecRenderer {
  constructor(spec) {
    this.spec = spec;
    this.byId = new Map();
    this.screens = spec.screens || {};
    this.overlays = spec.overlays || {};
    for (const list of [...Object.values(this.screens), ...Object.values(this.overlays)]) {
      for (const n of list) this.byId.set(n.id, n);
    }
  }

  /** 收集某界面（及可选弹窗）的可绘制节点与 rect；渲染与命中共用 */
  collect(screenName, adapt, overrides = {}, opts = {}) {
    const list = this.screens[screenName];
    if (!list) throw new Error(`spec 缺少 screen:${screenName}`);
    const entries = [];
    const rectById = new Map();

    const overlayName = opts.overlay;
    const overlayRoot = overlayName ? this.overlays[overlayName] : null;
    // overlay 在 Ardot 中横向排在 x=1450（画板外），运行时平移到物理屏内
    const overlayShiftX = overlayRoot ? -(overlayRoot[0].x / CONTRACT.DPR) * adapt.k : 0;

    const build = (nodes, shiftX, source) => {
      for (const specNode of nodes) {
        const node = resolveNode(specNode, overrides);
        if (node.visible === false) continue;
        const parent = node.parentId ? rectById.get(node.parentId) : null;
        let rect;
        if (node.coordSpace === 'component' && parent) {
          // 组件内子层：跟随父框，绝不二次判安全区（§2.3）
          const s = adapt.k;
          const hc = node.constraints && node.constraints.h;
          const vc = node.constraints && node.constraints.v;
          const fullWidth = hc === 'STRETCH' && node.x === 0 && node.w === CONTRACT.CANVAS_W;
          const fullHeight = vc === 'STRETCH' && node.y === 0 && node.h === CONTRACT.CANVAS_H;
          rect = {
            x: fullWidth ? 0 : parent.x + (node.x / CONTRACT.DPR) * s,
            y: fullHeight ? 0 : parent.y + (node.y / CONTRACT.DPR) * s,
            w: fullWidth ? adapt.screenWidth : (node.w / CONTRACT.DPR) * s,
            h: fullHeight ? adapt.screenHeight : (node.h / CONTRACT.DPR) * s,
            domain: 'local'
          };
          if (!fullWidth && hc === 'STRETCH') rect.w = parent.w;
        } else {
          rect = nodeRect(node, adapt, CONTRACT);
          rect.x += shiftX;
        }
        // 胶囊局部避让：仅调整与胶囊矩形重叠的信息/交互节点，渲染与命中共用同一 rect
        if (opts.capsuleBox && node.coordSpace !== 'component' && !capsuleExempt(node, rect, adapt)) {
          const scale = adapt.k / CONTRACT.DPR;
          const wideText = node.type === 'TEXT' && rect.w >= adapt.screenWidth * 0.8;
          if (!wideText || textOverlapsCapsule(node, rect, opts.capsuleBox, scale)) {
            rect = avoidCapsuleRect(rect, opts.capsuleBox, {
              minX: adapt.ox,
              maxY: adapt.safeAreaTop + adapt.innerH,
              minW: Math.min(24, rect.w)
            }).rect;
          }
        }
        rectById.set(node.id, rect);
        entries.push({ node, rect, domain: coordDomainOf(node, CONTRACT), source });
      }
    };

    build(list, 0, 'screen');
    if (overlayRoot) build(overlayRoot, overlayShiftX, 'overlay');
    return entries;
  }

  /** 命中同源：与渲染共用 collect 的 rect；返回最上层可交互节点
   *  opts.interactiveNames 为可点击节点名白名单（排除 HUD 展示绑定与按钮文字）；
   *  opts.overlay 有值时只响应弹窗层，点击遮罩或面板空白均消耗为关闭弹窗。
   */
  hitTest(entries, x, y, opts = {}) {
    const allowed = opts.interactiveNames ? new Set(opts.interactiveNames) : null;
    const isInteractive = node => allowed ? allowed.has(node.name) : /^bind:/.test(node.name);
    for (let i = entries.length - 1; i >= 0; i--) {
      const { node, rect, source } = entries[i];
      if (node.visible === false || node.name === 'scrim:modal') continue;
      if (opts.overlay && source === 'screen') continue;
      if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) {
        if (opts.interactiveOnly === true) {
          if (isInteractive(node)) return { node, rect };
          if (opts.overlay && /^panel:/.test(node.name)) return { node, rect, scrimConsumed: true };
        } else {
          return { node, rect };
        }
      }
    }
    // 弹窗遮罩消耗点击，防止穿透到底层
    if (opts.overlay) {
      const scrim = entries.find(e => e.node.name === 'scrim:modal');
      if (scrim) return { node: scrim.node, rect: scrim.rect, scrimConsumed: true };
    }
    return null;
  }

  /** 绘制：不提前 return，不重绘；静态图 alpha = opacity × imageOpacity */
  draw(ctx, entries, opts = {}) {
    const scale = opts.adapt ? opts.adapt.k / CONTRACT.DPR : 1;
    const images = opts.images || {};
    ctx.save();
    for (const { node, rect } of entries) {
      const alpha = (node.opacity === undefined ? 1 : node.opacity) *
                    (node.imageOpacity === undefined ? 1 : node.imageOpacity);
      if (alpha <= 0) continue;
      ctx.save();
      ctx.globalAlpha = alpha;

      if (node.clipsContent) {
        ctx.beginPath();
        ctx.rect(rect.x, rect.y, rect.w, rect.h);
        ctx.clip();
      }

      // 填充：SOLID / GRADIENT_LINEAR（TEXT 节点的 fillHex 是文字色，不得当作背景矩形）
      if (node.fillHex && node.type !== 'TEXT') {
        ctx.fillStyle = hexToRgba(node.fillHex, node.fillOpacity === undefined ? 1 : node.fillOpacity);
        this._fillShape(ctx, node, rect, scale);
      } else if (node.gradient && node.type !== 'TEXT') {
        const ep = gradientEndpoints(node.gradient.transform, rect);
        const g = ctx.createLinearGradient(ep.x0, ep.y0, ep.x1, ep.y1);
        for (const s of node.gradient.stops) {
          g.addColorStop(s.position, hexToRgba(s.color, s.alpha));
        }
        ctx.fillStyle = g;
        ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      }

      // 图片（IMAGE 填充）
      if (node.imageHash && images[node.imageHash]) {
        ctx.drawImage(images[node.imageHash], rect.x, rect.y, rect.w, rect.h);
      }

      // 描边（TEXT 节点的 textStroke 属文字样式，非容器描边）
      if (node.textStroke && node.type !== 'TEXT') {
        ctx.strokeStyle = hexToRgba(node.textStroke, node.strokeOpacity === undefined ? 1 : node.strokeOpacity);
        ctx.lineWidth = (node.strokeWidth === undefined ? DEFAULT_STROKE_DESIGN_PX : node.strokeWidth) * scale;
        if (rect.h <= 0.01) {
          ctx.beginPath();
          ctx.moveTo(rect.x, rect.y);
          ctx.lineTo(rect.x + rect.w, rect.y);
          ctx.stroke();
        } else {
          if (node.cornerRadius) this._roundedPath(ctx, rect, node.cornerRadius * scale);
          else ctx.rect(rect.x, rect.y, rect.w, rect.h);
          ctx.stroke();
        }
      }

      // 文字：按节点宽度自动换行（需求 1），支持 \n 与垂直对齐
      if (node.content !== undefined && node.fontSize !== undefined) {
        const fontPx = node.fontSize * scale;
        const weight = node.fontName && node.fontName.style === 'Bold' ? 'bold' : 'normal';
        const font = fontString(fontPx, CANONICAL_FONT_FAMILY, weight);
        ctx.fillStyle = node.fillHex
          ? hexToRgba(node.fillHex, node.fillOpacity === undefined ? 1 : node.fillOpacity)
          : '#f0e6d2';
        const align = node.textAlignHorizontal || 'LEFT';
        const va = node.textAlignVertical === 'CENTER' ? 'middle'
          : node.textAlignVertical === 'BOTTOM' ? 'bottom' : 'top';
        const lh = fontPx * 1.42;
        const maxLines = rect.h > lh * 0.5 ? Math.max(1, Math.floor(rect.h / lh)) : 0;
        const layout = layoutText(ctx, node.content, {
          x: rect.x, y: rect.y, maxWidth: rect.w, font, lineHeight: lh,
          align: align === 'CENTER' ? 'center' : align === 'RIGHT' ? 'right' : 'left',
          verticalAlign: va, maxLines
        });
        drawTextLayout(ctx, layout);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  _roundedPath(ctx, rect, r) {
    const rr = Math.min(r, rect.w / 2, rect.h / 2);
    ctx.beginPath();
    ctx.moveTo(rect.x + rr, rect.y);
    ctx.arcTo(rect.x + rect.w, rect.y, rect.x + rect.w, rect.y + rect.h, rr);
    ctx.arcTo(rect.x + rect.w, rect.y + rect.h, rect.x, rect.y + rect.h, rr);
    ctx.arcTo(rect.x, rect.y + rect.h, rect.x, rect.y, rr);
    ctx.arcTo(rect.x, rect.y, rect.x + rect.w, rect.y, rr);
    ctx.closePath();
  }

  _fillShape(ctx, node, rect, scale) {
    if (rect.w <= 0 || rect.h <= 0) return;
    if (node.type === 'ELLIPSE') {
      // 优先 ellipse，缺失时降级 arc / rect，兼容不同 Canvas 2D 实现
      ctx.beginPath();
      if (typeof ctx.ellipse === 'function') {
        ctx.ellipse(rect.x + rect.w / 2, rect.y + rect.h / 2, rect.w / 2, rect.h / 2, 0, 0, Math.PI * 2);
      } else if (typeof ctx.arc === 'function') {
        ctx.arc(rect.x + rect.w / 2, rect.y + rect.h / 2, Math.min(rect.w, rect.h) / 2, 0, Math.PI * 2);
      } else {
        ctx.rect(rect.x, rect.y, rect.w, rect.h);
      }
      ctx.fill();
    } else if (node.cornerRadius) {
      this._roundedPath(ctx, rect, node.cornerRadius * scale);
      ctx.fill();
    } else {
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    }
  }
}

export { computeAdapt, nodeRect, coordDomainOf, CONTRACT };
