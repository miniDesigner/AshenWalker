// B-1 合规展示：冷启动 Loading 界面常驻《健康游戏忠告》全文 + CADPA 8+ 官方适龄图标
// 依据：《00-总览》§4.1 B-1 / 项目资产《适龄提示官方标识》README
export const HEALTH_ADVICE_LINES = Object.freeze([
  '抵制不良游戏，拒绝盗版游戏。',
  '注意自我保护，谨防受骗上当。',
  '适度游戏益脑，沉迷游戏伤身。',
  '合理安排时间，享受健康生活。'
]);
export const HEALTH_ADVICE_TEXT = HEALTH_ADVICE_LINES.join('');

export const AGE_RATING = '8+';
export const AGE_ICON_PATH = 'assets/compliance/CADPA适龄提示_8+_绿色_原件.png';
/** 标准 5.4 条：最小边长不小于屏幕最小边长的 1/10 */
export function ageIconMinSize(screenWidth, screenHeight) {
  return Math.min(screenWidth, screenHeight) / 10;
}

/** 适龄信息只在 Loading 页体现，无适龄确认弹窗；进入游戏后直接拉起隐私授权 */
export function healthAdviceLayout(w, h) {
  const panelH = Math.max(96, h * 0.13);
  return { x: 16, y: h - panelH - 12, w: w - 32, h: panelH, fontSize: 11, lineHeight: 18 };
}

export function ageIconLayout(w, h) {
  const min = ageIconMinSize(w, h);
  const size = Math.max(min, 48);
  return { x: 24, y: 24, w: size, h: size, path: AGE_ICON_PATH, rating: AGE_RATING };
}

export function drawHealthAdvice(ctx, w, h) {
  const box = healthAdviceLayout(w, h);
  ctx.save();
  ctx.fillStyle = 'rgba(12, 16, 18, 0.78)';
  ctx.fillRect(box.x, box.y, box.w, box.h);
  ctx.fillStyle = '#E8F4F8';
  ctx.font = `${box.fontSize}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  let y = box.y + (box.h - HEALTH_ADVICE_LINES.length * box.lineHeight) / 2;
  for (const line of HEALTH_ADVICE_LINES) {
    ctx.fillText(line, w / 2, y);
    y += box.lineHeight;
  }
  ctx.restore();
  return box;
}
