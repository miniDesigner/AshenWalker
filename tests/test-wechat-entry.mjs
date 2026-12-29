import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));

test('微信小游戏根目录入口齐备：game.json 与 game.js 同级', () => {
  assert.ok(fs.existsSync(path.join(ROOT, 'game.json')), '根目录缺少 game.json');
  assert.ok(fs.existsSync(path.join(ROOT, 'game.js')), '根目录缺少 game.js');
  assert.ok(!fs.existsSync(path.join(ROOT, 'config/game.json')), 'config/game.json 不应与入口重名');
  const cfg = readJson('game.json');
  assert.equal(cfg.deviceOrientation, 'portrait');
  assert.equal(cfg.showStatusBar, false);
  const proj = readJson('project.config.json');
  assert.equal(proj.compileType, 'game');
  assert.equal(proj.srcMiniprogramRoot, './');
});

test('项目元数据与微信入口配置分离', () => {
  const meta = readJson('config/project-meta.json');
  assert.equal(meta.design.fileId, '763212787921132');
  assert.equal(meta.ageRating, '8+');
  assert.equal(meta.autoDebug, false);
});
