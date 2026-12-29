import test from 'node:test';
import assert from 'node:assert/strict';
import { detectEnv, resolveFontAlias, installFontAlias } from '../src/system/FontSystem.js';

test('B-0 字体环境判定顺序：wx.loadFont 优先于 window（PC 工具不误判）', () => {
  assert.equal(detectEnv({ loadFont: () => '' }, { document: {} }), 'wx');
  assert.equal(detectEnv({ __tkBrowser: true, loadFont: () => '' }, { document: {} }), 'browser');
  assert.equal(detectEnv(null, { document: {} }), 'browser');
  assert.equal(detectEnv(null, null), 'node');
});

test('B-0 ctx.font 别名层：规范族名替换为平台实际族名', () => {
  assert.equal(resolveFontAlias('bold 12px "SourceHanSansSC"', 'CustomFont1'), 'bold 12px "CustomFont1"');
  assert.equal(resolveFontAlias('bold 12px "SourceHanSansSC"', 'SourceHanSansSC'), 'bold 12px "SourceHanSansSC"');
  assert.equal(resolveFontAlias('bold 12px "SourceHanSansSC"', ''), 'bold 12px "SourceHanSansSC"');
});

test('B-0 installFontAlias 拦截写入并动态切换', () => {
  let real = '';
  const ctx = {};
  Object.defineProperty(ctx, 'font', {
    get: () => real,
    set: v => { real = v; },
    configurable: true
  });
  let families = {};
  assert.equal(installFontAlias(ctx, () => families), true);
  ctx.font = '14px "SourceHanSansSC"';
  assert.equal(real, '14px "SourceHanSansSC"');
  families = { title: 'CustomFont1' };
  ctx.font = '14px "SourceHanSansSC"';
  assert.equal(real, '14px "CustomFont1"');
});
