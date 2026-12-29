// 自定义字体跨端加载与 ctx.font 族名别名层（B-0 预埋）
// 依据：《06-Ardot对接规范》§6.5 / 补充文档《PC工具字体不对修复》
export const CANONICAL_FONT_FAMILY = 'SourceHanSansSC';
export const FONT_PATH = 'assets/fonts/title.ttf';
export const FONT_DEBUG = false; // 提审安全默认，排查时临时改 true 并重新上传代码包

/** 字体路径单一真相源 */
export const FONT_ASSETS = Object.freeze({
  title: 'assets/fonts/title.ttf',
  number: 'assets/fonts/number.ttf'
});

/**
 * 实际随包提供的字体 key 白名单。
 * 当前项目未随包任何自定义 TTF，保持空数组：wx.loadFont 对缺失文件会抛
 * SystemError(gameSDKScriptError) ENOENT，即使 try/catch 也无法阻止 SDK 报错。
 * 后续放入同名 TTF 并统一 nameID 族名后，在此登记 key 即可启用别名层。
 */
export const ENABLED_FONT_KEYS = Object.freeze([]);

/**
 * 环境判定顺序（严格按此顺序）：
 * 1. 浏览器预览 shim（wx.__tkBrowser === true）→ browser
 * 2. wx.loadFont 可用 → wx（真机 + PC 开发者工具，无论有无 window）
 * 3. window/document 存在 → browser
 * 4. 否则 → node
 * 微信 PC 工具中 wx 与 window 并存，不能仅靠 window 判定。
 */
export function detectEnv(wx, win) {
  if (wx && wx.__tkBrowser === true) return 'browser';
  if (wx && typeof wx.loadFont === 'function') return 'wx';
  if (win && win.document) return 'browser';
  return 'node';
}

/** 把 font 串中的规范族名替换为平台实际注册族名（纯函数） */
export function resolveFontAlias(fontStr, realFamily, canonical = CANONICAL_FONT_FAMILY) {
  if (typeof fontStr !== 'string' || !realFamily || realFamily === canonical) return fontStr;
  const escaped = canonical.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return fontStr.replace(new RegExp(`(["']?)${escaped}\\1`, 'g'), `$1${realFamily}$1`);
}

/**
 * 沿原型链安装 ctx.font 别名层：一处接入、全局生效。
 * getFamilies() 返回 { title?: string, number?: string }，加载前为空时不替换。
 * 防御式：拿不到 setter / defineProperty 抛错时静默放弃，不阻断渲染。
 */
export function installFontAlias(ctx, getFamilies, canonical = CANONICAL_FONT_FAMILY) {
  if (!ctx || typeof getFamilies !== 'function') return false;
  let proto = ctx;
  let descriptor = null;
  while (proto && !descriptor) {
    descriptor = Object.getOwnPropertyDescriptor(proto, 'font');
    proto = Object.getPrototypeOf(proto);
  }
  if (!descriptor || typeof descriptor.set !== 'function') return false;
  const originalSet = descriptor.set;
  try {
    Object.defineProperty(ctx, 'font', {
      get: descriptor.get,
      set(value) {
        const families = getFamilies() || {};
        const realFamily = families.title || families.number;
        originalSet.call(this, resolveFontAlias(value, realFamily, canonical));
      },
      configurable: true,
      enumerable: descriptor.enumerable
    });
    return true;
  } catch {
    return false;
  }
}

export class FontSystem {
  constructor() {
    this._families = {};
    this._diagnostics = {};
  }

  stats() {
    return { env: this.env || 'node', families: { ...this._families }, diagnostics: { ...this._diagnostics } };
  }

  debugDump(reporter = console) {
    if (!FONT_DEBUG) return this.stats();
    const info = this.stats();
    const line = `[FontSystem DIAG] ${JSON.stringify(info)}`;
    if (reporter && typeof reporter.log === 'function') reporter.log(line);
    return info;
  }

  /** 加载字体；仅加载随包声明的字体，缺失资源静默降级系统字体，不改布局/命中几何 */
  async load(wx, win) {
    this.env = detectEnv(wx, win);
    for (const key of ['title', 'number']) {
      const path = FONT_ASSETS[key];
      if (!ENABLED_FONT_KEYS.includes(key)) {
        this._families[key] = '';
        this._diagnostics[key] = { env: this.env, path, family: '', ok: false, note: 'font asset not shipped' };
        continue;
      }
      if (this.env === 'node') continue;
      try {
        if (this.env === 'wx') {
          const family = wx.loadFont(path);
          this._families[key] = family || '';
          this._diagnostics[key] = { env: 'wx', path, family: family || '', ok: Boolean(family) };
        } else {
          const face = new win.FontFace(key === 'title' ? CANONICAL_FONT_FAMILY : 'AshenNumber', `url(${path})`);
          await face.load();
          win.document.fonts.add(face);
          this._families[key] = face.family;
          this._diagnostics[key] = { env: 'browser', path, family: face.family, ok: true };
        }
      } catch (err) {
        this._families[key] = '';
        this._diagnostics[key] = { env: this.env, path, family: '', ok: false, note: String(err) };
      }
    }
    return this.stats();
  }

  installAlias(ctx) {
    return installFontAlias(ctx, () => this._families);
  }
}
