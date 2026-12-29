// 安全区口径归一化：微信 getWindowInfo().safeArea 返回绝对坐标，适配层需要 inset 高度
// 禁止在别处重复做 safeArea 减法，统一经此函数后传入 computeAdapt

/**
 * 将安全区归一化为 { top, bottom } 的 inset 高度（逻辑像素）。
 * - 微信/wx.getWindowInfo()：safeArea.top 与 safeArea.bottom 均为屏幕绝对坐标
 *   （例如 375×812 屏幕上 { top: 44, bottom: 812, left: 0, right: 375 }）
 * - 浏览器预览 / 测试：safeArea 直接以 inset 高度传入（例如 { top: 59, bottom: 0 }）
 * 判定规则：bottom > screenHeight / 2 时视为绝对坐标，转为 screenHeight - bottom。
 */
export function normalizeSafeArea(safeArea, screenHeight) {
  const raw = safeArea || {};
  const h = Number(screenHeight);
  const top = Math.max(0, Number(raw.top) || 0);
  const bottomRaw = Math.max(0, Number(raw.bottom) || 0);
  const bottom = (Number.isFinite(h) && h > 0 && bottomRaw > h / 2)
    ? Math.max(0, h - bottomRaw)
    : bottomRaw;
  return { top, bottom };
}

/** 从微信窗口信息直接取归一化后的适配入参 */
export function windowInfoToSafeInsets(win) {
  return normalizeSafeArea(win && win.safeArea, win && win.screenHeight);
}
