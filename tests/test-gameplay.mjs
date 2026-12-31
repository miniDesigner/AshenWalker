// 端到端守护：spec 按钮命中同源 + 对标 HTML 完整玩法链路 + 微信输入兜底
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/game/Game.js';
import { SpecRenderer } from '../src/ui/SpecRenderer.js';
import { UI_SPEC } from '../src/ui/spec/ui-spec.js';
import { computeAdapt } from '../src/ui/Adapt.js';
import { INTERACTIVE_BINDINGS } from '../src/ui/RuntimeState.js';
import { ORIGINS } from '../src/game/engine.js';
import * as V10 from '../src/game/v10-engine.js';
import { bindTouchInput } from '../src/system/TouchInput.js';
import { mockCtx } from './helpers/mock-canvas.mjs';

// 非战斗断言固定随机数，避免随机遭遇/掉落干扰（战斗流程见 test-combat-craft.mjs）
const __origRandom = Math.random;
test.before(() => { Math.random = () => 0.99; });
test.after(() => { Math.random = __origRandom; });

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

/** play 模式下按 act 点击真实按钮（必要时先滚动内容区，使用 GameCanvasUI 生成的 rect） */
function tapAct(game, act) {
  const find = () => game.uiState.buttons.find(b => b.act === act && !b.disabled);
  let btn = find();
  assert.ok(btn, `按钮 ${act}${typeof pointId === 'string' ? '/' + pointId : ''} 不存在或禁用`);
  const r = game.adapt;
  const cr = game.uiState.contentRect;
  const mr = game.uiState.modalRect;
  if (btn.layer === 'content' && cr) {
    const origY = btn.y + game.uiState.scrollY;
    const delta = origY + btn.h / 2 - (cr.y + cr.h / 2);
    if (Math.abs(delta) > 4) {
      game.handleDrag(-delta * r.k);
      btn = find();
    }
  } else if (btn.layer === 'modal' && mr) {
    const max = game.uiState.modalScrollMax || 0;
    if (max > 0 && (btn.y < mr.y || btn.y + btn.h > mr.y + mr.h)) {
      const cur = game.uiState.modalScrollY || 0;
      const want = Math.max(0, Math.min(max, cur + (btn.y + btn.h / 2) - (mr.y + mr.h / 2)));
      if (Math.abs(want - cur) > 1) {
        game.handleDrag(-(want - cur) * r.k);
        btn = find();
      }
    }
  }
  const hit = game.handleTap(r.ox + (btn.x + btn.w / 2) * r.k, game.safeArea.top + (btn.y + btn.h / 2) * r.k);
  assert.ok(hit, `点击 ${act} 未命中`);
  return hit;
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

test('起始三界面 → 确认出身自动进入完整玩法模式（初始状态对标 HTML）', () => {
  const game = makeGame();
  game.enterScene('start');
  tapBind(game, 'bind:startBtn');
  assert.equal(game.state.scene, 'origin');
  tapBind(game, 'bind:originScavenger');
  tapBind(game, 'bind:originConfirmBtn');
  assert.equal(game.play, true, '确认出身后应进入完整玩法画布（V2.10：先进整备屏）');
  assert.ok(game.uiState.prep && game.uiState.prep.origin === 'scav', '应进入开局整备屏');
  assert.equal(game.uiState.prep.step, 'setup', '整备屏第 1 步为深度 + 协议同屏');
  assert.equal(game.uiState.buttons.some(b => b.act === 'prepOrigin'), false, '第 1 步不应重复列出身选择');
  assert.equal(game.uiState.buttons.some(b => b.act === 'prepStart'), false, '第 1 步不显示确认出发按钮');
  const toDepart = game.uiState.buttons.find(b => b.act === 'prepStep' && b.step === 'depart');
  assert.ok(toDepart, '第 1 步应有下一步（出发确认）');
  const rk = game.adapt;
  game.handleTap(rk.ox + (toDepart.x + toDepart.w / 2) * rk.k, game.safeArea.top + (toDepart.y + toDepart.h / 2) * rk.k);
  assert.equal(game.uiState.prep.step, 'depart', '进入第 2 步出发页面');
  assert.ok(game.uiState.buttons.some(b => b.act === 'prepStart'), '出发页面显示确认出发操作');
  tapAct(game, 'prepStart');
  assert.equal(game.uiState.prep, null, '出发后退出整备屏');
  assert.equal(game.ctx.calls.texts.length > 0, true, '玩法画布必须绘制文字');
  const st = game.engineState || null;
  assert.ok(st);
  assert.equal(st.origin, 'scav');
  assert.equal(st.day, 1);
  assert.equal(st.phase, 'day');
  assert.equal(st.ap, 3);
  assert.equal(st.hp, ORIGINS.scav.hp + 5, '生命上限 = 出身基础 HP + 体质 5');
  assert.equal(st.food, ORIGINS.scav.kit.food);
});

test('玩法按钮命中即动作：搜寻 / 修墙 / 快捷进食 / 地图选择 / 结束白昼', () => {
  const game = makeGame();
  game.enterPlay('scavenger');
  const st = game.engineState;
  const ap0 = st.ap;
  const scrap0 = st.scrap;

  tapAct(game, 'search');
  assert.equal(st.ap, ap0 - 1, '搜寻消耗 1 AP');
  assert.ok(st.scrap >= scrap0, '搜寻产出资源或保持');
  assert.equal(st.ui.stage.type, 'result', '搜寻后应出现结算面板');
  tapAct(game, 'continue');
  assert.equal(st.ui.stage.type, 'camp');

  tapAct(game, 'map');
  assert.equal(game.uiState.modal, 'map');
  tapAct(game, 'closeModal');
  assert.equal(game.uiState.modal, null);

  const sat0 = st.satiety;
  tapAct(game, 'quickEat');
  assert.ok(st.satiety > sat0 || st.satiety === 100, '快捷进食应提高饱食');

  tapAct(game, 'endDay');
  assert.equal(st.phase, 'dusk');
  tapAct(game, 'enterNight');
  assert.equal(st.phase, 'night');
  assert.equal(st.ap, 2);
});

test('地图弹窗：选择地点 → 前往探索，扣 1 AP 并进入目的地探索点列表', () => {
  const game = makeGame();
  game.enterPlay('scavenger');
  const st = game.engineState;
  const ap0 = st.ap;
  tapAct(game, 'map');
  assert.equal(game.uiState.modal, 'map');
  const pick = game.uiState.buttons.find(b => b.act === 'mapSelect' && b.locId === 'hospital');
  assert.ok(pick, '地图应包含医院');
  const r = game.adapt;
  game.handleTap(r.ox + (pick.x + pick.w / 2) * r.k, game.safeArea.top + (pick.y + pick.h / 2) * r.k);
  assert.equal(game.uiState.mapSelected, 'hospital');
  tapAct(game, 'mapGo');
  assert.equal(game.uiState.mapConfirm, 'hospital', '前往先弹居中二次确认');
  assert.equal(game.uiState.modal, 'map');
  assert.ok(game.uiState.buttons.some(b => b.act === 'mapConfirmGo' && !b.disabled));
  assert.ok(game.uiState.buttons.some(b => b.act === 'mapConfirmCancel'));
  tapAct(game, 'mapConfirmCancel');
  assert.equal(game.uiState.mapConfirm, '');
  assert.equal(game.uiState.modal, 'map', '取消后留在地图');
  tapAct(game, 'mapGo');
  tapAct(game, 'mapConfirmGo');
  assert.equal(game.uiState.modal, 'depart');
  assert.equal(st.ap, ap0, '取消/未确认前不扣资源');
  assert.equal(st.pack, null);
  tapAct(game, 'departConfirm');
  assert.equal(game.uiState.modal, null);
  assert.equal(st.ap, ap0 - 1);
  assert.ok(st.pack && st.pack.weaponId === 'rustyPipe', '确认出发后建立行囊');
  assert.equal(st.ui.stage.type, 'site');
  assert.equal(st.ui.stage.locId, 'hospital');
  assert.equal(st.ui.stage.firstFree, true);
  const first = game.uiState.buttons.find(b => b.act === 'sitePoint');
  assert.ok(first, '站点列表应提供探索点按钮');
  tapAct(game, 'sitePoint');
  assert.equal(st.ui.stage.type, 'event');
  assert.equal(st.ui.stage.event.locId, 'hospital');
  assert.equal(st.ap, ap0 - 1, '首点不额外扣 AP');
});

test('地图二次确认弹窗：前往弹居中确认、高威胁同层只确认一次、弹窗期间锁定滚动', () => {
  const game = makeGame();
  game.enterPlay('scavenger');
  const st = game.engineState;
  const r = game.adapt;
  const tapLoc = locId => {
    let btn = game.uiState.buttons.find(b => b.act === 'mapSelect' && b.locId === locId);
    assert.ok(btn, `地图应包含 ${locId}`);
    const mr = game.uiState.modalRect;
    if (btn.y < mr.y || btn.y + btn.h > mr.y + mr.h) {
      const max = game.uiState.modalScrollMax || 0;
      const cur = game.uiState.modalScrollY || 0;
      const want = Math.max(0, Math.min(max, cur + (btn.y + btn.h / 2) - (mr.y + mr.h / 2)));
      game.handleDrag(-(want - cur) * r.k);
      btn = game.uiState.buttons.find(b => b.act === 'mapSelect' && b.locId === locId);
    }
    const hit = game.handleTap(r.ox + (btn.x + btn.w / 2) * r.k, game.safeArea.top + (btn.y + btn.h / 2) * r.k);
    assert.ok(hit, `点击地点 ${locId} 未命中`);
  };
  const allText = () => game.ctx.calls.texts.map(c => String(c.t)).join('|');

  tapAct(game, 'map');
  tapLoc('pump'); // E1 水泵站 · 深井层（高威胁）
  assert.equal(game.uiState.mapSelected, 'pump');

  // 前往 → 弹居中二次确认，不再内嵌高威胁确认块
  game.ctx.calls.texts.length = 0;
  tapAct(game, 'mapGo');
  assert.equal(game.uiState.mapConfirm, 'pump');
  assert.equal(game.uiState.modal, 'map');
  assert.ok(!game.uiState.buttons.some(b => b.act === 'higherGo' || b.act === 'higherBack'), '旧内嵌确认按钮已移除');
  assert.deepEqual(game.uiState.buttons.map(b => b.act), ['mapConfirmCancel', 'mapConfirmGo']);
  const t1 = allText();
  assert.ok(t1.includes('高威胁区域 · 深井层'), '高威胁弹窗标题');
  assert.ok(t1.includes('仍然进入') && t1.includes('先回地表'), '高威胁弹窗按钮文案');
  assert.ok(t1.includes('本次消耗：1 行动点'), '弹窗给出本次消耗');
  // 弹窗按钮必须落在弹窗视口内才能被命中
  const mr = game.uiState.modalRect;
  for (const b of game.uiState.buttons) {
    assert.ok(b.y >= mr.y && b.y + b.h <= mr.y + mr.h, '弹窗按钮位于地图视口内');
  }
  // 弹窗打开时拖动不滚动背景列表
  const sc0 = game.uiState.modalScrollY;
  game.handleDrag(-140);
  assert.equal(game.uiState.modalScrollY, sc0, '弹窗打开时锁定背景滚动');

  // 取消：留在地图、不写本层确认、不扣资源
  tapAct(game, 'mapConfirmCancel');
  assert.equal(game.uiState.mapConfirm, '');
  assert.ok(!(st.higherAck && st.higherAck.well), '取消不写入高威胁确认');
  assert.equal(st.ap, 3);

  // 再次前往并「仍然进入」：写入本层确认一次，然后进入出发准备
  tapAct(game, 'mapGo');
  tapAct(game, 'mapConfirmGo');
  assert.equal(st.higherAck.well, true, '确认后本局同层记住');
  assert.equal(game.uiState.modal, 'depart');
  assert.equal(st.ap, 3, '确认前不扣资源');

  // 本局同层已确认：返回地图再前往，弹窗仍需确认但不再显示高威胁警告
  tapAct(game, 'departCancel');
  assert.equal(game.uiState.modal, 'map');
  assert.equal(game.uiState.mapConfirm, '', '返回地图不残留弹窗');
  game.ctx.calls.texts.length = 0;
  tapAct(game, 'mapGo');
  assert.equal(game.uiState.mapConfirm, 'pump');
  const t2 = allText();
  assert.ok(!t2.includes('仍然进入') && !t2.includes('先回地表'), '同层已确认后不再显示高威胁确认按钮');
  assert.ok(t2.includes('确认前往「地下泵房」？'));
  assert.ok(t2.includes('进入准备'));
  assert.deepEqual(game.uiState.buttons.map(b => b.act), ['mapConfirmCancel', 'mapConfirmGo']);
  tapAct(game, 'mapConfirmCancel');
  assert.equal(game.uiState.mapConfirm, '');
});

test('黑夜修墙 → 第七夜结局结算 → 重开', () => {
  const game = makeGame();
  game.enterPlay('deserter');
  const st = game.engineState;
  st.day = 7;
  st.phase = 'night';
  st.ap = 2;
  st.scrap = 10;
  st.wall = 3;
  game.render();

  tapAct(game, 'wall');
  assert.equal(st.wall, 4);
  assert.equal(st.ap, 1);
  if (st.ui.stage.type === 'result') tapAct(game, 'continue');

  tapAct(game, 'sleep');
  assert.equal(st.ui.stage.type, 'raid', '第七夜必到长夜兽潮');
  tapAct(game, 'raidAct');
  if (st.ui.stage.type === 'result') tapAct(game, 'continue');
  assert.equal(st.over, true, '第七夜结算后应结束');
  assert.equal(game.uiState.modal, 'end');
  assert.ok(game.uiState.outcome && game.uiState.outcome.rank, '应生成结局评级');
  assert.ok(game.ctx.calls.texts.some(c => c.t.includes(game.uiState.outcome.rank)), '结局弹窗应显示评级');

  tapAct(game, 'restart');
  assert.equal(game.play, false);
  assert.equal(game.state.scene, 'start');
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

test('整备屏两步向导：深度与协议同屏，完成后进入出发页面确认', () => {
  V10.saveArchive(V10.defaultArchive()); // 清空档案：仅 D1 与初始三出身解锁
  const game = makeGame();
  const tapBtn = (pred) => {
    const btn = game.uiState.buttons.find(pred);
    assert.ok(btn, '目标整备按钮不存在');
    const r = game.adapt;
    const hit = game.handleTap(r.ox + (btn.x + btn.w / 2) * r.k, game.safeArea.top + (btn.y + btn.h / 2) * r.k);
    assert.ok(hit, '整备按钮点击未命中');
    return btn;
  };
  game.enterScene('start');
  tapBind(game, 'bind:startBtn');
  tapBind(game, 'bind:originScavenger');
  tapBind(game, 'bind:originConfirmBtn');
  assert.equal(game.uiState.prep.step, 'setup', '进入整备屏第 1 步（深度 + 协议）');
  let btns = game.uiState.buttons;
  assert.equal(btns.filter(b => b.act === 'prepOrigin').length, 0, '第 1 步不应再列出身选择');
  assert.equal(btns.filter(b => b.act === 'prepDepth').length, 4, '第 1 步列 4 个深度');
  assert.equal(btns.filter(b => b.act === 'prepProtocol').length, 6, '第 1 步同屏列 6 个协议');
  assert.equal(btns.some(b => b.act === 'prepStart'), false, '第 1 步不显示确认出发按钮');
  assert.ok(btns.some(b => b.act === 'prepStep' && b.step === 'depart'), '第 1 步底部为下一步（出发确认）');
  // 第 1 步的出身摘要卡 → 独立出身选择层（7 名）
  tapBtn(b => b.act === 'prepOriginOpen');
  assert.equal(game.uiState.prep.picker, true, '打开更换出身层');
  btns = game.uiState.buttons;
  assert.equal(btns.filter(b => b.act === 'prepOrigin').length, 7, '选择层列 7 名出身');
  assert.equal(btns.some(b => b.act === 'prepDepth'), false, '选择层不混入深度卡');
  assert.equal(btns.some(b => b.act === 'prepProtocol'), false, '选择层不混入协议卡');
  // 未解锁的水站工：提示且不切换
  const locked = tapBtn(b => b.act === 'prepOrigin' && b.originId === 'waterworker');
  assert.equal(locked.originId, 'waterworker');
  assert.equal(game.uiState.prep.origin, 'scav', '未解锁出身不可选');
  assert.equal(game.uiState.prep.picker, true, '仍留在选择层');
  // 改选已解锁的逃兵：回到第 1 步（深度 + 协议同屏）
  tapBtn(b => b.act === 'prepOrigin' && b.originId === 'deserter');
  assert.equal(game.uiState.prep.origin, 'deserter');
  assert.equal(game.uiState.prep.picker, false);
  assert.equal(game.uiState.prep.step, 'setup');
  // 第 2 步：出发页面（出发摘要 + 确认出发，不再混入深度/协议选择）
  tapBtn(b => b.act === 'prepStep' && b.step === 'depart');
  assert.equal(game.uiState.prep.step, 'depart', '进入出发页面');
  assert.ok(game.uiState.buttons.some(b => b.act === 'prepStart'), '出发页面有确认出发');
  assert.equal(game.uiState.buttons.some(b => b.act === 'prepDepth'), false, '出发页面不混入深度卡');
  assert.equal(game.uiState.buttons.some(b => b.act === 'prepProtocol'), false, '出发页面不混入协议卡');
  assert.equal(game.uiState.buttons.some(b => b.act === 'prepOriginOpen'), false, '出发页面不混入更换出身');
  const texts = game.ctx.calls.texts.map(c => String(c.t)).join('|');
  assert.ok(texts.includes('出发摘要'), '出发页面显示出发摘要');
  assert.ok(texts.includes('确认出发'), '出发页面显示确认出发操作');
  assert.ok(texts.includes('出身 · 逃兵'), '出发摘要反映当前出身');
  // 返回修改回第 1 步，再进入出发页，再返回回出身场景
  tapBtn(b => b.act === 'prepStep' && b.step === 'setup');
  assert.equal(game.uiState.prep.step, 'setup', '出发页返回修改回到深度 + 协议步');
  tapBtn(b => b.act === 'prepStep' && b.step === 'depart');
  assert.equal(game.uiState.prep.step, 'depart');
  // 出发页点系统返回键（prepBack）也逐级回落
  tapBtn(b => b.act === 'prepStep' && b.step === 'setup');
  assert.equal(game.uiState.prep.step, 'setup');
  tapBtn(b => b.act === 'prepBack');
  assert.equal(game.uiState.prep, null, '第 1 步返回回出身场景');
  assert.equal(game.state.scene, 'origin');
});

test('地图拖动：同一帧多次滑动合并为一次重绘，点击前同步落下再用新坐标命中', (t) => {
  V10.saveArchive(V10.defaultArchive());
  const game = makeGame();
  game.enterPlay('scavenger');
  game.engineState.ap = 3;
  game.render();
  tapAct(game, 'map');
  assert.equal(game.uiState.modal, 'map');
  assert.ok(game.uiState.modalScrollMax > 0, '地图面板应可滚动');
  const rafQueue = [];
  const prevRaf = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = cb => { rafQueue.push(cb); return rafQueue.length; };
  t.after(() => {
    if (prevRaf === undefined) delete globalThis.requestAnimationFrame;
    else globalThis.requestAnimationFrame = prevRaf;
  });
  let renders = 0;
  const origRender = game.render.bind(game);
  game.render = () => { renders += 1; return origRender(); };
  const r = game.adapt;
  for (let i = 0; i < 8; i++) game.handleDrag(-6 * r.k);
  assert.equal(renders, 0, '同一帧内多次 touchmove 不应逐次重绘');
  assert.equal(rafQueue.length, 1, '一帧只登记一次重绘回调');
  assert.ok(game.uiState.modalScrollY > 0, '滚动偏移应在拖动时即时更新');
  rafQueue.shift()();
  assert.equal(renders, 1, '帧回调到达时只重绘一次');
  // 再滑一段，不触发帧回调直接点击视口内的一张地点卡：应先同步重绘，再按新位置命中
  const mr = game.uiState.modalRect;
  const tile = game.uiState.buttons.find(b => b.act === 'mapSelect' && b.y > mr.y + 80 && b.y + b.h < mr.y + mr.h - 80);
  assert.ok(tile, '地图应有一张完整在视口内的地点卡');
  const before = game.uiState.modalScrollY;
  game.handleDrag(-12 * r.k);
  game.handleDrag(-12 * r.k);
  const after = game.uiState.modalScrollY;
  assert.ok(after > before, '滚动偏移应继续前进');
  const shift = after - before;
  const hit = game.handleTap(r.ox + (tile.x + tile.w / 2) * r.k, game.safeArea.top + (tile.y - shift + tile.h / 2) * r.k);
  assert.ok(hit && hit.act === 'mapSelect', '点击前应同步落下重绘，按最新滚动位置命中');
  assert.equal(game.uiState.mapSelected, tile.locId, '命中的应是滚动后同一张地点卡');
  assert.equal(renders >= 2, true, '点击前已补一次同步重绘');
});
