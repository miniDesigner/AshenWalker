/**
 * 灰烬行者 · ASHEN WALKER — IAA 广告位与频控配置
 * 依据：《灰烬行者_IAA小游戏优化与广告接入策划案》V3.0 §3.1 / §4.4
 * 所有 unitId 均为占位符；真实广告位由发行方 / 宿主配置，禁止占位符进入发布包。
 */

export const PLACEMENTS = Object.freeze({
  revive: { format: 'rewarded', desc: '死亡复活 · 断线重连', priority: 'P0' },
  energy: { format: 'rewarded', desc: '白昼营地 · 应急配给 +1 AP', priority: 'P0' },
  supply_next: { format: 'rewarded', desc: '最终结算 · 下一局启程补给', priority: 'P1' },
  replay: { format: 'interstitial', desc: '结算后再来一局插屏', priority: 'P0' },
  lobby: { format: 'banner', desc: '开始界面底部 Banner', priority: 'P0' },
  result: { format: 'banner', desc: '最终结算页底部 Banner', priority: 'P1' }
});

export const AD_PROFILE_KEY = 'ashen-walker-ads-v1';

export const DEFAULT_AD_CONFIG = Object.freeze({
  provider: 'host', // 生产：host；本地演示须显式开启 mock
  placements: {
    revive: { format: 'rewarded', unitId: 'REPLACE_REWARD_REVIVE' },
    energy: { format: 'rewarded', unitId: 'REPLACE_REWARD_ENERGY' },
    supply_next: { format: 'rewarded', unitId: 'REPLACE_REWARD_SUPPLY' },
    replay: { format: 'interstitial', unitId: 'REPLACE_INTERSTITIAL_REPLAY' },
    lobby: { format: 'banner', unitId: 'REPLACE_BANNER_LOBBY' },
    result: { format: 'banner', unitId: 'REPLACE_BANNER_RESULT' }
  },
  caps: {
    revivePerRun: 1,
    energyPerDay: 1,
    energyPerRun: 3,
    supplyPerRun: 1,
    interstitial: {
      minRuns: 2,
      minIntervalMs: 120000,
      maxAttemptsPerEnd: 1
    }
  },
  rewards: {
    reviveHpRatio: 0.40,
    reviveSatietyFloor: 30,
    reviveHydrationFloor: 30,
    reviveApFloor: 1,
    supplyFood: 1,
    supplyWater: 1
  },
  providerOptions: { timeoutMs: 30000 },
  mock: { enabled: false, durationMs: 2500 }
});

export function isPlaceholderUnitId(unitId) {
  return typeof unitId !== 'string' || !unitId.trim() || unitId.startsWith('REPLACE_');
}

export function resolveAdConfig(overrides = {}) {
  const g = globalThis;
  const injected = overrides.config || g.ASHEN_AD_CONFIG || (g.wx && g.wx.ASHEN_AD_CONFIG) || {};
  const caps = {
    ...DEFAULT_AD_CONFIG.caps,
    ...(injected.caps || {}),
    interstitial: {
      ...DEFAULT_AD_CONFIG.caps.interstitial,
      ...((injected.caps && injected.caps.interstitial) || {})
    }
  };
  const placements = {};
  for (const key of Object.keys(DEFAULT_AD_CONFIG.placements)) {
    placements[key] = { ...DEFAULT_AD_CONFIG.placements[key], ...((injected.placements && injected.placements[key]) || {}) };
  }
  const explicitMock = overrides.mock === true || injected.mock === true ||
    (injected.mock && injected.mock.enabled === true) ||
    _queryHasMock();
  return {
    ...DEFAULT_AD_CONFIG,
    ...injected,
    provider: explicitMock ? 'mock' : (overrides.provider || injected.provider || DEFAULT_AD_CONFIG.provider),
    placements,
    caps,
    rewards: { ...DEFAULT_AD_CONFIG.rewards, ...(injected.rewards || {}) },
    providerOptions: { ...DEFAULT_AD_CONFIG.providerOptions, ...(injected.providerOptions || {}) },
    mock: { ...DEFAULT_AD_CONFIG.mock, ...(injected.mock || {}), enabled: Boolean(explicitMock) },
    host: overrides.host || injected.host || g.AshenAdHost || (g.wx && g.wx.AshenAdHost) || null
  };
}

function _queryHasMock() {
  try {
    const q = globalThis.wx && globalThis.wx.getLaunchOptionsSync
      ? (globalThis.wx.getLaunchOptionsSync().query || {})
      : (globalThis.location && globalThis.location.search
        ? Object.fromEntries(new URLSearchParams(globalThis.location.search))
        : {});
    return q.ads === 'mock';
  } catch { return false; }
}
