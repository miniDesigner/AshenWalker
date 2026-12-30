/**
 * 灰烬行者 · ASHEN WALKER — 统一宿主广告桥适配层
 * 依据：《灰烬行者_IAA小游戏优化与广告接入策划案》V3.0 §4.2–4.5
 *
 * 分层：AshenIAA → AshenAdHost（本模块）→ 宿主注入 AshenAdHost / 微信原生 wx 广告 SDK / mock
 * 职责：只回传广告展示事实（completed / shown），绝不读写游戏存档或决定奖励。
 * 安全：占位符 unitId 一律不创建真实广告实例；宿主缺失直接禁用，不伪接入。
 */
import { isPlaceholderUnitId } from './config.js';

const DISABLED_RESULT_REWARD = { completed: false, reason: 'not_supported' };
const DISABLED_RESULT_SHOW = { shown: false, reason: 'not_supported' };

export class AshenAdBridge {
  constructor(config, opts = {}) {
    this.config = config;
    this.track = opts.track || (() => {});
    this.wx = opts.wx || globalThis.wx || null;
    this.mock = config.provider === 'mock';
    this._bannerInstances = new Map();
    this._wxInstances = new Map();
    this._impl = this._resolveImpl();
    this.provider = this._impl.name;
    this.supportedFormats = this._impl.supportedFormats;
  }

  _resolveImpl() {
    if (this.mock) return { name: 'mock', supportedFormats: ['rewarded', 'interstitial', 'banner'], api: this._mockImpl() };
    if (this.config.host && _looksLikeHost(this.config.host)) {
      return { name: 'host', supportedFormats: ['rewarded', 'interstitial', 'banner'], api: this.config.host };
    }
    if (this._hasWxNative()) {
      return {
        name: 'wx-native',
        supportedFormats: ['rewarded', 'interstitial', 'banner'],
        api: this._wxNativeImpl()
      };
    }
    return { name: 'disabled', supportedFormats: [], api: this._disabledImpl() };
  }

  _hasWxNative() {
    const wx = this.wx;
    return Boolean(wx && typeof wx.createRewardedVideoAd === 'function');
  }

  /** 某个广告位是否具备真实可用能力（host / wx-native 需真实 unitId，mock 始终可用） */
  isAvailable(placement) {
    if (this.provider === 'disabled') return false;
    if (this.provider === 'mock') return true;
    const cfg = this.config.placements[placement];
    if (!cfg || isPlaceholderUnitId(cfg.unitId)) return false;
    if (this.provider === 'wx-native') {
      if (cfg.format === 'rewarded') return typeof this.wx.createRewardedVideoAd === 'function';
      if (cfg.format === 'interstitial') return typeof this.wx.createInterstitialAd === 'function';
      if (cfg.format === 'banner') return typeof this.wx.createBannerAd === 'function';
    }
    return true;
  }

  async init() {
    if (typeof this._impl.api.init === 'function') {
      try {
        await this._impl.api.init({
          placements: this.config.placements,
          providerOptions: this.config.providerOptions
        });
      } catch (e) {
        this.track('ad_error', { reason: 'init_failed', detail: String(e) });
      }
    }
    this.track('ads_ready', {
      provider: this.provider,
      mock: this.mock,
      supportedFormats: this.supportedFormats
    });
    if (this.provider === 'disabled') this.track('iaa_disabled', { reason: 'host_missing' });
    return { provider: this.provider, mock: this.mock, supportedFormats: this.supportedFormats };
  }

  async prepare(placement) {
    if (!this.isAvailable(placement)) return false;
    if (typeof this._impl.api.prepare === 'function') {
      try { return Boolean(await this._impl.api.prepare(placement)); } catch { return false; }
    }
    return true;
  }

  async showRewarded(request) {
    if (!this.isAvailable(request.placement)) return { ...DISABLED_RESULT_REWARD, mock: this.mock };
    try {
      const res = await this._impl.api.showRewarded(request);
      return { completed: res && res.completed === true, reason: res && res.reason, mock: this.mock };
    } catch (e) {
      return { completed: false, reason: 'error', detail: String(e), mock: this.mock };
    }
  }

  async showInterstitial(request) {
    if (!this.isAvailable(request.placement)) return { ...DISABLED_RESULT_SHOW, mock: this.mock };
    try {
      const res = await this._impl.api.showInterstitial(request);
      return { shown: Boolean(res && res.shown), reason: res && res.reason, mock: this.mock };
    } catch (e) {
      return { shown: false, reason: 'error', detail: String(e), mock: this.mock };
    }
  }

  async showBanner(request) {
    if (!this.isAvailable(request.placement)) return { ...DISABLED_RESULT_SHOW, mock: this.mock };
    try {
      const res = await this._impl.api.showBanner(request);
      return {
        shown: Boolean(res && res.shown),
        reason: res && res.reason,
        bannerHeight: res && res.bannerHeight,
        mock: this.mock
      };
    } catch (e) {
      return { shown: false, reason: 'error', detail: String(e), mock: this.mock };
    }
  }

  async hideBanner(request) {
    if (typeof this._impl.api.hideBanner === 'function') {
      try { await this._impl.api.hideBanner(request); } catch {}
    }
  }

  async setConsent(state) {
    if (typeof this._impl.api.setConsent === 'function') {
      try { await this._impl.api.setConsent(state); } catch {}
    }
    this.track('consent_updated', { personalized: Boolean(state.personalized), source: state.source || 'user' });
  }

  _mockImpl() {
    const dur = Math.max(0, Number(this.config.mock.durationMs) || 0);
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const behavior = this.config.mock.behavior || {};
    return {
      async showRewarded({ placement }) {
        await wait(dur);
        const forced = behavior[placement];
        if (forced === 'no_fill') return { completed: false, reason: 'no_fill', mock: true };
        if (forced === 'closed_early') return { completed: false, reason: 'closed_early', mock: true };
        return { completed: true, mock: true };
      },
      async showInterstitial({ placement }) {
        await wait(Math.min(400, dur));
        return behavior[placement] === 'no_fill'
          ? { shown: false, reason: 'no_fill', mock: true }
          : { shown: true, mock: true };
      },
      async showBanner({ placement }) {
        return behavior[placement] === 'no_fill'
          ? { shown: false, reason: 'no_fill', mock: true }
          : { shown: true, mock: true };
      },
      async hideBanner() {}
    };
  }

  _disabledImpl() {
    return {
      async showRewarded() { return { ...DISABLED_RESULT_REWARD }; },
      async showInterstitial() { return { ...DISABLED_RESULT_SHOW }; },
      async showBanner() { return { ...DISABLED_RESULT_SHOW }; },
      async hideBanner() {}
    };
  }

  /** 微信原生广告能力适配：仅在真实广告位 ID 下生效，按 unitId 缓存实例、一次性 settled 守卫 */
  _wxNativeImpl() {
    const wx = this.wx;
    const timeoutMs = Number(this.config.providerOptions && this.config.providerOptions.timeoutMs) || 30000;
    const getRewarded = unitId => {
      if (!this._wxInstances.has(unitId)) {
        this._wxInstances.set(unitId, wx.createRewardedVideoAd({ adUnitId: unitId }));
      }
      return this._wxInstances.get(unitId);
    };
    return {
      showRewarded: ({ placement, unitId }) => new Promise(resolve => {
        let ad;
        try { ad = getRewarded(unitId); }
        catch (e) { resolve({ completed: false, reason: 'error', detail: String(e) }); return; }
        let settled = false;
        let timer = null;
        const finish = res => {
          if (settled) return;
          settled = true;
          if (timer) clearTimeout(timer);
          try { ad.offClose(onClose); ad.offError(onError); } catch {}
          resolve(res);
        };
        const onClose = res => finish({ completed: Boolean(res && res.isEnded), reason: res && res.isEnded ? undefined : 'closed_early' });
        const onError = err => finish({ completed: false, reason: 'error', detail: String(err && err.errMsg || err) });
        timer = setTimeout(() => finish({ completed: false, reason: 'timeout' }), timeoutMs);
        try { ad.onClose(onClose); ad.onError(onError); } catch (e) { finish({ completed: false, reason: 'error', detail: String(e) }); return; }
        Promise.resolve(ad.show()).catch(() =>
          Promise.resolve(ad.load()).then(() => ad.show()).catch(err => finish({ completed: false, reason: 'no_fill', detail: String(err && err.errMsg || err) }))
        );
      }),
      showInterstitial: async ({ placement, unitId }) => {
        if (typeof wx.createInterstitialAd !== 'function') return { shown: false, reason: 'not_supported' };
        let ad = this._wxInstances.get(unitId);
        if (!ad) {
          try { ad = wx.createInterstitialAd({ adUnitId: unitId }); this._wxInstances.set(unitId, ad); }
          catch (e) { return { shown: false, reason: 'error', detail: String(e) }; }
        }
        try {
          await ad.show();
          return { shown: true };
        } catch (e) {
          try { await ad.load(); await ad.show(); return { shown: true }; }
          catch (err) { return { shown: false, reason: 'no_fill', detail: String(err && err.errMsg || err) }; }
        }
      },
      showBanner: async ({ placement, unitId }) => {
        if (typeof wx.createBannerAd !== 'function') return { shown: false, reason: 'not_supported' };
        let entry = this._bannerInstances.get(placement);
        if (!entry) {
          const win = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
          const bw = Math.min(300, Math.floor((win.windowWidth || win.screenWidth || 375) * 0.86));
          const bh = Math.round(bw * 50 / 320);
          const bottom = win.safeArea && Number.isFinite(win.safeArea.bottom)
            ? Math.max(0, (win.screenHeight || win.windowHeight) - win.safeArea.bottom) : 0;
          try {
            const ad = wx.createBannerAd({
              adUnitId: unitId,
              adIntervals: 30,
              style: { left: ((win.windowWidth || win.screenWidth) - bw) / 2, top: (win.windowHeight || win.screenHeight) - bh - bottom, width: bw }
            });
            ad.onError(() => this.track('ad_error', { placement, reason: 'banner_error' }));
            entry = { ad, height: bh };
            this._bannerInstances.set(placement, entry);
          } catch (e) { return { shown: false, reason: 'error', detail: String(e) }; }
        }
        try {
          entry.ad.show();
          return { shown: true, bannerHeight: entry.height };
        } catch (e) { return { shown: false, reason: 'error', detail: String(e) }; }
      },
      hideBanner: async ({ placement }) => {
        const entry = this._bannerInstances.get(placement);
        if (!entry) return;
        try { entry.ad.hide(); this.track('banner_hidden', { placement, reason: 'scene_exit' }); } catch {}
      }
    };
  }
}

function _looksLikeHost(obj) {
  return obj && (typeof obj.showRewarded === 'function' || typeof obj.showInterstitial === 'function' || typeof obj.showBanner === 'function');
}
