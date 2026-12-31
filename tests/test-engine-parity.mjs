// 对标核验：规则引擎与 ashwalker.html 的核心数据、数值与流程一致
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/game/engine.js';

// 固定随机数，避免随机遭遇/掉落干扰对标断言
const __origRandom = Math.random;
test.before(() => { Math.random = () => 0.99; });
test.after(() => { Math.random = __origRandom; });

test('核心常量与数据规模对标 ashwalker.html', () => {
  assert.equal(E.MAX_DAY, 7);
  assert.equal(E.AP_DAY, 3);
  assert.equal(E.AP_NIGHT, 2);
  assert.equal(E.WALL_MAX, 4);
  assert.deepEqual(E.WALL_COSTS, [2, 2, 3, 3]);
  assert.deepEqual(E.RAID_CHANCE, [0.45, 0.58, 0.68, 0.78, 0.87, 0.93, 1]);
  assert.deepEqual(E.ORIGIN_ORDER, ['scav', 'deserter', 'medic', 'waterworker', 'rustrunner', 'surveyor', 'nightwalker']);
  assert.equal(E.WEATHERS.length, 4);
  assert.equal(E.LOCATIONS.length, 23, '地表 14 + 深层 9');
  assert.equal(E.LOCATIONS.reduce((n, l) => n + l.events.length, 0), 48, '地表 30 + 深层 18 剧情点');
  assert.equal(E.NIGHT_ENEMIES.length, 30, '首周 7 + 深层 23');
  assert.equal(E.NIGHT_ENEMIES[6].name, '长夜兽潮');
  assert.equal(E.NIGHT_ENEMIES[29].name, '长夜母潮');
  assert.deepEqual(Object.keys(E.BUILDINGS), ['bench', 'collector', 'tower']);
});

test('三种出身的初始数值与被动对标', () => {
  assert.equal(E.ORIGINS.scav.hp, 100);
  assert.equal(E.ORIGINS.scav.bonus.scrap, 1);
  assert.equal(E.ORIGINS.deserter.hp, 110);
  assert.equal(E.ORIGINS.deserter.bonus.defense, 4);
  assert.equal(E.ORIGINS.medic.hp, 95);
  assert.equal(E.ORIGINS.medic.bonus.heal, 15);
});

test('探索流程：出发扣 1 AP 与天气消耗，进入站点后首点免费并可结算', () => {
  E.setState(E.createState('scav'));
  const st = E.getState();
  const ap0 = st.ap, sat0 = st.satiety, hyd0 = st.hydration;
  E.doExplore('restaurant');
  assert.equal(st.ap, ap0 - 1);
  assert.equal(st.satiety, sat0 - 8); // dry 天气 extraSat=0
  assert.equal(st.hydration, hyd0 - 11); // dry 天气 extraHyd=3
  assert.equal(st.ui.stage.type, 'site'); // V2.1 地点深入：先抵达探索点列表
  assert.equal(st.ui.stage.locId, 'restaurant');
  assert.equal(st.ui.stage.firstFree, true);
  E.chooseSitePoint('rest-kitchen');
  assert.equal(st.ap, ap0 - 1, '首点已含在路程中，不额外扣 AP');
  assert.equal(st.ui.stage.type, 'event');
  assert.equal(st.ui.stage.event.locId, 'restaurant');
  assert.ok(st.ui.stage.event.options.length >= 2);
  E.chooseEventOption(0);
  assert.equal(st.ui.stage.type, 'result');
  assert.equal(st.ui.stage.next, 'siteContinue');
  E.handleContinue();
  assert.equal(st.ui.stage.type, 'site');
  assert.equal(st.ui.stage.firstFree, false);
  E.leaveSite();
  assert.equal(st.ui.stage.type, 'camp');
});

test('23 个地点均可定位且带事件与危险等级（1–10）', () => {
  for (const loc of E.LOCATIONS) {
    assert.equal(E.locationById(loc.id), loc);
    assert.ok(loc.events.length > 0, `${loc.name} 缺少事件`);
    assert.ok(loc.danger >= 1 && loc.danger <= 10);
    assert.ok(loc.desc && loc.loot);
  }
});

test('存档序列化与恢复保留阶段与资源', () => {
  const store = new Map();
  E.configureEngine({
    storage: {
      getItem: k => store.has(k) ? store.get(k) : null,
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: k => store.delete(k)
    }
  });
  E.setState(E.createState('medic'));
  E.getState().scrap = 7;
  E.saveGame();
  const loaded = E.loadGame();
  assert.equal(loaded.origin, 'medic');
  assert.equal(loaded.scrap, 7);
  assert.equal(loaded.day, 1);
});
