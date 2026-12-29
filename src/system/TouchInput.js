// 微信小游戏输入绑定：clientX/clientY 与适配后的逻辑像素同坐标系
// PC 端鼠标事件虽会转换为触摸事件，但补 wx.onMouseDown 兜底并做同坐标去重，
// 避免 PC 端偶发丢失点击或一次点击被处理两次。

export function bindTouchInput(wx, handler) {
  if (!wx || typeof handler !== 'function') return false;
  let bound = false;
  let lastAt = 0;
  let lastX = NaN;
  let lastY = NaN;

  const dispatch = (x, y) => {
    const nx = Number(x);
    const ny = Number(y);
    if (!Number.isFinite(nx) || !Number.isFinite(ny)) return;
    const now = Date.now();
    if (now - lastAt < 60 && Math.abs(nx - lastX) < 2 && Math.abs(ny - lastY) < 2) return;
    lastAt = now;
    lastX = nx;
    lastY = ny;
    handler(nx, ny);
  };

  if (typeof wx.onTouchStart === 'function') {
    wx.onTouchStart(event => {
      const touch = event && event.touches && event.touches[0];
      if (!touch) return;
      dispatch(touch.clientX, touch.clientY);
    });
    bound = true;
  }
  if (typeof wx.onMouseDown === 'function') {
    wx.onMouseDown(event => {
      if (!event || (event.button !== undefined && event.button !== 0)) return;
      dispatch(event.x !== undefined ? event.x : event.clientX, event.y !== undefined ? event.y : event.clientY);
    });
    bound = true;
  }
  return bound;
}
