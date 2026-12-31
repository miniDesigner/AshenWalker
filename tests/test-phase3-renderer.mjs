import test from 'node:test';
import assert from 'node:assert/strict';
import { SpecRenderer } from '../src/ui/SpecRenderer.js';
import { UI_SPEC } from '../src/ui/spec/ui-spec.js';
import { computeAdapt, CONTRACT } from '../src/ui/Adapt.js';
import { defaultState, overridesFor, applyHitToState } from '../src/ui/RuntimeState.js';
import { Game } from '../src/game/Game.js';

const renderer = new SpecRenderer(UI_SPEC);

function mockCtx() {
  const calls = { fills: [], strokes: [], images: [], texts: [], alphas: [] };
  return {
    calls,
    save() {}, restore() {}, clearRect() {}, beginPath() {}, rect() {}, clip() {},
    moveTo() {}, lineTo() {}, stroke() {}, arcTo() {}, closePath() {}, ellipse() {}, fill() {},
    fillRect(x, y, w, h) { calls.fills.push({ x, y, w, h, style: this.fillStyle }); },
    strokeRect(x, y, w, h) { calls.strokes.push({ x, y, w, h }); },
    drawImage(img, x, y, w, h) { calls.images.push({ x, y, w, h, alpha: this.globalAlpha }); },
    fillText(t, x, y) { calls.texts.push({ t, x, y, alpha: this.globalAlpha }); },
    measureText(t) { return { width: String(t).length * 7 }; },
    createLinearGradient() { return { addColorStop() {} }; }
  };
}

test('Phase 3 四界面与两弹窗 collect 完整、rect 有限', () => {
  const adapt = computeAdapt(430, 932, 59, 0);
  for (const [name, list] of Object.entries(UI_SPEC.screens)) {
    const entries = renderer.collect(name, adapt);
    assert.equal(entries.length, list.length, `${name} 节点数不符`);
    for (const e of entries) {
      for (const k of ['x', 'y', 'w', 'h']) assert.ok(Number.isFinite(e.rect[k]), `${e.node.id}.${k} 非有限数`);
    }
  }
  for (const name of Object.keys(UI_SPEC.overlays)) {
    const entries = renderer.collect('camp', adapt, {}, { overlay: name });
    assert.ok(entries.length > UI_SPEC.screens.camp.length);
    const ids = entries.map(e => e.node.id);
    assert.equal(new Set(ids).size, ids.length, '主路径与弹窗不得重复绘制');
  }
});

test('Phase 3 非基准屏宽：满宽 STRETCH 贴物理屏宽、CENTER 居中、MAX 贴底', () => {
  const W = 360, H = 780, top = 47, bottom = 34;
  const adapt = computeAdapt(W, H, top, bottom);
  assert.ok(adapt.k < 1);
  const camp = renderer.collect('camp', adapt);
  const bg = camp.find(e => e.node.name === 'bg:campSky');
  assert.equal(bg.rect.x, 0);
  assert.equal(bg.rect.w, W);
  const nav = camp.find(e => e.node.name === 'frame:navBar');
  assert.equal(nav.rect.y + nav.rect.h, H - bottom);
  const start = renderer.collect('start', adapt);
  const title = start.find(e => e.node.name === 'txt:gameTitle');
  assert.equal(title.rect.x + title.rect.w / 2, W / 2);
});

test('Phase 3 运行态注入优先于 spec 静态占位', () => {
  const state = defaultState();
  state.scene = 'camp';
  state.ap = 1;
  state.resources.scrap = 9;
  const overrides = overridesFor(state);
  const adapt = computeAdapt(430, 932, 59, 0);
  const entries = renderer.collect('camp', adapt, overrides);
  const ap = entries.find(e => e.node.name === 'bind:ap');
  assert.equal(ap.node.content, '行动点 1 / 3');
  assert.match(entries.find(e => e.node.name === 'txt:dayPhase').node.content, /无籍/);
  const res = entries.find(e => e.node.name === 'bind:resourceBar');
  assert.match(res.node.content, /废料 9/);

  state.scene = 'loading';
  state.loadingProgress = 0.42;
  const lo = renderer.collect('loading', adapt, overridesFor(state));
  assert.equal(lo.find(e => e.node.name === 'txt:progressPct').node.content, '42%');
  const fill = lo.find(e => e.node.name === 'frame:progressBarFill');
  assert.ok(Math.abs(fill.rect.w - 220 / CONTRACT.DPR * (0.42 / 1)) < 1e-6);
});

test('Phase 3 静态图 alpha = opacity × imageOpacity', () => {
  const spec = structuredClone(UI_SPEC);
  const node = spec.screens.loading.find(n => n.name === 'img:cadpa8');
  node.opacity = 0.8;
  node.imageOpacity = 0.5;
  const ctx = mockCtx();
  const r = new SpecRenderer(spec);
  const adapt = computeAdapt(430, 932, 59, 0);
  const entries = r.collect('loading', adapt);
  r.draw(ctx, entries, { adapt, images: { [node.imageHash]: { fake: true } } });
  assert.equal(ctx.calls.images.length, 1);
  assert.ok(Math.abs(ctx.calls.images[0].alpha - 0.4) < 1e-9);
});

test('Phase 3 命中同源：渲染与点击共用 layout，弹窗遮罩不穿透', () => {
  const adapt = computeAdapt(430, 932, 59, 0);
  const start = renderer.collect('start', adapt);
  const btn = start.find(e => e.node.name === 'bind:startBtn');
  const hit = renderer.hitTest(start, btn.rect.x + 5, btn.rect.y + 5, { interactiveOnly: true });
  assert.equal(hit.node.name, 'bind:startBtn');
  assert.equal(applyHitToState(defaultState(), hit), false); // loading 态不响应

  const state = defaultState();
  state.scene = 'start';
  assert.equal(applyHitToState(state, hit), true);
  assert.equal(state.scene, 'origin');

  const camp = renderer.collect('camp', adapt, {}, { overlay: 'settings' });
  const outside = renderer.hitTest(camp, 5, 5, { interactiveOnly: true, overlay: 'settings' });
  assert.equal(outside.scrimConsumed, true);
});

test('Phase 3 Game 接入：合规返回、场景切换与 overlay', () => {
  const ctx = mockCtx();
  const game = new Game({ ctx, screenWidth: 430, screenHeight: 932, safeArea: { top: 59, bottom: 0 }, renderDpr: 3 });
  const res = game.start();
  assert.equal(res.scene, 'loading');
  assert.match(res.healthAdvice, /抵制不良游戏/);
  assert.equal(res.ageRating, '8+');
  assert.ok(res.iconMin >= 43);
  game.loadProgress(0.5);
  assert.equal(game.state.loadingProgress, 0.5);
  game.enterScene('camp');
  assert.equal(game.state.scene, 'camp');
  game.setOverlay('briefing');
  assert.equal(game.state.overlay, 'briefing');
  assert.ok(ctx.calls.texts.some(c => c.t === '生存简报'));
});

test('Phase 3 TEXT 节点 fillHex 仅作文字色，不绘制背景矩形条', () => {
  const spec = structuredClone(UI_SPEC);
  spec.screens.loading = [spec.screens.loading.find(n => n.type === 'TEXT')];
  const ctx = mockCtx();
  const r = new SpecRenderer(spec);
  const adapt = computeAdapt(430, 932, 59, 0);
  r.draw(ctx, r.collect('loading', adapt), { adapt });
  assert.equal(ctx.calls.fills.length, 0, 'TEXT 不得画实心背景矩形');
  assert.equal(ctx.calls.texts.length, 1, 'TEXT 必须以 fillText 绘制');
});

test('Phase 3 出身选择：选中高亮可见，确认按钮进入营地', () => {
  const adapt = computeAdapt(375, 812, 44, 0);
  const state = defaultState();
  state.scene = 'origin';
  const card = renderer.collect('origin', adapt).find(e => e.node.name === 'bind:originScavenger');
  const selected = renderer.hitTest(renderer.collect('origin', adapt), card.rect.x + 5, card.rect.y + 5, { interactiveOnly: true });
  assert.equal(selected.node.name, 'bind:originScavenger');
  assert.equal(applyHitToState(state, selected), true);
  assert.equal(state.selectedOrigin, 'scavenger');

  const overrides = overridesFor(state);
  assert.equal(overrides['bind:originScavenger'].strokeWidth, 8);
  assert.equal(overrides['bind:originDeserter'].strokeWidth, 2);
  assert.match(overrides['6:1;4:55'].content, /确认选择/);

  const confirm = renderer.collect('origin', adapt, overrides)
    .find(e => e.node.name === 'bind:originConfirmBtn');
  const hitConfirm = renderer.hitTest(renderer.collect('origin', adapt, overrides),
    confirm.rect.x + confirm.rect.w / 2, confirm.rect.y + confirm.rect.h / 2, { interactiveOnly: true });
  assert.equal(hitConfirm.node.name, 'bind:originConfirmBtn');
  assert.equal(applyHitToState(state, hitConfirm), true);
  assert.equal(state.scene, 'camp');
});

test('Phase 3 默认预选拾荒客；显式清空选中态时点击确认给出提示，不进入营地', () => {
  const preset = defaultState();
  assert.equal(preset.selectedOrigin, 'scavenger');
  const state = defaultState();
  state.scene = 'origin';
  state.selectedOrigin = null;
  const hit = { node: { name: 'bind:originConfirmBtn' } };
  assert.equal(applyHitToState(state, hit), true);
  assert.equal(state.scene, 'origin');
  assert.match(state.originHint, /请先选择/);
  assert.match(overridesFor(state)['txt:originDesc'].content, /请先选择/);
});

test('Phase 3 出身选择 7 名：新出身未解锁时提示条件，解锁后可选中并进入整备', async () => {
  const V10 = await import('../src/game/v10-engine.js');
  const RS = await import('../src/ui/RuntimeState.js');
  V10.saveArchive(V10.defaultArchive());
  const adapt = computeAdapt(375, 812, 44, 0);
  const state = defaultState();
  state.scene = 'origin';

  // 7 行出身卡均进入 collect 与命中
  const entries = renderer.collect('origin', adapt);
  for (const key of RS.ORIGIN_ORDER_UI) {
    const bind = `bind:origin${key[0].toUpperCase()}${key.slice(1)}`;
    assert.ok(entries.some(e => e.node.name === bind), `缺少出身卡 ${bind}`);
  }

  // 未解锁：水站工点击被消费但不改选中态，提示解锁条件
  assert.equal(applyHitToState(state, { node: { name: 'bind:originWaterworker' } }), true);
  assert.equal(state.selectedOrigin, 'scavenger', '未解锁出身不可选中');
  assert.match(state.originHint, /尚未解锁：完成 D1 初流最终日后解锁/);
  let ov = overridesFor(state);
  assert.equal(ov['txt:originState_waterworker'].content, '未解锁');
  assert.equal(ov['txt:originLock_waterworker'].content, '未解锁：完成 D1 初流最终日后解锁');
  assert.equal(ov['bind:originWaterworker'].opacity, 0.62);
  assert.equal(ov['bind:originScavenger'].strokeWidth, 8);
  assert.match(ov['6:1;4:55'].content, /确认选择 · 进入整备/);

  // 解锁 D1 后：水站工可选、成为选中态
  const arch = V10.defaultArchive();
  arch.depth.clearedByDepth[1] = true;
  V10.saveArchive(arch);
  const unlockedHit = applyHitToState(state, { node: { name: 'bind:originWaterworker' } });
  assert.equal(unlockedHit, true);
  assert.equal(state.selectedOrigin, 'waterworker');
  assert.equal(state.originHint, '');
  ov = overridesFor(state);
  assert.equal(ov['txt:originState_waterworker'].content, '● 已选');
  assert.equal(ov['txt:originLock_waterworker'].content, '已解锁 · 可直接选择');
  assert.equal(ov['bind:originWaterworker'].strokeWidth, 8);
  assert.equal(ov['bind:originWaterworker'].opacity, 1);
  assert.equal(ov['bind:originScavenger'].strokeWidth, 2);

  // 确认后保留新出身进入轻量状态机 camp（由 Game 转整备屏）
  assert.equal(applyHitToState(state, { node: { name: 'bind:originConfirmBtn' } }), true);
  assert.equal(state.scene, 'camp');
  assert.equal(state.selectedOrigin, 'waterworker');

  V10.saveArchive(V10.defaultArchive());
  RS.rememberOrigin('scavenger');
});
