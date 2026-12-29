/** Canvas 2D 测试替身：记录文字、矩形与按钮绘制，支持 measureText / translate / scale */
export function mockCtx() {
  const calls = { fills: [], strokes: [], images: [], texts: [], rects: [] };
  return {
    calls,
    font: '14px sans-serif', fillStyle: '#000', strokeStyle: '#000', lineWidth: 1,
    globalAlpha: 1, textAlign: 'left', textBaseline: 'alphabetic',
    save() {}, restore() {}, clearRect() {}, translate() {}, scale() {},
    beginPath() {}, rect(x, y, w, h) { calls.rects.push({ x, y, w, h }); }, clip() {},
    moveTo() {}, lineTo() {}, stroke() {}, arcTo() {}, closePath() {}, ellipse() {}, arc() {}, fill() {},
    fillRect(x, y, w, h) { calls.fills.push({ x, y, w, h, style: this.fillStyle }); },
    strokeRect(x, y, w, h) { calls.strokes.push({ x, y, w, h }); },
    drawImage(img, x, y, w, h) { calls.images.push({ x, y, w, h, alpha: this.globalAlpha }); },
    fillText(t, x, y) { calls.texts.push({ t, x, y, alpha: this.globalAlpha, font: this.font }); },
    measureText(t) { return { width: String(t).length * 10 }; },
    createLinearGradient() { return { addColorStop() {} }; }
  };
}
