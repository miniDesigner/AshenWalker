/**
 * Phase 2 · Ardot → spec 导出器（FLATTEN=1）
 *
 * 单一真相源：唯一设计文件 763212787921132 的深读快照（connector 路径）。
 * 输入：
 *   tools/ardot-sync/snapshot/full-canvas.jsonl       几何 / 填充 / 文字 / 实例展开
 *   tools/ardot-sync/snapshot/constraints-canvas.jsonl 约束 / 透明度 / 可见性
 * 输出：
 *   src/ui/spec/ui-spec.json   spec JSON
 *   src/ui/spec/ui-spec.js     同源运行时 JS（export const UI_SPEC）
 *
 * 用法：FLATTEN=1 node tools/ardot-sync/export-ui-spec.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SNAP_DIR = path.join(ROOT, 'tools/ardot-sync/snapshot');
const OUT_DIR = path.join(ROOT, 'src/ui/spec');

const FILE_ID = '763212787921132';
const CONTRACT = Object.freeze({
  DESIGN_FILE: FILE_ID,
  BASE_W: 430,
  BASE_H: 932,
  DPR: 3,
  CANVAS_W: 1290,
  CANVAS_H: 2796,
  SAFE_BASE: 177,
  SAFE_PT: 59,
  CONTENT_BASE_H: 873,
  GROUND: 'A',
  SOURCE: 'connector'
});

/** 显式枚举所有「不进 spec」的标注 / 母版前缀（§5 过滤名单铁律） */
const FILTER_PREFIXES = Object.freeze(['guide:', 'group:safeArea', 'C_']);

function loadJsonl(file) {
  const text = fs.readFileSync(file, 'utf8').trim();
  const lines = text.split('\n').map(line => JSON.parse(line));
  const meta = lines[0];
  const roots = lines.slice(1).filter(o => o && o.id && !o.id.startsWith('_'));
  return { meta, roots };
}

function flattenTree(root, map, parentId = null, parentScreen = null) {
  const screen = parentScreen || (root.name.startsWith('screen:') ? root.name : root.name.startsWith('overlay:') ? root.name : null);
  map.set(root.id, { node: root, parentId, screen });
  for (const child of root.children || []) {
    flattenTree(child, map, root.id, screen);
  }
}

function isExcluded(name) {
  return FILTER_PREFIXES.some(prefix => name.startsWith(prefix));
}

/** 母版/标注容器整棵子树排除，避免 C_* 下的 txt:* 泄漏 */
function collectExcludedIds(rootMap) {
  const out = new Set();
  for (const [id, entry] of rootMap) {
    if (isExcluded(entry.node.name)) out.add(id);
  }
  let changed = true;
  while (changed) {
    changed = false;
    for (const [id, entry] of rootMap) {
      if (entry.parentId && out.has(entry.parentId) && !out.has(id)) {
        out.add(id);
        changed = true;
      }
    }
  }
  return out;
}

function rgbaToHex(color) {
  if (!color) return undefined;
  const toHex = v => Math.round(Math.max(0, Math.min(1, Number(v) || 0)) * 255).toString(16).padStart(2, '0');
  return '#' + toHex(color.r) + toHex(color.g) + toHex(color.b);
}

function round(n) {
  return Math.round(n * 1e6) / 1e6;
}

function mapNode(entry, constraintsEntry) {
  const { node, parentId, screen } = entry;
  const c = constraintsEntry && constraintsEntry.node;
  const constraints = c && c.constraints ? { h: c.constraints.horizontal, v: c.constraints.vertical } : undefined;
  const opacity = c && c.opacity !== undefined ? round(c.opacity) : undefined;
  const visible = c && c.visible !== undefined ? c.visible : undefined;

  const out = {
    id: node.id,
    name: node.name,
    type: node.type,
    parentId,
    screen,
    coordSpace: parentId === null ? 'root' : 'component',
    safeArea: parentId === null
      ? (node.name.startsWith('bind:background') || (constraints && constraints.v === 'MAX') ? 'full' : 'content')
      : 'local',
    x: round(node.x),
    y: round(node.y),
    w: round(node.width),
    h: round(node.height)
  };
  if (constraints) out.constraints = constraints;
  if (opacity !== undefined) out.opacity = opacity;
  if (visible !== undefined) out.visible = visible;
  if (node.clipsContent !== undefined) out.clipsContent = node.clipsContent;
  if (node.cornerRadius !== undefined) out.cornerRadius = node.cornerRadius;
  if (node.layout !== undefined) out.layout = node.layout;

  // fills：只导真实存在的字段
  for (const fill of node.fills || []) {
    if (fill.visible === false) continue;
    if (fill.type === 'SOLID') {
      out.fillHex = rgbaToHex(fill.color);
      if (fill.opacity !== undefined) out.fillOpacity = round(fill.opacity);
      break;
    }
    if (fill.type === 'GRADIENT_LINEAR') {
      out.gradient = {
        type: 'GRADIENT_LINEAR',
        transform: fill.gradientTransform,
        stops: (fill.gradientStops || []).map(s => ({
          position: round(s.position),
          color: rgbaToHex(s.color),
          alpha: s.color && s.color.a !== undefined ? round(s.color.a) : 1
        }))
      };
      if (fill.opacity !== undefined) out.gradient.opacity = round(fill.opacity);
      break;
    }
    if (fill.type === 'IMAGE') {
      out.imageHash = fill.imageHash;
      out.imageFit = fill.scaleMode;
      if (fill.opacity !== undefined) out.imageOpacity = round(fill.opacity);
      if (fill.imageTransform) out.imageTransform = fill.imageTransform;
      break;
    }
  }

  // strokes：仅导真实存在的描边色与透明度
  for (const stroke of node.strokes || []) {
    if (stroke.visible === false) continue;
    if (stroke.type === 'SOLID') {
      out.textStroke = rgbaToHex(stroke.color);
      if (stroke.opacity !== undefined) out.strokeOpacity = round(stroke.opacity);
      break;
    }
  }

  // 文字
  if (node.characters !== undefined) out.content = node.characters;
  if (node.fontSize !== undefined) out.fontSize = node.fontSize;
  if (node.fontName) out.fontName = { family: node.fontName.family, style: node.fontName.style };
  if (node.lineHeight) out.lineHeight = node.lineHeight.unit === 'PIXELS' ? { value: node.lineHeight.value, unit: 'PIXELS' } : { unit: 'AUTO' };
  if (node.textAlignHorizontal) out.textAlignHorizontal = node.textAlignHorizontal;
  if (node.textAlignVertical) out.textAlignVertical = node.textAlignVertical;

  // 组件实例（FLATTEN=1 展开子节点，componentProperties 仍保留供运行态索引）
  if (node.componentProperties && Object.keys(node.componentProperties).length) out.componentProperties = node.componentProperties;
  if (node.mainComponent && node.mainComponent.id) out.mainComponentId = node.mainComponent.id;

  return out;
}

function main() {
  assert.equal(process.env.FLATTEN, '1', 'Phase 2 导出必须 FLATTEN=1（展开实例内部子节点）');

  const full = loadJsonl(path.join(SNAP_DIR, 'full-canvas.jsonl'));
  const cons = loadJsonl(path.join(SNAP_DIR, 'constraints-canvas.jsonl'));

  const fullMap = new Map();
  const consMap = new Map();
  for (const r of full.roots) flattenTree(r, fullMap);
  for (const r of cons.roots) flattenTree(r, consMap);

  assert.equal(fullMap.size, consMap.size, '两份快照节点数不一致');
  for (const id of fullMap.keys()) assert.ok(consMap.has(id), `约束快照缺少节点 ${id}`);

  const screens = {};
  const overlays = {};
  const bindings = {};
  const frames = {};
  const excludedIds = collectExcludedIds(fullMap);
  let excludedCount = 0;
  const nodes = [];

  for (const [id, entry] of fullMap) {
    const name = entry.node.name;
    if (excludedIds.has(id)) { excludedCount++; continue; }
    const mapped = mapNode(entry, consMap.get(id));
    nodes.push(mapped);
    const topName = entry.screen;
    if (topName && topName.startsWith('screen:')) {
      const key = topName.slice('screen:'.length);
      (screens[key] ||= []).push(mapped);
    } else if (topName && topName.startsWith('overlay:')) {
      const key = topName.slice('overlay:'.length);
      (overlays[key] ||= []).push(mapped);
    } else {
      assert.fail(`节点 ${id} (${name}) 未归属任何 screen:* / overlay:*`);
    }
    if (name.startsWith('bind:')) bindings[name] = { id, screen: topName, type: mapped.type };
    if (name.startsWith('frame:')) frames[name] = { id, screen: topName, type: mapped.type };
  }

  assert.equal(nodes.length, 129, `spec 节点数应为 129，实际 ${nodes.length}`);
  assert.equal(excludedCount, 26, `过滤节点数应为 26（4 group + 12 guide + 10 母版子树），实际 ${excludedCount}`);
  assert.equal(excludedIds.size, excludedCount, '存在未归属的排除节点');
  assert.deepEqual(Object.keys(screens).sort(), ['camp', 'loading', 'origin', 'start']);
  assert.deepEqual(Object.keys(overlays).sort(), ['briefing', 'settings']);
  assert.ok(!nodes.some(n => isExcluded(n.name)), '过滤名单节点泄漏进 spec');
  for (const n of nodes) {
    assert.deepEqual(Object.keys(n.constraints || {}).sort(), ['h', 'v'], `节点 ${n.id} 缺约束`);
    assert.equal(typeof n.opacity, 'number', `节点 ${n.id} 缺 opacity`);
    assert.equal(typeof n.visible, 'boolean', `节点 ${n.id} 缺 visible`);
  }

  const spec = {
    meta: {
      ...CONTRACT,
      flatten: 1,
      generatedAt: '2026-12-29',
      nodeCount: nodes.length,
      excludedCount,
      filterList: [...FILTER_PREFIXES],
      screens: Object.keys(screens).sort(),
      overlays: Object.keys(overlays).sort()
    },
    screens,
    overlays,
    bindings,
    frames
  };

  const canonical = JSON.stringify(spec, null, 2) + '\n';
  const js = '// 由 tools/ardot-sync/export-ui-spec.mjs 同次生成，禁止手改\nexport const UI_SPEC = ' + canonical.trim() + ';\n';

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, 'ui-spec.json'), canonical, 'utf8');
  fs.writeFileSync(path.join(OUT_DIR, 'ui-spec.js'), js, 'utf8');

  // 同源校验：JS 解析结果与 JSON 序列化深比较一致
  const parsedJs = JSON.parse(js.slice(js.indexOf('{'), js.lastIndexOf('}') + 1));
  assert.equal(JSON.stringify(parsedJs), JSON.stringify(spec), 'spec JSON 与运行时 JS 非同源');

  console.log(`FLATTEN=1 导出成功：${nodes.length} 节点，过滤 ${excludedCount} 节点，screens=${Object.keys(screens).join(',')}，overlays=${Object.keys(overlays).join(',')}，JSON/JS 同源校验通过`);
}

main();
