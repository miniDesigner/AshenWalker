// B-3 微信头像昵称链路骨架（Stage C 接入身份打通，本阶段只备字段白名单与降级）
// 依据：《07-微信接入-AI执行手册》§3
import { normalizeWxUserInfo, DEFAULT_GUEST_NAME } from '../meta/PlayerProfile.js';

export class WxUserProfile {
  constructor(wx, profileManager) {
    this.wx = wx;
    this.profileManager = profileManager;
  }

  /** Stage C 实装：ensurePrivacyAuthorized → getUserInfo → 白名单归一化 → 存档/埋点/云同步 */
  async maybeAutoRequestWxProfile() {
    if (!this.wx || !this.wx.getUserInfo) return { ok: false, nickName: DEFAULT_GUEST_NAME };
    return { ok: false, nickName: DEFAULT_GUEST_NAME, note: 'Stage C 接入微信身份打通' };
  }

  applyUserInfo(raw = {}) {
    const info = normalizeWxUserInfo(raw);
    if (this.profileManager && info.nickName) this.profileManager.setWxUserInfo(info);
    return info;
  }
}
