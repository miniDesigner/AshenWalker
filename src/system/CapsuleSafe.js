// 微信小程序右上角胶囊局部避让：胶囊由微信系统绘制在安全区右上角，
// 仅调整与之实际重叠的信息/交互元素，绝不整体平移或缩放界面。

const DEFAULT_MARGIN = 8; // 胶囊四周最小留白（逻辑像素 / pt）
const MAX_EXTRA = 64;     // 异常机型下沿上限保护

/** 读取微信胶囊屏幕坐标（逻辑像素）；非微信环境返回 null */
export function readWxCapsule(wx = globalThis.wx) {
  if (!wx || typeof wx.getMenuButtonBoundingClientRect !== 'function') return null;
  try {
    const r = wx.getMenuButtonBoundingClientRect();
    if (!r || !Number.isFinite(Number(r.bottom)) || !Number.isFinite(Number(r.right))) return null;
    return {
      top: Number(r.top) || 0,
      bottom: Number(r.bottom) || 0,
      left: Number(r.left) || 0,
      right: Number(r.right) || 0,
      width: Number(r.width) || 0,
      height: Number(r.height) || 0
    };
  } catch { return null; }
}

/**
 * 计算胶囊避让矩形（屏幕逻辑像素，含留白）。
 * 胶囊位于顶部安全区之内，因此矩形纵向从 safeArea.top 起，到胶囊下沿 + margin 止。
 * 无胶囊 API 或显式传 null 返回 null，保证浏览器预览与既有测试口径不变。
 */
export function computeCapsuleBox(capsule, safeAreaTop = 0, margin = DEFAULT_MARGIN) {
  if (!capsule || !Number.isFinite(Number(capsule.left)) || !Number.isFinite(Number(capsule.right)) ||
      !Number.isFinite(Number(capsule.bottom))) return null;
  const left = Number(capsule.left);
  const right = Number(capsule.right);
  const bottom = Number(capsule.bottom);
  if (!(right > left && bottom > 0)) return null;
  const m = Math.max(0, Number(margin) || 0);
  const top = Math.max(0, Number(safeAreaTop) || 0);
  return {
    left: left - m,
    right: right + m,
    top,
    bottom: Math.min(top + MAX_EXTRA, bottom + m)
  };
}

/** 矩形与避让盒是否相交 */
export function intersectsCapsule(rect, box) {
  if (!rect || !box) return false;
  return rect.x < box.right && rect.x + rect.w > box.left &&
         rect.y < box.bottom && rect.y + rect.h > box.top;
}

/**
 * 仅对与胶囊相交的元素做局部避让：
 * 优先水平左移/收缩右边界到胶囊左侧（保持原 y 与右对齐语义）；
 * 空间不足时才下移到胶囊下沿。未相交时返回原 rect。
 */
export function avoidCapsuleRect(rect, box, opts = {}) {
  if (!intersectsCapsule(rect, box)) return { rect, adjusted: false };
  const minX = opts.minX === undefined ? 0 : opts.minX;
  const minW = opts.minW === undefined ? 24 : opts.minW;
  const maxY = opts.maxY === undefined ? Infinity : opts.maxY;
  const gap = Math.max(0, Number(opts.gap) || 0);
  const limitRight = box.left - gap;

  const leftShift = Math.max(0, rect.x + rect.w - limitRight);
  const candX = Math.max(minX, rect.x - leftShift);
  const candW = Math.min(rect.w, limitRight - candX);
  if (candW >= minW && candX + candW <= limitRight + 1e-6) {
    return { rect: { ...rect, x: candX, w: candW }, adjusted: true, direction: 'horizontal' };
  }

  const candY = box.bottom + gap;
  if (candY + rect.h <= maxY) {
    return { rect: { ...rect, y: candY }, adjusted: true, direction: 'vertical' };
  }
  return { rect, adjusted: false };
}

/** 兼容旧导出名：仅表示胶囊下沿相对顶部安全区的最大增量，不再用于全局内容起点 */
export function computeCapsuleExtra(capsule, safeAreaTop = 0, margin = DEFAULT_MARGIN) {
  const box = computeCapsuleBox(capsule, safeAreaTop, margin);
  return box ? Math.max(0, Math.round(box.bottom - Math.max(0, Number(safeAreaTop) || 0))) : 0;
}
