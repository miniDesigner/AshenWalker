// Loading 界面 ICP 备案信息（单一真相源）
// 🔴 本项目尚未下证：备案号留【待填】，禁止复用其他项目的服务备案号。
// 下证后只改本文件顶部两个常量，并同步 Ardot txt:icpFiling / txt:icpEntity 与元素对照表。
export const ICP_FILING_NO = '【待填：服务备案号】';
export const ICP_ENTITY = '摩若游戏（广州）有限公司'; // 取自项目资产《04-申报主体信息》

export function icpFilingLayout(w, h, progressCardBottom) {
  const advice = { y: Math.max(96, h * 0.13) + 12 }; // 与 ComplianceSystem.healthAdviceLayout 上界一致
  const startY = progressCardBottom + 6;
  const fontSize = 10;
  const lineHeight = 13;
  const available = advice.y - startY;
  const singleLine = available < lineHeight * 2;
  return {
    x: 16,
    y: singleLine ? Math.max(startY, advice.y - lineHeight - 4) : startY,
    w: w - 32,
    fontSize,
    lineHeight,
    singleLine,
    text: singleLine ? `${ICP_FILING_NO} · ${ICP_ENTITY}` : ICP_FILING_NO,
    entity: singleLine ? null : ICP_ENTITY
  };
}

export function drawIcpFiling(ctx, w, h, progressCardBottom) {
  const box = icpFilingLayout(w, h, progressCardBottom);
  ctx.save();
  ctx.fillStyle = 'rgba(234, 248, 255, 0.82)';
  ctx.font = `${box.fontSize}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(box.text, w / 2, box.y);
  if (box.entity) ctx.fillText(box.entity, w / 2, box.y + box.lineHeight);
  ctx.restore();
  return box;
}
