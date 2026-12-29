const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

async function ensureCollection(name) {
  try { await db.createCollection(name); } catch (e) {
    if (!/ResourceExist|already exists|Table exist/i.test(String(e && e.message || e))) throw e;
  }
}

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  const accountId = `acc_${OPENID}`;
  const record = event.record || {};
  await ensureCollection('match_records');
  const res = await db.collection('match_records').add({
    data: { ...record, accountId, player_id: `wx_${accountId}`, createdAt: Date.now() }
  });
  return { ok: true, recordId: res._id };
};
