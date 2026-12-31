# 《灰烬行者》IAA 广告接入说明

> 依据：`灰烬行者_IAA小游戏优化与广告接入策划案.md` V3.0（2026-12-30）
> 落地形态：原生微信小游戏 Canvas 工程（非 H5 单文件），广告部分走统一宿主桥，不含内购。

## 1. 架构分层

```text
游戏规则 / 奖励 / 频控         src/game/engine.js + src/game/engine-iaa.js
        ↑
AshenIAA 统一广告管理器        src/ads/AshenIAA.js
        ↑
AshenAdBridge 宿主桥适配       src/ads/AshenAdHost.js
        ↑
宿主注入 AshenAdHost / 微信原生 wx.* 广告 SDK / 显式 mock
```

| 模块 | 职责 |
|---|---|
| `src/ads/config.js` | 6 个广告位元数据、频控与奖励初值、`ASHEN_AD_CONFIG` 合并与占位符检测 |
| `src/ads/AshenAdHost.js` | 三路适配（宿主注入 / 微信原生 `wx.createRewardedVideoAd` 等 / `mock`），按 `unitId` 缓存实例、一次性 `settled` 守卫、超时兜底 |
| `src/ads/AshenIAA.js` | 忙碌锁、频控、发奖前二次幂等校验、跨局档案 `ashen-walker-ads-v1`、Banner 生命周期、匿名埋点 |
| `src/game/engine-iaa.js` | 复活分流、应急配给 AP 上限、启程补给、放弃复活结算 |
| `src/ui/GameCanvasUI.js` | 白昼广告动作、复活面板、结算页补给/重开、Banner 安全留白 |
| `src/game/PlayMode.js` | 广告调用接线、输入冻结、死亡挂起、Banner 场景同步、上次出身记忆 |

## 2. 广告位清单

| 广告位 | 类型 | 触发 | 奖励 / 行为 | 频控 | 优先级 |
|---|---|---|---|---|---|
| `revive` | 激励视频 | 死亡结算前 | 生命 = 40% 上限（≥1）、饱食/水分 ≥30；非夜袭回营地 AP≥1，夜袭无战利品结束当夜（第 7 夜直接信号结局） | 每局 1 次 | P0 |
| `energy` | 激励视频 | 白昼营地第 5 辅助动作 | AP +1，当日有效上限 3→4 | 每游戏日 1 次、每局 3 次 | P0 |
| `supply_next` | 激励视频 | 最终结算页 | 下一局开局口粮 +1、净水 +1（不叠加，不补本局） | 每次结算 1 次 | P1 |
| `replay` | 插屏 | 结算页点「再来一局」后 | 无奖励，随后沿用上次出身直接开新局 | ≥2 局后、每 2 局最多 1 次、间隔 ≥120 秒 | P0 |
| `lobby` | Banner | 开始界面底部安全区 | 无奖励，离屏立即隐藏 | 不遮挡按钮 | P0 |
| `result` | Banner | 最终结算页底部安全区 | 无奖励 | 不在局中/夜袭/复活提示展示 | P1 |

## 3. 宿主接入配置

宿主在加载 `game.js` 之前注入（否则自动使用微信原生适配，且仅对真实广告位 ID 生效）：

```javascript
globalThis.ASHEN_AD_CONFIG = {
  provider: 'host',
  placements: {
    revive:      { format: 'rewarded',     unitId: '<真实广告位 ID>' },
    energy:      { format: 'rewarded',     unitId: '<真实广告位 ID>' },
    supply_next: { format: 'rewarded',     unitId: '<真实广告位 ID>' },
    replay:      { format: 'interstitial', unitId: '<真实广告位 ID>' },
    lobby:       { format: 'banner',       unitId: '<真实广告位 ID>' },
    result:      { format: 'banner',       unitId: '<真实广告位 ID>' }
  }
};
globalThis.AshenAdHost = {
  async init(config) {},
  async showRewarded({ placement, unitId }) { /* 关闭后 resolve { completed: true|false, reason? } */ },
  async showInterstitial({ placement, unitId }) { /* resolve { shown: true|false, reason? } */ },
  async showBanner({ placement, unitId }) { /* resolve { shown: true|false, bannerHeight? } */ },
  async hideBanner({ placement }) {},
  async setConsent(state) {}
};
```

🔴 **发布前必须替换所有 `REPLACE_*` 占位符**。默认 `provider: 'host'` 且无宿主/无真实 ID 时，广告桥 `bridge.isAvailable()` 仍为 `false`，不会创建任何真实广告实例、不伪接入；游戏从第 1 日到第 7 日完整可玩。`?ads=mock` 或显式 `mock.enabled` 仅供本地演示，界面展示「演示广告 · 不产生真实收益」标识，生产环境禁用。

### 3.1 入口开放策略（未接入点击无效）

- 三个激励入口（白昼营地 `adEnergy`、死亡复活 `adRevive`、结算页 `adSupply`）**始终开放可点击**，不因缺少真实广告位而置灰；对应文案明确标注「广告暂未接入 · 点击无效，不发放奖励」。
- 点击后仍走 `AshenIAA.requestReward()` 正常状态机，`not_supported` 分支提示「广告暂未接入：本次点击无效，不会发放奖励，游戏可正常继续。」；不发奖、不扣次数、不写档案、不弹假广告。
- 复活面板每局提供一次入口与「放弃重连 · 查看结算」出口；结算页补给可跳过直接「再来一局」；Banner / 插屏仍严格受 `isAvailable()` 控制，无真实广告位时不占位、不展示空容器。

## 4. 引擎补丁与重同步

`src/game/engine.js` 相对 `ashwalker.html` 的 IAA 增量共 5 处，全部以 `IAA PATCH BEGIN/END` 标记，并固化在 `tools/sync-engine.mjs` 的 `applyIaaPatches()` 中（任一处未命中即抛错，防止重同步静默丢失）；另有 V2.1 地点深入 12 处 `SITE PATCH`，由 `applySitePatches()` 在 IAA 补丁之后重放：

1. `ENGINE_HOOKS` 增 `shouldDeferEnd` / `showRevive`
2. `createState` 增 `ads: { revivesUsed, energyDay, energyRuns }`
3. `loadGame` 兼容旧存档 `ads` 缺字段，并按当日是否补给还原 AP 上限 4
4. `doWatch` 第 7 夜禁用守夜（P0：长夜兽潮不可绕过）
5. `finishGame` 死亡分支先挂起结局，放弃复活时由 `finalizePendingDeath()` 完成清档与最佳记录

评分公式、14 地点 / 30 事件 / 3 出身 / 7 夜袭数值未改，复活与启程补给不直接增加生存分。

> **V2.1 地点深入联动**：应急配给的 +1 AP 可用于从地图出发（含首点）或继续深入一处未探明点，实际收益较原「一次外出 1 AP」更高；当前仍保留每日 1 次 / 每局 3 次上限，待真机试玩观察每日 AP 分配后再评估是否调参（不改原有 30 段剧情点数值）。
>
> **V2.2 / V2.3 联动（2026-12-31）**：`tools/sync-engine.mjs` 在 IAA / SITE 补丁之后新增 `applyV22Patches()`，固化 `initExpeditionEngine`（随机遭遇、武器合成、行囊）与 `initMerchantEngine`（黑市交易）注入点与引擎补丁，重同步不丢；新增的出发准备 / 工作台合成 / 二级战斗 / 黑市交易 4 个界面**不新增广告位、不出现广告入口**（黑市仅瓶盖交易）。随机遭遇导致的死亡仍走原 `finishGame` 挂起链路，`revive` 复活可正常接续；`energy` 应急配给的 +1 AP 可继续用于出发或深入。战斗、合成、黑市均不读取 `AshenIAA` 状态，广告未接入不影响这些玩法闭环。
>
> **V2.5 / V2.6 联动（2026-12-31）**：`tools/sync-engine.mjs` 在 V2.2/V2.3 之后新增 `applyV25Patches()`（9 处：`createState` 四维 / `maxHp = 出身 HP + 体质` / `oldCloth` 容器、`loadGame` 存档迁移、`applyEffects` 容器与上限、`advanceMorning` 每晨 +1 属性点、`pack.armorId` 与 `combat` 归一化），重同步不丢；新增的属性弹窗（`modal='attr'`）、出发护甲段、工作台护甲缝制段与战斗意图卡**不新增广告位、不出现广告入口**，广告奖励（应急配给 +1 AP / 复活 / 结算补给）不发放属性点、护甲或旧布。夜袭与随机遭遇死亡沿用原链路：战斗中生命归零先清空 `state.combat` 再走 `finishGame` 挂起，`revive` 只回 40% 生命与饱食 / 水分保底，不改四维、护甲、旧布与已用属性点——遭遇死亡复活回到白昼营地（至少保留 1 AP），夜袭死亡以无战利品撑到天亮（第 7 夜直接进入信号结局）；`normalizeSavedCombat` 不读取 `AshenIAA` 状态，广告未接入时 V2.5/V2.6 全部玩法（属性分配、护甲缝制、18 级遭遇、意图回合制）仍可完整通关。
>
> **V2.7–V2.10 联动（2026-12-31）**：`tools/sync-engine.mjs` 在 `applyV25Patches()` 之后新增 `applyV210Patches()`（`createState` 写深度 / 协议 / `higherAck` / `originRecords` / `windowState`、`startNewRun(origin, {depth, protocols})` 透传整备屏结果、`loadGame` 迁移、`startRun` 起手按深度定日与出身物资/协议叠加、最终日 `signal` 结算写档案）；`engine-iaa.js` 的 `isWatchAllowed` 与 `reviveFromAd` 均改判 `V10.isFinalDay(st)`——最终夜（第 7 / 14 / 21 / 30 日）不可守夜、不可用复活跳过，其余夜与遭遇死亡仍按 V2.5 链路挂起 / 复活。新增的整备屏、档案室（`modal='archive'`）、隐藏图页签与 `screen:prep` 均**不新增广告位、不出现广告入口**；广告奖励（应急配给 +1 AP / 复活 / 结算补给）不发放档案值、深度解锁、协议或隐藏图进度。`V10` 状态不读取 `AshenIAA`，广告未接入时 V2.10 全部玩法（深度、7 出身、协议、软限制、隐藏图）仍可完整通关并写入档案。

## 5. 合规底线与未决项

- 不看任何广告也能完整通关；三个激励入口明示「观看广告」与完整观看后奖励，均有放弃出口。
- 仅 `completed === true` 且发奖前二次校验通过才发奖；失败/提前关闭不发奖、不扣次数；广告期间冻结输入。
- 埋点事件（§6.4）只含匿名游戏状态：`ads_ready` / `ad_request` / `ad_shown` / `ad_reward_completed` / `ad_closed_early` / `ad_no_fill` / `ad_error` / `reward_granted` / `reward_grant_failed` / `interstitial_shown` / `banner_shown` / `banner_hidden` / `iaa_disabled`。
- 隐私政策须披露第三方广告 SDK 名称、用途、数据类型与个性化广告关闭入口；儿童/未成年人按渠道规则默认关闭个性化广告。

🔴 待产品/发行确认：真实广告位 ID 与结算主体、宿主 SDK、个性化广告同意流程、首发是否包含 `supply_next` 与 `result` Banner。
🟡 后续可补：策划案 §2.1 开始界面「▶ 开始流放 · 七日」与「推荐：第一次被流放」文案、§2.3 旧城档案、§2.2 快速结算开关（涉及 Ardot 设计稿同步与元素对照表更新）。
