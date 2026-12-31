/**
 * 灰烬行者 · ASHEN WALKER — 随机遭遇、武器合成与出发准备数据（V2.2）
 * 以及黑市商人、绷带与交易数据（V2.3）。
 * 纯数据模块，不依赖引擎；所有数值为策划案建议初值，可在本文件统一调整。
 */

/* ============================================================
   武器总表（V2.2 §3.1）
   ============================================================ */
export const WEAPONS = Object.freeze({
  fists: {
    id: 'fists', name: '空手', kind: 'melee', dmg: [2, 4], ammo: 0, segments: 1,
    showInList: false, desc: '无武器或没弹时的保底动作，不占武器位'
  },
  rustyPipe: {
    id: 'rustyPipe', name: '生锈铁管', kind: 'melee', dmg: [3, 5], ammo: 0, segments: 1,
    starter: true, desc: '一根足够沉的旧铁管；全部出身开局自带'
  },
  ironClub: {
    id: 'ironClub', name: '铁管棍', kind: 'melee', dmg: [4, 6], ammo: 0, segments: 1,
    blueprint: null, desc: '管口缠了铁丝、灌了少许配重；无图纸简单武器'
  },
  crudePistol: {
    id: 'crudePistol', name: '土制短铳', kind: 'firearm', dmg: [6, 8], ammo: 1, segments: 1,
    blueprint: null, desc: '单发、近距离；无图纸简单武器'
  },
  shotgun: {
    id: 'shotgun', name: '废料霰弹枪', kind: 'firearm', dmg: [8, 12], ammo: 1, segments: 1,
    blueprint: 'shotgun', desc: '高单发伤害，弹药效率好，适合短战'
  },
  autoRifle: {
    id: 'autoRifle', name: '废料自动步枪', kind: 'firearm', dmg: [4, 6], ammo: 2, segments: 2,
    blueprint: 'autoRifle', desc: '每回合两段伤害，稳定输出'
  },
  sniper: {
    id: 'sniper', name: '废料狙击枪', kind: 'firearm', dmg: [14, 18], ammo: 2, segments: 1,
    blueprint: 'sniper', desc: '单次伤害最高，弹耗较高，适合尽快解决强敌'
  },
  machineGun: {
    id: 'machineGun', name: '废料机枪', kind: 'firearm', dmg: [3, 5], ammo: 3, segments: 3,
    blueprint: 'machineGun', desc: '每回合三段伤害，高火力换来高耗弹'
  },
  chainsaw: {
    id: 'chainsaw', name: '废料链锯剑', kind: 'melee', dmg: [8, 12], ammo: 0, segments: 1,
    blueprint: 'chainsaw', satietyCost: 1, desc: '每次攻击自身饱食 −1；不吃弹药，但吃体力'
  }
});

/** 出发准备武器位与武器库的顺序 */
export const WEAPON_ORDER = Object.freeze([
  'rustyPipe', 'ironClub', 'crudePistol', 'shotgun', 'autoRifle', 'sniper', 'machineGun', 'chainsaw'
]);

/** 工作台可制作武器（2 种无图纸 + 5 种图纸武器） */
export const CRAFTABLE = Object.freeze([
  'ironClub', 'crudePistol', 'shotgun', 'autoRifle', 'sniper', 'machineGun', 'chainsaw'
]);

/** 统一制造配方（V2.2 §3.3）：所有可制作武器消耗一致 */
export const CRAFT_RECIPE = Object.freeze({
  weaponParts: 1, scrap: 3, pipe: 1, wood: 1
});

export const MATERIAL_LABELS = Object.freeze({
  scrap: '废铁', weaponParts: '武器零件', pipe: '铁管', wood: '木头'
});

/** 新制作材料携带上限（废铁沿用 99，武器零件 30，铁管 / 木头 99）；绷带 9 */
export const MATERIAL_CAPS = Object.freeze({
  weaponParts: 30, pipe: 99, wood: 99, bandage: 9
});

/* ============================================================
   五张图纸（V2.2 §3.4）：固定图纸点首次完成必得
   ============================================================ */
export const BLUEPRINTS = Object.freeze({
  shotgun: {
    id: 'shotgun', name: '废料霰弹枪图纸', weaponId: 'shotgun',
    pointId: 'gun-backstore', locId: 'gunshop', source: 'A2 枪械店 · 后门仓库', danger: 3
  },
  autoRifle: {
    id: 'autoRifle', name: '废料自动步枪图纸', weaponId: 'autoRifle',
    pointId: 'gang-tower', locId: 'gang', source: 'B4 帮派营地 · 铁皮瞭望台', danger: 4
  },
  chainsaw: {
    id: 'chainsaw', name: '废料链锯剑图纸', weaponId: 'chainsaw',
    pointId: 'gang-garage', locId: 'gang', source: 'B4 帮派营地 · 改装棚', danger: 4
  },
  sniper: {
    id: 'sniper', name: '废料狙击枪图纸', weaponId: 'sniper',
    pointId: 'ruin-roof', locId: 'ruins', source: 'D2 废弃大楼 · 天台设备间', danger: 4
  },
  machineGun: {
    id: 'machineGun', name: '废料机枪图纸', weaponId: 'machineGun',
    pointId: 'mil-garage', locId: 'military', source: 'D1 军营 · 车库维修间', danger: 5
  }
});

export const BLUEPRINT_ORDER = Object.freeze(['shotgun', 'autoRifle', 'chainsaw', 'sniper', 'machineGun']);

/** 点位 → 图纸 反查表 */
export const BLUEPRINT_BY_POINT = Object.freeze(
  Object.fromEntries(Object.values(BLUEPRINTS).map(b => [b.pointId, b.id]))
);

/* ============================================================
   地点制作材料池（V2.2 §3.5）：资源点「深入翻找」成功额外 +1
   ============================================================ */
export const MATERIAL_POOLS = Object.freeze({
  construction: ['pipe', 'wood'],
  school: ['wood'],
  apartment: ['pipe'],
  military: ['weaponParts', 'pipe'],
  gunshop: ['weaponParts', 'pipe'],
  supermarket: ['wood'],
  park: ['wood'],
  ruins: ['weaponParts', 'pipe'],
  mutants: ['weaponParts'],
  hospital: ['weaponParts'],
  mall: ['pipe', 'wood'],
  residential: ['wood'],
  gang: ['weaponParts', 'pipe', 'wood'],
  restaurant: ['wood']
});

/* ============================================================
   五种敌人（V2.2 §2.4 / §2.7）
   ============================================================ */
export const ENEMIES = Object.freeze({
  rat: {
    id: 'rat', name: '变异老鼠', hp: 7, atk: [2, 3], threat: '低',
    trait: '数量多、撕咬',
    drops: { scrap: 1, caps: 1 },
    text: '两三只从纸箱和铁皮后面钻出来，先试探脚边，再突然扑向小腿。它们不是什么怪物，只是一群被人类食物养大的饥饿动物。'
  },
  roach: {
    id: 'roach', name: '变异蟑螂', hp: 5, atk: [1, 2], threat: '低',
    trait: '甲壳低语、集群',
    drops: { scrap: 1, caps: 1 },
    text: '墙根一阵沙沙声，灰褐色的虫群从排水口翻出。杀它们不难，难的是确认自己有没有被从脚踝爬上去。'
  },
  raider: {
    id: 'raider', name: '掠夺者', hp: 16, atk: [4, 5], threat: '中',
    trait: '持械人类、稳定伤害',
    drops: { ammo: 2, scrap: 1 }, partsChance: 0.25, blueprintChance: 0.08,
    text: '他们不会喊“此路是我开”，只会先问你的水筹，再看见你包里的枪。先动手或先撤退，比事后讲道理更实际。'
  },
  mutant: {
    id: 'mutant', name: '变种人（巢民）', hp: 20, atk: [5, 6], threat: '高',
    trait: '高攻高血、靠近战硬拼代价高',
    drops: { pipe: 1, med: 1 }, partsChance: 0.25, blueprintChance: 0.12,
    text: '他从断裂的站台柱后走出来，手上的铁钎磨得很亮。你可以在地图上继续叫这地方“变种人巢穴”，但在 ROVER-7 的识别栏里，他有自己的族称。'
  },
  chimera: {
    id: 'chimera', name: '奇美拉', hp: 32, atk: [7, 8], threat: '极高',
    trait: '多组织畸变、血厚攻高',
    drops: { weaponParts: 1, scrap: 2 }, blueprintChance: 0.35,
    text: '它不是神话里喷火的怪物，只是一个被辐射与旧药实验共同改坏了的生命。它比人高，呼吸声像两台错拍的鼓风机。看见它时，先看自己的弹匣，再决定要不要逞强。'
  }
});

/** 各危险度敌人权重（纵向合计 100%，V2.2 §2.3） */
export const ENEMY_POOLS = Object.freeze({
  1: { rat: 55, roach: 45 },
  2: { rat: 55, roach: 45 },
  3: { rat: 10, roach: 10, raider: 45, mutant: 35 },
  4: { rat: 10, roach: 10, raider: 35, mutant: 25, chimera: 20 },
  5: { rat: 8, roach: 7, raider: 30, mutant: 20, chimera: 35 }
});

/** 遭遇概率 = 10% + 危险度 × 3% */
export function encounterChance(danger) {
  const d = Math.max(1, Math.min(5, Math.floor(Number(danger) || 1)));
  return Math.min(1, Math.max(0, 0.10 + d * 0.03));
}

/** 撤退成功率 = 65% − 5% × 危险度 */
export function retreatChance(danger) {
  const d = Math.max(1, Math.min(5, Math.floor(Number(danger) || 1)));
  return Math.max(0, Math.min(1, 0.65 - 0.05 * d));
}

/* ============================================================
   黑市商人（V2.3 §2 / §6）
   ============================================================ */
export const MERCHANT_ID = 'b4-blackmarket';
export const MERCHANT_LOC = 'gang';

export const MERCHANT_GOODS = Object.freeze({
  bandage: { key: 'bandage', name: '绷带', desc: '回复 15 生命', buy: 6, sell: 2, dailyStock: 3 },
  food: { key: 'food', name: '口粮', desc: '饱食 +30', buy: 5, sell: 2, dailyStock: 3 },
  water: { key: 'water', name: '净水', desc: '水分 +35', buy: 4, sell: 2, dailyStock: 3 },
  weaponParts: { key: 'weaponParts', name: '武器零件', desc: '合成武器材料', buy: 18, sell: 6, dailyStock: 1 }
});

export const MERCHANT_GOODS_ORDER = Object.freeze(['bandage', 'food', 'water', 'weaponParts']);

/** 武器买卖表：buy=0 表示不出售（生锈铁管只可按回收价卖出） */
export const MERCHANT_WEAPONS = Object.freeze({
  rustyPipe: { buy: 0, sell: 3, blueprint: null, sellOnly: true },
  ironClub: { buy: 24, sell: 8, blueprint: null },
  crudePistol: { buy: 38, sell: 12, blueprint: null },
  shotgun: { buy: 88, sell: 28, blueprint: 'shotgun' },
  autoRifle: { buy: 105, sell: 34, blueprint: 'autoRifle' },
  sniper: { buy: 118, sell: 38, blueprint: 'sniper' },
  machineGun: { buy: 132, sell: 42, blueprint: 'machineGun' },
  chainsaw: { buy: 110, sell: 35, blueprint: 'chainsaw' }
});

/** 黑市买入武器列表（生锈铁管不在售） */
export const MERCHANT_WEAPON_ORDER = Object.freeze([
  'ironClub', 'crudePistol', 'shotgun', 'autoRifle', 'sniper', 'machineGun', 'chainsaw'
]);

/** 黑市卖出武器顺序（含生锈铁管） */
export const MERCHANT_SELL_WEAPON_ORDER = Object.freeze([
  'rustyPipe', ...MERCHANT_WEAPON_ORDER
]);

/** 黑市商品买入：武器零件上限（与 MATERIAL_CAPS 一致） */
export const MERCHANT_DAILY_TAG = Object.freeze({ day: 0 });
