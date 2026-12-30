// 微信小程序右上角胶囊避让：胶囊由微信系统绘制在安全区内部，会遮挡右上角 HUD。
// 统一在 Game.contentTop 中扣除胶囊增量，渲染与命中同源，禁止在别处重复换算。

const DEFAULT_MARGIN = 8; // 胶囊下沿到内容之间的最小留白（逻辑像素 / pt）
const MAX_EXTRA = 64;     // 异常机型上限保护，避免内容被压得过小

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
 * 计算胶囊底部相对已归一化顶部安全区（safeArea.top）需要额外避让的高度。
 * - 胶囊 bottom 与 safeArea.top 同为屏幕绝对坐标，直接相减；
 * - 胶囊完全落在安全区内时不产生增量；
 * - 无胶囊 API 或显式传 null 返回 0，保证浏览器预览与既有测试口径不变。
 */
export function computeCapsuleExtra(capsule, safeAreaTop = 0, margin = DEFAULT_MARGIN) {
  if (!capsule || !Number.isFinite(Number(capsule.bottom))) return 0;
  const bottom = Number(capsule.bottom);
  const top = Math.max(0, Number(safeAreaTop) || 0);
  if (bottom <= top) return 0;
  const delta = bottom + Math.max(0, Number(margin) || 0) - top;
  return Math.max(0, Math.min(MAX_EXTRA, Math.round(delta)));
}
