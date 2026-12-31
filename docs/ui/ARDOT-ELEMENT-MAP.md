# 代码元素 ↔ Ardot 元素对照表（Phase 1.5 门禁）

> 状态：**已确认**（人工确认通过，允许执行 Phase 2 反代码 / Phase 3 渲染接入）
> 确认人：用户（PM）　日期：2026-12-29　Ardot 版本：2026-12-29 14:50（深读快照 `screens.jsonl`）
> 唯一设计文件：`763212787921132`（《灰烬行者》）
> 反代码范围：`screen:loading`（已代码直绘，视觉镜像比对）/ `screen:start`、`screen:origin`、`screen:camp`（待接入）
> 过滤名单（不进 spec）：`guide:*`、`group:safeArea`、`C_*` 母版

## 1. 对照表

| # | 界面 | 代码元素(name/path) | 代码位置 | 代码用法 | Ardot节点(id/name/type) | Ardot几何(x/y/w/h, H/V) | 坐标域/安全区 | 素材/文案/变体 | 结论 | 人工确认 |
|---|------|---------------------|----------|----------|--------------------------|--------------------------|---------------|----------------|------|----------|
| 1 | loading | `bg` 渐变底 | `Game.js:renderLoadingScreen` | 全屏灰烬渐变 | `4:2 bg:loadingSky FRAME` | 0/0/1290/2796, STRETCH/STRETCH | background / full | #101417→#0b0d0e | 一致（背景豁免） | 已确认 |
| 2 | loading | 地平线剪影 | `Game.js:renderLoadingScreen` | 中继塔 + 火堆 | `4:3 img:horizon FRAME` + `4:4..4:12` | 0/1120/1290/900 | content | SVG 矢量 | 待确认（设计稿多滤水塔蒸汽） | 已确认 |
| 3 | loading | `txt:title` | `Game.js:renderLoadingScreen` | 标题 | `4:13 txt:title TEXT` | 0/520/1290/151, CENTER/MIN | content | 灰烬行者 | 一致 | 已确认 |
| 4 | loading | `txt:subtitle` | `Game.js:renderLoadingScreen` | 副标题 | `4:14 txt:subtitle TEXT` | 0/660/1290/49, CENTER/MIN | content | ASHEN WALKER · 核战后二百年 · 被流放者 | 一致 | 已确认 |
| 5 | loading | `txt:slogan1/2` | `Game.js:renderLoadingScreen` | 标语 | `4:15`, `4:16` TEXT | 0/900、0/970, 1290/61, CENTER/MIN | content | 他们划掉了你的名字。/ 你还得再撑七天。 | 一致 | 已确认 |
| 6 | loading | `progressCard` | `Game.js:renderLoadingScreen` | `cardY=h*0.66`, `cardH=84` 逻辑 | `4:17 frame:progressCard FRAME` | 165/1845/960/252, CENTER/MIN | content | 琥珀描边 | 一致（1845/3=615=h*0.66） | 已确认 |
| 7 | loading | `progressLabel/Bar/Pct` | `Game.js:renderLoadingScreen` | 运行时进度注入 | `4:18`..`4:21` | 卡内子层 | local | ROVER-7 · 正在校准频段 / 0% | 一致（运行态注入） | 已确认 |
| 8 | loading | `txt:icpFiling` | `IcpFiling.js:ICP_FILING_NO` | 备案号常量 | `4:22 txt:icpFiling TEXT` | 0/2115/1290/43, CENTER/MIN | content | 【待填：服务备案号】 | 一致 | 已确认 |
| 9 | loading | `txt:icpEntity` | `IcpFiling.js:ICP_ENTITY` | 主办单位常量 | `4:23 txt:icpEntity TEXT` | 0/2154/1290/43, CENTER/MIN | content | 摩若游戏（广州）有限公司 | 一致 | 已确认 |
| 10 | loading | `img:cadpa8` | `ComplianceSystem.js:AGE_ICON_PATH` + `ageIconLayout` | 官方 8+ 原件 | `4:24 img:cadpa8 FRAME` | 72/72/150/186, MIN/MIN | content / full | hash `257e79bc...`；150≥129 下限 | 一致（R-IMG 已走完） | 已确认 |
| 11 | loading | `healthAdvice` + 4 行 | `ComplianceSystem.js:HEALTH_ADVICE_LINES` / `drawHealthAdvice` | 全文常驻 | `4:25` + `4:26..4:29` | 48/2397/1194/364, STRETCH/MAX | content / full | 健康游戏忠告全文 | 一致 | 已确认 |
| 12 | loading | 适配/过滤 | `src/ui/Adapt.js` | `guide:*`、`group:safeArea` 不进 spec | `4:30 group:safeArea` + 3 guide | 0/0/1290/2796 | 标注层 | 安全区 59pt | 一致 | 已确认 |
| 13 | start | 场景与文案 | `SpecRenderer.collect('start')` | spec 驱动全量绘制 | `4:35` + `4:36..4:57` | 见 `ui-spec.json` | content / full | 灰烬行者 / 世界观引言（原 4:58 8+ 已移除，见 D6） | 已接入 | 已确认 |
| 14 | start | `bind:startBtn` | `SpecRenderer` + `RuntimeState.applyHitToState` | 开始求生按钮，点击进 origin | `4:56 INSTANCE` ← `4:54 C_PrimaryButton` | 265/2120/760/150 | content | 开始求生 | 已接入（运行态标签+命中） | 已确认 |
| 15 | start | `overlay:briefing` | `SpecRenderer.collect(..., {overlay})` | 生存简报弹窗，scrim 消耗点击 | `4:59`（`scrim:modal` + `panel:briefing`） | 1450/0/1290/2796, `fills:[]` | overlay | 三条生存简报 | 已接入 | 已确认 |
| 16 | origin | 出身卡 3 张 | `SpecRenderer` + `RuntimeState` | 拾荒客/逃兵/赤脚医生，选中态金色粗描边 + 底色提亮 | `4:84`, `4:85`, `4:86 INSTANCE` ← `4:78 C_OriginCard` | 90/720、1220、1720, 1110/460 | content | componentProperties 5 项绑定（FLATTEN 展开） | 已接入（强选中态） | 已确认 |
| 16b | origin | `bind:originConfirmBtn` | `SpecRenderer` + `RuntimeState.applyHitToState` | 确认选择按钮：未选提示，选中后进入 camp | `6:1 INSTANCE` + `6:1;4:55` ← `4:54 C_PrimaryButton` | 265/2380/760/150, CENTER/MIN | content | 「确认选择」/「请先选择一段过去」/「确认选择 · 进入灰峡」 | 已接入（D5 闭环） | 已确认 |
| 17 | camp | `frame:statusBar` + 绑定 | `RuntimeState.overridesFor` | 昼夜/AP/生命/资源运行态注入 | `4:94` + `4:95..4:98` | 0/177/1290/220, STRETCH/MIN | content | 第 01 日 · 白昼 / 行动点 3/3 | 已接入（运行态） | 已确认 |
| 18 | camp | `frame:campScene` | `SpecRenderer` + `RuntimeState` | 营地火堆/围墙/设施 | `4:99` + `4:100..4:113` | 0/425/1290/1020, STRETCH/MIN | content | 围墙 0/4 段 · 设施未建 | 已接入（运行态） | 已确认 |
| 19 | camp | `frame:logPanel` | `RuntimeState.overridesFor` | ROVER-7 行动日志（运行时追加） | `4:114` + `4:115..4:119` | 40/1470/1210/840, STRETCH/MIN | content | 开局 3 条 + 出闸记录 | 已接入（运行态） | 已确认 |
| 20 | camp | `frame:navBar` + 5 按钮 | `SpecRenderer` + `RuntimeState` + `Gameplay` | 地图=出闸探索 / 营地=修墙建造 / 背包=进食补给 / 日志=推进昼夜（白昼3AP→黑夜2AP→过夜结算）/ 设置=协议弹窗；`interactiveNames` 白名单排除 `txt:navLabel` 抢占 | `4:120`(STRETCH/MAX) + `4:123..4:127` ← `4:121 C_NavButton` | 0/2380/1290/416 | content / full(MAX) | Label#4:6 属性绑定 | 已接入（玩法闭环） | 已确认 |
| 21 | camp | `overlay:settings` | `SpecRenderer.collect(..., {overlay})` | 设置/协议入口，scrim 消耗点击 | `4:128`（`scrim:modal` + `panel:settings`） | 1450/0/1290/2796, `fills:[]` | overlay | 用户协议 · 隐私政策 · 适龄提示 8+ | 已接入 | 已确认 |

## 2. 差异处理记录

| # | 差异 | 处理结论（改稿/改代码/无需处理） | 执行人 | 日期 |
|---|------|----------------------------------|--------|------|
| D1 | 初版顶层节点约束普遍为 MIN/MIN，非基准屏宽下居中/贴边退化 | **改稿已闭环**：补齐背景 STRETCH/STRETCH、居中文本 CENTER/MIN、底部面板与导航 STRETCH/MAX | AI | 2026-12-29 |
| D2 | Loading 设计稿地平线含滤水塔蒸汽，代码直绘仅中继塔 + 火堆 | **改代码**：Phase 3 接入时代码补蒸汽矢量，不改设计稿 | AI | 2026-12-29 |
| D3 | ICP 服务备案号未下证 | **无需处理（占位）**：下证后同步 `IcpFiling.js` + `4:22` + 本表，禁止复用旧项目备案号 | PM | 2026-12-29 |
| D4 | 营地底部导航初版 y=2203 导致底部 177px 空带 | **改稿已闭环**：navBar 改为 y=2380、h=416 贴内容画布底 2796；logPanel 增高至 840 | AI | 2026-12-29 |
| D5 | `screen:origin` 底部暂无确认按钮，且出身卡选中态视觉过弱 | **改稿 + 改代码已闭环**：Ardot 在 `4:74` 补 `6:1 bind:originConfirmBtn`（复用 `C_PrimaryButton` 4:54，x=265/y=2380/760×150，CENTER/MIN，标题 `6:1;4:55`「确认选择」）；代码强化选中态（金色粗描边 + 底色提亮 + 未选中压暗），未选时点确认给提示，选中后确认进入 `camp` | AI | 2026-12-29 |
| D6 | `screen:start` 原 `4:58 img:cadpa8` 在 Ardot 侧已不存在 | **无需处理**：符合 B-1「适龄提示只在 Loading 页体现」，Loading 页 `4:24 img:cadpa8` 常驻；spec 节点数由 129 变为 130（+2 确认按钮子树，-1 start 8+） | AI | 2026-12-29 |
| D7 | 出身卡被动/属性文案与 `src/game/engine.js` `ORIGINS` 存在个别措辞与「95 / 100」格式差异 | **改稿已闭环**：`4:84/4:85/4:86` 实例 `Passive#4:5` 与 `4:86` `Stats#4:4` 已改为引擎口径，重导 spec 130 节点同步 | AI | 2026-12-29 |
| D8 | 完整玩法 Canvas 界面（HUD/舞台/地图/日志/帮助/结局）此前在 Ardot 无对应画板 | **改稿已闭环**：新增第 5 个 Page「完整玩法界面」（`7:1`），含 `screen:play` + 4 个平级 `overlay:*` + `group:safeArea`；代码侧 `PlayMode`/`GameCanvasUI` 保持动态渲染，Ardot 作为视觉与文案基准 | AI | 2026-12-29 |
| D9 | 微信胶囊遮挡主界面右上角时钟/天气/防御信息；IAA 广告文案未同步至 Ardot | **改稿 + 改代码已闭环**：代码新增 `src/system/CapsuleSafe.js`，以 `wx.getMenuButtonBoundingClientRect()` 计算胶囊避让矩形（8pt 留白），**仅对重叠元素做局部调整**（优先水平左移/收缩右边界，不整体下移或缩放；渲染与点击命中同源）；Ardot 5 页 `group:safeArea` 新增 `guide:capsuleAvoid`（x=960/y=177/330×108）标注，玩法屏 HUD/舞台/弹窗保持原位，仅 `7:7` 时钟/天气宽度收缩至 288、4 个 `bind:closeModal` 左移至 x=831、4 个弹窗标题宽度让位至 774；舞台新增 `bind:actAdEnergy` 与广告分区，结算弹窗新增 `bind:adSupply`、披露文案与 `bind:restartOrigin`；广告入口常驻可点，未接入仅提示无效不发奖 | AI | 2026-12-30 |
| D10 | 《地点深入探索玩法策划案》V2.1 要求每地点 6–10 个探索点、首点含在路程中/后续 −1 AP，现稿仅「选地点→随机抽 1 段事件」 | **改稿 + 改代码已闭环**：新增 `src/game/site-data.js`（78 资源点独立文案）与 `src/game/site-engine.js`（108 点位规则/双选项生成器），`tools/sync-engine.mjs` 固化 12 处 SITE PATCH 保证重同步不丢；引擎新增 `site` 阶段与 `chooseSitePoint/continueSite/leaveSite`，30 段原事件选项/概率/分支原样保留；Canvas UI 地图改 108 进度、新增站点探索点列表与结算继续/耗尽状态；Ardot 第 5 页新增平级 `overlay:site`（`23:1`，C3 商场 8 点位）+ 更新 `overlay:map` 标题/点数/说明与 `overlay:help`；字体按规范从同源 OTF 补 45 字 | AI | 2026-12-30 |
| D11 | 《随机遭遇战斗与武器合成策划案》V2.2 + 《黑市商人交易玩法策划案》V2.3 要求二级战斗弹窗、工作台武器合成、出发武器/道具行囊、B4 帮派营地黑市商人（第 109 点位）与绷带道具，现稿与代码均无对应承载 | **改稿 + 改代码已闭环**：新增 `src/game/combat-data.js`（9 武器 / 统一配方 / 5 图纸 / 14 地点材料池 / 5 敌人与危险度权重 / 黑市商品与武器买卖表）与 `src/game/expedition-engine.js`（图纸跨局键 `ashen-walker-blueprints-v1`、行囊 3 格与归库、遭遇/战斗/撤退回合、战利品与图纸掉落）与 `src/game/merchant-engine.js`（每日库存随 `s.day` 刷新、瓶盖买卖、卖当前装备二次确认与自动换装、图纸永久保留）；`site-engine.js` 为 B4 追加 `b4-blackmarket`（可重复进入、不掷遭遇、按 V2.1 规则扣 AP），总点位 108→**109**；`tools/sync-engine.mjs` 固化 V2.2/V2.3 PATCH；Canvas UI 增出发准备 / 工作台合成 / 二级战斗 / 黑市交易 4 个界面、HUD 11 项物资行与 7 项快捷栏、地图 109 进度与「黑市仍开放」；Ardot 第 5 页新增平级 `overlay:depart`(x=8700) / `overlay:craft`(x=10150) / `overlay:combat`(x=11600) / `overlay:merchant`(x=13050)，并更新 `overlay:map`（109 进度、B4 10 点位含黑市、出发说明）、`overlay:help`（新增遭遇/合成/出发/黑市 4 条）、`screen:play` HUD 物资行与底栏绷带入口；字体从同源 OTF 补 7 字 | AI | 2026-12-31 |
| D12 | 《战斗数值精简与怪物等级体系策划案》V2.5 + 《战斗成长数值与对抗曲线策划案》V2.6 要求四维属性与每晨属性点、四件护甲与旧布、固定伤害武器、18 个等级专属敌人与等级闪避、闪避/格挡/反击/暴击与首领意图公示；现稿与代码仍为 V2.2 的区间伤害、5 敌人与「每次行动必遭反击」回合制 | **改稿 + 改代码已闭环**：`combat-data.js` 改 V2.6 数值表（9 武器固定伤害 fists 3 / rustyPipe 4 / ironClub 5 / crudePistol 7 / shotgun 10 / autoRifle 12[6,6] / sniper 16 / machineGun 12[4,4,4] / chainsaw 10 且每击饱食 −1；四维初始拾荒客 5/5/6/5、逃兵 6/7/4/4、赤脚医生 5/4/5/7，第 2–7 日每晨 +1 共 6 点；四件护甲 cloth +2 / scrap +4 先手 −2 / alloy +8 先手 −3（`ruin-druglab` 首次完成）/ flakVest +6 先手 −1 远程再 −2（`mil-armory` 首次完成）；`OLD_CLOTH_LOCS` 生活区 6 处「深入翻找」成功额外 +1 旧布、上限 99、不进黑市；18 个敌人 rat1..chimera5 与 `LEVEL_DODGE` 8/12/16/20/25%、`ENEMY_POOLS` 权重、奇美拉与变异奇美拉各 2 / 4 个 `skills`）；新增 `src/game/combat-engine.js`（785 行：`playerStats/allocAttr/attrView/armorLine/craftArmor/grantArmorAtPoint/armorChoices/enemyDodge/playerHitChance/attackBaseDamage/critDamage/basicAttackIntent/rollBossSkill/incomingDamagePerHit/previewIncoming/rollEnemy/startCombat/combatAttack/combatHeal/combatRetreat/combatView/normalizeSavedCombat`），普通敌人仅 `gun`/`ranged` 不可格挡（近战/劈砍/撕咬均可格挡反击，修正后 D3 变种人胜率 95.2% 对齐文档 95.5%）；`expedition-engine.js` 透传并接 `armorId`、旧布掉落；`merchant-engine.js` 武器行改复用 `weaponLine`（清除区间残留）；`tools/sync-engine.mjs` 新增 `applyV25Patches`（9 处：`oldCloth` 容器/上限、`createState` 四维与 `maxHp = 出身 HP + 体质`、`loadGame` 迁移、`pack.armorId` 归一化、`combat` 归一化、`advanceMorning` 每晨 +1 属性点）；Canvas UI 增属性弹窗（`modal='attr'`）、出发准备属性/战斗面板摘要与护甲段、工作台护甲缝制段、二级战斗意图公示与玩家战斗面板、HUD 物资行 11→13 项（旧布 / 护甲）与副标题护甲；`tools/sim-v26.mjs` 校验同级池 D1–D7 100/100/98.3/99.9/94.2/98.0/80.7、首领 71.5/90.1/48.4（与 V2.6 文档偏差 ≤0.8%）；Ardot 第 5 页新增平级 `overlay:attr`（`34:49`，x=14440）并更新 `screen:play` HUD 13 项物资、`overlay:depart`（y=463/h=1870）、`overlay:craft`（y=573/h=1650）、`overlay:combat`（y=428/h=1940，意图卡 + 玩家面板）、`overlay:help`（面板 y=36/h=2724，改遭遇/合成/出发并新增四维/护甲/战斗规则 3 条）、`overlay:merchant` 武器行与规则文案；字体从同源 OTF 补充 8 字（蚀 镰 肢 疤 刁 吐 腹 腺），cmap 2193→2201 | AI | 2026-12-31 |

## 3. 反代码执行结果

> 人工确认后已执行 Phase 2（`FLATTEN=1` 导出）与 Phase 3（spec 驱动渲染接入）。

| 改动文件 | 改动内容 | 对应行号 | 验证结果 |
|----------|----------|----------|----------|
| `tools/ardot-sync/export-ui-spec.mjs` | 合并全画布几何快照与约束快照，过滤 `guide:*` / `group:safeArea` / `C_*` 子树，导出 130 节点 | 全文 | 156→130（过滤 26），`FLATTEN=1` 通过 |
| `tools/ardot-sync/snapshot/full-canvas.jsonl` / `constraints-canvas.jsonl` | 唯一设计文件 `763212787921132` 全画布深读快照（13 根 / 156 节点） | — | 两份快照 id 集合一致 |
| `src/ui/spec/ui-spec.json` / `ui-spec.js` | 同源 spec 数据，含 4 screens + 2 overlays + bindings + frames；出身卡文案与 `engine.ORIGINS` 对齐 | — | 序列化深比较一致，130 节点 |
| Ardot 第 5 页「完整玩法界面」`7:1` | 同步 `screen:play`（HUD / 阶段舞台 6 动作 / 快捷栏 6 入口）+ `overlay:map`（14 地点）/ `log` / `help` / `end` + `group:safeArea`；修正出身卡被动/属性文案 | — | 截图核查 3 张（主屏/地图/结局），修复舞台印章右溢出与标题重复；57/57 测试全绿 |
| `src/ui/SpecRenderer.js` | `collect` / `hitTest` / `draw` 同源；满宽 STRETCH 贴物理屏宽覆盖组件子层；静态图 alpha=opacity×imageOpacity；`interactiveNames` 白名单 + overlay 分层不穿透 | 全文 | 非基准屏宽断言通过；10 个按钮中心命中即自身 |
| `src/ui/RuntimeState.js` | 运行态注入优先级（运行时 > 静态占位）与命中转状态；导出 `INTERACTIVE_BINDINGS` | 全文 | 动态 AP / 资源 / 进度断言通过 |
| `src/game/Gameplay.js` | 起始三界面（loading/start/origin）的轻量状态机，确认出身后移交完整玩法引擎 | 全文 | 起始链路测试通过 |
| `src/ui/TextLayout.js` | 文字自动换行与排版引擎：中英混排逐字/按词断行、显式 `\n`、行首标点收敛、最大行数省略号 | 全文 | `tests/test-text-layout.mjs` 4 项全绿 |
| `tools/sync-engine.mjs` → `src/game/engine.js` | 从对标实现 `ashwalker.html` 同步完整数据与规则引擎（14 地点 / 30 事件 / 3 出身 / 4 天气 / 7 夜袭 / 存档 / 结局），DOM 依赖改 hooks 注入 | 全文 | `tests/test-engine-parity.mjs` 5 项全绿 |
| `src/ui/GameCanvasUI.js` | Canvas 完整玩法 UI：HUD、阶段舞台、事件选项、夜袭、地图、日志、帮助、结局与快捷补给；全文字自动换行 + 内容区/弹窗滚动 | 全文 | 全阶段渲染无异常，按钮无溢出 |
| `src/game/PlayMode.js` | 引擎与 `Game` 主循环衔接：存档续玩、命中分派、拖动/滚轮滚动、toast 与结局弹窗 | 全文 | `tests/test-gameplay.mjs` 全绿 |
| `src/system/TouchInput.js` | `wx.onTouchStart/Move/End` + `wx.onMouseDown/wx.onWheel` 双通道，拖拽不误触，60ms 同坐标去重 | 全文 | PC 端点击与拖动兜底通过 |
| `src/ui/ExtraVectors.js` | 差异 D2：Loading 滤水塔蒸汽矢量代码补 | 全文 | `img:horizon` 锚定，不改设计稿 |
| `src/game/Game.js` | 主循环改 spec 驱动 + 完整玩法分支；合规降级占位与 {overlay} 接入；`handleTap` 传命中白名单 | 全文 | 57/57 测试通过 |
| `preview/index.html` | 浏览器预览接入起始三界面、完整玩法按钮、拖动/滚轮滚动与命中调试 | 全文 | 可直接本地打开对照 |
| `docs/ui/Phase4-阻塞验收走查表.md` | 代码侧自检 57/57；真机矩阵与微信 PC 对照列待执行 | 全文 | 阻塞项未冒充通过 |
| `tests/test-phase2-spec.mjs` / `test-phase3-renderer.mjs` / `test-gameplay.mjs` / `test-text-layout.mjs` / `test-engine-parity.mjs` | Phase 2/3、文字换行、引擎对标与玩法守护测试 | 全文 | 全量 57/57 全绿 |
| `src/system/CapsuleSafe.js` + `src/ui/SpecRenderer.js` + `src/ui/GameCanvasUI.js` + `src/game/PlayMode.js` | 胶囊局部避让：仅调整重叠元素，界面起点与缩放不变，渲染/命中同源 | 全文 | `tests/test-capsule-safe.mjs` 6 项全绿 |
| `src/game/engine-iaa.js` + `src/game/PlayMode.js` + `src/ui/GameCanvasUI.js` | 三处激励入口常驻可点，未接入提示无效、不发奖不扣次数；复活/结算流程与 Ardot 文案同步 | 全文 | `tests/test-iaa.mjs` 13 项全绿 |
| `src/game/site-data.js` + `src/game/site-engine.js` + `src/game/engine.js` + `tools/sync-engine.mjs` | V2.1 地点深入：108 点位（30 剧情 + 78 资源）、双选项生成器、site 阶段/AP 规则/旧存档兼容；12 处 SITE PATCH 固化 | 全文 | `tests/test-site-explore.mjs` 9 项 + 全量 86/86 全绿 |
| `src/ui/GameCanvasUI.js` + `src/game/PlayMode.js` + Ardot 第 5 页 `overlay:site` | 地图 108 进度与点数、站点探索点列表（首站免费/后续 −1 AP/返回营地）、结算继续/耗尽/全清按钮、帮助文案同步 | 全文 | 86/86 测试通过；10 点位滚动可达与命中同源；`CaptureLayout` 结构重叠清零 + 截图核对 |
| Ardot 第 5 页 `overlay:depart`(29:16) / `overlay:craft`(29:68) / `overlay:combat`(29:129) / `overlay:merchant`(29:163) + `overlay:map` 7:110 + `overlay:help` 7:112 + `screen:play` 7:4/7:86 | 新增 4 个平级弹窗画板（出发准备 / 工作台合成 / 二级战斗 / 黑市交易与二次确认浮层）；地图改 109 进度与 B4 10 点位（含黑市）说明；帮助改 109 并对新增遭遇/合成/出发/黑市 4 条；HUD 物资行 7→11 项、底栏快捷 6→7 项（新增绷带）；`CaptureLayout` 仅余 scrim 与 panel 的预期叠放与空区提示，4 张截图核对无溢出、无文字截断 | — | `CaptureLayout` 结构重叠清零 + 4 张截图核对；`tests/test-combat-craft.mjs` 10 项、`tests/test-merchant.mjs` 7 项与全量 **103/103** 全绿 |
| `src/game/combat-data.js` + `src/game/combat-engine.js`（新增）+ `tools/sync-engine.mjs` + `src/game/engine.js` | V2.5/V2.6：9 武器固定伤害、四维属性与上限、四件护甲与定点来源、旧布、18 个等级专属敌人 + `LEVEL_DODGE` + `ENEMY_POOLS` + 首领 `skills`；`combat-engine.js` 785 行实现属性分配、护甲缝制/发放、命中/暴击、闪避→格挡→反击链、三种减伤规则（普通 / 酸液减半 / 无视护甲 + 防弹衣 −2）、意图公示与先手回合制；`basicAttackIntent` 仅 `gun`/`ranged` 不可格挡；`applyV25Patches` 9 处固化进 `tools/sync-engine.mjs`（`createState`/`loadGame` 存档迁移、`advanceMorning` 每晨 +1 点、`oldCloth` 容器与上限、`pack.armorId`、`combat` 归一化） | 全文 | `node tools/sync-engine.mjs` 输出 1809 行、冒烟 `startRun('scav')` 得 `attrs 5/5/6/5 · maxHp 105 · oldCloth 0 · armorId ''` |
| `src/game/expedition-engine.js` + `src/game/merchant-engine.js` + `src/ui/GameCanvasUI.js` + `src/game/PlayMode.js` | 出发准备/行囊接 `armorId`，资源点「深入翻找」成功在生活区额外 +1 旧布；黑市武器行改复用 `weaponLine`（修复 V2.5 固定伤害后残留的 `dmg[0]–dmg[1]` 区间取值），文案「最高平均伤害」→「最高固定伤害」；Canvas UI 新增属性弹窗、出发护甲段与战斗面板摘要、工作台护甲缝制段、战斗意图卡与玩家面板、HUD 13 项物资行；`PlayMode` 新增 `attrMenu/allocAttr/departArmor/craftArmor` 动作 | 全文 | `tests/test-combat-v26.mjs` 13 项 + `tests/test-combat-craft.mjs` 重写 10 项 + `tests/test-merchant.mjs` 增黑市武器行断言；全量 **116/116** 全绿 |
| `tools/sim-v26.mjs`（新增）+ `fonts/title.ttf` | 真实引擎 7 日基准模拟：玩家逐日面板、逐怪基准、同级池曲线、首领胜率、越级矩阵、等级加权 HP/攻击/等效 HP；字体按规范从同源 OTF 独立补 8 字（蚀 镰 肢 疤 刁 吐 腹 腺），不回传公共子集 | 全文 | 模拟与 V2.6 偏差 ≤0.8%（同级池 D1–D7 100/100/98.3/99.9/94.2/98.0/80.7，首领 71.5/90.1/48.4）；`cmap` 2193→2201、`still missing 0`；`test-font-assets/test-font-alias` 6/6 通过 |
| Ardot 第 5 页 `overlay:attr`（`34:49`，x=14440）+ `screen:play` 7:4 + `overlay:depart` 29:16 + `overlay:craft` 29:68 + `overlay:combat` 29:129 + `overlay:help` 7:112 + `overlay:merchant` 29:163 | 新增平级 `overlay:attr`（scrim + `panel:attr` 1218×1358，四张属性卡与 `bind:attrAdd-*`；`CaptureLayout` 归零并修正卡名与按钮重叠）；HUD 物资行 11→13 项（旧布 / 护甲，步距 117→99）与副标题护甲、生命 105/105；出发准备新增属性行 / 战斗面板行 / 护甲选择 5 行（无甲 + 四件护甲；`panel:depart` y=463/h=1870）；工作台标题改「武器 / 护甲合成」，7 条武器行改固定伤害，新增护甲缝制 2 行与不可制作说明（y=573/h=1650）；战斗面板改为意图卡 + 玩家面板 + 命中/伤害按钮（y=428/h=1940）；帮助改遭遇/合成/出发 3 条并新增四维 / 护甲 / 战斗规则 3 条（y=36/h=2724）；黑市 9 条武器行与 2 条规则文案同步固定伤害 | — | `CaptureLayout` 仅余 scrim 与 panel 预期叠放及既有空区提示；两轮共 10 张截图核对后修正 HUD 生命、出发防弹衣行截断、工作台配方注/护甲行换行、战斗敌方名与面板行、属性力量卡断行 |

## 4. 签字栏

- 确认人：用户（PM）　日期：2026-12-29　结论：☑ 已确认，允许反代码　□ 退回修改
