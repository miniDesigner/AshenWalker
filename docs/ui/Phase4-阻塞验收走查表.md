# Phase 4 · 阻塞式验收走查表

> 依据《06-Ardot对接规范》§7。门禁：**任一失败即返工，不得提交**。
> 本表区分「代码侧自动化验证（已执行）」与「真机 / 微信 PC 端人工验收（待执行）」，不把自动化通过冒充真机通过。

## 1. 代码侧自动化自检（已执行）

| 检查项 | 结果 | 证据 |
|---|---|---|
| 唯一设计文件 `763212787921132` 与 FLATTEN=1 | ✅ | `FLATTEN=1 node tools/ardot-sync/export-ui-spec.mjs` → 130 节点 / 过滤 26 节点 |
| spec JSON 与运行时 JS 同源 | ✅ | 序列化深比较通过（`tests/test-phase2-spec.mjs`） |
| 四界面 + 两弹窗 collect 完整 | ✅ | 130 节点全部有限 rect，overlay 与主屏无重复 id |
| 非基准屏宽：满宽 STRETCH 贴物理屏宽 | ✅ | `W=360,H=780,top=47,bottom=34` 断言 `bg:campSky.x=0, w=360` |
| 居中 / 右固定 / 底部 MAX 锚定 | ✅ | `txt:gameTitle` 居中；`frame:navBar` 底 = `H-bottom` |
| 静态图 alpha = opacity × imageOpacity | ✅ | `0.8 × 0.5 = 0.4` 断言通过 |
| 运行态注入优先于静态占位 | ✅ | `bind:ap` / `bind:resourceBar` / `txt:progressPct` / `frame:progressBarFill` |
| 命中同源与弹窗遮罩不穿透 | ✅ | `hitTest` 与渲染共用 `collect`；`scrimConsumed=true`；`interactiveNames` 白名单排除 HUD 展示绑定与按钮文字 |
| 全 spec 按钮中心命中即自身 | ✅ | 10 个 `bind:*` 按钮逐一按真实 rect 中心命中断言，不被 `txt:navLabel` 抢占 |
| 文字自动换行（需求 1） | ✅ | `src/ui/TextLayout.js`：中英混排、显式 `\n`、行首标点收敛、最大行数省略号；`SpecRenderer` 与玩法 UI 共用；`tests/test-text-layout.mjs` 4 项 |
| 完整玩法对标 `ashwalker.html` | ✅ | `tools/sync-engine.mjs` → `src/game/engine.js`（14 地点 / 30 事件 / 3 出身 / 4 天气 / 7 夜袭 / 存档 / 结局）；`src/ui/GameCanvasUI.js` + `src/game/PlayMode.js`；`tests/test-engine-parity.mjs` 5 项 |
| 玩法按钮命中与滚动 | ✅ | `tests/test-gameplay.mjs`：搜寻/结算/地图选点前往/快捷补给/结束白昼/黑夜修墙/第七夜兽潮结局/重开；内容区与弹窗均支持拖动滚动 |
| 微信输入双通道与去重 | ✅ | `wx.onTouchStart/Move/End` + `wx.onMouseDown/wx.onWheel` 兜底，60ms 同坐标去重，拖拽不误触 |
| B-0~B-3 预埋守护 | ✅ | 16 项原有测试全绿 |
| Ardot 界面内容同步与视觉核查 | ✅ | 第 5 页「完整玩法界面」`screen:play` + 4 平级 overlay + `group:safeArea`；出身卡文案与 `engine.ORIGINS` 对齐；重导 spec 130 节点；截图核查主屏/地图/结局并修复舞台印章溢出 |
| 合计 | **57/57 通过** | `node --test "tests/test-*.mjs"` |

## 2. 真机矩阵（待人工执行，阻塞项）

| 机型类别 | 目标规格 | 检查要点 | 结果 |
|---|---|---|---|
| 基准屏 | 430×932 / top=59 | 逐节点与 Ardot 1:1 对齐 | ____ |
| 窄屏 | 360×780 / top=47 | 右侧不裁切、满宽背景贴边 | ____ |
| 高屏 / 刘海 | 430×932 / top=59,bottom=34 | 安全区不遮挡、导航贴底 | ____ |
| 宽屏 | 430×932 等效宽屏 | 居中不偏左、两侧不露底 | ____ |

| 检查项 | 结果 | 修改建议 |
|---|---|---|
| 各屏宽下逐节点对齐 | ____ | ____ |
| 居中/右固定元素位置正确 | ____ | ____ |
| 安全区不遮挡、背景铺满 | ____ | ____ |
| 按钮点击命中准确 | ____ | ____ |
| 弹窗/拖拽/滚动正常 | ____ | ____ |
| 共享区（底栏）各界面一致 | ____ | ____ |

## 3. 微信 PC 端视觉对照（待人工执行，阻塞项）

| 检查项 | 结果 | 备注 |
|---|---|---|
| 清晰度（渲染 DPR 下限 ≥3） | ____ | 与真机对照，不得模糊 |
| 字体族（`SourceHanSansSC` 别名层命中） | ____ | `FontSystem.stats()` 诊断默认关闭 |
| 满宽背景贴边 | ____ | 与真机一致，无黑边 |
| 官方 CADPA 8+ 原件清晰 | ____ | hash `257e79bc657bccc166504123117b9d5d9303de02` |

## 4. 已知待闭环前置项

- D2 Loading 滤水塔蒸汽矢量已由代码补（`src/ui/ExtraVectors.js`），待真机对照确认形态。
- D5 `screen:origin` 底部确认按钮与选中态高亮已闭环（Ardot `6:1` + 代码运行态注入），待真机矩阵对照确认视觉。
- ICP 服务备案号、微信云环境 ID、AppID 均为 `【待填】`，下证/开通后回填并同步 spec 与 Ardot。
