// 主循环与冷启动 Loading 合规界面（B-1）
// Loading 为纯代码直绘，Ardot screen:loading 是视觉镜像；动态数值一律运行时注入
import { CONTRACT, computeAdapt } from '../ui/Adapt.js';
import { HEALTH_ADVICE_TEXT, ageIconLayout, drawHealthAdvice, AGE_ICON_PATH } from '../system/ComplianceSystem.js';
import { drawIcpFiling } from '../system/IcpFiling.js';

export class Game {
  constructor(opts) {
    this.ctx = opts.ctx;
    this.canvas = opts.canvas;
    this.screenWidth = opts.screenWidth;
    this.screenHeight = opts.screenHeight;
    this.safeArea = opts.safeArea || { top: 0, bottom: 0 };
    this.renderDpr = opts.renderDpr;
    this.fontSystem = opts.fontSystem;
    this.cloudClient = opts.cloudClient;
    this.autoDebug = opts.autoDebug === true;
    this.fontDebug = opts.fontDebug === true;
    this.adapt = computeAdapt(this.screenWidth, this.screenHeight, this.safeArea.top, this.safeArea.bottom, CONTRACT);
    this.scene = 'loading';
    this.loadingProgress = 0;
    this.tick = 0;
    this.ageIconImage = null;
  }

  start() {
    this._loadAgeIcon();
    this.renderLoadingScreen();
  }

  _loadAgeIcon() {
    const wx = globalThis.wx;
    if (!wx || !wx.createImage) return;
    try {
      const img = wx.createImage();
      img.onload = () => { this.ageIconImage = img; this.renderLoadingScreen(); };
      img.src = AGE_ICON_PATH;
    } catch { /* 图标加载失败不阻断启动 */ }
  }

  loadProgress(p) {
    this.loadingProgress = Math.max(0, Math.min(1, Number(p) || 0));
    this.renderLoadingScreen();
  }

  renderLoadingScreen() {
    const ctx = this.ctx;
    const w = this.screenWidth;
    const h = this.screenHeight;
    ctx.save();
    ctx.clearRect(0, 0, w, h);

    // 灰烬地平线背景（中继塔 + 火堆的极简剪影）
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#101417');
    bg.addColorStop(0.62, '#1d1b18');
    bg.addColorStop(1, '#0b0d0e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const horizon = h * 0.66;
    ctx.fillStyle = '#2a241d';
    ctx.fillRect(0, horizon, w, h - horizon);
    // 旧中继塔剪影
    ctx.fillStyle = '#4b3d2e';
    ctx.fillRect(w * 0.72, horizon - 92, 6, 92);
    ctx.fillRect(w * 0.71, horizon - 92, 26, 3);
    // 营地火堆光晕
    const glow = ctx.createRadialGradient(w * 0.3, horizon - 8, 2, w * 0.3, horizon - 8, 64);
    glow.addColorStop(0, 'rgba(232, 146, 58, 0.65)');
    glow.addColorStop(1, 'rgba(232, 146, 58, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(w * 0.3 - 64, horizon - 72, 128, 128);

    // 标题与标语
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#F0E6D2';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('灰烬行者', w / 2, h * 0.22);
    ctx.fillStyle = '#C89B5B';
    ctx.font = '13px sans-serif';
    ctx.fillText('ASHEN WALKER · 核战后二百年 · 被流放者', w / 2, h * 0.22 + 44);
    ctx.fillStyle = '#E8D8BC';
    ctx.font = '14px sans-serif';
    ctx.fillText('他们划掉了你的名字。', w / 2, h * 0.34);
    ctx.fillText('你还得再撑七天。', w / 2, h * 0.34 + 24);

    // 进度卡
    const cardW = Math.min(w - 64, 300);
    const cardX = (w - cardW) / 2;
    const cardY = h * 0.66;
    const cardH = 84;
    ctx.fillStyle = 'rgba(20, 22, 23, 0.88)';
    ctx.fillRect(cardX, cardY, cardW, cardH);
    ctx.strokeStyle = 'rgba(200, 155, 91, 0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(cardX, cardY, cardW, cardH);
    ctx.fillStyle = '#C89B5B';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('ROVER-7 · 正在校准频段', cardX + 14, cardY + 14);
    ctx.fillStyle = '#33302b';
    ctx.fillRect(cardX + 14, cardY + 44, cardW - 28, 6);
    ctx.fillStyle = '#D98A3C';
    ctx.fillRect(cardX + 14, cardY + 44, (cardW - 28) * this.loadingProgress, 6);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#E8F4F8';
    ctx.fillText(`${Math.round(this.loadingProgress * 100)}%`, cardX + cardW - 14, cardY + 58);

    // ICP 备案信息（进度卡下方、健康忠告上方；本项目未下证，显示【待填】）
    drawIcpFiling(ctx, w, h, cardY + cardH);

    // CADPA 8+ 官方适龄图标（Loading 页常驻，无确认弹窗）
    const icon = ageIconLayout(w, h);
    if (this.ageIconImage) {
      ctx.drawImage(this.ageIconImage, icon.x, icon.y, icon.w, icon.h);
    } else {
      ctx.fillStyle = '#2E7D32';
      ctx.fillRect(icon.x, icon.y, icon.w, icon.h);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('8+', icon.x + icon.w / 2, icon.y + icon.h / 2 - 10);
    }

    // 《健康游戏忠告》全文常驻
    drawHealthAdvice(ctx, w, h);
    ctx.restore();
    return { scene: 'loading', healthAdvice: HEALTH_ADVICE_TEXT, ageRating: icon.rating, iconMin: icon.w };
  }
}
