// 守护冷启动 Loading 进度与蒸汽动画驱动（微信入口与预览共用）
import test from 'node:test';
import assert from 'node:assert/strict';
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

test('Loading 进度随启动循环推进，完成后自动进入 start 界面', async () => {
  const game = makeGame();
  game.start();
  assert.equal(game.state.loadingProgress, 0);
  game.startBootLoop({ durationMs: 30, autoAdvance: true });
  await new Promise(resolve => setTimeout(resolve, 90));
  assert.equal(game.state.loadingProgress, 1);
  assert.equal(game.state.scene, 'start');
  assert.ok(game.tick > 0, '蒸汽动画 tick 应随帧推进');
});

test('手动切场景后启动循环不再回跳 start', async () => {
  const game = makeGame();
  game.start();
  game.startBootLoop({ durationMs: 30, autoAdvance: true });
  game.enterScene('camp');
  assert.equal(game.state.scene, 'camp');
  await new Promise(resolve => setTimeout(resolve, 60));
  assert.equal(game.state.scene, 'camp');
  game.stopBootLoop();
});

test('autoAdvance=false 时进度到 100% 仍停留 Loading 页', async () => {
  const game = makeGame();
  game.start();
  game.startBootLoop({ durationMs: 20, autoAdvance: false });
  await new Promise(resolve => setTimeout(resolve, 60));
  assert.equal(game.state.loadingProgress, 1);
  assert.equal(game.state.scene, 'loading');
  game.stopBootLoop();
});
