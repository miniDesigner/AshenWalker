import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { UI_SPEC } from '../src/ui/spec/ui-spec.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const JSON_TEXT = fs.readFileSync(path.join(ROOT, 'src/ui/spec/ui-spec.json'), 'utf8');
const JS_TEXT = fs.readFileSync(path.join(ROOT, 'src/ui/spec/ui-spec.js'), 'utf8');

test('Phase 2 唯一设计文件与 FLATTEN=1 导出结果', () => {
  assert.equal(UI_SPEC.meta.DESIGN_FILE, '763212787921132');
  assert.equal(UI_SPEC.meta.flatten, 1);
  assert.equal(UI_SPEC.meta.SOURCE, 'connector');
  assert.equal(UI_SPEC.meta.nodeCount, 161);
  assert.equal(UI_SPEC.meta.excludedCount, 26);
  assert.deepEqual(UI_SPEC.meta.screens, ['camp', 'loading', 'origin', 'start']);
  assert.deepEqual(UI_SPEC.meta.overlays, ['briefing', 'settings']);
});

test('Phase 2 JSON 与运行时 JS 同源（序列化深比较）', () => {
  const jsonSpec = JSON.parse(JSON_TEXT);
  const jsSpec = JSON.parse(JS_TEXT.slice(JS_TEXT.indexOf('{'), JS_TEXT.lastIndexOf('}') + 1));
  assert.equal(JSON.stringify(jsonSpec), JSON.stringify(jsSpec));
  assert.equal(JSON.stringify(UI_SPEC), JSON.stringify(jsonSpec));
});

test('Phase 2 过滤名单与字段实测门禁', () => {
  const all = Object.values(UI_SPEC.screens).flat().concat(Object.values(UI_SPEC.overlays).flat());
  assert.equal(all.length, 161);
  for (const n of all) {
    assert.ok(!n.name.startsWith('guide:'), `guide 泄漏: ${n.name}`);
    assert.ok(!n.name.startsWith('group:safeArea'), `安全区容器泄漏: ${n.name}`);
    assert.ok(!n.name.startsWith('C_'), `母版泄漏: ${n.name}`);
    assert.deepEqual(Object.keys(n.constraints || {}).sort(), ['h', 'v']);
    assert.equal(typeof n.opacity, 'number');
    assert.equal(typeof n.visible, 'boolean');
    assert.ok(['root', 'component'].includes(n.coordSpace));
    assert.ok(['content', 'full', 'local'].includes(n.safeArea));
  }
});

test('Phase 2 overlay 容器 fills:[]，且与 screen 平级独立', () => {
  for (const [name, list] of Object.entries(UI_SPEC.overlays)) {
    const root = list[0];
    assert.equal(root.name, `overlay:${name}`);
    assert.equal(root.parentId, null);
    assert.equal(root.fillHex, undefined);
    assert.equal(root.gradient, undefined);
    assert.equal(root.imageHash, undefined);
  }
  assert.equal(UI_SPEC.bindings['bind:ap'].id, '4:96');
  assert.equal(UI_SPEC.frames['frame:navBar'].id, '4:120');
  assert.equal(UI_SPEC.bindings['bind:originConfirmBtn'].id, '6:1');
  const originCards = Object.keys(UI_SPEC.bindings).filter(n => n.startsWith('bind:origin') && n !== 'bind:originConfirmBtn');
  assert.equal(originCards.length, 7, '出身选择页应绑定 7 名出身');
  const nav = UI_SPEC.screens.camp.find(n => n.id === '4:120');
  assert.deepEqual(nav.constraints, { h: 'STRETCH', v: 'MAX' });
});
