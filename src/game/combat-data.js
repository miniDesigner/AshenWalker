/**
 * 灰烬行者 · ASHEN WALKER — 战斗 / 合成 / 出发准备 / 黑市 数据
 * 版本基线：
 *   - 武器、图纸、合成配方、材料池、出发准备与黑市：V2.2 / V2.3
 *   - 固定伤害武器表、四维属性、四件护甲、旧布：V2.5《战斗数值精简与怪物等级体系》
 *   - 18 个具名敌人最终数值、等级闪避、遭遇池、首领技能：V2.6《战斗成长数值与对抗曲线》
 * 纯数据模块，不依赖引擎；所有数值集中在本文件，方便策划调整与回归模拟。
 */
import { DEEP_ENEMIES as DEEP_RAW, FIRST_WEEK_EXTRA as FIRST_RAW } from './v10-data.js';

/* ============================================================
   武器总表（V2.5 §4.2 固定伤害）
   dmg 为一次攻击的固定总伤害；parts 仅用于说明构成（如自动步枪 6×2），
   命中、暴击 / 爆头都只判定一次。
   ============================================================ */
export const WEAPONS = Object.freeze({
  fists: {
    id: 'fists', name: '空手', kind: 'melee', dmg: 3, parts: [3], ammo: 0, segments: 1,
    showInList: false, desc: '没有武器或没弹时的保底动作，不占武器位；固定伤害 3'
  },
  rustyPipe: {
    id: 'rustyPipe', name: '生锈铁管', kind: 'melee', dmg: 4, parts: [4], ammo: 0, segments: 1,
    starter: true, desc: '一根足够沉的旧铁管；全部出身开局自带；固定伤害 4'
  },
  ironClub: {
    id: 'ironClub', name: '铁管棍', kind: 'melee', dmg: 5, parts: [5], ammo: 0, segments: 1,
    blueprint: null, desc: '管口缠了铁丝、灌了少许配重；无图纸简单武器；固定伤害 5'
  },
  crudePistol: {
    id: 'crudePistol', name: '土制短铳', kind: 'firearm', dmg: 7, parts: [7], ammo: 1, segments: 1,
    blueprint: null, desc: '单发、近距离；无图纸简单武器；固定伤害 7 · 每击 1 发 9mm'
  },
  shotgun: {
    id: 'shotgun', name: '废料霰弹枪', kind: 'firearm', dmg: 10, parts: [10], ammo: 1, segments: 1,
    blueprint: 'shotgun', desc: '高单发伤害，弹药效率好；固定伤害 10 · 每击 1 发 9mm'
  },
  autoRifle: {
    id: 'autoRifle', name: '废料自动步枪', kind: 'firearm', dmg: 12, parts: [6, 6], ammo: 2, segments: 2,
    blueprint: 'autoRifle', desc: '两段合计 12；命中 / 爆头只判定一次 · 每击 2 发 9mm'
  },
  sniper: {
    id: 'sniper', name: '废料狙击枪', kind: 'firearm', dmg: 16, parts: [16], ammo: 2, segments: 1,
    blueprint: 'sniper', desc: '单发最高；固定伤害 16 · 每击 2 发 9mm'
  },
  machineGun: {
    id: 'machineGun', name: '废料机枪', kind: 'firearm', dmg: 12, parts: [4, 4, 4], ammo: 3, segments: 3,
    blueprint: 'machineGun', desc: '三段合计 12；命中 / 爆头只判定一次 · 每击 3 发 9mm'
  },
  chainsaw: {
    id: 'chainsaw', name: '废料链锯剑', kind: 'melee', dmg: 10, parts: [10], ammo: 0, segments: 1,
    blueprint: 'chainsaw', satietyCost: 1, desc: '固定伤害 10；不耗弹，每次攻击自身饱食 −1'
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
  scrap: '废铁', weaponParts: '武器零件', pipe: '铁管', wood: '木头', oldCloth: '旧布'
});

/** 新制作材料携带上限（废铁 / 旧布 99，武器零件 30，铁管 / 木头 99）；绷带 9 */
export const MATERIAL_CAPS = Object.freeze({
  weaponParts: 30, pipe: 99, wood: 99, oldCloth: 99, bandage: 9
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
  restaurant: ['wood'],
  /* V2.10 深层地点材料池 */
  pump: ['oldCloth', 'pipe', 'weaponParts'],
  filter: ['weaponParts', 'pipe'],
  shelter: ['oldCloth', 'pipe'],
  corridor: ['weaponParts', 'pipe', 'scrap'],
  quarantine: ['oldCloth', 'pipe', 'weaponParts'],
  hub: ['weaponParts', 'pipe'],
  pier: ['weaponParts', 'wood'],
  dock: ['weaponParts', 'scrap', 'wood'],
  tide: ['weaponParts', 'oldCloth']
});

/* ============================================================
   四维属性（V2.5 §2）
   体质：每点 +1 最大生命、+1 护甲值（分配时当前生命 +1）
   力量：每点 +1 近战伤害；格挡率 = 5% + 力量×2%（上限 40%）
   敏捷：先手值 = 敏捷 + 护甲修正；闪避率 = 5% + 敏捷×2%（上限 35%）；反击率 = 同上（上限 30%）
   感知：每点 +1 远程伤害；暴击 / 爆头率 = 5% + 感知×2%（上限 35%）
   ============================================================ */
export const ATTR_KEYS = Object.freeze(['con', 'str', 'agi', 'per']);
export const ATTR_LABELS = Object.freeze({ con: '体质', str: '力量', agi: '敏捷', per: '感知' });
export const ATTR_DESCS = Object.freeze({
  con: '每点 +1 生命上限、+1 护甲值（分配时当前生命 +1）',
  str: '每点 +1 近战伤害；格挡率 5% + 力量×2%（上限 40%）',
  agi: '先手值 = 敏捷 + 护甲修正；每点 +2% 闪避（上限 35%）与反击（上限 30%）',
  per: '每点 +1 远程伤害；暴击 / 爆头率 5% + 感知×2%（上限 35%）'
});

/** 三出身初始四维（总点数 21，V2.5 §2.1） */
export const ATTR_DEFAULTS = Object.freeze({
  scav: { con: 5, str: 5, agi: 6, per: 5 },
  deserter: { con: 6, str: 7, agi: 4, per: 4 },
  medic: { con: 5, str: 4, agi: 5, per: 7 },
  /* V2.10 新四出身（D1–D4 最终日解锁） */
  waterworker: { con: 5, str: 4, agi: 6, per: 6 },
  rustrunner: { con: 6, str: 6, agi: 5, per: 4 },
  surveyor: { con: 4, str: 4, agi: 6, per: 7 },
  nightwalker: { con: 6, str: 5, agi: 6, per: 4 }
});

/** 派生概率上限（V2.5 §4.4） */
export const ATTR_CAPS = Object.freeze({
  dodge: 0.35, block: 0.40, counter: 0.30, crit: 0.35
});

/** 一局可获得属性点总数（第 2–7 日每晨 1 点） */
/* V2.10：D1–D30 最多 29 点（第 2 日清晨起每日 1 点） */
export const ATTR_POINTS_TOTAL = 29;

/* ============================================================
   四件护甲（V2.5 §3）
   总护甲值 = 护甲装备值 + 体质；护甲不占三格道具位。
   ============================================================ */
export const ARMORS = Object.freeze({
  cloth: {
    id: 'cloth', name: '布甲', typeLabel: '轻甲', armor: 2, init: 0,
    craft: { oldCloth: 3, wood: 1 },
    source: '工作台：旧布 ×3 + 木头 ×1',
    desc: '旧布一层层缝成的厚褂，能挡一点抓挠，不拖慢手脚。'
  },
  scrap: {
    id: 'scrap', name: '废料甲', typeLabel: '中甲', armor: 4, init: -2,
    craft: { scrap: 5, pipe: 1, oldCloth: 1 },
    source: '工作台：废铁 ×5 + 铁管 ×1 + 旧布 ×1',
    desc: '铁皮和铁管绑成的胸甲，挡得住刀，但会让你慢上半拍。'
  },
  alloy: {
    id: 'alloy', name: '合金甲', typeLabel: '重甲', armor: 8, init: -3,
    source: 'D2 废弃大楼 · 药物实验室首次完成',
    pointId: 'ruin-druglab', locId: 'ruins', firstClearOnly: true,
    desc: '旧时代的合金护板，减伤最高，先手最低；只能从高危副本首次完成获得，不能制作或买卖。'
  },
  flakVest: {
    id: 'flakVest', name: '军用防弹衣', typeLabel: '中甲 · 特化', armor: 6, init: -1,
    rangedReduce: 2,
    source: 'D1 军营 · 军械库门口首次完成',
    pointId: 'mil-armory', locId: 'military', firstClearOnly: true,
    desc: '当兵的外套，对枪击 / 酸液 / 腐蚀额外减 2（最低 1）；只能从高危副本首次完成获得，不能制作或买卖。'
  }
});

export const ARMOR_ORDER = Object.freeze(['cloth', 'scrap', 'alloy', 'flakVest']);
/** 工作台可制作护甲（无图纸，不耗行动点，每种限一件） */
export const ARMOR_CRAFTABLE = Object.freeze(['cloth', 'scrap']);
/** 首次完成必得护甲的定点点位（V2.5 §3.1） */
export const ARMOR_BY_POINT = Object.freeze({ 'ruin-druglab': 'alloy', 'mil-armory': 'flakVest' });
/** 生活区：资源点「深入翻找」成功时额外掉落旧布 ×1 */
export const OLD_CLOTH_LOCS = Object.freeze(['residential', 'school', 'apartment', 'mall', 'restaurant', 'gang']);

/* ============================================================
   18 个等级专属敌人（V2.6 §3 最终数值；五类 × 五级）
   - level 同时是危险度：危险 1 出 Lv1……危险 5 出 Lv5
   - 等级闪避独立配置在 LEVEL_DODGE，不写在单个敌人上
   - 攻击为固定整数；首领（奇美拉 / 变异奇美拉）用 skills 按权重每轮抽意图
   ============================================================ */
export const LEVEL_DODGE = Object.freeze({ 1: 0.08, 2: 0.12, 3: 0.16, 4: 0.20, 5: 0.25, 6: 0.28, 7: 0.30, 8: 0.32, 9: 0.34, 10: 0.36 });

export const FAMILY_LABELS = Object.freeze({
  rat: '鼠类', roach: '虫类', dog: '犬类', raider: '掠夺者', mutant: '变种人', chimera: '奇美拉类'
});

/** 攻击类型展示名 */
export const ATTACK_TYPE_LABELS = Object.freeze({
  melee: '近战', ranged: '远程', gun: '远程枪击', slash: '近战劈砍', bite: '近战撕咬'
});

const DROPS = Object.freeze({
  rat: { scrap: 1, caps: 1 },
  roach: { scrap: 1, caps: 1 },
  raider: { ammo: 2, scrap: 1 },
  mutant: { pipe: 1, med: 1 },
  chimera: { weaponParts: 1, scrap: 2 }
});
const PART_CHANCE = Object.freeze({ raider: 0.25, mutant: 0.25 });
const BLUEPRINT_CHANCE = Object.freeze({ raider: 0.08, mutant: 0.12, chimera: 0.35 });

const E = (id, name, level, family, hp, atk, attackType, attackLabel, initiative, weight, trait, text, extra = {}) => ({
  id, name, level, family, familyLabel: FAMILY_LABELS[family],
  hp, atk, attackType, attackLabel, initiative, weight,
  threat: level <= 2 ? '低' : level === 3 ? '中' : level === 4 ? '高' : '极高',
  drops: DROPS[family],
  partsChance: PART_CHANCE[family] || 0,
  blueprintChance: BLUEPRINT_CHANCE[family] || 0,
  trait, text,
  ...extra
});


/** V2.10：首周犬类 / 拾荒者与深层 Lv6–Lv10 的数值唯一来源为 v10-data.js，此处只套用默认字段 */
const fromRaw = (raw, weight) => E(raw.id, raw.name, raw.level, raw.family, raw.hp, raw.atk, raw.attackType, raw.attackLabel, raw.initiative, weight, raw.trait, raw.text, {
  ...(raw.threat ? { threat: raw.threat } : {}),
  ...(raw.drops ? { drops: raw.drops } : {}),
  ...(raw.partsChance !== undefined ? { partsChance: raw.partsChance } : {}),
  ...(raw.blueprintChance !== undefined ? { blueprintChance: raw.blueprintChance } : {}),
  ...(raw.boss ? { boss: true } : {}),
  ...(raw.skills ? { skills: raw.skills } : {})
});

export const ENEMIES = Object.freeze({
  /* ---- Lv1 / 危险 1 ---- */
  rat1: E('rat1', '变异老鼠', 1, 'rat', 8, 4, 'melee', '啃咬', 7, 55,
    '数量多、撕咬', '两三只从纸箱和铁皮后面钻出来，先试探脚边，再突然扑向小腿。'),
  roach1: E('roach1', '变异蟑螂', 1, 'roach', 6, 3, 'melee', '啃咬', 6, 45,
    '甲壳低语、集群', '墙根一阵沙沙声，灰褐色的虫群从排水口翻出。杀它们不难，难的是确认自己有没有被从脚踝爬上去。'),

  /* ---- Lv2 / 危险 2 ---- */
  rat2: E('rat2', '巨齿鼠', 2, 'rat', 13, 7, 'melee', '啃咬', 7, 55,
    '门齿咬合、抢先扑击', '门牙长得合不拢嘴，啃铁皮的声音先一步传到拐角。'),
  roach2: E('roach2', '腐甲蟑', 2, 'roach', 10, 6, 'melee', '啃咬', 6, 45,
    '腐甲护体、耐打', '背壳上糊着一层腐烂的墙灰，踩上去发出一声闷响。'),

  /* ---- Lv3 / 危险 3 ---- */
  rat3: E('rat3', '狂暴鼠', 3, 'rat', 28, 20, 'melee', '扑咬', 8, 10,
    '狂暴、出手极快', '一只被逼急了的大鼠，眼睛充血，不再躲人。'),
  roach3: E('roach3', '毒镰蟑', 3, 'roach', 24, 18, 'melee', '镰割', 7, 10,
    '毒镰前肢、快攻', '前肢弯成两把黑镰，尾端滴着发绿的黏液。'),
  raider3: E('raider3', '掠夺者', 3, 'raider', 48, 23, 'gun', '枪击', 4, 45,
    '持枪、稳定远程', '他们不会喊「此路是我开」，只会先问你的水筹，再看见你包里的枪。先动手或先撤退，比事后讲道理更实际。'),
  mutant3: E('mutant3', '变种人', 3, 'mutant', 56, 27, 'slash', '劈砍', 3, 35,
    '近战劈砍、重攻高血', '他从断裂的站台柱后走出来，手上的铁钎磨得很亮。你可以在地图上继续叫这地方「变种人巢穴」，但在 ROVER-7 的识别栏里，他有自己的族称。'),

  /* ---- Lv4 / 危险 4 ---- */
  rat4: E('rat4', '铁背鼠王', 4, 'rat', 38, 25, 'melee', '冲撞', 8, 10,
    '铁背硬壳、冲撞', '背脊上结着一层灰黑的硬壳，扑上来像一块会动的铁。'),
  roach4: E('roach4', '甲壳虫卫', 4, 'roach', 30, 23, 'melee', '甲撞', 7, 10,
    '厚甲、壳卫', '体型像一只蹲着的盾牌，甲缝里夹着碎玻璃和弹片。'),
  raider4: E('raider4', '掠夺者老兵', 4, 'raider', 54, 29, 'gun', '枪击', 5, 35,
    '老兵枪法、远程高伤', '枪托磨得发亮，肩上有旧伤疤。他不急，先找掩体。'),
  mutant4: E('mutant4', '变种人猎手', 4, 'mutant', 62, 31, 'slash', '劈砍', 4, 25,
    '劈砍追击、出手刁钻', '他比同类更瘦，也更稳，铁刀贴着腿侧，等你自己露出破绽。'),
  chimera4: E('chimera4', '奇美拉', 4, 'chimera', 92, 31, 'melee', '爪击', 6, 20,
    '双技能：爪击 / 酸液吐息', '它不是神话里喷火的怪物，只是一个被辐射与旧药实验共同改坏了的生命。它比人高，呼吸声像两台错拍的鼓风机。看见它时，先看自己的弹匣，再决定要不要逞强。', {
      boss: true,
      skills: [
        { id: 'claw', name: '爪击', type: 'melee', damage: 31, weight: 60, canBlock: true, canCounter: true, armorRule: 'normal', hits: 1 },
        { id: 'acidBreath', name: '酸液吐息', type: 'ranged', damage: 27, weight: 40, canBlock: false, canCounter: false, armorRule: 'half', hits: 1 }
      ]
    }),

  /* ---- Lv5 / 危险 5 ---- */
  rat5: E('rat5', '巢穴母鼠', 5, 'rat', 46, 30, 'melee', '扑咬', 9, 10,
    '族群首领、极快', '比普通大鼠大出两圈，身后跟着一窝吱吱叫的幼鼠。'),
  roach5: E('roach5', '巢虫后', 5, 'roach', 36, 27, 'melee', '镰割', 8, 10,
    '巢穴核心、压制', '腹部鼓胀，快要有新的虫群从甲壳底下涌出来。'),
  raider5: E('raider5', '掠夺者头目', 5, 'raider', 76, 34, 'gun', '枪击', 6, 25,
    '头目枪法、远程重击', '他从人群后面走出来，枪管上绑着铁锈帮的布条。'),
  mutant5: E('mutant5', '变种人战母', 5, 'mutant', 88, 35, 'slash', '劈砍', 4, 25,
    '重甲劈砍、极高血量', '她拖着半截铁栅栏当盾，每走一步，地面都震一下。'),
  chimera5: E('chimera5', '变异奇美拉', 5, 'chimera', 130, 36, 'melee', '裂骨爪击', 7, 30,
    '四技能：裂骨 / 强酸 / 腺爆 / 双爪', '它比普通奇美拉高出一个头，四只眼睛在黑暗里同时转向你。四个技能在喉间轮转，每一下都在算你的血线。', {
      boss: true,
      skills: [
        { id: 'boneClaw', name: '裂骨爪击', type: 'melee', damage: 36, weight: 35, canBlock: true, canCounter: true, armorRule: 'normal', hits: 1 },
        { id: 'strongAcid', name: '强酸吐息', type: 'ranged', damage: 32, weight: 25, canBlock: false, canCounter: false, armorRule: 'half', hits: 1 },
        { id: 'glandBurst', name: '腐蚀腺爆', type: 'ranged', damage: 26, weight: 15, canBlock: false, canCounter: false, armorRule: 'ignore', hits: 1 },
        { id: 'frenzyClaw', name: '狂乱双爪', type: 'melee', damage: 19, weight: 25, canBlock: true, canCounter: true, armorRule: 'normal', hits: 2 }
      ]
    })
,
    /* ---- V2.10：首周犬类 / 拾荒者（Lv1/Lv2 池修订） + 深层敌人 Lv6–Lv10（数值见 v10-data.js / tools/sim-v210.mjs） ---- */
  dog1: fromRaw(FIRST_RAW.dog1, 20),
  dog2: fromRaw(FIRST_RAW.dog2, 15),
  scav2: fromRaw(FIRST_RAW.scav2, 15),
  giantRat6: fromRaw(DEEP_RAW.giantRat6, 50),
  shellBug6: fromRaw(DEEP_RAW.shellBug6, 50),
  pumpGuard7: fromRaw(DEEP_RAW.pumpGuard7, 45),
  saltMutant7: fromRaw(DEEP_RAW.saltMutant7, 55),
  corridorBeetle8: fromRaw(DEEP_RAW.corridorBeetle8, 55),
  corridorChimera8: fromRaw(DEEP_RAW.corridorChimera8, 45),
  hubGunner9: fromRaw(DEEP_RAW.hubGunner9, 55),
  hubPriest9: fromRaw(DEEP_RAW.hubPriest9, 45),
  nightRat10: fromRaw(DEEP_RAW.nightRat10, 50),
  tideMother10: fromRaw(DEEP_RAW.tideMother10, 50)
});

/** 各危险度遭遇池（V2.10：Lv1/Lv2 犬类+拾荒者修订；Lv3–Lv5 V2.6；Lv6–Lv10 深层校准） */
export const ENEMY_POOLS = Object.freeze({
  1: { rat1: 45, roach1: 35, dog1: 20 },
  2: { rat2: 40, roach2: 30, dog2: 15, scav2: 15 },
  3: { rat3: 10, roach3: 10, raider3: 45, mutant3: 35 },
  4: { rat4: 10, roach4: 10, raider4: 35, mutant4: 25, chimera4: 20 },
  5: { rat5: 10, roach5: 10, raider5: 25, mutant5: 25, chimera5: 30 },
  6: { giantRat6: 50, shellBug6: 50 },
  7: { pumpGuard7: 45, saltMutant7: 55 },
  8: { corridorBeetle8: 55, corridorChimera8: 45 },
  9: { hubGunner9: 55, hubPriest9: 45 },
  10: { nightRat10: 50, tideMother10: 50 }
});

/** 遭遇概率 = 10% + 危险度 × 3%（V2.2 保留，V2.6 §3.1 明确不变） */
export function encounterChance(danger) {
  const d = Math.max(1, Math.min(10, Math.floor(Number(danger) || 1)));
  return Math.min(1, Math.max(0, 0.10 + d * 0.03));
}

/** 撤退成功率 = 65% − 5% × 危险度（V2.2 保留） */
export function retreatChance(danger) {
  const d = Math.max(1, Math.min(10, Math.floor(Number(danger) || 1)));
  return Math.max(0, Math.min(1, 0.65 - 0.05 * d));
}

/* ============================================================
   黑市商人（V2.3 §2 / §6；V2.5 §7 黑市买卖与每日库存不变）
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

/** 武器买卖表：buy=0 表示不出售（生锈铁管只可按回收价卖出）；护甲与旧布不买卖 */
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
