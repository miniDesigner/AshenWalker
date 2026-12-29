# 代码元素 ↔ Ardot 元素对照表（Phase 1.5 门禁）

> 状态：**草案待人工确认**（未确认不得执行 Phase 2 反代码 / Phase 3 渲染接入）
> 确认人：【待签字】　日期：2026-12-29　Ardot 版本：2026-12-29 14:50（深读快照 `screens.jsonl`）
> 唯一设计文件：`763212787921132`（《灰烬行者》）
> 反代码范围：`screen:loading`（已代码直绘，视觉镜像比对）/ `screen:start`、`screen:origin`、`screen:camp`（待接入）
> 过滤名单（不进 spec）：`guide:*`、`group:safeArea`、`C_*` 母版

## 1. 对照表

| # | 界面 | 代码元素(name/path) | 代码位置 | 代码用法 | Ardot节点(id/name/type) | Ardot几何(x/y/w/h, H/V) | 坐标域/安全区 | 素材/文案/变体 | 结论 | 人工确认 |
|---|------|---------------------|----------|----------|--------------------------|--------------------------|---------------|----------------|------|----------|
| 1 | loading | `bg` 渐变底 | `Game.js:renderLoadingScreen` | 全屏灰烬渐变 | `4:2 bg:loadingSky FRAME` | 0/0/1290/2796, STRETCH/STRETCH | background / full | #101417→#0b0d0e | 一致（背景豁免） | 待签字 |
| 2 | loading | 地平线剪影 | `Game.js:renderLoadingScreen` | 中继塔 + 火堆 | `4:3 img:horizon FRAME` + `4:4..4:12` | 0/1120/1290/900 | content | SVG 矢量 | 待确认（设计稿多滤水塔蒸汽） | 待签字 |
| 3 | loading | `txt:title` | `Game.js:renderLoadingScreen` | 标题 | `4:13 txt:title TEXT` | 0/520/1290/151, CENTER/MIN | content | 灰烬行者 | 一致 | 待签字 |
| 4 | loading | `txt:subtitle` | `Game.js:renderLoadingScreen` | 副标题 | `4:14 txt:subtitle TEXT` | 0/660/1290/49, CENTER/MIN | content | ASHEN WALKER · 核战后二百年 · 被流放者 | 一致 | 待签字 |
| 5 | loading | `txt:slogan1/2` | `Game.js:renderLoadingScreen` | 标语 | `4:15`, `4:16` TEXT | 0/900、0/970, 1290/61, CENTER/MIN | content | 他们划掉了你的名字。/ 你还得再撑七天。 | 一致 | 待签字 |
| 6 | loading | `progressCard` | `Game.js:renderLoadingScreen` | `cardY=h*0.66`, `cardH=84` 逻辑 | `4:17 frame:progressCard FRAME` | 165/1845/960/252, CENTER/MIN | content | 琥珀描边 | 一致（1845/3=615=h*0.66） | 待签字 |
| 7 | loading | `progressLabel/Bar/Pct` | `Game.js:renderLoadingScreen` | 运行时进度注入 | `4:18`..`4:21` | 卡内子层 | local | ROVER-7 · 正在校准频段 / 0% | 一致（运行态注入） | 待签字 |
| 8 | loading | `txt:icpFiling` | `IcpFiling.js:ICP_FILING_NO` | 备案号常量 | `4:22 txt:icpFiling TEXT` | 0/2115/1290/43, CENTER/MIN | content | 【待填：服务备案号】 | 一致 | 待签字 |
| 9 | loading | `txt:icpEntity` | `IcpFiling.js:ICP_ENTITY` | 主办单位常量 | `4:23 txt:icpEntity TEXT` | 0/2154/1290/43, CENTER/MIN | content | 摩若游戏（广州）有限公司 | 一致 | 待签字 |
| 10 | loading | `img:cadpa8` | `ComplianceSystem.js:AGE_ICON_PATH` + `ageIconLayout` | 官方 8+ 原件 | `4:24 img:cadpa8 FRAME` | 72/72/150/186, MIN/MIN | content / full | hash `257e79bc...`；150≥129 下限 | 一致（R-IMG 已走完） | 待签字 |
| 11 | loading | `healthAdvice` + 4 行 | `ComplianceSystem.js:HEALTH_ADVICE_LINES` / `drawHealthAdvice` | 全文常驻 | `4:25` + `4:26..4:29` | 48/2397/1194/364, STRETCH/MAX | content / full | 健康游戏忠告全文 | 一致 | 待签字 |
| 12 | loading | 适配/过滤 | `src/ui/Adapt.js` | `guide:*`、`group:safeArea` 不进 spec | `4:30 group:safeArea` + 3 guide | 0/0/1290/2796 | 标注层 | 安全区 59pt | 一致 | 待签字 |
| 13 | start | 场景与文案 | 待 Phase 3 接入 | — | `4:35` + `4:36..4:58` | 见 `screens.jsonl` | content / full | 灰烬行者 / 世界观引言 / 8+ 图标(hash 同上) | 代码缺失 | 待签字 |
| 14 | start | `bind:startBtn` | 待 Phase 3 接入 | 开始求生按钮 | `4:56 INSTANCE` ← `4:54 C_PrimaryButton` | 265/2120/760/150 | content | 开始求生 | 代码缺失 | 待签字 |
| 15 | start | `overlay:briefing` | 待 Phase 3 接入 | 生存简报弹窗 | `4:59`（`scrim:modal` + `panel:briefing`） | 1450/0/1290/2796, `fills:[]` | overlay | 三条生存简报 | 代码缺失 | 待签字 |
| 16 | origin | 出身卡 3 张 | 待 Phase 3 接入 | 拾荒客/逃兵/赤脚医生 | `4:84`, `4:85`, `4:86 INSTANCE` ← `4:78 C_OriginCard` | 90/720、1220、1720, 1110/460 | content | componentProperties 5 项绑定 | 代码缺失 | 待签字 |
| 17 | camp | `frame:statusBar` + 绑定 | 待 Phase 3 接入 | 昼夜/AP/生命/资源运行态注入 | `4:94` + `4:95..4:98` | 0/177/1290/220, STRETCH/MIN | content | 第 01 日 · 白昼 / 行动点 3/3 | 代码缺失 | 待签字 |
| 18 | camp | `frame:campScene` | 待 Phase 3 接入 | 营地火堆/围墙/设施 | `4:99` + `4:100..4:113` | 0/425/1290/1020, STRETCH/MIN | content | 围墙 0/4 段 · 设施未建 | 代码缺失 | 待签字 |
| 19 | camp | `frame:logPanel` | 待 Phase 3 接入 | ROVER-7 行动日志（运行时追加） | `4:114` + `4:115..4:119` | 40/1470/1210/840, STRETCH/MIN | content | 开局 3 条 + 出闸记录 | 代码缺失 | 待签字 |
| 20 | camp | `frame:navBar` + 5 按钮 | 待 Phase 3 接入 | 地图/营地/背包/日志/设置 | `4:120`(STRETCH/MAX) + `4:123..4:127` ← `4:121 C_NavButton` | 0/2380/1290/416 | content / full(MAX) | Label#4:6 属性绑定 | 代码缺失 | 待签字 |
| 21 | camp | `overlay:settings` | 待 Phase 3 接入 | 设置/协议入口 | `4:128`（`scrim:modal` + `panel:settings`） | 1450/0/1290/2796, `fills:[]` | overlay | 用户协议 · 隐私政策 · 适龄提示 8+ | 代码缺失 | 待签字 |

## 2. 差异处理记录

| # | 差异 | 处理结论（改稿/改代码/无需处理） | 执行人 | 日期 |
|---|------|----------------------------------|--------|------|
| D1 | 初版顶层节点约束普遍为 MIN/MIN，非基准屏宽下居中/贴边退化 | **改稿已闭环**：补齐背景 STRETCH/STRETCH、居中文本 CENTER/MIN、底部面板与导航 STRETCH/MAX | AI | 2026-12-29 |
| D2 | Loading 设计稿地平线含滤水塔蒸汽，代码直绘仅中继塔 + 火堆 | **改代码**：Phase 3 接入时代码补蒸汽矢量，不改设计稿 | AI | 2026-12-29 |
| D3 | ICP 服务备案号未下证 | **无需处理（占位）**：下证后同步 `IcpFiling.js` + `4:22` + 本表，禁止复用旧项目备案号 | PM | 2026-12-29 |
| D4 | 营地底部导航初版 y=2203 导致底部 177px 空带 | **改稿已闭环**：navBar 改为 y=2380、h=416 贴内容画布底 2796；logPanel 增高至 840 | AI | 2026-12-29 |
| D5 | `screen:origin` 底部暂无确认按钮 | **后续 Demo 阶段补**：与真实代码入口同步新增，避免幽灵按钮 | AI | 2026-12-29 |

## 3. 反代码执行结果

> 待人工确认签字后填写。未确认前不得执行 Phase 2（`FLATTEN=1` 导出）与 Phase 3（spec 驱动渲染接入）。

| 改动文件 | 改动内容 | 对应行号 | 验证结果 |
|----------|----------|----------|----------|
| — | 待确认后执行 | — | — |

## 4. 签字栏

- 确认人：__________　日期：__________　结论：□ 已确认，允许反代码　□ 退回修改
