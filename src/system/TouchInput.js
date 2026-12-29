// 微信小游戏输入绑定：clientX/clientY 与适配后的逻辑像素同坐标系
// PC 端鼠标事件虽会转换为触摸事件，但补 wx.onMouseDown 兜底并做同坐标去重，
// 避免 PC 端偶发丢失点击或一次点击被处理两次。
// dragMode=true 时点击在 touchEnd 派发，拖动超过阈值不触发点击。

export function bindTouchInput(wx, handler, opts = {}) {
  if (!wx || typeof handler !== 'function') return false;
  const onDrag = typeof opts.onDrag === 'function' ? opts.onDrag : null;
  const dragMode = opts.dragMode === true;
  let bound = false;
  let lastAt = 0;
  let lastX = NaN;
  let lastY = NaN;
  let startX = NaN;
  let startY = NaN;
  let prevY = NaN;
  let moved = false;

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
      startX = Number(touch.clientX);
      startY = Number(touch.clientY);
      prevY = startY;
      moved = false;
      if (!dragMode) dispatch(touch.clientX, touch.clientY);
    });
    bound = true;
  }
  if (typeof wx.onTouchMove === 'function' && onDrag) {
    wx.onTouchMove(event => {
      const touch = event && event.touches && event.touches[0];
      if (!touch) return;
      const y = Number(touch.clientY);
      if (!Number.isFinite(y) || !Number.isFinite(prevY)) return;
      const dy = y - prevY;
      prevY = y;
      if (Math.abs(y - startY) > 8) moved = true;
      if (moved) onDrag(dy);
    });
    bound = true;
  }
  if (dragMode && typeof wx.onTouchEnd === 'function') {
    wx.onTouchEnd(event => {
      const touch = event && event.changedTouches && event.changedTouches[0];
      if (!touch || moved) return;
      dispatch(touch.clientX, touch.clientY);
    });
  }
  if (typeof wx.onMouseDown === 'function') {
    wx.onMouseDown(event => {
      if (!event || (event.button !== undefined && event.button !== 0)) return;
      dispatch(event.x !== undefined ? event.x : event.clientX, event.y !== undefined ? event.y : event.clientY);
    });
    bound = true;
  }
  if (typeof wx.onWheel === 'function' && onDrag) {
    wx.onWheel(event => {
      if (event && Number.isFinite(event.deltaY)) onDrag(event.deltaY);
    });
  }
  return bound;
}
