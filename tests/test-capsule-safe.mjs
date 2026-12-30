// 微信小程序右上角胶囊「局部避让」守护测试：只调整重叠元素，不整体平移/缩放
import test from 'node:test';
import assert from 'node:assert/strict';
import { computeCapsuleBox, computeCapsuleExtra, intersectsCapsule, avoidCapsuleRect, readWxCapsule } from '../src/system/CapsuleSafe.js';
import { Game } from '../src/game/Game.js';
import { computeAdapt, CONTRACT } from '../src/ui/Adapt.js';
import { mockCtx } from './helpers/mock-canvas.mjs';

const CAPSULE = { top: 48, bottom: 82, left: 288, right: 365, width: 77, height: 34 };
const BOX = computeCapsuleBox(CAPSULE, 44);
const A = computeAdapt(375, 812, 44, 0, CONTRACT);
const LOCAL_BOX = {
  left: (BOX.left - A.ox) / A.k, right: (BOX.right - A.ox) / A.k,
  top: 0, bottom: (BOX.bottom - 44) / A.k
};

function makeGame(capsule = CAPSULE) {
  return new Game({
    ctx: mockCtx(), screenWidth: 375, screenHeight: 812,
    safeArea: { top: 44, bottom: 812 }, renderDpr: 3, capsule
  });
}

function spyCtx() {
  const ctx = mockCtx();
  const texts = [];
  const orig = ctx.fillText;
  ctx.fillText = (...args) => {
    texts.push({ text: String(args[0]), x: args[1], align: ctx.textAlign });
    return orig.apply(ctx, args);
  };
  return { ctx, texts };
}

test('computeCapsuleBox：屏幕坐标含留白，无胶囊返回 null', () => {
  assert.deepEqual(BOX, { left: 280, right: 373, top: 44, bottom: 90 });
  assert.equal(computeCapsuleBox(null, 44), null);
  assert.equal(computeCapsuleBox({ left: 288, right: 365 }, 44), null);
  assert.equal(computeCapsuleExtra(CAPSULE, 44), 46);
  assert.equal(intersectsCapsule({ x: 200, y: 9, w: 100, h: 12 }, LOCAL_BOX), false);
  assert.equal(intersectsCapsule({ x: 224, y: 9, w: 192, h: 12 }, LOCAL_BOX), true);
});

test('avoidCapsuleRect：仅重叠时局部避让，优先水平左移/收缩，空间不足时垂直下移', () => {
  const outside = { x: 0, y: 100, w: 200, h: 20 };
  assert.deepEqual(avoidCapsuleRect(outside, LOCAL_BOX).rect, outside);
  assert.equal(avoidCapsuleRect(outside, LOCAL_BOX).adjusted, false);

  const hud = { x: 224, y: 9, w: 192, h: 12 };
  const hudAvoid = avoidCapsuleRect(hud, LOCAL_BOX, { minX: 224, minW: 40 });
  assert.equal(hudAvoid.adjusted, true);
  assert.equal(hudAvoid.direction, 'horizontal');
  assert.equal(hudAvoid.rect.y, 9, '水平避让不得改变纵坐标');
  assert.equal(hudAvoid.rect.x + hudAvoid.rect.w, LOCAL_BOX.left);

  const wide = { x: 0, y: 40, w: 430, h: 20 };
  const wideAvoid = avoidCapsuleRect(wide, LOCAL_BOX, { minX: 0, minW: 400 });
  assert.equal(wideAvoid.direction, 'vertical');
  assert.equal(wideAvoid.rect.y, LOCAL_BOX.bottom);
  assert.equal(wideAvoid.rect.x, 0);
  assert.equal(wideAvoid.rect.w, 430);
});

test('readWxCapsule：读取微信胶囊屏幕坐标，非微信环境安全降级', () => {
  assert.deepEqual(readWxCapsule({ getMenuButtonBoundingClientRect: () => CAPSULE }), CAPSULE);
  assert.equal(readWxCapsule({}), null);
  assert.equal(readWxCapsule({ getMenuButtonBoundingClientRect: () => { throw new Error('fail'); } }), null);
});

test('起始三界面不因胶囊整体下移或缩放，背景与内容起点保持不变', () => {
  const withCap = makeGame();
  const noCap = makeGame(null);
  assert.equal(withCap.contentTop, noCap.contentTop, '内容起点仍为顶部安全区');
  assert.equal(withCap.adapt.k, noCap.adapt.k, '适配缩放系数不得变化');
  assert.equal(withCap.adapt.innerH, noCap.adapt.innerH, '可用高度不得缩水');
  for (const scene of ['loading', 'start', 'origin']) {
    const a = withCap;
    const b = noCap;
    a.enterScene(scene);
    b.enterScene(scene);
    const names = ['txt:gameTitle', 'txt:originTitle', 'txt:roverStatus', 'bg:startSky'];
    for (const name of names) {
      const ea = a.entries.find(e => e.node && e.node.name === name);
      const eb = b.entries.find(e => e.node && e.node.name === name);
      if (ea && eb) assert.deepEqual(ea.rect, eb.rect, `${scene}/${name} 不得整体下移`);
    }
    assert.equal(a.entries.find(e => e.node.name.startsWith('bg:')).rect.y, 0, '背景仍从顶部铺满');
  }
});

test('玩法 HUD 仅右上角时钟/天气局部收缩，其余 HUD 与内容按钮坐标不变', () => {
  const withCap = makeGame();
  const noCap = makeGame(null);
  const { ctx, texts } = spyCtx();
  withCap.ctx = ctx;
  noCap.ctx = mockCtx();
  withCap.enterPlay('scavenger');
  noCap.enterPlay('scavenger');

  const localLeft = (BOX.left - withCap.adapt.ox) / withCap.adapt.k;
  const clock = texts.find(t => /\d{2}:\d{2}\s*·/.test(t.text));
  assert.ok(clock, '应绘制时钟/天气');
  assert.equal(clock.align, 'right');
  assert.ok(clock.x <= localLeft + 0.5, `时钟右端 ${clock.x} 应避开胶囊左沿 ${localLeft}`);

  const actA = withCap.uiState.buttons.find(b => b.act === 'adEnergy');
  const actB = noCap.uiState.buttons.find(b => b.act === 'adEnergy');
  assert.ok(actA && actB);
  assert.deepEqual(
    { x: actA.x, y: actA.y, w: actA.w, h: actA.h },
    { x: actB.x, y: actB.y, w: actB.w, h: actB.h },
    '内容区按钮不得下移'
  );
});

test('弹窗仅右上角关闭按钮局部避让，渲染与点击命中同源', () => {
  const g = makeGame();
  const { ctx } = spyCtx();
  g.ctx = ctx;
  g.enterPlay('scavenger');
  g.uiState.modal = 'help';
  g.render();
  const close = g.uiState.buttons.find(b => b.act === 'closeModal');
  assert.ok(close, '弹窗应有关闭按钮');
  const a = g.adapt;
  const screenRight = a.ox + (close.x + close.w) * a.k;
  assert.ok(screenRight <= BOX.left + 0.5, `关闭按钮右端 ${screenRight} 应避开胶囊左沿 ${BOX.left}`);

  const hit = g.handleTap(a.ox + (close.x + close.w / 2) * a.k, g.contentTop + (close.y + close.h / 2) * a.k);
  assert.equal(hit && hit.act, 'closeModal', '避让后的关闭按钮仍可命中');
});
