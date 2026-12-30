// 微信小程序右上角胶囊避让守护测试
import test from 'node:test';
import assert from 'node:assert/strict';
import { computeCapsuleExtra, readWxCapsule } from '../src/system/CapsuleSafe.js';
import { Game } from '../src/game/Game.js';
import { mockCtx } from './helpers/mock-canvas.mjs';

const CAPSULE = { top: 48, bottom: 82, left: 288, right: 365, width: 77, height: 34 };

function makeGame(capsule = CAPSULE) {
  return new Game({
    ctx: mockCtx(), screenWidth: 375, screenHeight: 812,
    safeArea: { top: 44, bottom: 812 }, renderDpr: 3, capsule
  });
}

test('computeCapsuleExtra：仅扣除胶囊超出顶部安全区的部分并留白，带上限保护', () => {
  assert.equal(computeCapsuleExtra(null, 44), 0);
  assert.equal(computeCapsuleExtra({ bottom: 40 }, 44), 0); // 完全在安全区内
  assert.equal(computeCapsuleExtra(CAPSULE, 44), 46);       // 82 + 8 - 44
  assert.equal(computeCapsuleExtra({ bottom: 500 }, 44), 64);
  assert.equal(computeCapsuleExtra(CAPSULE, 44, 0), 38);
});

test('readWxCapsule：读取微信胶囊屏幕坐标，非微信环境安全降级', () => {
  assert.deepEqual(readWxCapsule({ getMenuButtonBoundingClientRect: () => CAPSULE }), CAPSULE);
  assert.equal(readWxCapsule({}), null);
  assert.equal(readWxCapsule({ getMenuButtonBoundingClientRect: () => { throw new Error('fail'); } }), null);
});

test('Game 统一以 contentTop 为内容起点：起始界面下移至胶囊下方且底部不越界', () => {
  const g = makeGame();
  assert.equal(g.capsuleExtra, 46);
  assert.equal(g.contentTop, 90);
  assert.equal(g.adapt.safeAreaTop, 90);
  assert.ok(g.adapt.innerH < 812 - 44, '扣除胶囊后可用高度应相应减少');
  g.enterScene('start');
  const title = g.entries.find(e => e.node && e.node.name === 'txt:gameTitle');
  assert.ok(title && title.rect.y >= g.contentTop, '起始界面标题不得进入胶囊区域');
  const bg = g.entries.find(e => e.node && e.node.name === 'bg:startSky');
  assert.ok(bg && bg.rect.y === 0, '整屏背景仍从顶部铺满');
});

test('玩法模式规避胶囊后，渲染原点与点击命中保持同源', () => {
  const g = makeGame();
  g.enterPlay('scavenger');
  const btn = g.uiState.buttons.find(b => b.act === 'adEnergy');
  assert.ok(btn && !btn.disabled);
  const a = g.adapt;
  const x = a.ox + (btn.x + btn.w / 2) * a.k;
  const y = g.contentTop + (btn.y + btn.h / 2) * a.k;
  assert.ok(y > CAPSULE.bottom, '玩法按钮不得落在胶囊遮罩内');
  const hit = g.handleTap(x, y);
  assert.equal(hit && hit.act, 'adEnergy');
});

test('无胶囊环境保持原安全区口径，不改变既有测试基线', () => {
  const g = makeGame(null);
  assert.equal(g.capsuleExtra, 0);
  assert.equal(g.contentTop, 44);
  assert.equal(g.adapt.safeAreaTop, 44);
});
