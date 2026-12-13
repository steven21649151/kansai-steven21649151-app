// 一次性搬移：把「關西 app 自己的」資料從跟福岡 app 共用的舊位置搬到關西專用的位置。
//
// 背景：福岡 app 與關西 app 都在 steven21649151.github.io 底下（同一個網站），
// v1.0.x 的關西 app 沿用了福岡的 IndexedDB 名稱 'fukuoka' 和沒有前綴的 localStorage key，
// 所以一打開就看到福岡的記帳、手帳、票券、打包勾選、現金錢包。
//
// 規則：
//   1. 福岡的資料一筆都不刪、不改（福岡 app 還要用）。這裡只「讀」舊位置。
//   2. 只搬 12/12（關西 app 上線那天，台灣時間）之後建立的記錄，或日期落在關西行程期間的記錄。
//      福岡行程是 2026/10，舊記錄全部早於這天，所以不會被搬過來。
//   3. 打包清單只搬福岡清單沒有的項目（兩邊同 id 的勾選分不出是誰勾的，就從頭來）。
//   4. 只跑一次（kansai.migrated = '2'）。搬移失敗不擋 App，下次開再試。

import { store } from './store.js';
import { putLedger, putJournal, putTicket, getAllLedger, getAllJournal, getAllTickets } from './db.js';

const DONE_FLAG = 'migrated';
const DONE_VALUE = '2';
const OLD_DB = 'fukuoka';

// 關西 app 上線：2026-12-12 00:00 台灣時間
const CUTOFF_MS = Date.UTC(2026, 11, 11, 16, 0, 0);
const CUTOFF_ISO = new Date(CUTOFF_MS).toISOString();
const CUTOFF_DATE = '2026-12-12';

// 兩邊打包清單都有的 id：勾選狀態分不出是哪個 app 勾的，不搬
const SHARED_PACKING_IDS = new Set([
  'pk-insurance', 'pk-vjw', 'pk-cash', 'pk-app-pwa', 'pk-app-tts', 'pk-app-maps', 'pk-app-translate',
  'pk-passport', 'pk-passport-copy', 'pk-vjw-qr', 'pk-insurance-doc', 'pk-powerbank', 'pk-umbrella',
  'pk-coins', 'pk-charger', 'pk-wallet', 'pk-meds', 'pk-hanky', 'pk-clothes', 'pk-shoes', 'pk-socks',
  'pk-toiletries', 'pk-ecobag', 'pk-on-export',
]);

// 單純的偏好設定，兩邊一樣也沒關係 → 照搬
const PREF_KEYS = ['theme', 'phrases.lang', 'jrn.autoSave'];

export async function migrateOnce({ timeoutMs = 4000 } = {}) {
  try { if (store.getItem(DONE_FLAG) === DONE_VALUE) return { skipped: true }; } catch { return { skipped: true }; }

  const result = { ledger: 0, journal: 0, tickets: 0, packing: 0 };
  try {
    migrateLocalStorage(result);
    await withTimeout(migrateIndexedDB(result), timeoutMs);
    store.setItem(DONE_FLAG, DONE_VALUE);
    return result;
  } catch (e) {
    console.warn('[migrate] 舊資料搬移沒完成，下次開 App 再試', e);
    return { error: String(e && e.message || e) };
  }
}

function migrateLocalStorage(result) {
  for (const k of PREF_KEYS) {
    const v = localStorage.getItem(k);
    if (v != null && store.getItem(k) == null) store.setItem(k, v);
  }
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k || !k.startsWith('packing.')) continue;
    const id = k.slice('packing.'.length);
    if (SHARED_PACKING_IDS.has(id)) continue;
    if (store.getItem(k) == null) { store.setItem(k, localStorage.getItem(k)); result.packing++; }
  }
}

const isNew = {
  ledger: (r) => (Number(r.ts) || 0) >= CUTOFF_MS || (!r.ts && String(r.date || '') >= CUTOFF_DATE),
  journal: (r) => String(r.createdAt || '') >= CUTOFF_ISO,
  tickets: (r) => String(r.createdAt || '') >= CUTOFF_ISO,
};

async function migrateIndexedDB(result) {
  if (!('indexedDB' in window)) return;
  // 舊資料庫根本不存在就不要去開（開了反而會建出一個空的 'fukuoka'，害福岡 app 之後建表失敗）
  if (indexedDB.databases) {
    const list = await indexedDB.databases();
    if (!list.some(d => d.name === OLD_DB)) return;
  }
  const old = await openExisting(OLD_DB);
  if (!old) return;
  try {
    const plan = [
      ['ledger',  putLedger,  getAllLedger],
      ['journal', putJournal, getAllJournal],
      ['tickets', putTicket,  getAllTickets],
    ];
    for (const [name, put, getAll] of plan) {
      if (!old.objectStoreNames.contains(name)) continue;
      const rows = await readAll(old, name);
      const pick = rows.filter(r => r && r.id && isNew[name](r));
      if (!pick.length) continue;
      const have = new Set((await getAll()).map(r => r.id));
      for (const r of pick) {
        if (have.has(r.id)) continue;
        await put(r);
        result[name]++;
      }
    }
  } finally {
    old.close();
  }
}

// 只開「已經存在」的資料庫；不存在時會觸發 upgradeneeded → 直接中止，不留下空殼
function openExisting(name) {
  return new Promise((resolve) => {
    let req;
    try { req = indexedDB.open(name); } catch { resolve(null); return; }
    let aborted = false;
    req.onupgradeneeded = () => { aborted = true; try { req.transaction.abort(); } catch {} };
    req.onsuccess = () => { if (aborted) { req.result.close(); resolve(null); } else resolve(req.result); };
    req.onerror = (e) => { e.preventDefault?.(); resolve(null); };
    req.onblocked = () => resolve(null);
  });
}

function readAll(db, storeName) {
  return new Promise((resolve, reject) => {
    const r = db.transaction(storeName, 'readonly').objectStore(storeName).getAll();
    r.onsuccess = () => resolve(r.result || []);
    r.onerror = () => reject(r.error);
  });
}

function withTimeout(p, ms) {
  return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
}
