/**
 * 灰烬行者 · ASHEN WALKER — 规则引擎 IAA 业务扩展
 * 依据：《灰烬行者_IAA小游戏优化与广告接入策划案》V3.0 §3.2 / §5.2 / §5.3
 *
 * 不修改 ashwalker.html 核心数值与评分公式；仅承载复活、应急配给、启程补给与 AP 上限规则。
 */
import * as engine from './engine.js';

export function effectiveMaxAp(st) {
  if (!st) return engine.AP_NIGHT;
  if (st.phase !== 'day') return engine.AP_NIGHT;
  const ad = st.ads || {};
  return engine.AP_DAY + (ad.energyDay === st.day ? 1 : 0);
}

export function isWatchAllowed(st) {
  return Boolean(st && !engine.V10.isFinalDay(st));
}

export function canRevive(st, iaa) {
  if (!st || !st.over || !st.outcome || st.outcome.kind !== 'dead') return false;
  if (!st.ads || st.ads.revivesUsed >= (iaa ? iaa.config.caps.revivePerRun : 1)) return false;
  // 入口始终开放：未接入真实广告时由广告管理器返回 not_supported，不发奖、不扣次数
  return true;
}

export function canEnergyAd(st, iaa) {
  if (!st || st.over || st.phase !== 'day' || !st.ui || st.ui.stage.type !== 'camp') return false;
  const ad = st.ads || {};
  const caps = iaa ? iaa.config.caps : { energyPerRun: 3 };
  if (ad.energyDay === st.day) return false;
  if ((ad.energyRuns || 0) >= caps.energyPerRun) return false;
  return true;
}

export function energyAdStatus(st, iaa) {
  if (!st || st.phase !== 'day' || !st.ui || st.ui.stage.type !== 'camp') return { available: false, text: '' };
  const ad = st.ads || {};
  const caps = iaa ? iaa.config.caps : { energyPerRun: 3 };
  if (!iaa || !iaa.isAvailable('energy')) {
    return { available: true, unconfigured: true, text: '广告暂未接入 · 点击无效，不发放奖励' };
  }
  if ((ad.energyRuns || 0) >= caps.energyPerRun) {
    return { available: false, text: `本局补给次数已用完（${caps.energyPerRun}/${caps.energyPerRun}）` };
  }
  if (ad.energyDay === st.day) return { available: false, text: '今日已补给' };
  return { available: true, text: `本日 1 次 · 本局 ${ad.energyRuns || 0}/${caps.energyPerRun} · 完整观看后发放` };
}

/** 应急配给发奖：AP +1，仅当日有效上限升至 4，立即写盘 */
export function grantEnergyAd(st) {
  if (!st) return false;
  st.ads = st.ads || { revivesUsed: 0, energyDay: 0, energyRuns: 0 };
  st.ap += 1;
  st.ads.energyDay = st.day;
  st.ads.energyRuns += 1;
  engine.addLog('应急配给已送达：行动点 +1，本日上限临时为 4。', 'good');
  engine.saveGame();
  return true;
}

/** 复活发奖：按死亡来源分流，不返还已消耗资源、不重置夜袭计数 */
export function reviveFromAd(iaa, source) {
  const st = engine.getState();
  if (!canRevive(st, iaa)) return false;
  const r = iaa.config.rewards;
  const from = source || st.pendingDeathSource || 'other';
  st.ads.revivesUsed += 1;
  st.hp = Math.max(1, Math.ceil(st.maxHp * r.reviveHpRatio));
  st.satiety = Math.max(st.satiety, r.reviveSatietyFloor);
  st.hydration = Math.max(st.hydration, r.reviveHydrationFloor);
  st.over = false;
  st.outcome = null;
  st.pendingDeathSource = null;
  engine.addLog('ROVER-7：链路重连成功。别让同一处长夜再收走你一次。', 'good');

  if (from === 'raid') {
    // 夜袭来源：本次夜袭无战利品结束，不重掷；第 7 夜则直接进入信号结局
    if (engine.V10.isFinalDay(st)) {
      engine.finishGame('signal');
      return true;
    }
    engine.showResult({
      kind: 'info', stamp: '晓',
      eyebrow: `断线重连 · 第 ${st.day} 夜`,
      title: '你撑到了天亮',
      text: 'ROVER-7 重新接上了你的生命体征。墙外那东西没有再回来，也没留下任何可以捡的东西。天快亮了，风里带着灰。',
      chips: []
    }, {
      next: 'wake',
      primaryLabel: `天亮了 · 迎接第 ${st.day + 1} 日`,
      loc: 'camp'
    });
  } else {
    st.ui.stage = { type: 'camp' };
    st.ap = Math.max(st.ap, r.reviveApFloor);
  }
  engine.saveGame();
  return true;
}

/** 放弃复活或复活次数用尽：完成原 finishGame 的清档/最佳记录/结算流程 */
export function finalizePendingDeath() {
  const st = engine.getState();
  if (!st || !st.outcome || st.outcome.kind !== 'dead') return false;
  const outcome = st.outcome;
  engine.clearSave();
  engine.recordBest(outcome);
  engine.ENGINE_HOOKS.showEnd(outcome);
  return true;
}

/** 新局开局：消耗上一局结算领取的启程补给（恢复旧存档不消耗） */
export function startNewRun(iaa, originId, opts) {
  const pending = iaa ? iaa.consumePendingSupply() : { food: 0, water: 0 };
  const st = engine.startRun(originId, opts);
  if (pending.food || pending.water) {
    engine.applyEffects({ food: pending.food, water: pending.water });
    const parts = [];
    if (pending.food) parts.push(`口粮 +${pending.food}`);
    if (pending.water) parts.push(`净水 +${pending.water}`);
    engine.addLog(`启程补给已接入：${parts.join('、')}。`, 'good');
  }
  engine.saveGame();
  return st;
}

export const IAA_TEXT = Object.freeze({
  reviveTitle: 'ROVER-7：链路尚未完全中断',
  reviveHint: '观看一段广告，可重新接入一次。本局仅一次：恢复 40% 生命，饱食与水分保底 30；若不在夜袭中倒下，当前时段至少保留 1 点行动点。若夜袭中倒下，则以无战利品撑到天亮。',
  revivePrimary: '▶ 观看广告 · 断线重连',
  reviveSecondary: '放弃重连 · 查看结算',
  energyTitle: '应急配给 · +1 行动点',
  energyHint: '观看广告补给：本日行动点 +1（本日上限临时为 4）。每游戏日 1 次，每局最多 3 次。',
  supplyTitle: '▶ 观看广告 · 领取启程补给（口粮 +1、净水 +1）',
  loading: '正在接入补给链路…',
  earlyClose: '补给未送达：未完整观看。次数未扣除。',
  noFill: '暂时没有可用广告。你可以稍后再试，或直接继续游戏。',
  unconfigured: '广告暂未接入：本次点击无效，不会发放奖励，游戏可正常继续。',
  mockBadge: '演示广告 · 不产生真实收益；上线时使用宿主广告 SDK',
  adDisclosure: '广告由第三方提供；完整观看才会发放奖励，关闭、加载失败或中断不会获得奖励。'
});
