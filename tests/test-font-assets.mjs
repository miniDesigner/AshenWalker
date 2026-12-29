import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FontSystem, FONT_ASSETS, ENABLED_FONT_KEYS } from '../src/system/FontSystem.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('B-0 随包字体清单与实际文件一致，杜绝 loadFont ENOENT', () => {
  for (const key of ENABLED_FONT_KEYS) {
    assert.ok(FONT_ASSETS[key], `未登记字体路径: ${key}`);
    assert.ok(fs.existsSync(path.join(ROOT, FONT_ASSETS[key])), `启用字体但文件缺失: ${FONT_ASSETS[key]}`);
  }
  assert.equal(ENABLED_FONT_KEYS.includes('title'), fs.existsSync(path.join(ROOT, FONT_ASSETS.title)));
  assert.equal(ENABLED_FONT_KEYS.includes('number'), fs.existsSync(path.join(ROOT, FONT_ASSETS.number)));
});

test('B-0 未随包字体时绝不调用 wx.loadFont，静默降级系统字体', async () => {
  let calls = 0;
  const wx = {
    loadFont() {
      calls += 1;
      throw new Error('SystemError (gameSDKScriptError): ENOENT');
    }
  };
  const fsy = new FontSystem();
  const stats = await fsy.load(wx, { document: {} });
  assert.equal(stats.env, 'wx');
  assert.equal(calls, 0, '未随包字体不应触发 wx.loadFont');
  assert.equal(stats.families.title, '');
  assert.equal(stats.families.number, '');
  assert.match(stats.diagnostics.title.note, /not shipped/);
  let realFont = '';
  const ctx = {};
  Object.defineProperty(ctx, 'font', {
    get: () => realFont,
    set: v => { realFont = v; },
    configurable: true
  });
  assert.equal(fsy.installAlias(ctx), true);
  ctx.font = '14px "SourceHanSansSC"';
  assert.equal(realFont, '14px "SourceHanSansSC"', '未加载字体时保持规范族名并回退系统字体');
});
