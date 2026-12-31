// 主循环与 spec 驱动渲染（B-1 合规 + Phase 3 接入）
// 几何 / 素材 / 文案来自 ui-spec；动态数值、交互态由 runtime override 注入
import { CONTRACT, computeAdapt } from '../ui/Adapt.js';
import { SpecRenderer } from '../ui/SpecRenderer.js';
import { UI_SPEC } from '../ui/spec/ui-spec.js';
import { defaultState, overridesFor, applyHitToState, INTERACTIVE_BINDINGS } from '../ui/RuntimeState.js';
import { drawLoadingSteam } from '../ui/ExtraVectors.js';
import { HEALTH_ADVICE_TEXT, ageIconLayout, AGE_ICON_PATH } from '../system/ComplianceSystem.js';
import { normalizeSafeArea } from '../system/SafeArea.js';
import { computeCapsuleBox, readWxCapsule } from '../system/CapsuleSafe.js';
import { initPlayMode, enterPlay, enterPrep, renderPlay, handlePlayTap, handlePlayDrag, hasSavedRun } from './PlayMode.js';

export class Game {
  constructor(opts) {
    this.ctx = opts.ctx;
    this.canvas = opts.canvas;
    this.screenWidth = opts.screenWidth;
    this.screenHeight = opts.screenHeight;
    this.safeArea = normalizeSafeArea(opts.safeArea, this.screenHeight);
    this.renderDpr = opts.renderDpr;
    this.fontSystem = opts.fontSystem;
    this.cloudClient = opts.cloudClient;
    this.autoDebug = opts.autoDebug === true;
    this.fontDebug = opts.fontDebug === true;
    // 右上角胶囊避让：只调整与胶囊矩形重叠的局部元素，界面整体起点与缩放保持不变
    this.capsule = opts.capsule === undefined ? readWxCapsule() : opts.capsule;
    this.capsuleBox = computeCapsuleBox(this.capsule, this.safeArea.top);
    this.contentTop = this.safeArea.top;
    this.adapt = computeAdapt(this.screenWidth, this.screenHeight, this.contentTop, this.safeArea.bottom, CONTRACT);
    this.spec = opts.spec || UI_SPEC;
    this.renderer = new SpecRenderer(this.spec);
    this.state = defaultState();
    if (opts.displayName) this.state.displayName = opts.displayName;
    this.tick = 0;
    this.entries = [];
    this.images = {};
    this.ageIconImage = null;
    this._ageIconHash = null;
    initPlayMode(this);
  }

  start() {
    this._loadSpecImages();
    return this.render();
  }

  /** 冷启动 Loading 进度与蒸汽动画驱动；微信入口与浏览器预览共用 */
  startBootLoop({ durationMs = 1600, autoAdvance = true } = {}) {
    this.stopBootLoop();
    const raf = (globalThis.requestAnimationFrame ||
      (globalThis.wx && globalThis.wx.requestAnimationFrame) || null);
    const startAt = Date.now();
    let rafMode = Boolean(raf);
    this._bootRaf = rafMode;

    const frame = () => {
      if (this.state.scene !== 'loading') { this.stopBootLoop(); return; }
      const elapsed = Date.now() - startAt;
      this.tick += 1;
      this.state.loadingProgress = Math.min(1, elapsed / durationMs);
      this.render();
      if (elapsed >= durationMs) {
        this.stopBootLoop();
        if (autoAdvance) this.enterScene('start');
        return;
      }
      this._bootHandle = rafMode
        ? raf.call(globalThis.wx || globalThis, frame)
        : setTimeout(frame, 33);
    };
    frame();
    return this;
  }

  stopBootLoop() {
    const handle = this._bootHandle;
    this._bootHandle = null;
    if (handle === undefined || handle === null) return;
    if (this._bootRaf) {
      const caf = globalThis.cancelAnimationFrame ||
        (globalThis.wx && globalThis.wx.cancelAnimationFrame);
      if (caf) caf.call(globalThis.wx || globalThis, handle);
    } else {
      clearTimeout(handle);
    }
  }

  _loadSpecImages() {
    const wx = globalThis.wx;
    if (!wx && !globalThis.Image) return;
    // 按节点名建立资源映射：CADPA 8+ 官方原件随包，其余 imageHash 不猜测路径
    const assetByNodeName = { 'img:cadpa8': AGE_ICON_PATH };
    const seen = new Set();
    for (const list of [...Object.values(this.spec.screens), ...Object.values(this.spec.overlays)]) {
      for (const n of list) {
        if (!n.imageHash || !assetByNodeName[n.name] || seen.has(n.imageHash)) continue;
        seen.add(n.imageHash);
        try {
          const img = wx && wx.createImage ? wx.createImage() : new globalThis.Image();
          img.onload = () => { this.images[n.imageHash] = img; this.render(); };
          img.src = assetByNodeName[n.name];
          this.ageIconImage = img;
          this._ageIconHash = n.imageHash;
        } catch { /* 图标加载失败不阻断启动，绘制合规降级占位 */ }
      }
    }
  }

  loadProgress(p) {
    this.state.loadingProgress = Math.max(0, Math.min(1, Number(p) || 0));
    return this.render();
  }

  enterScene(scene) {
    if (!this.spec.screens[scene]) throw new Error(`未知界面 ${scene}`);
    this.stopBootLoop();
    this.state.scene = scene;
    this.state.overlay = null;
    if (this.iaa) this.iaa.syncBanner(scene);
    return this.render();
  }

  setOverlay(name) {
    this.state.overlay = name && this.spec.overlays[name] ? name : null;
    return this.render();
  }

  handleTap(x, y) {
    if (this.play) return handlePlayTap(this, x, y);
    const hit = this.renderer.hitTest(this.entries, x, y, {
      interactiveOnly: true,
      interactiveNames: INTERACTIVE_BINDINGS,
      overlay: this.state.overlay
    });
    if (hit && applyHitToState(this.state, hit)) {
      // 起始三界面 → 完整玩法模式衔接
      if (this.state.scene === 'camp' && this.state.briefingSeen) {
        enterPrep(this, this.state.selectedOrigin);
      } else if (this.state.scene === 'start' && hit.node.name === 'bind:startBtn' && this.uiState) {
        // 有存档时提供直接续玩入口（无存档仍走出身选择）
        if (hasSavedRun() && this.state.scene === 'origin') enterPlay(this, null);
      }
      if (this.iaa && !this.play) this.iaa.syncBanner(this.state.scene);
      this.render();
    }
    return hit;
  }

  handleDrag(dy) {
    if (this.play) return handlePlayDrag(this, dy);
    return false;
  }

  enterPlay(originKey = null) { return enterPlay(this, originKey); }

  enterPrep(originKey = null) { return enterPrep(this, originKey); }

  step() {
    this.tick += 1;
    return this.render();
  }

  render() {
    if (this.play) return renderPlay(this);
    const ctx = this.ctx;
    const w = this.screenWidth;
    const h = this.screenHeight;
    ctx.save();
    ctx.clearRect(0, 0, w, h);

    const overrides = overridesFor(this.state);
    const entries = this.renderer.collect(this.state.scene, this.adapt, overrides, {
      overlay: this.state.overlay,
      capsuleBox: this.capsuleBox
    });
    this.entries = entries;
    this.renderer.draw(ctx, entries, { adapt: this.adapt, images: this.images });

    let result = { scene: this.state.scene, overlay: this.state.overlay };
    if (this.state.scene === 'loading') {
      // 差异 D2：滤水塔蒸汽矢量由代码补，不改设计稿
      const horizon = entries.find(e => e.node.name === 'img:horizon');
      drawLoadingSteam(ctx, horizon && horizon.rect, this.adapt, this.tick);

      // 合规降级：官方原件未加载完成时，按 spec 几何画绿色 8+ 占位，保证常驻
      const iconNode = entries.find(e => e.node.name === 'img:cadpa8');
      if (iconNode && !this.images[iconNode.node.imageHash]) {
        const r = iconNode.rect;
        ctx.fillStyle = '#2E7D32';
        ctx.fillRect(r.x, r.y, r.w, r.h);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `bold ${Math.round(r.w * 0.32)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('8+', r.x + r.w / 2, r.y + r.h / 2);
      }
      // B-1 与 IcpFiling 单一真相源对齐（不依赖静态字串）
      const icon = ageIconLayout(w, h);
      result = {
        scene: 'loading',
        healthAdvice: HEALTH_ADVICE_TEXT,
        ageRating: icon.rating,
        iconMin: iconNode ? iconNode.rect.w : icon.w,
        progress: this.state.loadingProgress
      };
    }
    ctx.restore();
    return result;
  }

  // 兼容旧调用名：Loading 的合规信息由 spec 驱动渲染返回
  renderLoadingScreen() {
    return this.render();
  }
}
