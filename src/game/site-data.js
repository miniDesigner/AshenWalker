/**
 * 灰烬行者 · ASHEN WALKER — 地点深入探索数据（玩法更新 V2.1）
 * 14 个目的地共 108 个探索点 = 30 个原剧情点（引擎 LOCATIONS.events）+ 78 个新增资源点。
 * 每地点点数 = 5 + danger（6–10）。资源点使用统一双选项模板，场景描述逐点独立。
 * 纯数据模块，无依赖，方便数据校验与重同步。
 */

export const RESOURCE_TYPES = Object.freeze({
  food: { label: '口粮', verb: '压缩口粮' },
  water: { label: '净水', verb: '未开封的净水' },
  med: { label: '急救包', verb: '急救包' },
  ammo: { label: '弹药', verb: '9mm 子弹' },
  scrap: { label: '废料', verb: '可用废料' },
  parts: { label: '元件', verb: '电子元件' },
  caps: { label: '瓶盖', verb: '水筹瓶盖' },
  /* V2.10 深层新增资源类型 */
  oldCloth: { label: '旧布', verb: '还能缝补的旧布' },
  weaponParts: { label: '武器零件', verb: '枪械零件' },
  pipe: { label: '铁管', verb: '可用的铁管' },
  wood: { label: '木头', verb: '干燥的木料' }
});

/** 按危险度 1–5 的资源点模板数值（策划案 §3.2） */
export const RESOURCE_RULES = Object.freeze({
  1: { success: 0.68, damage: 4, bonusCaps: 1 },
  2: { success: 0.61, damage: 6, bonusCaps: 2 },
  3: { success: 0.54, damage: 8, bonusCaps: 2 },
  4: { success: 0.47, damage: 10, bonusCaps: 3 },
  5: { success: 0.40, damage: 12, bonusCaps: 3 },
  /* V2.10 深层 Lv6–Lv10 校准初值（tools/sim-v210.mjs 回归） */
  6: { success: 0.36, damage: 13, bonusCaps: 4 },
  7: { success: 0.33, damage: 15, bonusCaps: 4 },
  8: { success: 0.30, damage: 17, bonusCaps: 4 },
  9: { success: 0.27, damage: 19, bonusCaps: 5 },
  10: { success: 0.24, damage: 21, bonusCaps: 5 }
});

/** 78 个资源探索点：id 同局内唯一，type 为主资源键，desc 为独立场景描述 */
export const EXTRA_POINTS = Object.freeze({
  construction: [
    { id: 'con-powerbox', name: '塔吊配电箱', type: 'parts', desc: '塔吊底座的配电箱被撬开过，接线柱上还剩几段铜线圈。风一吹，半截吊臂在头顶慢慢晃。' },
    { id: 'con-scaffold', name: '脚手架材料堆', type: 'scrap', desc: '脚手架拆下来的一半铁管码在墙根，管口结着灰白的泥。最底下压着几块还能用的钢板。' },
    { id: 'con-mixer', name: '搅拌机棚', type: 'parts', desc: '防雨棚塌了一角，搅拌机的控制盒泡过水，但壳子里还有两只没锈死的继电器。' },
    { id: 'con-watchroom', name: '工地值班室', type: 'caps', desc: '值班室门上的锁早被砸烂，桌上倒着一只搪瓷缸，抽屉缝里露出几枚当零钱收的瓶盖。' },
    { id: 'con-drain', name: '地基排水沟', type: 'scrap', desc: '排水沟里塞满了断钢筋和生锈的铁皮，水线以上有一截镀锌管还没被泥埋掉。' }
  ],
  school: [
    { id: 'sch-infirmary', name: '校医室', type: 'med', desc: '药柜玻璃碎了一地，绷带卷滚到床底。标着姓名的一只铁皮盒还锁在抽屉最里层。' },
    { id: 'sch-equipment', name: '体育器材室', type: 'scrap', desc: '跳箱和鞍马堆在门口，铁架子上挂着几根弯掉的标枪。墙角有几片厚实的金属垫板。' },
    { id: 'sch-library', name: '图书馆阅览室', type: 'food', desc: '书架像一排没牙的嘴，窗边的借阅登记簿早被潮气泡皱。最里面的柜子上了锁，柜顶却放着一只鼓鼓囊囊的旧背包。' },
    { id: 'sch-labcorridor', name: '实验楼走廊', type: 'parts', desc: '走廊尽头的仪器柜歪在墙上，碎试管之间夹着几只完好的接线端子和一小卷铜丝。' },
    { id: 'sch-stand', name: '操场看台下方', type: 'caps', desc: '看台底下的水泥隔间曾被当过小卖部，铁门上还留着褪色的价目表，地缝里卡着瓶盖。' }
  ],
  apartment: [
    { id: 'apt-502', name: '五楼 502 室', type: 'food', desc: '门虚掩着，厨房柜子里还剩两盒封口完好的饼干，灶台上留着一圈干掉的油渍。' },
    { id: 'apt-pump', name: '地下水泵房', type: 'parts', desc: '泵房里一片潮声，控制柜的面板被拆走，只剩下一排还能拧下来的阀门和铜接头。' },
    { id: 'apt-roofline', name: '楼顶晾衣台', type: 'water', desc: '铁丝上挂着几件褪色外套，一只塑料桶接了半桶雨水，桶沿结着一圈灰。' },
    { id: 'apt-shed', name: '电瓶车棚', type: 'scrap', desc: '几辆电瓶车歪成一片，车筐里塞满旧纸箱。拆开踏板下的铁皮，能摸到完整的车架钢。' },
    { id: 'apt-mailbox', name: '一楼信箱间', type: 'caps', desc: '信箱门大多被撬变形，深处积着一叠发霉的缴费单，夹层里混着几枚摩挲得发亮的瓶盖。' }
  ],
  military: [
    { id: 'mil-armory', name: '军械库门口', type: 'ammo', desc: '厚铁门被炸得向外鼓起，门后的木箱翻倒在地，散落的弹壳踩上去咔啦作响。' },
    { id: 'mil-barracks', name: '营房宿舍', type: 'caps', desc: '双层铁床一排排空着，床头柜里还有没来得及收走的饭票和几枚叠在一起的瓶盖。' },
    { id: 'mil-mess', name: '士兵食堂', type: 'food', desc: '不锈钢餐盘摞在窗口，后厨的密封储物柜里剩着几袋军用压缩口粮，封口还没破。' },
    { id: 'mil-fuel', name: '油料库', type: 'scrap', desc: '油桶早已空了，但铁架、法兰盘和一整卷耐油胶管还堆在墙边，沉得压手。' },
    { id: 'mil-wiregap', name: '铁丝网缺口', type: 'ammo', desc: '铁丝网被剪开一人宽的口子，泥里半埋着一只弹链盒，铜弹壳在灰里泛着暗光。' },
    { id: 'mil-culvert', name: '排水暗沟', type: 'parts', desc: '暗沟里流着浅浅的灰水，沟壁的电缆桥架上还挂着一小段没被拆走的军用接线盒。' },
    { id: 'mil-watchpost', name: '瞭望哨位', type: 'med', desc: '哨位玻璃上贴着褪色伪装网，折叠担架靠在墙角，一只急救包塞在座位底下。' },
    { id: 'mil-garage', name: '车库维修间', type: 'parts', desc: '举升机停在半高，工具墙上少了几把扳手，工作台抽屉里还有成排的保险丝和插头。' }
  ],
  gunshop: [
    { id: 'gun-counterdoor', name: '柜台后的铁门', type: 'ammo', desc: '柜台后的防弹门虚掩，货架底层一排未拆封的弹盒被顾客提前摸走了一半，还有几盒压在纸箱下。' },
    { id: 'gun-workbench', name: '维修工作台', type: 'parts', desc: '台钳夹着半截枪管，灯罩歪向一侧。抽屉里的弹簧、销钉和细铜刷被搅成一堆。' },
    { id: 'gun-attic', name: '阁楼储藏间', type: 'food', desc: '阁楼低矮闷热，旧靶纸卷成筒立在角落，一只露营背包里装着未过期的能量棒。' },
    { id: 'gun-safe', name: '楼梯下保险柜', type: 'caps', desc: '保险柜门被撬出一道缝，文件早被翻光，底层暗格却留着用小布袋装好的瓶盖。' },
    { id: 'gun-range', name: '地下试射道', type: 'ammo', desc: '试射道的防弹帘垂到地面，弹壳在排水槽里积了薄薄一层，靶架后还挂着两串备弹。' },
    { id: 'gun-backstore', name: '后门仓库', type: 'scrap', desc: '后门仓库堆着退货的枪盒和金属展架，拆开角铁还能凑出几段结实的方钢。' }
  ],
  supermarket: [
    { id: 'sup-register', name: '收银台', type: 'caps', desc: '收银机被砸扁了外壳，钱抽屉卡在半开的位置，角落里漏着一把散落的瓶盖。' },
    { id: 'sup-backstock', name: '后仓货架', type: 'food', desc: '后仓的纸箱塌了半边，最上层还剩两箱没被搬走的罐头，箱底已被压得发皱。' },
    { id: 'sup-fresh', name: '生鲜区', type: 'water', desc: '冷柜早停了电，化开的冰水积在槽里。货架尽头有几瓶没破封的瓶装水泡在纸箱中。' },
    { id: 'sup-staffroom', name: '员工休息室', type: 'med', desc: '更衣柜门开着，工服搭在椅背上，柜顶的铁盒里放着创可贴和一卷没拆的绷带。' },
    { id: 'sup-roof', name: '屋顶卸货平台', type: 'parts', desc: '卸货平台的传送带只剩铁骨，控制箱外壳锈穿了，里面还有一块完好的电路板。' }
  ],
  park: [
    { id: 'park-ticket', name: '儿童乐园售票亭', type: 'caps', desc: '售票亭的木窗钉着木板，窗台下藏着一只铁皮钱盒，锁扣已被撬歪。' },
    { id: 'park-toilet', name: '公共卫生间', type: 'water', desc: '洗手台的水龙头早不出水，清洁间里却立着半箱没用完的瓶装水和一桶漂白粉。' },
    { id: 'park-pavilion', name: '湖心亭', type: 'food', desc: '亭子的栏杆缺了一截，长椅下压着一只被遗忘的野餐篮，里面还有密封的饼干袋。' },
    { id: 'park-office', name: '公园管理房', type: 'parts', desc: '管理房里摊着泛黄的巡逻表，墙上的配电箱和旧对讲机座还留着能拆的零件。' }
  ],
  ruins: [
    { id: 'ruin-lobby', name: '一楼大厅前台', type: 'caps', desc: '大理石前台裂成两半，大厅里的登记簿被风翻着，抽屉深处滚出几枚瓶盖。' },
    { id: 'ruin-garage', name: '地下车库', type: 'scrap', desc: '几辆车叠在一起，轮胎全瘪了。承重柱旁的钢制护栏和铁皮挡板还算完整。' },
    { id: 'ruin-stairwell', name: '消防楼梯间', type: 'med', desc: '楼梯间的应急灯罩碎了，消防柜玻璃被砸开，担架旁还挂着一只未拆封的急救包。' },
    { id: 'ruin-archive', name: '档案室', type: 'parts', desc: '密集架倒向一侧，档案盒散了一地，备份磁带柜里夹着几盘读得出铜芯的接线盘。' },
    { id: 'ruin-druglab', name: '药物实验室', type: 'med', desc: '通风柜里摆着空试剂瓶，冰箱断电后门半开，保温箱里还有几支没失效的急救针剂。' },
    { id: 'ruin-server', name: '机房层', type: 'parts', desc: '机柜被拆得只剩骨架，地板下压着一捆没剪断的网线与两块带芯片的控制板。' },
    { id: 'ruin-roof', name: '天台设备间', type: 'scrap', desc: '空调外机被拆走大半，剩下的镀锌风管与角铁支架在风里轻轻震响。' }
  ],
  mutants: [
    { id: 'mut-shaft', name: '竖井入口', type: 'scrap', desc: '竖井口的铁栅栏被拱弯，焊死的轨道还斜插进灰里，拆下来的钢梁堆在井边。' },
    { id: 'mut-cistern', name: '蓄水池', type: 'water', desc: '蓄水池上盖着半块水泥板，水色发暗却还能过滤。角落摆着两只没被碰过的塑料水桶。' },
    { id: 'mut-cage', name: '铁栅隔间', type: 'parts', desc: '隔间的铁栅上挂着锈锁和断掉的铰链，墙缝里嵌着几只带线圈的旧传感器。' },
    { id: 'mut-subwaycar', name: '旧地铁车厢', type: 'food', desc: '车厢座椅被啃得露出海绵，行李架上一只锁扣完好的铝箱里还塞着几包压缩饼干。' },
    { id: 'mut-vent', name: '通风井', type: 'caps', desc: '通风井底部积着灰和羽毛，排水格栅下亮着几点金属反光，是被人藏起来的瓶盖。' },
    { id: 'mut-scrapheap', name: '废料堆', type: 'scrap', desc: '整条隧道的破金属都被拖到这里，压在最底下的钢筋和钢板还没被啃软。' },
    { id: 'mut-store', name: '储藏室', type: 'med', desc: '储藏室的密封门只开了一指宽，货架最上层有一只压着灰的急救箱，封条还没断。' },
    { id: 'mut-sleep', name: '沉睡区', type: 'ammo', desc: '干草和破毯铺了满地，呼吸声从深处起伏。一只遗落的弹匣卡在石缝里，不敢碰出声响。' }
  ],
  hospital: [
    { id: 'hos-er', name: '急诊大厅', type: 'med', desc: '分诊台翻倒在地，推车下的抽屉里还剩两卷纱布和一只没拆封的急救包。' },
    { id: 'hos-registration', name: '挂号处', type: 'caps', desc: '挂号窗口的玻璃只剩半扇，桌面零钱盘里混着瓶盖，窗口内侧还有一只钱袋。' },
    { id: 'hos-infusion', name: '输液室', type: 'water', desc: '输液架歪成一排，柜子底层立着几袋未开封的医用生理盐水，封口完好。' },
    { id: 'hos-inpatient', name: '住院部病房', type: 'food', desc: '床头柜里放着陪护留下的保温桶和两包未拆的营养粉，床单早被扯成了布条。' }
  ],
  mall: [
    { id: 'mall-clothing', name: '二楼服装店', type: 'caps', desc: '卷帘门只拉下一半，衣架上的外套早已褪成同一种灰。柜台后压着一只生锈的零钱盒；试衣间的帘子后面，有什么金属衣架轻轻碰了一下。' },
    { id: 'mall-sports', name: '三楼运动用品店', type: 'food', desc: '跑鞋散了一地，攀岩墙下的货架还挂着几包能量胶和压扁的能量棒，包装没破。' },
    { id: 'mall-bookstore', name: '三楼书店', type: 'parts', desc: '书架倒向中庭，收银台后的展示柜里有一台旧电子词典和几盒没拆的电池。' },
    { id: 'mall-appliance', name: '五楼家电城', type: 'parts', desc: '样机全被搬空，只剩墙上的线路板和柜底一箱未安装的遥控器、保险丝与连接线。' },
    { id: 'mall-basement', name: '地下一层仓库', type: 'water', desc: '仓库门半淹在灰水里，托盘上码着整箱瓶装水，外箱发胀，最里一排还没破封。' }
  ],
  residential: [
    { id: 'res-stairwell', name: '一号楼楼道', type: 'scrap', desc: '楼道里堆满被搬出来的旧家具，扶手被拆走一截，剩下几根还能撬下来的角铁。' },
    { id: 'res-roofterrace', name: '楼顶晾台', type: 'food', desc: '晾台上支着几张塑料棚，泡沫箱里种过葱，旁边一只密封桶里还留着晒干的挂面。' },
    { id: 'res-shop', name: '社区小卖部', type: 'food', desc: '卷帘门被撬起半人高，货架底层藏着几包没被翻到的方便面和一袋压缩饼干。' },
    { id: 'res-clubroom', name: '活动室', type: 'caps', desc: '麻将桌还摆着没收的牌，抽屉和旧饮水机后面攒着不少被人随手塞下的瓶盖。' },
    { id: 'res-shelter', name: '地下防空洞入口', type: 'parts', desc: '防空洞铁门锈得发红，门框上的应急照明线路和一只手摇发电机的外壳还挂在墙边。' }
  ],
  gang: [
    { id: 'gang-locker', name: '更衣室', type: 'ammo', desc: '铁皮柜一排排敞着，护膝和皮靴丢在地上，一只柜子深处塞着半盒散弹。' },
    { id: 'gang-tower', name: '铁皮瞭望台', type: 'ammo', desc: '瞭望台的沙袋被打穿了两处，射击位下压着弹箱，木板缝里卡满用过的弹壳。' },
    { id: 'gang-garage', name: '改装棚', type: 'parts', desc: '摩托车架在千斤顶上，焊机旁摊着线圈、继电器和半卷铜管，还能挑出不少好件。' },
    { id: 'gang-store', name: '仓库', type: 'food', desc: '成箱的罐头码到墙顶，最外一层被搬空了，靠里的托盘上仍封着几箱口粮。' },
    { id: 'gang-kitchen', name: '炊事区', type: 'food', desc: '柴油灶冷了很久，吊柜里挂着风干的肉条，铁桶底下压着两袋没开封的米。' },
    { id: 'gang-dorm', name: '宿舍', type: 'caps', desc: '铺位上留着卷起来的毯子，枕头下和铁床脚边的饼干盒里攒着赢来的瓶盖。' },
    { id: 'gang-kennel', name: '狗笼后侧', type: 'med', desc: '狗笼后面堆着空药瓶和破布，一只铁皮药箱被塞在砖缝里，里面还有绷带和止血粉。' }
  ],
  restaurant: [
    { id: 'rest-register', name: '收银台', type: 'caps', desc: '木收银抽屉歪在台面上，账本被油浸透，夹层里还压着几枚当找零留下的瓶盖。' },
    { id: 'rest-private', name: '二楼包间', type: 'food', desc: '圆桌上摆着没撤走的碗筷，柜子里的备用橱柜封着几包干货和未开封的酱菜。' },
    { id: 'rest-cellar', name: '地下酒窖', type: 'water', desc: '酒窖阴冷，架子上的瓶装水挨着几箱空酒瓶，最里侧还有两箱没动过的净水。' },
    { id: 'rest-lockroom', name: '员工更衣室', type: 'med', desc: '围裙挂在钩子上，储物柜里有一只厨房急救盒，创可贴和药棉还包在纸里。' }
  ]
});

/** 点位总数校验：14 地点，30 剧情点 + 78 资源点 = 108 */
export const EXTRA_POINT_IDS = Object.values(EXTRA_POINTS).flat().map(p => p.id);
