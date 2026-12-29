import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FontSystem, FONT_ASSETS, ENABLED_FONT_KEYS, FONT_PATH, CANONICAL_FONT_FAMILY } from '../src/system/FontSystem.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUNCT = '，。、：；！？（）【】《》“”‘’—…·￥%×';

/** 解析 TrueType cmap format 4 子表，返回已覆盖的 Unicode 码位集合 */
function parseCmapFormat4(buf) {
  const numTables = buf.readUInt16BE(4);
  let cmapOffset = -1;
  for (let i = 0; i < numTables; i++) {
    const rec = 12 + i * 16;
    if (buf.toString('ascii', rec, rec + 4) === 'cmap') cmapOffset = buf.readUInt32BE(rec + 8);
  }
  assert.ok(cmapOffset >= 0, '字体缺少 cmap 表');
  const subCount = buf.readUInt16BE(cmapOffset + 2);
  const codepoints = new Set();
  for (let i = 0; i < subCount; i++) {
    const rec = cmapOffset + 4 + i * 8;
    const platformID = buf.readUInt16BE(rec);
    const encodingID = buf.readUInt16BE(rec + 2);
    const sub = cmapOffset + buf.readUInt32BE(rec + 4);
    if (buf.readUInt16BE(sub) !== 4) continue;
    if (!((platformID === 0 && (encodingID === 3 || encodingID === 4)) || (platformID === 3 && encodingID === 1))) continue;
    const segCount = buf.readUInt16BE(sub + 6) / 2;
    const endCodes = sub + 14;
    const startCodes = endCodes + segCount * 2 + 2;
    const idDeltas = startCodes + segCount * 2;
    const idRangeOffsets = idDeltas + segCount * 2;
    for (let s = 0; s < segCount; s++) {
      const start = buf.readUInt16BE(startCodes + s * 2);
      const end = buf.readUInt16BE(endCodes + s * 2);
      const delta = buf.readInt16BE(idDeltas + s * 2);
      const rangeOffsetPos = idRangeOffsets + s * 2;
      const rangeOffset = buf.readUInt16BE(rangeOffsetPos);
      if (start === 0xFFFF) continue;
      for (let cp = start; cp <= end; cp++) {
        let gid = 0;
        if (rangeOffset === 0) gid = (cp + delta) & 0xFFFF;
        else {
          const addr = rangeOffsetPos + rangeOffset + (cp - start) * 2;
          if (addr + 2 <= buf.length) gid = buf.readUInt16BE(addr);
          if (gid) gid = (gid + delta) & 0xFFFF;
        }
        if (gid) codepoints.add(cp);
      }
    }
  }
  return codepoints;
}

function listFiles(dir, suffix) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full, suffix));
    else if (suffix.includes(path.extname(entry.name))) out.push(full);
  }
  return out;
}

function collectUsedChars() {
  const files = [
    ...listFiles(path.join(ROOT, 'src'), ['.js', '.json']),
    ...listFiles(path.join(ROOT, 'docs/ui'), ['.json'])
  ];
  const chars = new Set();
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*/g, '');
    for (const ch of text) {
      if (('\u4e00' <= ch && ch <= '\u9fff') || PUNCT.includes(ch)) chars.add(ch);
    }
  }
  return chars;
}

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

test('B-0 title.ttf 子集覆盖项目全部文案汉字与标点（禁止静默回退）', () => {
  const buf = fs.readFileSync(path.join(ROOT, FONT_ASSETS.title));
  const cmap = parseCmapFormat4(buf);
  assert.ok(cmap.size >= 2000, `字体码位不足: ${cmap.size}`);
  const used = collectUsedChars();
  const missing = [...used].filter(ch => !cmap.has(ch.codePointAt(0)));
  assert.deepEqual(missing, [], `字体子集缺字（须从同源 SourceHanSansSC-Bold.otf 补字）: ${missing.join('')}`);
});
