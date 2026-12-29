// 端到端守护：所有可点击按钮命中同源 + 七昼夜玩法闭环 + 微信输入兜底
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/game/Game.js';
import { SpecRenderer } from '../src/ui/SpecRenderer.js';
import { UI_SPEC } from '../src/ui/spec/ui-spec.js';
import { computeAdapt } from '../src/ui/Adapt.js';
import { INTERACTIVE_BINDINGS } from '../src/ui/RuntimeState.js';
import { ORIGINS } from '../src/game/Gameplay.js';
import { bindTouchInput } from '../src/system/TouchInput.js';

function mockCtx() {
  return {
    save() {}, restore() {}, clearRect() {}, beginPath() {}, rect() {}, clip() {},
    moveTo() {}, lineTo() {}, stroke() {}, arcTo() {}, closePath() {}, ellipse() {}, fill() {},
    fillRect() {}, fillText() {}, createLinearGradient() { return { addColorStop() {} }; }
  };
}

function makeGame(w = 375, h = 812, top = 44, bottom = 812) {
  return new Game({ ctx: mockCtx(), screenWidth: w, screenHeight: h,
    safeArea: { top, bottom }, renderDpr: 3 });
}

/** 按真实几何中心点击某个 bind 按钮，返回命中节点名 */
function tapBind(game, name) {
  const entry = game.entries.find(e => e.node.name === name);
  assert.ok(entry, `按钮 ${name} 不在当前渲染 entries 中`);
  const hit = game.handleTap(entry.rect.x + entry.rect.w / 2, entry.rect.y + entry.rect.h / 2);
  return hit ? hit.node.name : null;
}

test('全 spec 可点击按钮：中心命中即自身，不被文字或 HUD 绑定抢占', () => {
  const renderer = new SpecRenderer(UI_SPEC);
  const adapt = computeAdapt(375, 812, 44, 0);
  for (const [scene, list] of Object.entries(UI_SPEC.screens)) {
    const entries = renderer.collect(scene, adapt);
    for (const node of list) {
      if (!INTERACTIVE_BINDINGS.includes(node.name)) continue;
      const e = entries.find(x => x.node.id === node.id);
      const hit = renderer.hitTest(entries, e.rect.x + e.rect.w / 2, e.rect.y + e.rect.h / 2, {
        interactiveOnly: true,
        interactiveNames: INTERACTIVE_BINDINGS
      });
      assert.equal(hit && hit.node.name, node.name, `${scene} 的 ${node.name} 中心命中错误`);
    }
  }
});

test('营地首次进入弹出生存简报，点遮罩关闭且点击不穿透底层', () => {
  const game = makeGame();
  game.enterScene('start');
  tapBind(game, 'bind:startBtn');
  assert.equal(game.state.scene, 'origin');
  tapBind(game, 'bind:originScavenger');
  tapBind(game, 'bind:originConfirmBtn');
  assert.equal(game.state.scene, 'camp');
  assert.equal(game.state.overlay, 'briefing', '首次进入营地应弹出生存简报');
  assert.equal(game.state.origin, 'scavenger');
  assert.equal(game.state.hp, ORIGINS.scavenger.hp);

  // 弹窗打开时点底层「地图」按钮坐标，不得触发探索
  const beforeAp = game.state.ap;
  const map = game.entries.find(e => e.node.name === 'bind:navMap');
  const consumed = game.handleTap(map.rect.x + map.rect.w / 2, map.rect.y + map.rect.h / 2);
  assert.equal(consumed.scrimConsumed, true);
  assert.equal(game.state.overlay, null);
  assert.equal(game.state.ap, beforeAp, '关闭弹窗的点击不得穿透到地图按钮');
});

test('营地四按钮均产生真实玩法变化：探索 / 建造 / 补给 / 推进昼夜', () => {
  const game = makeGame();
  game.enterScene('camp');
  game.state.overlay = null;
  game.state.selectedOrigin = 'scavenger';
  game.state.origin = 'scavenger';
  const startAp = game.state.ap;
  const startScrap = game.state.resources.scrap;
  const startLogs = game.state.logs.length;

  assert.equal(tapBind(game, 'bind:navMap'), 'bind:navMap');
  assert.equal(game.state.ap, startAp - 1);
  assert.ok(game.state.resources.scrap > startScrap, '探索应产出废料');
  assert.ok(game.state.logs.length >= startLogs);

  assert.equal(tapBind(game, 'bind:navCamp'), 'bind:navCamp');
  assert.equal(game.state.wall, 1, '营地按钮应修出第 1 段围墙');
  assert.equal(game.state.ap, startAp - 2);

  const beforeFood = game.state.food;
  assert.equal(tapBind(game, 'bind:navBag'), 'bind:navBag');
  assert.ok(game.state.food > beforeFood, '补给应恢复饱食');

  assert.equal(tapBind(game, 'bind:navLog'), 'bind:navLog');
  assert.equal(game.state.phase, '黑夜', '日志按钮应推进到黑夜');
  assert.equal(game.state.ap, 2, '黑夜 AP 应为 2');

  assert.equal(tapBind(game, 'bind:navSettings'), 'bind:navSettings');
  assert.equal(game.state.overlay, 'settings');
});

test('第 7 夜必到长夜兽潮，无法用推进时间绕过；结局后可重开', () => {
  const game = makeGame();
  game.enterScene('camp');
  game.state.overlay = null;
  game.state.origin = 'deserter';
  game.state.selectedOrigin = 'deserter';
  game.state.day = 7;
  game.state.phase = '黑夜';
  game.state.ap = 0;
  game.state.wall = 4;
  game.state.facilities = { bench: true, collector: true, tower: true };
  game.state.resources.ammo9 = 2;

  tapBind(game, 'bind:navLog');
  assert.ok(game.state.ending, '第 7 夜推进后必须结算结局');
  assert.equal(game.state.ending.kind, 'success');
  assert.match(game.state.ending.title, /东岸接收站，记录已收到/);
  assert.match(game.state.logs.join(' '), /长夜兽潮/);

  // 结局后点击任意玩法按钮重开，回到出身选择
  tapBind(game, 'bind:navMap');
  assert.equal(game.state.scene, 'origin');
  assert.equal(game.state.ending, null);
  assert.equal(game.state.day, 1);
});

test('微信 PC 端 wx.onMouseDown 兜底与重复点击去重', () => {
  const game = makeGame();
  game.enterScene('start');
  const btn = game.entries.find(e => e.node.name === 'bind:startBtn');
  const cx = btn.rect.x + btn.rect.w / 2;
  const cy = btn.rect.y + btn.rect.h / 2;
  let touch = null;
  let mouse = null;
  bindTouchInput({ onTouchStart(fn) { touch = fn; }, onMouseDown(fn) { mouse = fn; } },
    (x, y) => game.handleTap(x, y));
  mouse({ x: cx, y: cy, button: 0 });
  assert.equal(game.state.scene, 'origin');
  touch({ touches: [{ clientX: cx, clientY: cy }] }); // 同一次点击的重复派发应被去重
  assert.equal(game.state.scene, 'origin');
});
