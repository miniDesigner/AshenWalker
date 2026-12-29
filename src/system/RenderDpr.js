// 渲染 DPR 下限（B-0 预埋）：与设备真实 pixelRatio 解耦，避免 PC 工具模糊
// 依据：《00-总览》§4.1 B-0 / 《06-Ardot对接规范》§6.1 / 补充文档《PC工具画面模糊修复》
export const DESIGN_DPR = 3;

/**
 * 计算 Canvas 渲染像素比。
 * - 设备 pixelRatio 缺失 / NaN / <= 0 时兜底为设计 DPR
 * - 高于设计 DPR 的真机保留原值
 * - 注意：设备真实 pixelRatio 仍单独用于 safeArea 归一化，不得用本值代替
 */
export function renderDprOf(devicePixelRatio) {
  const value = Number(devicePixelRatio);
  if (!Number.isFinite(value) || value <= 0) return DESIGN_DPR;
  return Math.max(value, DESIGN_DPR);
}

/** 创建按渲染 DPR 归一化的 Canvas 上下文（逻辑坐标不变） */
export function createRenderContext(canvas, screenWidth, screenHeight, devicePixelRatio) {
  const renderDpr = renderDprOf(devicePixelRatio);
  canvas.width = Math.round(screenWidth * renderDpr);
  canvas.height = Math.round(screenHeight * renderDpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(renderDpr, 0, 0, renderDpr, 0, 0);
  return { ctx, renderDpr, canvasWidth: canvas.width, canvasHeight: canvas.height };
}
