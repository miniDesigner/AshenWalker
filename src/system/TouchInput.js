// 微信小游戏触摸输入绑定：clientX/clientY 与适配后的逻辑像素同坐标系
// 浏览器预览另有 canvas click 绑定，两者共用 Game.handleTap

export function bindTouchInput(wx, handler) {
  if (!wx || typeof wx.onTouchStart !== 'function' || typeof handler !== 'function') return false;
  wx.onTouchStart(event => {
    const touch = event && event.touches && event.touches[0];
    if (!touch) return;
    const x = Number(touch.clientX);
    const y = Number(touch.clientY);
    if (Number.isFinite(x) && Number.isFinite(y)) handler(x, y);
  });
  return true;
}
