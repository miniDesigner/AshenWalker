const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  const accountId = `acc_${OPENID}`;
  try {
    const res = await db.collection('profiles').doc(accountId).get();
    return { ok: true, profile: res.data };
  } catch (e) {
    if (/not exist|DocumentNotFound/i.test(String(e && e.message || e))) return { ok: true, profile: null };
    throw e;
  }
};
