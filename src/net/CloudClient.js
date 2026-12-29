// B-2 云开发代码骨架：集合与云函数齐备，微信账号绑定留到 Stage C
// 依据：《00-总览》§4.1 B-2 / 《07-微信接入-AI执行手册》§1、§4
export const CLOUD_ENV_ID = '【待填：微信云环境ID】'; // 须与 cloudbaserc.json、云函数配置三处对齐
export const COLLECTIONS = Object.freeze(['profiles', 'accounts', 'match_records']);
export const CLOUD_FUNCTIONS = Object.freeze(['login', 'getProfile', 'putProfile', 'settle', 'initCollections']);

export class CloudClient {
  constructor(wx) {
    this.wx = wx;
    this.enabled = Boolean(wx && wx.cloud && wx.cloud.init && wx.cloud.callFunction);
    this._inited = false;
  }

  ensureInit() {
    if (!this.enabled) return false;
    if (!this._inited) {
      this.wx.cloud.init({ env: CLOUD_ENV_ID, traceUser: true });
      this._inited = true;
    }
    return true;
  }

  async call(name, data = {}) {
    if (!this.ensureInit()) return null;
    if (!CLOUD_FUNCTIONS.includes(name)) throw new Error(`Unknown cloud function: ${name}`);
    const res = await this.wx.cloud.callFunction({ name, data });
    return res && res.result;
  }

  login() { return this.call('login'); }
  getProfile(accountId) { return this.call('getProfile', { accountId }); }
  putProfile(accountId, profile, expectedVersion) {
    return this.call('putProfile', { accountId, profile, expectedVersion });
  }
  settle(record) { return this.call('settle', { record }); }
  initCollections() { return this.call('initCollections'); }
}
