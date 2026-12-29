// 账号标识三层口径（B-3 / 07 手册 §2.3）
// 云存档主键 = acc_<openid>；本地 uid = acc_<openid>；平台埋点 player_id = wx_acc_<openid>
export function accountIdOf(openid) {
  if (!openid) throw new Error('openid required');
  return `acc_${openid}`;
}

export function platformPlayerIdOf(openid) {
  if (!openid) throw new Error('openid required');
  return `wx_acc_${openid}`;
}

/** 本地游客 uid 不带 wx_ 前缀 */
export function guestUid(timestamp = Date.now(), random = Math.random().toString(36).slice(2, 8)) {
  return `u_${timestamp}_${random}`;
}

export class AccountManager {
  constructor() {
    this.uid = null;
    this.legacyUid = null;
  }

  bindCloudIdentity(accountId) {
    this.legacyUid = this.uid && this.uid.startsWith('u_') ? this.uid : this.legacyUid;
    this.uid = accountId;
    return this.uid;
  }

  resetSession() {
    this.uid = null;
    this.legacyUid = null;
  }
}
