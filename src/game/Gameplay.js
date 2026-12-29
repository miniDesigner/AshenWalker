// Demo 玩法状态机：七昼夜核心循环（策划案 §0.4 / §2.3 / §4.2 / §4.4）
// 纯逻辑、无渲染依赖；UI 侧仅消费 state 与 overridesFor(state)
import { DEFAULT_GUEST_NAME } from '../meta/PlayerProfile.js';

export const MAX_DAY = 7;
export const DAY_AP = 3;
export const NIGHT_AP = 2;

/** 三种出身：数值、初始物资与被动严格对齐策划案 §2.3 */
export const ORIGINS = Object.freeze({
  scavenger: {
    name: '拾荒客',
    hp: 100, hpMax: 100, food: 65, water: 65,
    ration: 2, cleanWater: 2, med: 1, ammo9: 4, scrap: 3, parts: 1, waterToken: 12,
    passive: '破烂行家'
  },
  deserter: {
    name: '逃兵',
    hp: 110, hpMax: 110, food: 70, water: 65,
    ration: 1, cleanWater: 1, med: 2, ammo9: 10, scrap: 1, parts: 0, waterToken: 6,
    passive: '旧军装', defenseBonus: 4, gunBonus: 2
  },
  doctor: {
    name: '赤脚医生',
    hp: 95, hpMax: 100, food: 75, water: 70,
    ration: 2, cleanWater: 3, med: 3, ammo9: 2, scrap: 0, parts: 1, waterToken: 18,
    passive: '战地手艺', medBonus: 15, restBonus: 4
  }
});

/** 十四地点（叙事名按 §5.1 / §5.4 统一术语，A3 客观叙述用「地下巢群」） */
const LOCATIONS = Object.freeze([
  { code: 'A1', name: '建筑工地', gain: { scrap: 2, parts: 1 }, text: '裸露的钢筋和没浇完的楼板里，你拆下还能用的零件。' },
  { code: 'B1', name: '旧第七中学', gain: { scrap: 1, ration: 1 }, text: '黑板上的字是几十年前最后一批住户写的。储藏点还剩半箱口粮。' },
  { code: 'C1', name: '连排旧公寓', gain: { cleanWater: 1, parts: 1 }, text: '天台水箱改成了滤水装置，你接了一瓶干净水。' },
  { code: 'D1', name: '保安队前哨', gain: { waterToken: 4, ammo9: 2 }, text: '你用水筹换过哨兵的视线，顺手带走几发旧弹。' },
  { code: 'A2', name: '枪械店后巷', gain: { ammo9: 3, parts: 1 }, text: '后巷铁门后仍有黑市买卖，弹药比枪更难找。' },
  { code: 'B2', name: '配给大卖场', gain: { ration: 2, cleanWater: 1 }, text: '被翻空的货架深处还有整齐留下的罐头。' },
  { code: 'C2', name: '干涸公园', gain: { cleanWater: 2, scrap: 1 }, text: '旧湖底低洼处积了雨水，滤过之后勉强能喝。' },
  { code: 'D2', name: '废弃制药总部', gain: { med: 1, parts: 2 }, text: '十三层的研发档案被搬空大半，药房里还剩一支急救包。' },
  { code: 'A3', name: '地下巢群边缘', gain: { scrap: 2, waterToken: 3 }, risk: 8, text: '旧地铁竖井里传来动静，你贴着墙退开，只捡走外围废料。' },
  { code: 'B3', name: '灰水第一人民医院', gain: { med: 2, cleanWater: 1 }, text: '值班室的灯亮了一下又灭了。你从药房带走了急救包。' },
  { code: 'C3', name: '旧城商业中心', gain: { waterToken: 5, ration: 1 }, text: '自动售货机被撬开过，柜台底下还压着几枚水筹。' },
  { code: 'D3', name: '灰峡居民区', gain: { ration: 1, cleanWater: 1, waterToken: 2 }, text: '阳台上的塑料布和干辣椒说明这里仍在过日子。有人默默分给你一点水。' },
  { code: 'B4', name: '铁锈帮营地', gain: { parts: 2, ammo9: 2 }, risk: 10, text: '他们想要你的 ROVER-7。你交出几枚水筹，换了一条不挨打的路。' },
  { code: 'C4', name: '旧福满楼', gain: { ration: 1, med: 1 }, text: '大堂里那位等一个不会再来的人，替你留了半份干粮。' }
]);

/** 七夜基础战力（§4.2） */
const NIGHT_POWER = [15, 20, 27, 34, 41, 49, 61];
/** 前六夜中固定发生夜袭的夜晚（确定性，便于回归测试） */
const RAID_NIGHTS = new Set([2, 4, 6]);

const BUILD_STEPS = [
  { key: 'wall', label: '围墙', cost: { scrap: 1 }, need: s => s.wall < s.wallMax,
    apply: s => { s.wall += 1; }, text: s => `围墙修到第 ${s.wall} 段，今晚能挡住更多风。` },
  { key: 'bench', label: '工作台', cost: { scrap: 2, parts: 1 }, need: s => !s.facilities.bench,
    apply: s => { s.facilities.bench = true; }, text: () => '工作台搭好了，营地终于有了能动手的地方。' },
  { key: 'collector', label: '集水器', cost: { scrap: 2, parts: 1 }, need: s => !s.facilities.collector,
    apply: s => { s.facilities.collector = true; }, text: () => '集水器开始滴水，往后每天都能收回一点干净水。' },
  { key: 'tower', label: '瞭望塔', cost: { scrap: 3, parts: 2 }, need: s => !s.facilities.tower,
    apply: s => { s.facilities.tower = true; }, text: () => '瞭望塔立起来了，灰峡的夜不再全靠运气。' }
];

export function pushLog(state, text) {
  state.logs = [...(state.logs || []), text].slice(-4);
  state.notice = text;
}

function costText(cost) {
  const map = { scrap: '废料', parts: '元件' };
  return Object.entries(cost).map(([k, v]) => `${map[k] || k} ${v}`).join(' + ');
}

function canPay(state, cost) {
  return Object.entries(cost).every(([k, v]) => (state.resources[k] || 0) >= v);
}

function pay(state, cost) {
  for (const [k, v] of Object.entries(cost)) state.resources[k] = (state.resources[k] || 0) - v;
}

function applyHunger(state, extraFood = 0, extraWater = 0) {
  state.food = Math.max(0, state.food - extraFood);
  state.water = Math.max(0, state.water - extraWater);
  let loss = 0;
  if (state.food <= 0) loss += 6;
  if (state.water <= 0) loss += 6;
  if (loss > 0) {
    state.hp = Math.max(0, state.hp - loss);
    pushLog(state, `断供的代价：饱食或水分归零，额外损失 ${loss} 点生命。`);
  }
  return loss;
}

/** 创建初始游戏状态（局内所有可变字段都在此，便于重置与存档） */
export function createGameplayState(origin = null, displayName = DEFAULT_GUEST_NAME) {
  const o = ORIGINS[origin] || ORIGINS.scavenger;
  return {
    scene: 'loading',
    overlay: null,
    loadingProgress: 0,
    displayName,
    origin: ORIGINS[origin] ? origin : 'scavenger',
    selectedOrigin: ORIGINS[origin] ? origin : null,
    originHint: '',
    originIds: Object.keys(ORIGINS),
    day: 1,
    phase: '白昼',
    ap: DAY_AP,
    apMax: DAY_AP,
    hp: o.hp,
    hpMax: o.hpMax,
    food: o.food,
    water: o.water,
    resources: {
      ration: o.ration,
      cleanWater: o.cleanWater,
      med: o.med,
      ammo9: o.ammo9,
      scrap: o.scrap,
      parts: o.parts,
      waterToken: o.waterToken
    },
    wall: 0,
    wallMax: 4,
    facilities: { bench: false, collector: false, tower: false },
    exploreIndex: 0,
    raidsRepelled: 0,
    briefingSeen: false,
    notice: '',
    ending: null,
    logs: [
      'ROVER-7 重启完成。流放者 A-07，状态：存活。',
      '目标：撑过第 7 夜，让东岸接收站收到你的记录。',
      '点击「地图」出闸探索，「营地」修墙建造，「背包」补给，「日志」推进昼夜。',
      '出闸时间：烬历二百年，第七号排水闸。回城许可：无。东岸窗口：第七夜。'
    ]
  };
}

/** 探索（bind:navMap）：白昼消耗 1 AP，按 14 地点轮转获取物资 */
export function explore(state) {
  if (state.ending) return false;
  if (state.phase !== '白昼') {
    pushLog(state, '入夜后不要出闸。先在营地修墙、补给，再推进到下一日。');
    return true;
  }
  if (state.ap < 1) {
    pushLog(state, '行动点耗尽。点击「日志」结束白昼，进入暮色。');
    return true;
  }
  state.ap -= 1;
  applyHunger(state, 6, 8);
  const loc = LOCATIONS[state.exploreIndex % LOCATIONS.length];
  state.exploreIndex += 1;
  const o = ORIGINS[state.origin] || ORIGINS.scavenger;
  for (const [k, v] of Object.entries(loc.gain)) {
    let amount = v;
    if (o.passive === '破烂行家' && k === 'scrap') amount += 1;
    if (o.passive === '破烂行家' && k === 'waterToken') amount = Math.ceil(amount * 1.2);
    state.resources[k] = (state.resources[k] || 0) + amount;
  }
  if (loc.risk) state.hp = Math.max(0, state.hp - loc.risk);
  const gainText = Object.entries(loc.gain).map(([k, v]) => {
    const names = { scrap: '废料', parts: '元件', ration: '口粮', cleanWater: '净水', med: '药品', ammo9: '9mm', waterToken: '水筹' };
    return `${names[k] || k}+${v}`;
  }).join(' · ');
  pushLog(state, `探索 ${loc.code} ${loc.name}：${gainText}${loc.risk ? `，受擦伤 -${loc.risk} HP` : ''}。${loc.text}`);
  if (state.hp <= 0) finishDeath(state);
  return true;
}

/** 营地建造（bind:navCamp）：消耗 1 AP 按序修墙与建造设施 */
export function campAction(state) {
  if (state.ending) return false;
  if (state.ap < 1) {
    pushLog(state, '行动点耗尽。点击「日志」推进时间。');
    return true;
  }
  const step = BUILD_STEPS.find(b => b.need(state));
  if (!step) {
    pushLog(state, '围墙与三处设施都已建成。去「地图」搜集，或点「日志」推进昼夜。');
    return true;
  }
  if (!canPay(state, step.cost)) {
    pushLog(state, `建造${step.label}需要 ${costText(step.cost)}，先去地图搜集材料。`);
    return true;
  }
  state.ap -= 1;
  pay(state, step.cost);
  step.apply(state);
  pushLog(state, step.text(state));
  return true;
}

/** 补给（bind:navBag）：消耗 1 AP 进食饮水，必要时使用急救包 */
export function useSupply(state) {
  if (state.ending) return false;
  if (state.ap < 1) {
    pushLog(state, '行动点耗尽。点击「日志」推进时间。');
    return true;
  }
  state.ap -= 1;
  const parts = [];
  if (state.resources.ration > 0) { state.resources.ration -= 1; state.food = Math.min(100, state.food + 28); parts.push('口粮+28 饱食'); }
  else { state.food = Math.min(100, state.food + 8); parts.push('干嚼残羹+8 饱食'); }
  if (state.resources.cleanWater > 0) { state.resources.cleanWater -= 1; state.water = Math.min(100, state.water + 30); parts.push('净水+30 水分'); }
  else { state.water = Math.min(100, state.water + 8); parts.push('滤水+8 水分'); }
  const o = ORIGINS[state.origin] || ORIGINS.scavenger;
  const heal = 25 + (o.medBonus || 0);
  if (state.hp < state.hpMax && state.resources.med > 0) {
    state.resources.med -= 1;
    state.hp = Math.min(state.hpMax, state.hp + heal);
    parts.push(`急救包+${heal} 生命`);
  }
  pushLog(state, `就地补给：${parts.join(' · ')}。`);
  return true;
}

function defensePower(state) {
  const o = ORIGINS[state.origin] || ORIGINS.scavenger;
  return 8 + 8 * state.wall + 10 * (state.facilities.tower ? 1 : 0) +
    3 * (state.facilities.bench ? 1 : 0) + (o.defenseBonus || 0);
}

function survivalScore(state) {
  const modules = ['bench', 'collector', 'tower'].filter(k => state.facilities[k]).length;
  return state.hp + state.wall * 6 + modules * 4 + state.raidsRepelled * 2;
}

function finishDeath(state) {
  const d = state.day;
  const rating = d <= 2 ? '未被记起' : d <= 4 ? '灰峡无名' : d <= 6 ? '断在回执前' : '长夜无回音';
  state.ending = {
    kind: 'death',
    rating,
    title: '东岸没有收到任何东西',
    lines: [
      `ROVER-7 记录终止：流放第 ${d} ${state.phase}，流放者 A-07 生命归零。`,
      `死亡评级：${rating}。灰水城的名册上，这一栏仍是一划。`,
      '东岸接收站没有收到任何东西。灰峡的风会把火堆吹凉。',
      '点击任意导航按钮，重新选择一段过去。'
    ]
  };
  return true;
}

function finishSuccess(state) {
  const score = survivalScore(state);
  const rating = score >= 90 ? '完整回执' : score >= 70 ? '断续回执' : score >= 50 ? '微弱回执' : '仅存编号';
  state.ending = {
    kind: 'success',
    rating,
    title: '东岸接收站，记录已收到',
    lines: [
      `旧中继塔把脉冲送过灰峡。生存分 ${score}，评级：${rating}。`,
      `流放者 A-07 撑过第 7 夜，击退夜袭 ${state.raidsRepelled} 次。`,
      '灰水城不会收回判决，但东岸的名单上第一次有了你的名字。',
      '点击任意导航按钮，重新选择一段过去。'
    ]
  };
  return true;
}

/** 推进时间（bind:navLog）：白昼→黑夜→过夜结算→次日白昼；第 7 夜不可守夜绕过 */
export function advanceTime(state) {
  if (state.ending) return false;
  if (state.phase === '白昼') {
    state.phase = '黑夜';
    state.ap = NIGHT_AP;
    state.apMax = NIGHT_AP;
    applyHunger(state, 5, 6);
    pushLog(state, `第 ${state.day} 日暮色降临，AP 重置为 ${NIGHT_AP}。回营地，把火看住。`);
    if (state.hp <= 0) finishDeath(state);
    return true;
  }

  // 过夜：先结算夜袭，再进入次日
  const isFinalNight = state.day === MAX_DAY;
  const hasRaid = isFinalNight || RAID_NIGHTS.has(state.day);
  if (hasRaid) {
    const o = ORIGINS[state.origin] || ORIGINS.scavenger;
    const enemy = NIGHT_POWER[state.day - 1];
    const d = defensePower(state);
    const gun = state.resources.ammo9 > 0;
    if (gun) state.resources.ammo9 -= 1;
    const effective = gun ? d + 12 + (o.gunBonus || 0) : d - 4;
    const damage = gun && effective >= enemy ? 0 : Math.min(40, Math.max(0, Math.ceil(enemy - effective)));
    // 持枪迎击在有效战力 >= 敌方战力时可零伤击退；否则按差额受伤
    if (damage > 0) state.hp = Math.max(0, state.hp - damage);
    else state.raidsRepelled += 1;
    pushLog(state, isFinalNight
      ? `第 7 夜长夜兽潮（战力 ${enemy}）。东岸窗口已开，无法守夜绕过；${gun ? '持枪迎击' : '无弹迎击'}，有效战力 ${effective}，${damage ? `受创 -${damage} HP` : '成功击退'}。`
      : `第 ${state.day} 夜遭遇夜袭（战力 ${enemy}）。${gun ? '持枪迎击' : '无弹迎击'}，有效战力 ${effective}，${damage ? `受创 -${damage} HP` : '成功击退'}。`);
  } else {
    pushLog(state, `第 ${state.day} 夜平安。火堆没灭，营地还在。`);
  }

  if (state.facilities.collector) {
    state.resources.cleanWater += 1;
    pushLog(state, '集水器产出净水 +1。');
  }
  applyHunger(state, 8, 9);
  if (state.hp <= 0) { finishDeath(state); return true; }
  if (isFinalNight) { finishSuccess(state); return true; }

  state.day += 1;
  state.phase = '白昼';
  state.ap = DAY_AP;
  state.apMax = DAY_AP;
  return true;
}
