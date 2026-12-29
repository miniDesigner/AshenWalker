// Phase 0 契约参数与全项目唯一适配函数（§2.3 / §2.4 / §6.2）
// 渲染、命中、滚动共用同一 k、同一 safeAreaTop；禁止在别处重写分母或安全区减法
export const CONTRACT = Object.freeze({
  DESIGN_FILE: '763212787921132',
  BASE_W: 430,
  BASE_H: 932,
  DPR: 3,
  CANVAS_W: 1290,
  CANVAS_H: 2796,
  SAFE_BASE: 177,
  SAFE_PT: 59,
  CONTENT_BASE_H: 873,
  GROUND: 'A',
  SOURCE: 'connector'
});

/**
 * 计算适配系数。
 * 输入为真机逻辑尺寸与真实安全区（逻辑像素），输出唯一 k / ox / oy / dh。
 */
export function computeAdapt(screenWidth, screenHeight, safeAreaTop = 0, safeAreaBottom = 0, c = CONTRACT) {
  const innerH = Math.max(1, screenHeight - safeAreaTop - safeAreaBottom);
  const k = Math.min(screenWidth / c.BASE_W, innerH / c.CONTENT_BASE_H);
  const cw = c.BASE_W * k;
  const ox = (screenWidth - cw) / 2;
  const ch = innerH;
  const oy = 0;
  const dh = innerH / (k / c.DPR);
  const runtimeSafePx = safeAreaTop * c.DPR;
  return { screenWidth, screenHeight, safeAreaTop, safeAreaBottom, innerH, k, cw, ox, ch, oy, dh, runtimeSafePx };
}

/** 顶层坐标域三类分流：full(顶部装饰/底部固定) vs content(普通内容) vs background(整屏豁免) */
export function coordDomainOf(node, c = CONTRACT) {
  if (node.name && node.name.startsWith('bind:background')) return 'background';
  if (node.safeArea === 'local' || node.coordSpace === 'component') return 'local';
  const v = node.constraints && node.constraints.v;
  if (node.y < c.SAFE_BASE && node.safeArea === 'full') return 'full';
  if (v === 'MAX') return 'full';
  return 'content';
}

/** 设计像素 → 适配后逻辑像素（含约束锚定与满宽 STRETCH 贴物理屏宽） */
export function nodeRect(node, adapt, c = CONTRACT) {
  // 设计像素 → 逻辑像素（÷DPR），再乘统一适配系数 adapt.k → 适配后逻辑像素
  const s = adapt.k;
  const x = node.x / c.DPR;
  const y = node.y / c.DPR;
  const w = node.w / c.DPR;
  const h = node.h / c.DPR;
  const domain = coordDomainOf(node, c);
  const hc = node.constraints && node.constraints.h;
  const vc = node.constraints && node.constraints.v;

  // 满宽 STRETCH 贴物理屏宽（§6.2 铁律，覆盖 structure 与 statics 两路径）
  const isFullWidth = hc === 'STRETCH' && node.x === 0 && node.w === c.CANVAS_W;
  let rx = adapt.ox + x * s;
  let rw = w * s;
  if (isFullWidth) { rx = 0; rw = adapt.screenWidth; }
  else if (hc === 'MAX') rx = adapt.ox + (adapt.cw - w * s) - (c.CANVAS_W / c.DPR - x - w) * s;
  else if (hc === 'CENTER') rx = adapt.screenWidth / 2 - (w * s) / 2;

  let ry;
  if (vc === 'MAX') ry = adapt.safeAreaTop + adapt.innerH - h * s;
  else if (domain === 'full') ry = y * s;
  else ry = adapt.safeAreaTop + (y - c.SAFE_PT) * s;

  return { x: rx, y: ry, w: rw, h: h * s, domain };
}
