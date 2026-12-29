// Phase 3 · 差异 D2：Loading 地平线滤水塔蒸汽矢量（由代码补，不改设计稿）
import { CONTRACT } from './Adapt.js';

/**
 * 在 spec 的 img:horizon 矩形内补蒸汽矢量。
 * 几何锚点来自 spec 节点（不猜测屏幕坐标），仅蒸汽形状由代码注入。
 */
export function drawLoadingSteam(ctx, horizonRect, adapt, tick = 0) {
  if (!horizonRect) return;
  const s = adapt.k / CONTRACT.DPR;
  const cx = horizonRect.x + 965 * s;
  const top = horizonRect.y + 200 * s;
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const phase = (tick * 0.02 + i * 0.33) % 1;
    const drift = Math.sin(phase * Math.PI * 2 + i) * 10 * s;
    const rise = phase * 96 * s;
    const r = (14 + i * 6 + phase * 10) * s;
    const alpha = 0.22 * (1 - phase);
    ctx.fillStyle = `rgba(214, 196, 168, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    if (typeof ctx.ellipse === 'function') {
      ctx.ellipse(cx + drift, top - rise, r * 1.3, r * 0.72, 0, 0, Math.PI * 2);
    } else if (typeof ctx.arc === 'function') {
      ctx.arc(cx + drift, top - rise, r, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  ctx.restore();
}
