// 保存先（IndexedDB）の入れ物と、ブラウザの保存保護の状況。
// 入れ物は persist.js の Backend と同じ形（get / set / remove、すべて Promise）。
const STORE = 'kv';

// 1回の操作（トランザクション）を行い、書き込みの完了まで待つ
function transact(db, mode, fn) {
  return new Promise((resolve, reject) => {
    let tx;
    try { tx = db.transaction(STORE, mode); } catch (e) { reject(e); return; }
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('保存が中断されました'));
  });
}

// データベースを開く。IndexedDB が使えない・開けないときは reject する。
function openDb(name) {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined' || !indexedDB) { reject(new Error('IndexedDB が使えません')); return; }
    let req;
    try { req = indexedDB.open(name, 1); } catch (e) { reject(e); return; }
    req.onupgradeneeded = () => { req.result.createObjectStore(STORE); };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('保存先が、ほかの画面で使われています'));
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => db.close();   // 削除や更新を妨げない。次の操作で開き直す
      resolve(db);
    };
  });
}

export async function openIdbBackend(name = 'haiiro-ground') {
  let dbPromise = openDb(name);
  await dbPromise;   // 最初に開けなければ、ここで reject する
  // 接続が切れていたら（iPhoneでは、アプリが裏に回ったあとに起きることがある）、開き直して1回だけやり直す
  async function run(mode, fn) {
    for (let attempt = 0; ; attempt++) {
      try {
        return await transact(await dbPromise, mode, fn);
      } catch (e) {
        if (attempt >= 1) throw e;
        dbPromise = openDb(name);
      }
    }
  }
  return {
    async get(key) {
      const v = await run('readonly', s => s.get(key));
      return v === undefined ? null : v;
    },
    async set(key, text) { await run('readwrite', s => s.put(text, key)); },
    async remove(key) { await run('readwrite', s => s.delete(key)); },
  };
}

// ブラウザが保存データを消さないと約束しているか: granted（保護あり）/ denied / unsupported
export async function getPersistState() {
  try {
    if (!navigator.storage || !navigator.storage.persisted) return 'unsupported';
    return (await navigator.storage.persisted()) ? 'granted' : 'denied';
  } catch {
    return 'unsupported';
  }
}

// 保存データを消さないよう、ブラウザに頼む（断られても何もしない）
export async function requestPersist() {
  try {
    if (navigator.storage && navigator.storage.persist) await navigator.storage.persist();
  } catch { /* 何もしない */ }
}
