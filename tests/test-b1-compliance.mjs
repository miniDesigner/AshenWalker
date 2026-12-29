import test from 'node:test';
import assert from 'node:assert/strict';
import { HEALTH_ADVICE_TEXT, AGE_ICON_PATH, ageIconMinSize, ageIconLayout } from '../src/system/ComplianceSystem.js';
import { ICP_FILING_NO, ICP_ENTITY, icpFilingLayout } from '../src/system/IcpFiling.js';

test('B-1 健康游戏忠告全文逐字正确', () => {
  assert.equal(HEALTH_ADVICE_TEXT,
    '抵制不良游戏，拒绝盗版游戏。注意自我保护，谨防受骗上当。适度游戏益脑，沉迷游戏伤身。合理安排时间，享受健康生活。');
});

test('B-1 CADPA 8+ 官方原件与最小边长合规', () => {
  assert.match(AGE_ICON_PATH, /CADPA适龄提示_8\+_绿色_原件\.png$/);
  assert.equal(ageIconMinSize(430, 932), 43);
  const box = ageIconLayout(430, 932);
  assert.ok(box.w >= 43 && box.h >= 43);
  assert.equal(box.rating, '8+');
});

test('B-1 ICP 备案信息不照抄旧项目，且位于进度卡下方、忠告上方', () => {
  assert.match(ICP_FILING_NO, /待填/);
  assert.equal(ICP_ENTITY, '摩若游戏（广州）有限公司');
  const box = icpFilingLayout(430, 932, 700);
  assert.ok(box.y >= 706);
  assert.ok(box.y + box.lineHeight <= 932 - Math.max(96, 932 * 0.13) - 12);
});
