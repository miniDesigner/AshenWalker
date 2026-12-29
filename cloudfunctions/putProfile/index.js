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
  const { profile, expectedVersion } = event;
  if (!profile || typeof profile !== 'object') throw new Error('profile required');
  await ensureCollection('profiles');
  const nextVersion = (Number(expectedVersion) || 0) + 1;
  const doc = { ...profile, _id: accountId, accountId, version: nextVersion, updatedAt: Date.now() };
  delete doc.openid;
  delete doc.unionId;
  try {
    const existing = await db.collection('profiles').doc(accountId).get();
    if (expectedVersion !== undefined && Number(existing.data.version) !== Number(expectedVersion)) {
      return { ok: false, code: 409, serverProfile: existing.data };
    }
    await db.collection('profiles').doc(accountId).set({ data: doc });
  } catch (e) {
    if (!/not exist|DocumentNotFound/i.test(String(e && e.message || e))) throw e;
    await db.collection('profiles').add({ data: doc });
  }
  return { ok: true, version: nextVersion };
};
