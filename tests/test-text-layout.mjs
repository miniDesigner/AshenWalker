// 需求 1：文字自动换行守护（中英混排、显式换行、省略号、spec 长文本）
import test from 'node:test';
import assert from 'node:assert/strict';
import { wrapText, layoutText, drawTextLayout, fontString, clearTextLayoutCache } from '../src/ui/TextLayout.js';
import { SpecRenderer } from '../src/ui/SpecRenderer.js';
import { UI_SPEC } from '../src/ui/spec/ui-spec.js';
import { computeAdapt } from '../src/ui/Adapt.js';
import { mockCtx } from './helpers/mock-canvas.mjs';

function widthCtx(perChar = 10) {
  return {
    font: '', textAlign: 'left', textBaseline: 'alphabetic',
    measureText(t) { return { width: String(t).length * perChar }; },
    fillText() {}
  };
}

test('长中文段落按最大宽度自动换行，且每行不超宽', () => {
  const ctx = widthCtx(10);
  const text = 'ROVER-7 的蜂鸣把你叫醒。风从破窗里灌进来，带着铁锈和烧焦塑料的味道。你在灰峡营地醒来——水、盐、子弹，今天也得一样一样挣。';
  const font = fontString(13);
  const lines = wrapText(ctx, text, 150, font);
  assert.ok(lines.length >= 5, `应自动换为多行，实际 ${lines.length}`);
  for (const line of lines) assert.ok(ctx.measureText(line).width <= 150, `行超宽：${line}`);
  assert.equal(lines.join('').replace(/\s+/g, ''), text.replace(/\s+/g, ''), '换行不得丢字');
});

test('显式 \\n 强制换行，英文单词优先不拆断', () => {
  const ctx = widthCtx(10);
  const lines = wrapText(ctx, '第一行\nSIGNAL SENT 31.7N', 120, fontString(12));
  assert.equal(lines[0], '第一行');
  assert.equal(lines[1], 'SIGNAL SENT');
  assert.equal(lines[2], '31.7N');
});

test('maxLines 裁剪并追加省略号', () => {
  const ctx = widthCtx(10);
  const layout = layoutText(ctx, '一二三四五六七八九十'.repeat(3), {
    x: 0, y: 0, maxWidth: 50, maxLines: 2, fontSize: 12, font: fontString(12)
  });
  assert.equal(layout.lines.length, 2);
  assert.ok(layout.lines[1].endsWith('…'));
  assert.equal(drawTextLayout(ctx, layout), 2 * layout.lineHeight);
});

test('SpecRenderer 的 TEXT 节点长文本按 rect.w 换行绘制', () => {
  const big = '灰峡的风穿过铁皮围墙，带着灰烬与旧时代的铁锈味。ROVER-7 在低电量下反复校准中继塔坐标，提醒你第七夜之前必须把信号发出去。';
  const spec = structuredClone(UI_SPEC);
  const target = spec.screens.loading.find(n => n.type === 'TEXT');
  target.content = big;
  target.w = 600; // 设计像素 = 200 逻辑像素
  const ctx = mockCtx();
  const r = new SpecRenderer(spec);
  const adapt = computeAdapt(430, 932, 59, 0);
  r.draw(ctx, r.collect('loading', adapt), { adapt });
  assert.ok(ctx.calls.texts.length >= 4, `长文本应拆成多行 fillText，实际 ${ctx.calls.texts.length}`);
  assert.ok(ctx.calls.texts.every(c => c.t !== big), '不得单行原样输出');
});

test('排版缓存：同参数复用断行结果不重复 measureText，行宽变化才重测', () => {
  clearTextLayoutCache();
  const ctx = widthCtx(10);
  let measures = 0;
  const orig = ctx.measureText;
  ctx.measureText = t => { measures++; return orig(t); };
  const text = '灰峡的风穿过铁皮围墙，带着灰烬与旧时代的铁锈味。ROVER-7 在低电量下反复校准中继塔坐标。';
  const a = layoutText(ctx, text, { x: 0, y: 0, maxWidth: 120, fontSize: 12, font: fontString(12) });
  assert.ok(measures > 10, '首次排版需逐词测量');
  const m1 = measures;
  const b = layoutText(ctx, text, { x: 4, y: 20, maxWidth: 120, fontSize: 12, font: fontString(12) });
  assert.equal(measures, m1, '同断行参数命中缓存，不再 measureText');
  assert.deepEqual(b.lines, a.lines);
  assert.equal(b.x, 4, '绘制坐标不参与缓存键');
  assert.equal(b.y, 20);
  layoutText(ctx, text, { x: 0, y: 0, maxWidth: 80, fontSize: 12, font: fontString(12) });
  assert.ok(measures > m1, '行宽变化需重新测量');
  clearTextLayoutCache();
});
