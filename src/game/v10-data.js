/**
 * 灰烬行者 · ASHEN WALKER — V2.7–V2.10 总整合数据（档案 / 规模深度 / 新出身 / 整备协议 / 深层地图 / 隐藏图）
 * 纯数据模块：不依赖引擎，方便测试与静态校验。
 * 策划案来源：《游戏策划案 · 最新总整合版 V2.10》§2.4–§10。
 */

/* ---------- 流放深度 D1–D4 ---------- */
export const DEPTHS = {
  1: { id: 1, key: 'D1', name: '初流', days: 7, finalDay: 7, bossName: '长夜兽潮', bossPower: 61, unlocksOrigin: 'waterworker', desc: '7 日首次流放，第七夜发出信号。' },
  2: { id: 2, key: 'D2', name: '深井', days: 14, finalDay: 14, bossName: '井底母巢', bossPower: 66, unlocksOrigin: 'rustrunner', desc: '14 日，两次接收季；第 7 夜自动续行。' },
  3: { id: 3, key: 'D3', name: '回廊', days: 21, finalDay: 21, bossName: '回廊母体', bossPower: 76, unlocksOrigin: 'surveyor', desc: '21 日，三次接收季；最终夜回廊母体。' },
  4: { id: 4, key: 'D4', name: '长夜', days: 30, finalDay: 30, bossName: '长夜母潮', bossPower: 88, unlocksOrigin: 'nightwalker', desc: '30 日完整长局，最终夜长夜母潮。' }
};
export const DEPTH_ORDER = [1, 2, 3, 4];

/* ---------- 新四出身（D1–D4 最终日成功后解锁） ---------- */
export const ORIGINS_EXTRA = {
  waterworker: {
    id: 'waterworker', name: '水站工', en: 'WATERWORKS HAND', stamp: '水',
    quote: '「城里的水也是人一桶一桶抬上去的。」',
    perkName: '水站旧习', perkDesc: '每次饮用净水额外恢复 5 点水分（35 → 40）。',
    hp: 100, satiety: 70, hydration: 80,
    attrs: { con: 5, str: 4, agi: 6, per: 6 },
    kit: { food: 1, water: 4, med: 1, ammo: 2, scrap: 1, parts: 2, caps: 10 },
    bonus: { waterDrink: 5 },
    unlockDepth: 1, archivePoints: 15
  },
  rustrunner: {
    id: 'rustrunner', name: '铁锈帮逃徒', en: 'RUST GANG DESERTER', stamp: '锈',
    quote: '「我替他们记了三年账，账本最后记到了我头上。」',
    perkName: '旧账门路', perkDesc: '黑市购买口粮、净水、绷带、武器零件时单价 −1（最低 1）。',
    hp: 105, satiety: 65, hydration: 60,
    attrs: { con: 6, str: 6, agi: 5, per: 4 },
    kit: { food: 1, water: 1, med: 1, ammo: 6, scrap: 2, parts: 0, caps: 20 },
    bonus: { marketDiscount: 1 },
    unlockDepth: 2, archivePoints: 15
  },
  surveyor: {
    id: 'surveyor', name: '测绘员', en: 'SURVEYOR', stamp: '图',
    quote: '「旧城的每一条管廊，我都量过两遍。」',
    perkName: '旧测线', perkDesc: '首次抵达每个地点时，额外标出 1 个未探明资源点的主资源类型。',
    hp: 100, satiety: 65, hydration: 70,
    attrs: { con: 4, str: 4, agi: 6, per: 7 },
    kit: { food: 2, water: 2, med: 1, ammo: 3, scrap: 1, parts: 2, caps: 10 },
    bonus: { surveyMark: 1 },
    unlockDepth: 3, archivePoints: 15
  },
  nightwalker: {
    id: 'nightwalker', name: '长夜行者', en: 'LONG NIGHT WALKER', stamp: '夜',
    quote: '「三十个夜晚，我数着潮声过来的。」',
    perkName: '熬过长夜', perkDesc: '守夜的生命消耗由 8 降为 4；饱食、水分消耗不变。',
    hp: 105, satiety: 70, hydration: 65,
    attrs: { con: 6, str: 5, agi: 6, per: 4 },
    kit: { food: 1, water: 1, med: 1, ammo: 5, scrap: 1, parts: 2, caps: 8 },
    bonus: { watchHpCost: 4 },
    unlockDepth: 4, archivePoints: 15
  }
};
export const ORIGIN_ORDER_V10 = ['scav', 'deserter', 'medic', 'waterworker', 'rustrunner', 'surveyor', 'nightwalker'];
export const INITIAL_ORIGINS = ['scav', 'deserter', 'medic'];
export const ORIGIN_UNLOCK_DEPTH = { waterworker: 1, rustrunner: 2, surveyor: 3, nightwalker: 4 };

/* ---------- 整备协议（六种，共享库存，每局每种最多一个） ---------- */
export const PROTOCOLS = {
  oldWaterBottle: {
    id: 'oldWaterBottle', name: '旧水壶', unlock: { type: 'origin', key: 'scav' },
    desc: '净水 +1', costDesc: '瓶盖 −4', fx: { water: 1 }, cost: { caps: 4 }
  },
  spareShells: {
    id: 'spareShells', name: '备用弹壳', unlock: { type: 'origin', key: 'deserter' },
    desc: '9mm +2', costDesc: '瓶盖 −4', fx: { ammo: 2 }, cost: { caps: 4 }
  },
  medLayers: {
    id: 'medLayers', name: '药箱夹层', unlock: { type: 'origin', key: 'medic' },
    desc: '绷带 +1', costDesc: '瓶盖 −4', fx: { bandage: 1 }, cost: { caps: 4 }
  },
  dryRation: {
    id: 'dryRation', name: '压缩干粮', unlock: { type: 'rank', key: 2 },
    desc: '口粮 +1', costDesc: '净水 −1', fx: { food: 1 }, cost: { water: 1 }
  },
  foldedMap: {
    id: 'foldedMap', name: '折叠地图', unlock: { type: 'rank', key: 3 },
    desc: '首次抵达每个地点时随机标出 2 个未探明资源点的主资源类型', costDesc: '无直接资源代价', fx: {}, cost: {}
  },
  sewingKit: {
    id: 'sewingKit', name: '缝补工具', unlock: { type: 'rank', key: 4 },
    desc: '旧布 +1', costDesc: '瓶盖 −4', fx: { oldCloth: 1 }, cost: { caps: 4 }
  }
};
export const PROTOCOL_ORDER = ['oldWaterBottle', 'spareShells', 'medLayers', 'dryRation', 'foldedMap', 'sewingKit'];

/* ---------- 归档等级 R1–R10 ---------- */
export const R_THRESHOLDS = [0, 60, 160, 300, 480, 720, 1050, 1400, 1800, 2300];
export const R_META = [
  { rank: 1, title: '档案室', note: '档案室、六库与最佳记录；可用已解锁协议', slot: 1 },
  { rank: 2, title: '整备协议「压缩干粮」', note: '解锁压缩干粮', slot: 1 },
  { rank: 3, title: '整备协议「折叠地图」', note: '解锁折叠地图', slot: 1 },
  { rank: 4, title: '整备协议「缝补工具」', note: '解锁缝补工具', slot: 1 },
  { rank: 5, title: '第二个整备位', note: '最多携带 2 个协议', slot: 2 },
  { rank: 6, title: '归档员', note: '终端章、归档署记；不改数值', slot: 2 },
  { rank: 7, title: '第三个整备位', note: '最多携带 3 个协议', slot: 3 },
  { rank: 8, title: '深层归档员', note: '终端署记（展示）', slot: 3 },
  { rank: 9, title: '深行记录者', note: '旧档封套（展示）', slot: 3 },
  { rank: 10, title: '长夜归档员', note: '终端章（展示）；不自动等于 107/107', slot: 3 }
];

/* ---------- 107 条主档案：id 生成与分值 ---------- */
export const ARCHIVE_LIBS = [
  { key: 'loc', name: '旧城档案', init: 14, deep: 9, total: 23, label: '地点' },
  { key: 'monster', name: '怪物图鉴', init: 21, deep: 10, total: 31, label: '日间敌人' },
  { key: 'raid', name: '夜袭记录', init: 7, deep: 23, total: 30, label: '夜袭' },
  { key: 'ending', name: '结局回执', init: 8, deep: 3, total: 11, label: '结局' },
  { key: 'origin', name: '出身记录', init: 3, deep: 4, total: 7, label: '出身' },
  { key: 'bp', name: '图纸收藏', init: 5, deep: 0, total: 5, label: '图纸' }
];
export const ARCHIVE_TOTAL_POINTS = 1332;
export const ARCHIVE_INIT_POINTS = 693;

/* ---------- 深层九地点（Lv6–Lv10）：2 剧情 + (5+危险−2) 资源 ---------- */
const deepStory = (id, stamp, locName, title, narrative, aText, aFx, bText, bHint, bGoodFx, bGoodText, bBadFx, bBadText, p = 0.58) => ({
  id, stamp, category: 'explore', eyebrow: locName, title, narrative,
  options: [
    { text: aText, hint: '稳妥处理，必有收获', outcomes: [{ p: 1, result: { kind: 'info', stamp: '稳', title: aText.slice(0, 8), text: bHint ? `你按最稳妥的方式处理了「${title}」，没惊动更深的东西。` : '你稳妥地处理完，退回通道。', fx: aFx } }] },
    { text: bText, hint: `约 ${Math.round(p * 100)}% 成功；失败有伤`, outcomes: [
      { p, result: { kind: 'good', stamp: '深', title: '里层还有东西', text: bGoodText, fx: bGoodFx } },
      { p: Math.round((1 - p) * 100) / 100, result: { kind: 'bad', stamp: '伤', title: '通道塌了一段', text: bBadText, fx: bBadFx } }
    ] },
    { text: '记下位置，先退出去', hint: '保留此处 · 不额外消耗', outcomes: [{ p: 1, result: { kind: 'info', stamp: '退', title: '先记住这里', text: '你在入口做了个记号，退回主通道。深处有水滴声追着你走了几步。', fx: {} } }], leave: true }
  ]
});

const DEEP_LOC_SPECS = [
  { id: 'pump', code: 'E1', name: '地下泵房', stamp: '泵', danger: 6, layer: 'deep', layerName: '深井层', col: 0, row: 0, recDay: 8,
    desc: '深井线的入口。旧泵机还在低频空转，湿冷的管道像一排没合上的肋骨。',
    loot: '净水 · 旧布 · 元件 · 急救包',
    res: [['冷却水阀', 'water'], ['值班记录柜', 'parts'], ['泵机地沟', 'oldCloth'], ['滤芯堆', 'water'], ['应急药柜', 'med'], ['旧管线井', 'pipe'], ['检修工具箱', 'parts'], ['废铁泵壳', 'scrap'], ['值班室铁柜', 'wood']],
    story: [
      ['泵机还在转', '泵房最里面的主机还在转，皮带轮慢得几乎看不出在动。配电柜背后有一只应急药柜，旁边的记录本上写着一行“别碰三号阀”。',
        '只拿药柜里的东西', { med: 2 }, '拆下三号阀后面的铜芯', '可能还有好件，但阀体随时会崩', { parts: 2, caps: 4 }, '你拆下铜芯，水压立刻从接头缝里喷出来，你踩着水退回了通道。', { hp: -8, parts: 1 }, '阀体突然崩开，冷水糊了一脸，只来得及抓出一只铜接头。'],
      ['没过脚踝的回水', '泵房排水口堵着，回水漫过脚踝。水面下漂着一只封着口的塑料桶，墙上的铁架还拴着一卷没拆过的旧布。',
        '只捞水线上的旧布', { oldCloth: 2 }, '蹚水把塑料桶拖过来', '水里看不清有什么，但桶里肯定还有东西', { water: 2, caps: 3 }, '桶里是两瓶没开封的净水，桶底还压着几枚瓶盖。水凉得刺骨，但值得。', { hp: -6, water: 1 }, '桶底有破口，拖上来只剩一瓶，你的小腿被水下的铁片划开一道。']
    ] },
  { id: 'filter', code: 'E2', name: '滤池检修层', stamp: '滤', danger: 7, layer: 'deep', layerName: '深井层', col: 1, row: 0, recDay: 8,
    desc: '旧滤站维护层。沉淀池里的水早就不流了，滤料结成灰白的硬壳，走上去像踩着一层薄冰。',
    loot: '净水 · 武器零件 · 废铁 · 瓶盖',
    res: [['一号沉淀池', 'water'], ['滤芯更换间', 'parts'], ['加药间柜子', 'weaponParts'], ['检修通道', 'oldCloth'], ['集泥斗', 'scrap'], ['采样台', 'parts'], ['备件货架', 'pipe'], ['值班铺位', 'wood'], ['排水闸口', 'caps'], ['备用水箱', 'water']],
    story: [
      ['加药间的密封柜', '加药间的门被水汽泡得发胀，柜门上贴着褪色的危险品标签。柜子没锁，里面是几盒干净的采样瓶和一小箱工具。',
        '只拿表面完好的玻璃瓶', { water: 2 }, '打开柜门深处的小铁箱', '可能装着维修件，但柜体已经被锈蚀空了', { weaponParts: 2, caps: 5 }, '铁箱里是两截完好的枪管坯和一小袋瓶盖，足够回营地做点东西。', { hp: -9, weaponParts: 1 }, '柜体整面向下塌，你被压在门板下，只护住一截枪管坯。'],
      ['滤池底下的反光', '一排滤池都空了，池底结着黑泥。第三格的池底有什么在闪光，旁边还堆着拆下来的旧铁件。',
        '把池边的散铁先捡走', { scrap: 3, parts: 1 }, '下到池底把反光的东西捞上来', '池泥很深，但很可能是别人落下的弹药箱', { ammo: 3, caps: 4 }, '是个压扁的弹盒，里面还有三发可用子弹，盒底压着瓶盖。', { hp: -10, ammo: 1 }, '泥里有碎玻璃，你摸到一发子弹就爬了上来。']
    ] },
  { id: 'shelter', code: 'E3', name: '沉降避难所', stamp: '避', danger: 7, layer: 'deep', layerName: '深井层', col: 2, row: 0, recDay: 8,
    desc: '整座防空避难所向一侧沉了半米，应急灯早灭，走廊尽头能看到被压弯的钢制门框。',
    loot: '急救包 · 净水 · 旧布 · 瓶盖',
    res: [['应急物资柜', 'med'], ['滤水储罐', 'water'], ['折叠床整齐叠着旧毯', 'oldCloth'], ['配电小间', 'parts'], ['值班弹药柜', 'ammo'], ['储料间', 'wood'], ['通风井', 'pipe'], ['废弃设备堆', 'scrap'], ['避难所小卖部', 'caps'], ['医护角', 'med']],
    story: [
      ['应急物资柜的暗格', '墙上的应急物资柜被人翻过，但最下层的暗格还封着蜡。旁边躺着一具旧担架，帆布还能用。',
        '只拿暗格外的旧毯', { oldCloth: 2 }, '割开蜡封的暗格', '蜡封完好，里面不太可能被人动过', { med: 2, bandage: 2, caps: 4 }, '暗格里是两只没拆封的急救包和一卷绷带，还有一小把备用瓶盖。', { hp: -7, med: 1 }, '暗格的铁皮边很利，你划破了手才把门抠开，只拿到一个急救包。'],
      ['沉下去的西侧走廊', '西侧走廊地面偏低，积水没过脚背，天花板的管线垂到水面上。水面上浮着一只密封箱。',
        '把靠墙的管路拆下来', { pipe: 2, scrap: 1 }, '把密封箱拖到高处打开', '箱子进水了，里面也许还有能用的东西', { weaponParts: 1, parts: 2 }, '箱里的枪件有些锈，但还能拆出零件，旁边还有几颗完好的继电器。', { hp: -6, parts: 1 }, '箱子在水里散开，你只捞到几只零件。']
    ] },
  { id: 'corridor', code: 'F1', name: '灰水回廊', stamp: '廊', danger: 8, layer: 'corridor', layerName: '回廊层', col: 0, row: 1, recDay: 15,
    desc: '连接深井与中枢的老式管廊，只够两人并排走。管壁上结着盐霜，每隔十几步就有一道半降的闸门。',
    loot: '弹药 · 武器零件 · 废铁 · 瓶盖',
    res: [['管廊配电箱', 'parts'], ['闸门维修格', 'weaponParts'], ['废料堆放点', 'scrap'], ['壁挂消防柜', 'med'], ['管壁储气罐', 'pipe'], ['废弃巡逻车', 'ammo'], ['管线保温层', 'oldCloth'], ['应急净水口', 'water'], ['值班间壁柜', 'food'], ['收费素口', 'caps'], ['管道暗井', 'weaponParts']],
    story: [
      ['半降的闸门', '第二道闸门卡在半空，门下堆着前人的丢弃物：空瓶、破布，还有一只上了锁的检修箱。',
        '只捡闸门边的散件', { scrap: 2, parts: 1 }, '用管钳别开检修箱', '箱子是枪械维修用的，但别在闸门下可能被砸', { weaponParts: 2, caps: 6 }, '箱里是两盒枪件和一小堆瓶盖，你赶在闸门又沉下一寸前退了出来。', { hp: -9, weaponParts: 1 }, '闸门突然下沉卡住你的肩膀，你丢下箱子才脱身，只抓出一个零件盒。'],
      ['管壁上的旧测线图', '管廊墙上钉着一张发黄的测线图，旁边挂着一只铁皮文件夹，纸页被潮气泡得起皱，但封皮上的编号还清楚。',
        '把能看懂的数字抄下来', { parts: 2 }, '拆下文件夹后面的铁盒', '不知道是谁藏在那里的东西', { ammo: 2, caps: 5 }, '铁盒里是几发备用子弹和瓶盖，像是巡线工给自己留的后手。', { hp: -5, caps: 2 }, '铁盒背面钉得很死，你用力过猛，手背蹭掉一块皮。']
    ] },
  { id: 'quarantine', code: 'F2', name: '隔离带', stamp: '隔', danger: 8, layer: 'corridor', layerName: '回廊层', col: 1, row: 1, recDay: 15,
    desc: '城区与滤站之间的隔离区。铁丝网和消毒棚连成一排，喷淋头早不出水，地上的消毒池干得发白。',
    loot: '急救包 · 弹药 · 废铁 · 瓶盖',
    res: [['消毒棚药柜', 'med'], ['隔离宿舍', 'oldCloth'], ['检查站值班室', 'ammo'], ['铁丝网破口', 'scrap'], ['消毒设备间', 'parts'], ['备件棚', 'pipe'], ['物资暂存棚', 'food'], ['喷淋泵房', 'water'], ['临时仓库', 'weaponParts'], ['缴获品柜', 'caps'], ['废弃担架堆', 'wood']],
    story: [
      ['检查站的缴获柜', '检查站里还立着一只铁皮缴获柜，柜门锁着，门板上被人用粉笔写过“值班员钥匙在抽屉”。',
        '只拿消毒棚里的药品', { med: 2 }, '撬开缴获柜', '里面可能都是被扣下的家伙', { ammo: 4, weaponParts: 1, caps: 4 }, '柜里有四发子弹、一盒枪件和几枚瓶盖，消毒袋还封着口。', { hp: -8, ammo: 2 }, '柜锁弹开时弹到你的眉骨，你捂着脸摸出两发子弹就退了出来。'],
      ['隔离带尽头的消毒车', '一辆旧消毒车歪在路边，罐体还封着，后厢里散着几只密封袋和一套工具。',
        '拿走密封袋里的旧布', { oldCloth: 3 }, '打开罐体阀门接点清水', '罐里可能还存着消毒水，但阀门一开就不好关', { water: 3, caps: 4 }, '罐底沉着一层清水，你灌了三瓶，还在工具箱里翻出几枚瓶盖。', { hp: -6, water: 1 }, '阀门回弹喷了你一身，只接了一瓶水。']
    ] },
  { id: 'hub', code: 'F3', name: '滤站中枢', stamp: '枢', danger: 9, layer: 'corridor', layerName: '回廊层', col: 2, row: 1, recDay: 15,
    desc: '老滤站的控制核心。成排的仪表盘还亮着几盏红灯，操作台前的椅子转了一半，像有人刚起身离开。',
    loot: '武器零件 · 弹药 · 元件 · 瓶盖',
    res: [['主控面板', 'parts'], ['仪表检修柜', 'weaponParts'], ['备件库', 'pipe'], ['核心泵组', 'scrap'], ['值班弹药库', 'ammo'], ['应急水箱', 'water'], ['值班室冰箱', 'food'], ['旧控制室', 'oldCloth'], ['内线电话间', 'caps'], ['维生柜', 'med'], ['图纸柜', 'weaponParts'], ['配电母线间', 'parts']],
    story: [
      ['主控台下的抽屉', '主控台最下层的抽屉还能拉开，里面是一摞没填完的巡检表、一盒保险管和一张写着密码的便签。',
        '拿走便签和散落元件', { parts: 3 }, '按便签上的密码打开旁边的备件柜', '柜门是电控锁，但电池已经快没电了', { weaponParts: 2, ammo: 3 }, '备件柜弹开，里面是两盒枪件和三发子弹，像是专门给值班员留的。', { hp: -9, parts: 1 }, '电控锁卡死，你用力扯开面板时被电弧打了一下，只抓出几个元件。'],
      ['运行中的指示牌', '仪表盘上有一块红色指示牌还在闪，下方是一只小检修门，门缝里透出暖黄的光。',
        '记录仪表数据就走', { parts: 2, caps: 3 }, '打开检修门看里面', '也许只是继电器，但暖光不像', { med: 2, weaponParts: 1 }, '门后是个临时休息角：急救包、几盒零件和一把瓶盖，有人在这里过了很久。', { hp: -7, med: 1 }, '门后电线短路，冒出的火星烫了你的手，你只抢出一只急救包。']
    ] },
  { id: 'pier', code: 'G1', name: '东岸栈桥', stamp: '桥', danger: 9, layer: 'longnight', layerName: '长夜层', col: 0, row: 2, recDay: 22,
    desc: '通往东岸方向的旧栈桥。桥面木板缺了大半，桥墩缠着退潮留下的水草，远处灰蒙蒙的天际线没有灯。',
    loot: '净水 · 弹药 · 瓶盖 · 急救包',
    res: [['桥头仓库', 'ammo'], ['缆桩工具棚', 'weaponParts'], ['救生艇柜', 'med'], ['桥墩料箱', 'pipe'], ['旧渔具铺', 'food'], ['潮间带杂物堆', 'oldCloth'], ['栈桥值班亭', 'caps'], ['淡水箱', 'water'], ['船用发动机', 'scrap'], ['导航灯箱', 'parts'], ['桥尾暗格', 'ammo'], ['落水货物', 'wood']],
    story: [
      ['桥头的缆绳箱', '桥头堆着几只缠满缆绳的木箱，最底下一只箱子的铁扣还泛着新油光，像是前不久才被人动过。',
        '拿走松动的缆绳和旧布', { oldCloth: 2, wood: 1 }, '挪开上面的箱子看箱底', '下面压着的东西一定有人特意藏过', { ammo: 3, caps: 8 }, '箱底是一只油布包，里面是三发子弹和一把瓶盖，油布还能接着用。', { hp: -10, ammo: 1 }, '木箱码得比想象中松，倒下来压住了你的腿，你只抓出一发子弹。'],
      ['栈桥中段的缺口', '栈桥中段塌了两块板，缺口下面漂着一只绑着绳子的塑料桶，桶盖半开。',
        '在缺口边把散落的木板收了', { wood: 2, scrap: 1 }, '顺着绳子把桶拉上来', '桶可能装着补给，也可能已经进水', { water: 2, med: 1, caps: 4 }, '桶里是一包急救包和两瓶净水，桶底还有几枚瓶盖。', { hp: -8, water: 1 }, '绳子一拉就断，桶沉下去前你只捞到一瓶水。']
    ] },
  { id: 'dock', code: 'G2', name: '旧船坞', stamp: '坞', danger: 10, layer: 'longnight', layerName: '长夜层', col: 1, row: 2, recDay: 22,
    desc: '长夜潮下的旧船坞。船台上一艘没修完的铁壳船歪着，龙骨下积着黑水，风穿过船腹发出低哨。',
    loot: '武器零件 · 弹药 · 急救包 · 瓶盖',
    res: [['船台工具柜', 'weaponParts'], ['仓库弹药箱', 'ammo'], ['船医室', 'med'], ['船台废铁', 'scrap'], ['木料堆', 'wood'], ['旧帆布库', 'oldCloth'], ['油管架', 'pipe'], ['船长室', 'caps'], ['淡水舱', 'water'], ['绞盘配电间', 'parts'], ['棚屋储粮', 'food'], ['底舱货箱', 'weaponParts'], ['坞槽暗格', 'ammo']],
    story: [
      ['没修完的铁壳船', '铁壳船的舱门歪着，里面像被当成了临时仓库。船医室的门半开，船长室的桌上还压着一只公文包。',
        '只取船医室门口的药箱', { med: 2 }, '翻进船长室拿公文包', '包里可能有值钱的东西，但船体不太稳', { caps: 12, weaponParts: 2 }, '包里有十二枚瓶盖和两盒枪件，还夹着一张潮汐表。', { hp: -11, caps: 4 }, '你刚够到包，船身就歪了一下，你摔在舱壁上，只抓出几枚瓶盖。'],
      ['底舱的货箱', '底舱积水齐膝，角落里堆着几只没拆的货箱，水面漂着一层油花，靠里的箱盖上印着枪械零件编号。',
        '把靠梯子的木箱拆了', { wood: 3, scrap: 1 }, '蹚进底舱开出深处的货箱', '很深，而且水里可能有漏电', { weaponParts: 3, ammo: 2 }, '箱里是整整三盒枪件和两发子弹，油纸包得严严实实。', { hp: -12, weaponParts: 1 }, '水下电线漏电，你麻了半边身子才爬回来，只拖出一盒枪件。']
    ] },
  { id: 'tide', code: 'G3', name: '潮下泵室', stamp: '潮', danger: 10, layer: 'longnight', layerName: '长夜层', col: 2, row: 2, recDay: 22,
    desc: '最终长夜线的主要深处。整座泵室浸在潮水线以下，墙上的水位线停在半人高，应急灯还亮着一盏。',
    loot: '急救包 · 武器零件 · 弹药 · 瓶盖',
    res: [['主控配电柜', 'parts'], ['应急电源间', 'weaponParts'], ['密封药柜', 'med'], ['泵组检修井', 'scrap'], ['防水弹药箱', 'ammo'], ['物资柜', 'food'], ['储水舱', 'water'], ['值班睡袋架', 'oldCloth'], ['备件铁架', 'pipe'], ['备用木箱', 'wood'], ['潮位记录台', 'caps'], ['暗舱入口', 'weaponParts'], ['水下储物格', 'med']],
    story: [
      ['应急灯下的记录台', '泵室中央的记录台上摊着潮位表，桌肚里塞着一只防水箱和半卷绷带。',
        '只拿桌上的防水物资', { water: 2, oldCloth: 1 }, '打开记录台后面的暗舱门', '门后还有一间更小的舱室，不知道进了多少水', { med: 2, weaponParts: 2, caps: 6 }, '暗舱里是值班员的私人储物间：急救包、枪件和一小袋瓶盖。', { hp: -10, med: 1 }, '暗舱门突然回弹，你被夹住手腕，只拖出一只急救包。'],
      ['水位还在涨的检修井', '泵组检修井里水声不断，井口的铁梯上挂着别人落下的工具袋，袋口露出枪件和弹盒。',
        '拆走井口边的备件架', { pipe: 2, scrap: 1 }, '顺着铁梯下井取工具袋', '水正在慢慢涨，下去得快回得也快', { ammo: 4, weaponParts: 2 }, '工具袋里有四发子弹和两盒枪件，你赶在水漫上胸口前爬了回来。', { hp: -13, ammo: 1 }, '井水涨得比预想中快，你呛了几口，只抢出一发子弹。']
    ] }
];

function buildDeepLocations() {
  const locs = [];
  const points = {};
  for (const spec of DEEP_LOC_SPECS) {
    const [s1, s2] = spec.story;
    const events = [
      deepStory(`${spec.id}-s1`, 'a', spec.name, s1[0], s1[1], s1[2], s1[3], s1[4], s1[5], s1[6], s1[7], s1[8], s1[9], 0.6),
      deepStory(`${spec.id}-s2`, 'b', spec.name, s2[0], s2[1], s2[2], s2[3], s2[4], s2[5], s2[6], s2[7], s2[8], s2[9], 0.55)
    ];
    locs.push({
      id: spec.id, name: spec.name, en: spec.code, stamp: spec.stamp, tone: 'deep',
      col: spec.col, row: spec.row, code: spec.code, danger: spec.danger,
      layer: spec.layer, layerName: spec.layerName, recommendDay: spec.recDay,
      loot: spec.loot, desc: spec.desc, events, deep: true
    });
    points[spec.id] = spec.res.map(([name, type], i) => ({
      id: `${spec.id}-r${i + 1}`, name, type,
      desc: `${spec.name}的${name}。${spec.desc.split('。')[0]}。你在这里能翻出些用得上的东西。`
    }));
  }
  return { locs, points };
}
const _deep = buildDeepLocations();
export const DEEP_LOCATIONS = _deep.locs;
export const DEEP_POINTS = _deep.points;
export const DEEP_POINT_COUNT = Object.values(DEEP_POINTS).reduce((n, a) => n + a.length, 0);

/* ---------- 深层十个日间敌人 Lv6–Lv10（本次校准值，见 tools/sim-v210.mjs） ---------- */
export const DEEP_ENEMIES = {
  giantRat6: {
    id: 'giantRat6', name: '井壁巨鼠', level: 6, family: 'rat', familyLabel: '鼠类', danger: 6,
    hp: 66, atk: 35, initiative: 9, attackType: 'melee', attackLabel: '撕咬', trait: '贴壁奔袭，血厚牙利',
    text: '一只比狗还大的老鼠贴着井壁冲下来，爪子上挂着湿泥。', drops: { parts: 1, caps: 6 }, partsChance: 0.3, thorn: false
  },
  shellBug6: {
    id: 'shellBug6', name: '滤壳盲虫', level: 6, family: 'insect', familyLabel: '虫类', danger: 6,
    hp: 52, atk: 31, initiative: 8, attackType: 'melee', attackLabel: '颚咬', trait: '壳硬、眼盲、靠震动扑人',
    text: '滤池里爬出一只拳头大的盲虫，壳上还沾着滤料硬块。', drops: { caps: 5, parts: 1 }, partsChance: 0.3
  },
  pumpGuard7: {
    id: 'pumpGuard7', name: '泵层看守', level: 7, family: 'raider', familyLabel: '掠夺者', danger: 7,
    hp: 92,atk: 38, initiative: 5, attackType: 'gun', attackLabel: '远程枪击', trait: '占着泵层通道收过路费',
    text: '泵层通道口亮起一束手电光，有人把枪口架在管线上。', drops: { ammo: 2, caps: 10 }, blueprintChance: 0.08
  },
  saltMutant7: {
    id: 'saltMutant7', name: '盐蚀变种人', level: 7, family: 'mutant', familyLabel: '变种人', danger: 7,
    hp: 108,atk: 40, initiative: 4, attackType: 'slash', attackLabel: '劈砍', trait: '皮肤结着盐壳，动作迟缓却耐打',
    text: '回廊潮湿的尽头站着一个人形，半边身子覆着白花花的盐壳。', drops: { med: 1, parts: 1, caps: 8 }, blueprintChance: 0.12
  },
  corridorBeetle8: {
    id: 'corridorBeetle8', name: '回廊甲虫', level: 8, family: 'insect', familyLabel: '虫类', danger: 8,
    hp: 80,atk: 41, initiative: 8, attackType: 'melee', attackLabel: '甲壳冲撞', trait: '成群出没，壳上有棱',
    text: '管廊深处传来硬壳刮擦管壁的声音，一只甲虫正堵在道上。', drops: { parts: 2 }, partsChance: 0.3
  },
  corridorChimera8: {
    id: 'corridorChimera8', name: '回廊奇美拉', level: 8, family: 'chimera', familyLabel: '奇美拉类', danger: 8,
    hp: 134, initiative: 7, attackType: 'melee', attackLabel: '爪击', boss: true, trait: '生着两套牙口的嵌合体，远程喷吐酸液',
    text: '回廊的阴影里挤出一团不成形的躯体，两副牙口同时张开。', drops: { med: 1, weaponParts: 1, caps: 14 }, blueprintChance: 0.35,
    skills: [
      { id: 'claw', name: '爪击', type: 'melee', damage: 36, weight: 60, canBlock: true, canCounter: true, armorRule: 'normal', hits: 1 },
      { id: 'acid', name: '酸液吐息', type: 'ranged', damage: 30, weight: 40, canBlock: false, canCounter: false, armorRule: 'half', hits: 1 }
    ]
  },
  hubGunner9: {
    id: 'hubGunner9', name: '中枢枪卫', level: 9, family: 'raider', familyLabel: '掠夺者', danger: 9,
    hp: 126, atk: 45, initiative: 5, attackType: 'gun', attackLabel: '远程枪击', trait: '守着中枢通道的老兵，枪法很稳',
    text: '中枢过道口有人影半蹲在仪表台后，枪口对着你的方向。', drops: { ammo: 3, caps: 12 }, blueprintChance: 0.08
  },
  hubPriest9: {
    id: 'hubPriest9', name: '中枢司祭', level: 9, family: 'mutant', familyLabel: '变种人', danger: 9,
    hp: 130, atk: 46, initiative: 4, attackType: 'slash', attackLabel: '劈砍', trait: '把滤站当圣所看守，皮糙肉厚',
    text: '主控室前的阴影里立着一个披着线缆的人形，手里攥着一截磨亮的钢管。', drops: { med: 2, parts: 2, caps: 10 }, blueprintChance: 0.12
  },
  nightRat10: {
    id: 'nightRat10', name: '长夜鼠母', level: 10, family: 'rat', familyLabel: '鼠类', danger: 10,
    hp: 118, atk: 46, initiative: 9, attackType: 'melee', attackLabel: '撕咬', trait: '长夜层最凶的鼠王',
    text: '一只小车大小的母鼠从桥墩阴影里踱出来，身后跟着一串红眼。', drops: { parts: 3, caps: 12 }, partsChance: 0.4
  },
  tideMother10: {
    id: 'tideMother10', name: '潮下母虫', level: 10, family: 'insect', familyLabel: '虫类', danger: 10,
    hp: 134, atk: 46, initiative: 8, attackType: 'melee', attackLabel: '颚咬', trait: '潮下巢群的母体，甲壳极厚',
    text: '泵室的水面裂开，一只覆满藤壶的巨虫慢慢抬起了上半身。', drops: { med: 2, parts: 2, caps: 12 }, partsChance: 0.4
  }
};

/* ---------- 首周犬类 / 拾荒者修订（V2.10 §6.1）与等级闪避补充 ---------- */
export const FIRST_WEEK_EXTRA = {
  dog1: {
    id: 'dog1', name: '野狗', level: 1, family: 'dog', familyLabel: '犬类', danger: 1,
    hp: 5, atk: 4, initiative: 9, attackType: 'bite', attackLabel: '撕咬', trait: '先手高、闪避高、血薄',
    text: '一条瘦得肋骨分明的野狗从破车后钻出来，喉咙里滚着低吼。', drops: { caps: 2 }, partsChance: 0
  },
  dog2: {
    id: 'dog2', name: '变异犬', level: 2, family: 'dog', familyLabel: '犬类', danger: 2,
    hp: 9, atk: 7, initiative: 9, attackType: 'bite', attackLabel: '撕咬', trait: '先手与闪避都比同级高',
    text: '变异犬的脊背拱起一道不自然的弧线，嘴角滴着浑浊的涎。', drops: { caps: 3, parts: 1 }, partsChance: 0.25
  },
  scav2: {
    id: 'scav2', name: '拾荒者', level: 2, family: 'raider', familyLabel: '掠夺者', danger: 2,
    hp: 11, atk: 6, initiative: 5, attackType: 'melee', attackLabel: '铁管敲击', trait: '低阶人形，不持枪',
    text: '一个背着破布袋的拾荒者举着铁管拦在路中间，眼睛盯着你的行囊。', drops: { caps: 4 }, blueprintChance: 0
  }
};
export const LEVEL_DODGE_EXTRA = { 6: 0.28, 7: 0.30, 8: 0.32, 9: 0.34, 10: 0.36 };
export const FAMILY_LABELS_EXTRA = { dog: '犬类' };
export const ENEMY_POOLS_EXTRA = {
  6: { giantRat6: 50, shellBug6: 50 },
  7: { pumpGuard7: 45, saltMutant7: 55 },
  8: { corridorBeetle8: 55, corridorChimera8: 45 },
  9: { hubGunner9: 55, hubPriest9: 45 },
  10: { nightRat10: 50, tideMother10: 50 }
};
/* 首周 Lv1/Lv2 池修订（犬类 + 拾荒者） */
export const FIRST_POOLS_V10 = {
  1: { rat1: 45, roach1: 35, dog1: 20 },
  2: { rat2: 40, roach2: 30, dog2: 15, scav2: 15 }
};

/* ---------- 夜间 30 场夜袭（D1 前 7 + 深层 23） ---------- */
export const NIGHT_RAIDS = [
  { id: 'raid1', tag: 'beast', name: '夜行豺犬', power: 15, loot: { food: 1, caps: 4 }, line: '三只瘦得脱形的豺犬绕着营地打转。它们不叫，只用鼻子嗅着火堆后面的味道。' },
  { id: 'raid2', tag: 'beast', name: '拾荒犬群', power: 20, loot: { parts: 1, caps: 6 }, line: '趁夜来的是更大的犬群。最前面那只的左耳缺了一块，像一枚旧硬币。' },
  { id: 'raid3', tag: 'human', name: '流窜掠夺者', power: 27, loot: { ammo: 1, caps: 8 }, line: '两块铁皮之后亮起一点烟头似的红光。有人压着嗓子说：把吃的和瓶子都扔出来。' },
  { id: 'raid4', tag: 'human', name: '掠夺者斥候', power: 34, loot: { caps: 12, parts: 1 }, line: '他先割断了营地外的一段铁丝，然后才来敲墙。铁管敲在铁皮上的声音，一下一下，很有耐心。' },
  { id: 'raid5', tag: 'human', name: '铁锈帮打手', power: 41, loot: { caps: 14, parts: 1, ammo: 1 }, line: '来的是铁锈帮的人。他们把摩托车停在上风口，熄了火，像一群准备拆房子的野狗。' },
  { id: 'raid6', tag: 'human', name: '掠夺者小队', power: 49, loot: { caps: 18, parts: 1, ammo: 2 }, line: '最少有三个人。东西两侧都有脚步声，有人踩得铁皮吱呀作响，故意让你听见。' },
  { id: 'raid7', tag: 'final', name: '长夜兽潮', power: 61, loot: { caps: 25, parts: 2, med: 1 }, line: '第七夜，所有声音一起来了。犬群、掠夺者、更远处看不清的东西——它们像是约好了，要在天亮前把这座小堡垒从灰峡上抹掉。' },
  /* 第 8–14 夜（D2 深井） */
  { id: 'raid8', tag: 'deep', name: '井阶鼠群', power: 34, loot: { caps: 6, parts: 1 }, line: '台阶下涌上来一层灰影，爪子刮着水泥，像雨点落在铁皮上。' },
  { id: 'raid9', tag: 'deep', name: '沉井拾荒团', power: 38, loot: { caps: 8, parts: 1 }, line: '一伙人拖着钩竿从沉降区摸过来，嘴里喊着要分你的水。' },
  { id: 'raid10', tag: 'deep', name: '泵房守夜人', power: 42, loot: { ammo: 1, caps: 8 }, line: '泵房方向传来手电光，有人端着枪来查“谁占了他们的地盘”。' },
  { id: 'raid11', tag: 'deep', name: '盐蚀掠夺者', power: 46, loot: { caps: 10, ammo: 1 }, line: '盐壳裹着靴底的脚步声越来越近，来的人比上次多。' },
  { id: 'raid12', tag: 'deep', name: '盲潮虫群', power: 50, loot: { parts: 2, caps: 6 }, line: '墙根开始窸窸窣窣，第一批盲虫已经爬上了外围的铁丝网。' },
  { id: 'raid13', tag: 'deep', name: '深井清道夫', power: 55, loot: { caps: 12, parts: 2, med: 1 }, line: '一个裹着防水布的高大身影领着虫群走来，手里拖着铁钩。' },
  { id: 'raid14', tag: 'final', name: '井底母巢', power: 66, loot: { caps: 30, parts: 3, med: 2 }, line: '第十四夜，整口深井都在震动。母巢从井底升上来，潮水似的小东西漫过了墙根。' },
  /* 第 15–21 夜（D3 回廊） */
  { id: 'raid15', tag: 'deep', name: '回廊鼠群', power: 50, loot: { caps: 8, parts: 1 }, line: '管廊里传出成片的抓挠声，鼠群顺着管线涌到了营地外。' },
  { id: 'raid16', tag: 'deep', name: '锈带佣兵', power: 54, loot: { ammo: 2, caps: 10 }, line: '几个胸口绑着锈铁片的佣兵占住了上风口的掩体，朝这边喊价。' },
  { id: 'raid17', tag: 'deep', name: '中枢巡卫', power: 58, loot: { caps: 12, ammo: 1 }, line: '巡卫的哨声在回廊里折了两个弯，脚步声整齐得不像流民。' },
  { id: 'raid18', tag: 'deep', name: '盐蚀司祭', power: 62, loot: { med: 2, caps: 10 }, line: '一个披着线缆的人形走在最前面，身后跟着沉默的巢民。' },
  { id: 'raid19', tag: 'deep', name: '管廊奇美拉', power: 66, loot: { parts: 2, weaponParts: 1, caps: 12 }, line: '管廊深处传来两副牙口同时咬合的声音，铁皮墙被撞得直颤。' },
  { id: 'raid20', tag: 'deep', name: '中枢清道夫', power: 70, loot: { caps: 14, parts: 2, med: 2 }, line: '清道夫拖着铁钩和成串的虫笼，把营地围了半圈。' },
  { id: 'raid21', tag: 'final', name: '回廊母体', power: 76, loot: { caps: 34, parts: 3, med: 2, ammo: 2 }, line: '第二十一夜，回廊的管壁同时震响。母体从主控室方向挤出来，把所有能动的都赶到了你的墙外。' },
  /* 第 22–30 夜（D4 长夜） */
  { id: 'raid22', tag: 'deep', name: '潮下鼠群', power: 62, loot: { caps: 10, parts: 2 }, line: '退潮后的洼地里钻出密密麻麻的鼠群，顺着栈桥残板涌来。' },
  { id: 'raid23', tag: 'deep', name: '长夜掠夺团', power: 66, loot: { caps: 12, ammo: 2 }, line: '一伙人划着破艇靠岸，领头的手里提着一盏煤油灯。' },
  { id: 'raid24', tag: 'deep', name: '东岸截杀队', power: 70, loot: { ammo: 2, caps: 14 }, line: '有人不想让任何信号活着发往东岸。他们带着长枪和缴来的军用电台。' },
  { id: 'raid25', tag: 'deep', name: '深巢使', power: 73, loot: { med: 2, parts: 2, caps: 12 }, line: '一个披着甲壳的高大巢民举着骨杖，身后是整片沉默的巢群。' },
  { id: 'raid26', tag: 'deep', name: '潮蚀战母', power: 76, loot: { caps: 16, parts: 3, med: 2 }, line: '战母带着成群的甲虫从码头阴影里压过来，甲壳上还滴着潮水。' },
  { id: 'raid27', tag: 'deep', name: '断桥奇美拉', power: 79, loot: { weaponParts: 2, parts: 2, caps: 16 }, line: '断桥的钢梁上伏着一团巨大的影子，两种叫声一高一低地叠在一起。' },
  { id: 'raid28', tag: 'deep', name: '潮下虫潮', power: 82, loot: { parts: 3, med: 2, caps: 18 }, line: '潮水退去的地方，整片地面都在动。虫潮漫过第一道墙了。' },
  { id: 'raid29', tag: 'deep', name: '墨潮群', power: 85, loot: { caps: 20, med: 2, weaponParts: 1 }, line: '天空压得很低，一大片黑色从潮线方向漫过来，不像任何一种活物。' },
  { id: 'raid30', tag: 'final', name: '长夜母潮', power: 88, loot: { caps: 40, med: 3, weaponParts: 2, ammo: 3 }, line: '第三十夜，潮水、虫群、鼠群和叫不出名字的东西一起到了。你站在最后一段墙后，火把已经快烧完。' }
];
export const RAID_CHANCE_D1_SHORT = [0.45, 0.58, 0.68, 0.78, 0.87, 0.93, 1];
export const RAID_CHANCE_DEEP = {
  8: [0.55, 0.65, 0.73, 0.82, 0.90, 0.95, 1],
  15: [0.60, 0.68, 0.76, 0.84, 0.92, 0.96, 1],
  22: [0.65, 0.72, 0.79, 0.86, 0.90, 0.94, 0.97, 0.99, 1]
};
export const WALL_COSTS_V10 = [2, 2, 3, 3, 4, 4, 5, 5];
export const WALL_MAX_V10 = 8;

/* ---------- 隐藏地图 H1–H5 ---------- */
export const HIDDEN_MARKS = [
  { key: 'C1_mailbox', pointId: 'apt-mailbox', locId: 'apartment', name: 'C1 公寓 · 一楼信箱间' },
  { key: 'B3_register', pointId: 'hos-registration', locId: 'hospital', name: 'B3 医院 · 挂号处' },
  { key: 'D3_activity', pointId: 'res-clubroom', locId: 'residential', name: 'D3 居民区 · 活动室' }
];
export const HIDDEN_MAPS = {
  H1: {
    id: 'H1', name: '滤站暗渠', origin: 'waterworker', guard: 'hubGunner9', guardLabel: '中枢枪卫 Lv9',
    chest: { water: 2, oldCloth: 2 }, chestLabel: '净水 ×2、旧布 ×2',
    exclusive: { origin: 'waterworker', label: '水站工 · 关旧泵', fx: { water: 2 }, desc: '额外净水 ×2' },
    points: ['暗渠闸口', '旧泵维修台', '滤网尽头'], desc: '滤站底下的维修暗渠，只有水站的人才摸得清闸口方向。'
  },
  H2: {
    id: 'H2', name: '地铁检修环', origin: 'surveyor', guard: 'corridorChimera8', guardLabel: '回廊奇美拉 Lv8',
    chest: { ammo: 4, weaponParts: 1 }, chestLabel: '9mm ×4、武器零件 ×1',
    exclusive: { origin: 'surveyor', label: '测绘员 · 抄旧测线', fx: { weaponParts: 1 }, desc: '额外武器零件 ×1' },
    points: ['检修环入口', '旧测线标桩', '环线岔口'], desc: '围着旧地铁检修通道的一圈环形暗道，测绘员的图纸上有它的标号。'
  },
  H3: {
    id: 'H3', name: '铁锈帮地库', origin: 'rustrunner', guard: 'hubPriest9', guardLabel: '中枢司祭 Lv9',
    chest: { caps: 20, bandage: 2 }, chestLabel: '瓶盖 ×20、绷带 ×2',
    exclusive: { origin: 'rustrunner', label: '铁锈帮逃徒 · 旧账换货', fx: { caps: 20 }, desc: '额外瓶盖 ×20' },
    points: ['地库铁门', '旧账房', '货架暗格'], desc: '铁锈帮藏账本和私货的地库，外人只知道门在哪，不知道里面怎么走。'
  },
  H4: {
    id: 'H4', name: '潮下听潮室', origin: 'nightwalker', guard: 'nightRat10', guardLabel: '长夜鼠母 Lv10',
    chest: { med: 1, food: 2 }, chestLabel: '急救包 ×1、口粮 ×2',
    exclusive: { origin: 'nightwalker', label: '长夜行者 · 听潮辨位', fx: { bandage: 2 }, desc: '额外绷带 ×2' },
    points: ['潮声入口', '听潮台', '退潮舱'], desc: '潮线以下的一间旧观测室，只有熬过长夜的人听得懂潮声里的路。'
  },
  H5: {
    id: 'H5', name: '无籍者暗道', origin: null, guard: 'tideMother10', guardLabel: '潮下母虫 Lv10',
    chest: { oldCloth: 2, parts: 2 }, chestLabel: '旧布 ×2、元件 ×2',
    exclusive: null,
    points: ['信箱暗门', '暗道岔路', '藏身处'], desc: '无籍者自己挖出来的暗道，三处记号指向同一扇门。'
  }
};
export const HIDDEN_ORDER = ['H1', 'H2', 'H3', 'H4', 'H5'];
export const HIDDEN_MARK_IDS = HIDDEN_MARKS.map(m => m.key);

/* ---------- 软限制（V2.10 §4） ---------- */
export const SOFT = {
  pryHp: -4,
  craftNoBench: { scrap: 3, wood: 1 },
  craftNoBlueprint: { scrap: 2, wood: 1 },
  craftBothExtra: { scrap: 5, wood: 2 },
  stopBleedHeal: 4,
  restHealBase: 10,
  marketMarkup: 1.5,
  marketRound: 5
};

/* ---------- 静态校验 ---------- */
export const V10_COUNTS = {
  locations: 14 + DEEP_LOCATIONS.length,
  regularPoints: 227,
  resourcePoints: 78 + DEEP_POINT_COUNT,
  deepStory: 18,
  deepResources: 101,
  enemies: 21 + 10,
  raids: NIGHT_RAIDS.length,
  origins: 7,
  blueprints: 5,
  archiveTotal: 23 + 31 + 30 + 11 + 7 + 5
};
