const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

async function ensureCollection(name) {
  try { await db.createCollection(name); } catch (e) {
    if (!/ResourceExist|already exists|Table exist/i.test(String(e && e.message || e))) throw e;
  }
}

exports.main = async () => {
  const { OPENID } = cloud.getWXContext();
  if (!OPENID) throw new Error('OPENID missing');
  await ensureCollection('accounts');
  await ensureCollection('profiles');
  const accountId = `acc_${OPENID}`;
  let record = null;
  try {
    const res = await db.collection('accounts').doc(accountId).get();
    record = res.data;
  } catch (e) {
    if (!/not exist|DocumentNotFound/i.test(String(e && e.message || e))) throw e;
  }
  if (!record) {
    record = { _id: accountId, accountId, uid: accountId, nickname: '', createdAt: Date.now() };
    await db.collection('accounts').add({ data: record });
  }
  // openid 仅云函数侧鉴权与派生，不写入客户端档案 / 统计
  return { accountId, uid: accountId, nickname: record.nickname || '', openid: OPENID, isNew: !record.createdAt };
};
