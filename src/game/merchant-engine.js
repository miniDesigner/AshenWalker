/**
 * 灰烬行者 · ASHEN WALKER — 黑市商人交易规则（玩法更新 V2.3）
 * B4 帮派营地第 10 个特殊探索点「黑市商人」（b4-blackmarket）：可重复进入、不触发随机遭遇。
 * 通过 initMerchantEngine() 接收 engine.js 注入的内部函数；武器 / 行囊工具复用 expedition-engine。
 */
import {
  MERCHANT_ID, MERCHANT_LOC, MERCHANT_GOODS, MERCHANT_GOODS_ORDER,
  MERCHANT_WEAPONS, MERCHANT_WEAPON_ORDER, MERCHANT_SELL_WEAPON_ORDER, MATERIAL_CAPS, BLUEPRINTS
} from './combat-data.js';
import { avail, ownedWeapons, bestOwnedWeapon, weaponById, weaponLine, hasBlueprint } from './expedition-engine.js';

let E = null;
export function initMerchantEngine(api) { E = api; }
function st() { return E.getState(); }

export function merchantPoint() {
  return {
    id: MERCHANT_ID, name: '黑市商人', icon: '市', kind: 'merchant',
    typeLabel: '特殊交易点 · 买命，卖货，只收水筹', repeatable: true
  };
}

export function isMerchantPoint(point) {
  return Boolean(point && point.kind === 'merchant');
}

/** 该地点是否有黑市商人特殊点（B4 帮派营地） */
export function hasMerchant(loc) {
  return Boolean(loc && loc.id === MERCHANT_LOC);
}

/** 当日库存同步：进入新游戏日时清空当日购买记录 */
export function syncMerchantDay(s = st()) {
  if (!s) return null;
  if (!s.merchant || typeof s.merchant !== 'object') s.merchant = { day: 0, bought: {} };
  if (!s.merchant.bought || typeof s.merchant.bought !== 'object') s.merchant.bought = {};
  if (s.merchant.day !== s.day) {
    s.merchant.day = s.day;
    s.merchant.bought = {};
  }
  return s.merchant;
}

function boughtOf(s, key) {
  const m = syncMerchantDay(s);
  return Math.max(0, Math.floor(Number(m.bought[key]) || 0));
}

/* ============================================================
   进入 / 离开黑市
   ============================================================ */
export function openMerchant(locId = MERCHANT_LOC) {
  const s = st();
  if (!s || s.over || s.phase !== 'day' || !s.ui || s.ui.stage.type !== 'site') return false;
  if (locId !== MERCHANT_LOC || s.ui.stage.locId !== MERCHANT_LOC) return false;
  syncMerchantDay(s);
  s.visited[MERCHANT_ID] = true;
  s.ui.stage = { type: 'merchant', locId: MERCHANT_LOC };
  E.addLog('B4 · 黑市交易点：帆布后伸出一只手，把秤盘推到你面前。“水筹放桌上，货都能谈。”', 'you');
  E.saveGame();
  return true;
}

/** 关闭交易：AP = 0 直接回营地（行囊归库），否则回到 B4 探索点列表 */
export function closeMerchant() {
  const s = st();
  if (!s || !s.ui || s.ui.stage.type !== 'merchant') return;
  if (s.ap < 1) s.ui.stage = { type: 'camp' };
  else s.ui.stage = { type: 'site', locId: MERCHANT_LOC, firstFree: false };
  E.addLog('你离开黑市摊位，帆布重新垂下。', 'sys');
  E.saveGame();
}

/* ============================================================
   买入：补给 / 材料（每日限量）
   ============================================================ */
export function itemBuyStatus(s, key) {
  const g = MERCHANT_GOODS[key];
  if (!g) return { canBuy: false, reason: '无此商品', price: 0, left: 0 };
  const left = Math.max(0, g.dailyStock - boughtOf(s, key));
  /* V2.10 铁锈帮逃徒：口粮/净水/绷带/武器零件单价 −1（最低 1） */
  const discount = (E.getOrigin(s).bonus || {}).marketDiscount || 0;
  const price = Math.max(1, g.buy - discount);
  if (left < 1) return { canBuy: false, reason: '今日售罄 · 明日刷新', price, left, discount };
  if (s.caps < price) return { canBuy: false, reason: `瓶盖不足（差 ${price - s.caps}）`, price, left, discount };
  const cap = key === 'weaponParts' ? MATERIAL_CAPS.weaponParts : MATERIAL_CAPS.bandage;
  const cur = key === 'weaponParts' ? ((s.craft && s.craft.weaponParts) || 0) : avail(s, key);
  if (cur >= cap) return { canBuy: false, reason: '已达携带上限', price, left, discount };
  return { canBuy: true, reason: '', price, left, discount };
}

export function buyItem(key) {
  const s = st();
  if (!s || s.over) return { ok: false, reason: '状态无效' };
  const status = itemBuyStatus(s, key);
  if (!status.canBuy) return { ok: false, reason: status.reason };
  syncMerchantDay(s);
  s.caps = Math.max(0, s.caps - status.price);
  s.merchant.bought[key] = boughtOf(s, key) + 1;
  E.applyEffects({ [key]: 1 });
  const g = MERCHANT_GOODS[key];
  E.addLog(`黑市买入：${g.name} ×1（−${status.price} 瓶盖）。`, 'sys');
  E.saveGame();
  return { ok: true, price: status.price };
}

/* ============================================================
   卖出：补给 / 材料（先行囊，后仓库；不增加商人库存）
   ============================================================ */
export function itemHeld(s, key) {
  if (key === 'weaponParts') return (s.craft && s.craft.weaponParts) || 0;
  const pack = s.pack ? Math.max(0, Math.floor(Number(s.pack[key]) || 0)) : 0;
  const store = Math.max(0, Math.floor(Number(s[key]) || 0));
  return pack + store;
}

export function itemSellStatus(s, key) {
  const g = MERCHANT_GOODS[key];
  if (!g) return { canSell: false, reason: '不收此物', price: 0, held: 0 };
  const held = itemHeld(s, key);
  if (held < 1) return { canSell: false, reason: '没有可卖的东西', price: g.sell, held };
  return { canSell: true, reason: '', price: g.sell, held };
}

export function sellItem(key) {
  const s = st();
  if (!s || s.over) return { ok: false, reason: '状态无效' };
  const status = itemSellStatus(s, key);
  if (!status.canSell) return { ok: false, reason: status.reason };
  if (key === 'weaponParts') {
    s.craft.weaponParts = Math.max(0, s.craft.weaponParts - 1);
  } else if (s.pack && (s.pack[key] || 0) > 0) {
    s.pack[key] -= 1;
  } else {
    s[key] = Math.max(0, s[key] - 1);
  }
  s.caps = Math.min(999, s.caps + status.price);
  E.addLog(`黑市卖出：${MERCHANT_GOODS[key].name} ×1（+${status.price} 瓶盖）。`, 'sys');
  E.saveGame();
  return { ok: true, price: status.price };
}

/* ============================================================
   买入武器（不绕过图纸；本局每种仅一把；当日卖出后次日才可回购）
   ============================================================ */
export function weaponBuyStatus(s, wid) {
  const m = MERCHANT_WEAPONS[wid];
  const w = weaponById(wid);
  if (!m) return { canBuy: false, reason: '无此武器', price: 0, owned: false };
  const owned = ownedWeapons(s).includes(wid);
  if (m.buy <= 0) return { canBuy: false, reason: '不出售 · 旧货不收', price: 0, owned };
  /* V2.10 软限制：无图纸可按 ×1.5 向 5 瓶盖取整的溢价买同款成品，仍不解锁图纸 */
  const markup = Boolean(m.blueprint && !hasBlueprint(m.blueprint));
  const price = markup ? Math.ceil((m.buy * 1.5) / 5) * 5 : m.buy;
  if (owned) return { canBuy: false, reason: '已拥有', owned: true, price, markup, name: w.name };
  if (boughtOf(s, wid) >= 1) return { canBuy: false, reason: '当日已买过 · 次日可回购', blockedToday: true, price, owned, markup, name: w.name };
  if (s.caps < price) return { canBuy: false, reason: `瓶盖不足（差 ${price - s.caps}）${markup ? ' · 溢价无图纸' : ''}`, price, owned, markup, name: w.name };
  return { canBuy: true, reason: '', price, owned, markup, name: w.name };
}

export function buyWeapon(wid) {
  const s = st();
  if (!s || s.over) return { ok: false, reason: '状态无效' };
  const status = weaponBuyStatus(s, wid);
  if (!status.canBuy) return { ok: false, reason: status.reason };
  syncMerchantDay(s);
  s.caps = Math.max(0, s.caps - status.price);
  s.weapons.push(wid);
  s.merchant.bought[wid] = (s.merchant.bought[wid] || 0) + 1;
  E.addLog(`黑市买入：${status.name} 已入库（−${status.price} 瓶盖${status.markup ? '；无图纸溢价购买，不解锁图纸' : ''}）。`, 'good');
  E.saveGame();
  return { ok: true, price: status.price };
}

/* ============================================================
   卖出武器（可卖任意已拥有；当前装备 / 图纸武器需二次确认；图纸保留）
   ============================================================ */
export function weaponSellStatus(s, wid) {
  const m = MERCHANT_WEAPONS[wid];
  if (!m) return { canSell: false, reason: '不收此物', price: 0, owned: false, needsConfirm: false };
  const owned = ownedWeapons(s).includes(wid);
  if (!owned) return { canSell: false, reason: '未拥有', price: 0, owned: false, needsConfirm: false };
  const equipped = Boolean(s.pack && s.pack.weaponId === wid);
  const needsConfirm = equipped || Boolean(m.blueprint);
  return {
    canSell: true, reason: '', price: m.sell, owned: true, equipped,
    needsConfirm, blueprint: Boolean(m.blueprint), name: weaponById(wid).name
  };
}

export function sellWeapon(wid) {
  const s = st();
  if (!s || s.over) return { ok: false, reason: '状态无效' };
  const status = weaponSellStatus(s, wid);
  if (!status.canSell) return { ok: false, reason: status.reason };
  const kind = weaponById(wid).kind;
  s.weapons = s.weapons.filter(id => id !== wid);
  s.caps = Math.min(999, s.caps + status.price);
  if (s.pack && s.pack.weaponId === wid) {
    s.pack.weaponId = bestOwnedWeapon(s, wid, kind);
  }
  E.addLog(`黑市卖出：${status.name}（+${status.price} 瓶盖）${status.equipped ? '，已切换当前装备' : ''}。`, 'sys');
  E.saveGame();
  return { ok: true, price: status.price, switchedTo: s.pack ? s.pack.weaponId : null };
}

/* ============================================================
   交易面板视图模型
   ============================================================ */
export function merchantView(s = st()) {
  if (!s || !s.ui || s.ui.stage.type !== 'merchant') return null;
  syncMerchantDay(s);
  const goods = MERCHANT_GOODS_ORDER.map(key => {
    const g = MERCHANT_GOODS[key];
    return {
      key, name: g.name, desc: g.desc, buy: g.buy, sell: g.sell,
      dailyStock: g.dailyStock,
      left: Math.max(0, g.dailyStock - boughtOf(s, key)),
      held: itemHeld(s, key),
      buyStatus: itemBuyStatus(s, key),
      sellStatus: itemSellStatus(s, key)
    };
  });
  const buyWeapons = MERCHANT_WEAPON_ORDER.map(id => {
    const w = weaponById(id);
    return {
      id, name: w.name, line: weaponLineOf(id), status: weaponBuyStatus(s, id),
      blueprintSource: MERCHANT_WEAPONS[id].blueprint ? BLUEPRINTS[MERCHANT_WEAPONS[id].blueprint].source : ''
    };
  });
  const sellWeapons = MERCHANT_SELL_WEAPON_ORDER.filter(id => ownedWeapons(s).includes(id)).map(id => ({
    id, name: weaponById(id).name, line: weaponLineOf(id), status: weaponSellStatus(s, id)
  }));
  return {
    caps: s.caps, day: s.day, goods, buyWeapons, sellWeapons,
    stockLine: goods.map(g => `${g.name} ${g.left}/${g.dailyStock}`).join(' · ')
  };
}

function weaponLineOf(wid) {
  // V2.5：武器改为固定伤害，统一复用 combat-engine 的 weaponLine，避免区间残留
  return weaponLine(weaponById(wid));
}

export { MERCHANT_ID, MERCHANT_LOC };
