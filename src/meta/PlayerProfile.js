// 玩家档案模型（B-3 预埋）：架构第一版即预留头像昵称字段，不存 openid / unionId
// 依据：《00-总览》§4.1 B-3 / 《07-微信接入-AI执行手册》§3.3
export const USER_INFO_WHITELIST = Object.freeze([
  'nickName', 'avatarUrl', 'gender', 'language', 'city', 'province', 'country', 'source', 'authorizedAt'
]);

export const DEFAULT_GUEST_NAME = '流放者 A-07';

export function normalizeWxUserInfo(raw = {}) {
  const out = {};
  for (const key of USER_INFO_WHITELIST) {
    if (raw[key] !== undefined && raw[key] !== null) out[key] = raw[key];
  }
  if (out.nickName === '微信用户') {
    // 灰色默认资料不覆盖已授权昵称（07 手册 §3.2）
    delete out.nickName;
    delete out.avatarUrl;
  }
  return out;
}

export function createProfile(uid, extra = {}) {
  return {
    uid,
    version: 1,
    userInfo: { nickName: DEFAULT_GUEST_NAME, avatarUrl: '', source: 'guest', authorizedAt: null },
    ...extra
  };
}

/** 游客名降级：无已授权 nickName 时回退默认游客名，不阻断游戏 */
export function displayNameOf(profile) {
  const nick = profile && profile.userInfo && profile.userInfo.nickName;
  return nick && String(nick).trim() ? nick : DEFAULT_GUEST_NAME;
}
