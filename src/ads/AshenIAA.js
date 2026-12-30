/**
 * 灰烬行者 · ASHEN WALKER — 统一广告管理器 AshenIAA
 * 依据：《灰烬行者_IAA小游戏优化与广告接入策划案》V3.0 §3.3 / §4.2 / §4.6 / §5.2 / §6.4
 *
 * 职责：广告位状态机、频控、忙碌锁、幂等发奖、跨局档案持久化、Banner 生命周期与匿名埋点。
 * 底线：只有宿主完成回调 completed=true 且发奖前二次校验通过才发奖；失败不发奖不扣次数。
 */
import { AD_PROFILE_KEY, PLACEMENTS, resolveAdConfig } from './config.js';
import { AshenAdBridge } from './AshenAdHost.js';

const DEFAULT_PROFILE = Object.freeze({
  runsCompleted: 0,
  lastInterstitialAt: 0,
  lastInterstitialRun: 0,
  pendingSupply: { food: 0, water: 0 },
  totalRewardedCompleted: 0,
  consent: { personalized: false, source: 'default' }
});

export class AshenIAA {
  constructor(opts = {}) {
    this.config = resolveAdConfig(opts);
    this.storage = opts.storage || _memoryStorage();
    this.now = opts.now || (() => Date.now());
    this.trackSink = opts.track || null;
    this.toast = opts.toast || (() => {});
    this.onBannerChange = opts.onBannerChange || (() => {});
    this.events = [];
    this.busy = false;
    this._activeBanner = null;
    this._requestSeq = 0;
    this.profile = this._loadProfile();
    this.bridge = new AshenAdBridge(this.config, {
      wx: opts.wx,
      track: (event, payload) => this.track(event, payload)
    });
  }

  async init() {
    const ready = await this.bridge.init();
    return { ...ready, profile: this.profile };
  }

  get enabled() { return this.bridge.provider !== 'disabled'; }
  get provider() { return this.bridge.provider; }
  get mock() { return this.bridge.mock; }

  isAvailable(placement) {
    const cfg = PLACEMENTS[placement];
    return Boolean(cfg && this.bridge.isAvailable(placement));
  }

  track(event, payload = {}) {
    const row = { event, at: this.now(), ...payload };
    this.events.push(row);
    if (this.events.length > 300) this.events.shift();
    if (this.trackSink) {
      try { this.trackSink(event, payload); } catch {}
    }
    return row;
  }

  _loadProfile() {
    try {
      const raw = this.storage.getItem(AD_PROFILE_KEY);
      const p = raw ? JSON.parse(raw) : null;
      if (!p || typeof p !== 'object') return this._freshProfile();
      const supply = p.pendingSupply && typeof p.pendingSupply === 'object' ? p.pendingSupply : {};
      return {
        runsCompleted: Math.max(0, Number(p.runsCompleted) || 0),
        lastInterstitialAt: Math.max(0, Number(p.lastInterstitialAt) || 0),
        lastInterstitialRun: Math.max(0, Number(p.lastInterstitialRun) || 0),
        pendingSupply: {
          food: supply.food === 1 ? 1 : 0,
          water: supply.water === 1 ? 1 : 0
        },
        totalRewardedCompleted: Math.max(0, Number(p.totalRewardedCompleted) || 0),
        consent: {
          personalized: Boolean(p.consent && p.consent.personalized),
          source: (p.consent && p.consent.source) || 'default'
        }
      };
    } catch { return this._freshProfile(); }
  }

  _freshProfile() {
    return {
      runsCompleted: 0, lastInterstitialAt: 0, lastInterstitialRun: 0,
      pendingSupply: { food: 0, water: 0 }, totalRewardedCompleted: 0,
      consent: { ...DEFAULT_PROFILE.consent }
    };
  }

  saveProfile() {
    try { this.storage.setItem(AD_PROFILE_KEY, JSON.stringify(this.profile)); return true; }
    catch { this.toast('无法保存广告档案，本次进度仅保留在内存中'); return false; }
  }

  getProfile() { return JSON.parse(JSON.stringify(this.profile)); }

  /**
   * 激励视频统一入口。
   * @param {string} placement revive | energy | supply_next
   * @param {object} opts { eligible: () => boolean, grant: (res) => void, ctx: {} }
   */
  async requestReward(placement, opts = {}) {
    const cfg = PLACEMENTS[placement];
    if (!cfg || cfg.format !== 'rewarded') return { completed: false, granted: false, reason: 'bad_placement' };
    if (this.busy) return { completed: false, granted: false, reason: 'busy' };
    const eligible = typeof opts.eligible === 'function' ? opts.eligible : () => true;
    if (!eligible()) {
      this.track('reward_grant_failed', { placement, reason: 'ineligible_before_show' });
      return { completed: false, granted: false, reason: 'ineligible' };
    }
    if (!this.isAvailable(placement)) {
      this.track('iaa_disabled', { reason: 'placement_unavailable', placement });
      return { completed: false, granted: false, reason: 'not_supported' };
    }
    const ctx = opts.ctx || {};
    const reqSeq = ++this._requestSeq;
    const unitId = this.config.placements[placement].unitId;
    this.busy = true;
    this.track('ad_request', { placement, format: 'rewarded', ...ctx });
    try {
      const res = await this.bridge.showRewarded({
        placement, unitId, reqSeq, timeoutMs: this.config.providerOptions.timeoutMs
      });
      if (res.completed || res.reason === 'closed_early') {
        this.track('ad_shown', { placement, format: 'rewarded' });
      }
      if (!res.completed) {
        const reason = res.reason || 'closed_early';
        if (reason === 'no_fill') this.track('ad_no_fill', { placement, format: 'rewarded', reason });
        else if (reason === 'error' || reason === 'timeout') this.track('ad_error', { placement, format: 'rewarded', reason });
        else this.track('ad_closed_early', { placement, format: 'rewarded' });
        return { completed: false, granted: false, reason, mock: Boolean(res.mock) };
      }
      this.track('ad_reward_completed', { placement, format: 'rewarded' });
      // 广告关闭后二次校验：期间状态若已变化（例如已通过其它路径结算），不发奖
      if (!eligible()) {
        this.track('reward_grant_failed', { placement, reason: 'ineligible_after_show' });
        return { completed: true, granted: false, reason: 'ineligible', mock: Boolean(res.mock) };
      }
      if (typeof opts.grant === 'function') opts.grant(res);
      this.profile.totalRewardedCompleted += 1;
      this.saveProfile();
      this.track('reward_granted', { placement, rewardType: placement, ...ctx });
      return { completed: true, granted: true, mock: Boolean(res.mock) };
    } catch (e) {
      this.track('ad_error', { placement, format: 'rewarded', reason: 'exception', detail: String(e) });
      return { completed: false, granted: false, reason: 'error', mock: false };
    } finally {
      this.busy = false;
    }
  }

  /** 插屏：仅结算页点击“再来一局”后由调用方触发，受硬频控；失败不阻塞开新局 */
  async maybeShowInterstitial(placement = 'replay', ctx = {}) {
    const cfg = PLACEMENTS[placement];
    if (!cfg || cfg.format !== 'interstitial') return { shown: false, reason: 'bad_placement' };
    if (this.busy) return { shown: false, reason: 'busy' };
    const ic = this.config.caps.interstitial;
    const sinceLastMs = this.now() - this.profile.lastInterstitialAt;
    if (this.profile.runsCompleted < ic.minRuns) return { shown: false, reason: 'min_runs' };
    if (this.profile.runsCompleted - this.profile.lastInterstitialRun < 2) return { shown: false, reason: 'min_games_between' };
    if (sinceLastMs < ic.minIntervalMs) return { shown: false, reason: 'interval' };
    if (!this.isAvailable(placement)) return { shown: false, reason: 'not_supported' };

    this.busy = true;
    this.track('ad_request', { placement, format: 'interstitial', ...ctx });
    try {
      const res = await this.bridge.showInterstitial({
        placement, unitId: this.config.placements[placement].unitId,
        timeoutMs: this.config.providerOptions.timeoutMs
      });
      if (!res.shown) {
        const reason = res.reason || 'no_fill';
        if (reason === 'error' || reason === 'timeout') this.track('ad_error', { placement, format: 'interstitial', reason });
        else this.track('ad_no_fill', { placement, format: 'interstitial', reason });
        return { shown: false, reason, mock: Boolean(res.mock) };
      }
      this.track('ad_shown', { placement, format: 'interstitial' });
      this.track('interstitial_shown', { placement, runNumber: this.profile.runsCompleted, sinceLastMs, mock: Boolean(res.mock) });
      this.profile.lastInterstitialAt = this.now();
      this.profile.lastInterstitialRun = this.profile.runsCompleted;
      this.saveProfile();
      return { shown: true, mock: Boolean(res.mock) };
    } catch (e) {
      this.track('ad_error', { placement, format: 'interstitial', reason: 'exception', detail: String(e) });
      return { shown: false, reason: 'error' };
    } finally {
      this.busy = false;
    }
  }

  /** 场景 Banner 同步：只允许 lobby / result，离开立即隐藏，无填充不留空容器 */
  async syncBanner(scene) {
    const target = scene === 'start' ? 'lobby' : scene === 'end' ? 'result' : null;
    if (target === this._activeBanner && !this._bannerHidden) return;
    if (this._activeBanner && this._activeBanner !== target) {
      await this.bridge.hideBanner({ placement: this._activeBanner });
      this.track('banner_hidden', { placement: this._activeBanner, reason: 'scene_exit' });
      this._activeBanner = null;
      this._bannerHidden = false;
      this.onBannerChange({ placement: null, height: 0 });
    }
    if (!target || !this.isAvailable(target)) return;
    const res = await this.bridge.showBanner({
      placement: target, unitId: this.config.placements[target].unitId
    });
    if (res.shown) {
      this._activeBanner = target;
      this._bannerHidden = false;
      this.track('banner_shown', { placement: target, mock: Boolean(res.mock) });
      this.onBannerChange({ placement: target, height: Number(res.bannerHeight) || 0, mock: Boolean(res.mock) });
    } else {
      this._bannerHidden = true;
      this.onBannerChange({ placement: null, height: 0 });
    }
  }

  async hideAllBanners() {
    if (this._activeBanner) {
      await this.bridge.hideBanner({ placement: this._activeBanner });
      this.track('banner_hidden', { placement: this._activeBanner, reason: 'explicit' });
      this._activeBanner = null;
      this._bannerHidden = false;
    }
    this.onBannerChange({ placement: null, height: 0 });
  }

  markRunCompleted() {
    this.profile.runsCompleted += 1;
    this.saveProfile();
    return this.profile.runsCompleted;
  }

  grantPendingSupply() {
    const r = this.config.rewards;
    this.profile.pendingSupply = { food: r.supplyFood, water: r.supplyWater };
    this.saveProfile();
    return { ...this.profile.pendingSupply };
  }

  consumePendingSupply() {
    const pending = { ...this.profile.pendingSupply };
    this.profile.pendingSupply = { food: 0, water: 0 };
    if (pending.food || pending.water) this.saveProfile();
    return pending;
  }

  async setConsent(personalized, source = 'user') {
    const state = { personalized: Boolean(personalized), source };
    this.profile.consent = { ...state };
    this.saveProfile();
    await this.bridge.setConsent(state);
    return state;
  }
}

function _memoryStorage() {
  const m = new Map();
  return {
    getItem: k => m.has(k) ? m.get(k) : null,
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: k => m.delete(k)
  };
}
