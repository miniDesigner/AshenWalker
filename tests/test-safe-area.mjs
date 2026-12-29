// 守护微信 safeArea 绝对坐标 → inset 归一化，防止全屏缩成亚像素空白
import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSafeArea, windowInfoToSafeInsets } from '../src/system/SafeArea.js';
import { Game } from '../src/game/Game.js';

function createFakeCtx() {
  const ops = [];
  return {
    ops,
    save() {}, restore() {},
    clearRect() {},
    setTransform() {},
    // 故意不提供 ctx.ellipse，守护微信小游戏 Canvas 2D 兼容性
    beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, arc() {}, arcTo() {},
    rect() {}, clip() {}, fill() {}, stroke() {},
    fillRect(x, y, w, h) { ops.push({ op: 'fillRect', x, y, w, h }); },
    fillText(text, x, y) { ops.push({ op: 'fillText', text, x, y }); },
    createLinearGradient() { return { addColorStop() {} }; }
  };
}

test('微信 getWindowInfo safeArea 为绝对坐标时归一化为 inset 高度', () => {
  const info = { screenWidth: 375, screenHeight: 812, safeArea: { top: 44, left: 0, bottom: 812, right: 375, width: 375, height: 768 } };
  assert.deepEqual(windowInfoToSafeInsets(info), { top: 44, bottom: 0 });

  const notch = { screenWidth: 430, screenHeight: 932, safeArea: { top: 59, bottom: 879, left: 0, right: 430 } };
  assert.deepEqual(windowInfoToSafeInsets(notch), { top: 59, bottom: 53 });
});

test('预览/测试传入 inset 高度时保持原值', () => {
  assert.deepEqual(normalizeSafeArea({ top: 59, bottom: 0 }, 932), { top: 59, bottom: 0 });
  assert.deepEqual(normalizeSafeArea({ top: 47, bottom: 34 }, 812), { top: 47, bottom: 34 });
  assert.deepEqual(normalizeSafeArea(undefined, 812), { top: 0, bottom: 0 });
});

test('微信绝对坐标下 Game 实际绘制非空且尺寸合理（不出现亚像素空白）', () => {
  const ctx = createFakeCtx();
  const game = new Game({
    ctx, canvas: {}, screenWidth: 375, screenHeight: 812,
    safeArea: { top: 44, bottom: 812, left: 0, right: 375 },
    renderDpr: 3
  });
  assert.equal(game.safeArea.top, 44);
  assert.equal(game.safeArea.bottom, 0);
  assert.ok(game.adapt.k > 0.8 && game.adapt.k < 1.1, `k 异常：${game.adapt.k}`);

  const result = game.render();
  assert.equal(result.scene, 'loading');
  const fills = ctx.ops.filter(o => o.op === 'fillRect' && o.w > 10 && o.h > 10);
  const texts = ctx.ops.filter(o => o.op === 'fillText' && o.text);
  assert.ok(fills.length > 5, `大面积填充调用过少：${fills.length}`);
  assert.ok(texts.length > 5, `可见文字调用过少：${texts.length}`);
  assert.ok(result.iconMin > 10, `合规图标缩成亚像素：${result.iconMin}`);
});

test('刘海屏绝对坐标下底部导航贴安全区上沿', () => {
  const ctx = createFakeCtx();
  const game = new Game({
    ctx, canvas: {}, screenWidth: 430, screenHeight: 932,
    safeArea: { top: 59, bottom: 879, left: 0, right: 430 },
    renderDpr: 3
  });
  assert.equal(game.safeArea.bottom, 53);
  assert.equal(game.adapt.innerH, 932 - 59 - 53);
  game.enterScene('camp');
  const nav = game.entries.find(e => e.node.name === 'frame:navBar');
  assert.ok(nav, '营地导航节点缺失');
  assert.ok(Math.abs(nav.rect.y + nav.rect.h - (59 + game.adapt.innerH)) < 1e-6);
});
