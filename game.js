// 灰烬行者 · 微信小游戏入口桩（业务真相源在 src/）
// B-0 强制预埋：AUTO_DEBUG=false（提审安全默认）、renderDpr 下限、字体别名层
import { createRenderContext } from './src/system/RenderDpr.js';
import { FontSystem, FONT_DEBUG } from './src/system/FontSystem.js';
import { CloudClient } from './src/net/CloudClient.js';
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
  const game = new Game({ ctx, canvas, screenWidth: win.screenWidth, screenHeight: win.screenHeight,
    safeArea: win.safeArea, renderDpr, fontSystem, cloudClient, autoDebug: AUTO_DEBUG, fontDebug: FONT_DEBUG });
  game.start();
}
