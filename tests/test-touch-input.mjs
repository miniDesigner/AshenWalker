// 守护微信 onTouchStart → Game.handleTap → 场景切换链路
import test from 'node:test';
import assert from 'node:assert/strict';
import { bindTouchInput } from '../src/system/TouchInput.js';
import { Game } from '../src/game/Game.js';

function makeGame() {
  const ctx = {
    save() {}, restore() {}, clearRect() {}, beginPath() {}, rect() {}, clip() {},
    moveTo() {}, lineTo() {}, stroke() {}, arcTo() {}, closePath() {}, fill() {},
    fillRect() {}, fillText() {}, createLinearGradient() { return { addColorStop() {} }; }
  };
  return new Game({ ctx, screenWidth: 375, screenHeight: 812,
    safeArea: { top: 44, bottom: 812 }, renderDpr: 3 });
}

test('微信 onTouchStart 绑定并传递 clientX/clientY', () => {
  let handler = null;
  const wx = { onTouchStart(fn) { handler = fn; } };
  const hits = [];
  assert.equal(bindTouchInput(wx, (x, y) => hits.push([x, y])), true);
  assert.equal(typeof handler, 'function');
  handler({ touches: [{ clientX: 120, clientY: 640 }] });
  handler({ touches: [] });
  handler({ touches: [{ clientX: 'bad', clientY: 1 }] });
  assert.deepEqual(hits, [[120, 640]]);
  assert.equal(bindTouchInput({}, () => {}), false);
});

test('开始界面点击「开始求生」按钮进入出身选择', () => {
  const game = makeGame();
  game.enterScene('start');
  const btn = game.entries.find(e => e.node.name === 'bind:startBtn');
  assert.ok(btn, '开始按钮节点缺失');
  const cx = btn.rect.x + btn.rect.w / 2;
  const cy = btn.rect.y + btn.rect.h / 2;
  let handler = null;
  bindTouchInput({ onTouchStart(fn) { handler = fn; } }, (x, y) => game.handleTap(x, y));
  handler({ touches: [{ clientX: cx, clientY: cy }] });
  assert.equal(game.state.scene, 'origin');
});
