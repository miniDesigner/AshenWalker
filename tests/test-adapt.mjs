import test from 'node:test';
import assert from 'node:assert/strict';
import { CONTRACT, computeAdapt, coordDomainOf, nodeRect } from '../src/ui/Adapt.js';

test('Phase 0 地基参数自洽', () => {
  assert.equal(CONTRACT.DESIGN_FILE, '763212787921132');
  assert.equal(CONTRACT.CANVAS_W, CONTRACT.BASE_W * CONTRACT.DPR);
  assert.equal(CONTRACT.CANVAS_H, CONTRACT.BASE_H * CONTRACT.DPR);
  assert.equal(CONTRACT.SAFE_BASE, CONTRACT.SAFE_PT * CONTRACT.DPR);
  assert.equal(CONTRACT.CONTENT_BASE_H, CONTRACT.BASE_H - CONTRACT.SAFE_PT);
});

test('§2.4 基准机算例断言', () => {
  const a = computeAdapt(430, 932, 59, 0);
  assert.equal(a.k, 1);
  assert.equal(a.cw, 430);
  assert.equal(a.ox, 0);
  assert.equal(a.dh, 2619);
  assert.equal(a.runtimeSafePx, 177);
  const top = nodeRect({ x: 180, y: 60, w: 100, h: 30, safeArea: 'full' }, a);
  assert.equal(top.y, 20);
  const normal = nodeRect({ x: 100, y: 300, w: 100, h: 30 }, a);
  assert.equal(normal.y, 100);
  // nodeRect 返回物理逻辑坐标（已含 safeAreaTop）：底部固定贴物理屏底 59+873=932
  const bottom = nodeRect({ x: 0, y: 2496, w: 1290, h: 200, constraints: { h: 'STRETCH', v: 'MAX' } }, a);
  assert.equal(bottom.y, 59 + 873 - 200 / 3);
  assert.equal(bottom.y + bottom.h, 932);
});

test('§6.2 满宽 STRETCH 贴物理屏宽（非基准屏宽）', () => {
  const a = computeAdapt(375, 812, 47, 0);
  const bg = nodeRect({ name: 'bind:background', x: 0, y: 0, w: 1290, h: 2796, constraints: { h: 'STRETCH', v: 'STRETCH' } }, a);
  assert.equal(bg.x, 0);
  assert.equal(bg.w, 375);
  assert.equal(coordDomainOf({ name: 'bind:background', x: 0, y: 0 }), 'background');
});
