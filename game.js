// 灰烬行者 · 微信小游戏入口桩（业务真相源在 src/）
// B-0 强制预埋：AUTO_DEBUG=false（提审安全默认）、renderDpr 下限、字体别名层
// IAA 宿主注入：宿主可在加载本入口前设置 globalThis.ASHEN_AD_CONFIG（真实广告位 ID）
// 与 globalThis.AshenAdHost（符合 src/ads/AshenAdHost.js 约定的桥对象）；
// 未注入或仍为 REPLACE_* 占位符时所有广告位禁用，游戏完整可玩，不做伪接入。
import { createRenderContext } from './src/system/RenderDpr.js';
import { FontSystem, FONT_DEBUG } from './src/system/FontSystem.js';
import { CloudClient } from './src/net/CloudClient.js';
import { windowInfoToSafeInsets } from './src/system/SafeArea.js';
import { bindTouchInput } from './src/system/TouchInput.js';
import { Game } from './src/game/Game.js';

export const AUTO_DEBUG = false; // 提审前必须为 false；切换后重新上传代码包才生效

const wx = globalThis.wx;
const canvas = wx && wx.createCanvas ? wx.createCanvas() : null;

if (canvas && wx) {
  const win = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
  // 仅真微信环境开启云，浏览器预览 / Node 测试保持关闭
  globalThis.TK_CLOUD_ENABLED = Boolean(wx.cloud && wx.cloud.callFunction && wx.cloud.init);
  const { ctx, renderDpr } = createRenderContext(canvas, win.screenWidth, win.screenHeight, win.pixelRatio);
  const fontSystem = new FontSystem();
  fontSystem.installAlias(ctx); // ctx.font 写入别名层，一处接入全局生效
  fontSystem.load(wx, globalThis.window);
  const cloudClient = new CloudClient(wx);
  // 微信 safeArea 为绝对坐标，必须归一化为 inset 高度后再进入适配层
  const safeArea = windowInfoToSafeInsets(win);
  const game = new Game({ ctx, canvas, screenWidth: win.screenWidth, screenHeight: win.screenHeight,
    safeArea, renderDpr, fontSystem, cloudClient, autoDebug: AUTO_DEBUG, fontDebug: FONT_DEBUG });
  game.start();
  game.startBootLoop(); // 冷启动 Loading 进度、蒸汽动画，完成后自动进入 start 界面
  bindTouchInput(wx, (x, y) => game.handleTap(x, y), {
    dragMode: true,
    onDrag: dy => game.handleDrag(dy)
  });
}
