const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const COLLECTIONS = ['profiles', 'accounts', 'match_records'];

exports.main = async () => {
  const result = [];
  for (const name of COLLECTIONS) {
    try {
      await db.createCollection(name);
      result.push({ name, created: true });
    } catch (e) {
      const exists = /ResourceExist|already exists|Table exist/i.test(String(e && e.message || e));
      if (!exists) throw e;
      result.push({ name, created: false, exists: true });
    }
  }
  return { ok: true, collections: result };
};
