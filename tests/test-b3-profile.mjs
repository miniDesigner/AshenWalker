import test from 'node:test';
import assert from 'node:assert/strict';
import { USER_INFO_WHITELIST, DEFAULT_GUEST_NAME, normalizeWxUserInfo, createProfile, displayNameOf } from '../src/meta/PlayerProfile.js';
import { accountIdOf, platformPlayerIdOf, guestUid } from '../src/meta/AccountManager.js';

test('B-3 用户资料白名单排除 openid / unionId', () => {
  assert.ok(!USER_INFO_WHITELIST.includes('openid'));
  assert.ok(!USER_INFO_WHITELIST.includes('unionId'));
  const info = normalizeWxUserInfo({ nickName: '灰烬行者', avatarUrl: 'a.png', openid: 'o1', unionId: 'u1' });
  assert.equal(info.nickName, '灰烬行者');
  assert.equal(info.openid, undefined);
  assert.equal(info.unionId, undefined);
});

test('B-3 灰色默认资料不覆盖，游客名可降级', () => {
  assert.equal(normalizeWxUserInfo({ nickName: '微信用户', avatarUrl: 'gray.png' }).nickName, undefined);
  const p = createProfile('u_1');
  assert.equal(displayNameOf(p), DEFAULT_GUEST_NAME);
  assert.equal(DEFAULT_GUEST_NAME, '流放者 A-07');
});

test('B-3 账号标识三层口径', () => {
  assert.equal(accountIdOf('oid'), 'acc_oid');
  assert.equal(platformPlayerIdOf('oid'), 'wx_acc_oid');
  assert.match(guestUid(1, 'abc'), /^u_1_abc$/);
});
