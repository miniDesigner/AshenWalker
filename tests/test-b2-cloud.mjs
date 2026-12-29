import test from 'node:test';
import assert from 'node:assert/strict';
import { COLLECTIONS, CLOUD_FUNCTIONS, CloudClient } from '../src/net/CloudClient.js';

test('B-2 云集合与云函数骨架齐备', () => {
  assert.deepEqual([...COLLECTIONS], ['profiles', 'accounts', 'match_records']);
  assert.deepEqual([...CLOUD_FUNCTIONS], ['login', 'getProfile', 'putProfile', 'settle', 'initCollections']);
});

test('B-2 浏览器/Node 预览下不报错，微信环境懒 init', async () => {
  const off = new CloudClient(null);
  assert.equal(off.enabled, false);
  assert.equal(await off.login(), null);
  let initedWith = null;
  const wx = { cloud: {
    init: o => { initedWith = o; },
    callFunction: async ({ name }) => ({ result: { name } })
  }};
  const on = new CloudClient(wx);
  assert.equal(on.enabled, true);
  assert.deepEqual(await on.login(), { name: 'login' });
  assert.equal(initedWith.traceUser, true);
});
