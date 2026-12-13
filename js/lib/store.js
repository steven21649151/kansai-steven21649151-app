// 關西 app 專用的 localStorage 包裝：所有 key 自動加上「kansai.」前綴。
//
// 為什麼要這樣：福岡 app 和關西 app 都放在 steven21649151.github.io 底下，
// 對瀏覽器來說是「同一個網站」，localStorage 與 IndexedDB 是共用的。
// 以前兩邊都用 'packing.xxx'、'ledger.cashWallet' 這類 key，關西 app 就會讀到福岡的打包勾選與現金錢包。
// 從 v1.1.0 起關西 app 只讀寫 kansai.* 的 key，福岡 app 的資料完全不碰。

export const LS_NS = 'kansai.';

export const store = {
  getItem(k) { return localStorage.getItem(LS_NS + k); },
  setItem(k, v) { localStorage.setItem(LS_NS + k, v); },
  removeItem(k) { localStorage.removeItem(LS_NS + k); },
};
