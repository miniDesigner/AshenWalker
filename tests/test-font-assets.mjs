import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FontSystem, FONT_ASSETS, ENABLED_FONT_KEYS, FONT_PATH, CANONICAL_FONT_FAMILY } from '../src/system/FontSystem.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('B-0 统一字体位于主包 fonts/title.ttf，两 key 共用同一文件', () => {
  assert.equal(FONT_PATH, 'fonts/title.ttf');
  assert.equal(FONT_ASSETS.title, 'fonts/title.ttf');
  assert.equal(FONT_ASSETS.number, 'fonts/title.ttf');
  assert.deepEqual([...ENABLED_FONT_KEYS].sort(), ['number', 'title']);
  const file = path.join(ROOT, FONT_ASSETS.title);
  assert.ok(fs.existsSync(file), `统一字体文件缺失: ${FONT_ASSETS.title}`);
  const buf = fs.readFileSync(file);
  assert.equal(buf.readUInt32BE(0), 0x00010000, 'title.ttf 必须是标准 TrueType 字体');
  assert.ok(buf.length > 100000, 'title.ttf 体积异常');
});

test('B-0 微信环境加载统一字体：单路径只调一次 wx.loadFont，两 key 共享族名并装别名层', async () => {
  const calls = [];
  const wx = {
    loadFont(p) {
      calls.push(p);
      assert.equal(p, 'fonts/title.ttf', '字体必须位于主包，不得放 assets/ 分包');
      return 'CustomFont1';
    }
  };
  const fsy = new FontSystem();
  const stats = await fsy.load(wx, { document: {} });
  assert.equal(stats.env, 'wx');
  assert.equal(calls.length, 1, 'title/number 共用同一路径，避免重复加载');
  assert.equal(stats.families.title, 'CustomFont1');
  assert.equal(stats.families.number, 'CustomFont1');
  assert.equal(stats.diagnostics.title.ok, true);
  assert.equal(stats.diagnostics.number.sharedPath, true);

  let realFont = '';
  const ctx = {};
  Object.defineProperty(ctx, 'font', {
    get: () => realFont,
    set: v => { realFont = v; },
    configurable: true
  });
  assert.equal(fsy.installAlias(ctx), true);
  ctx.font = `14px "${CANONICAL_FONT_FAMILY}"`;
  assert.equal(realFont, '14px "CustomFont1"', 'ctx.font 别名层须把规范族名替换为平台实际族名');
});
