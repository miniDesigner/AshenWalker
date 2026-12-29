import test from 'node:test';
import assert from 'node:assert/strict';
import { DESIGN_DPR, renderDprOf } from '../src/system/RenderDpr.js';

test('B-0 渲染 DPR 下限：PC 工具低 DPR 抬高到设计 DPR', () => {
  assert.equal(DESIGN_DPR, 3);
  assert.equal(renderDprOf(1), 3);
  assert.equal(renderDprOf(2), 3);
  assert.equal(renderDprOf(3), 3);
  assert.equal(renderDprOf(4), 4);
});

test('B-0 异常设备 DPR 兜底为设计 DPR', () => {
  for (const bad of [undefined, null, NaN, 0, -1, 'abc']) assert.equal(renderDprOf(bad), 3);
});
