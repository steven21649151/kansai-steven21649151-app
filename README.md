# 關西六日 · 隨身 App

2027/3/1–3/6 大阪・奈良・京都六日行程的離線 PWA。架構沿用福岡 app（`fukuoka-steven21649151-app`），美術是「早春繪卷手帳」（櫻白和紙、韓紅、藍墨、梅枝、朱印；v1.2.0 起）。
開發用 `serve.ps1` 或 `python -m http.server 8080` 開，正式站是 GitHub Pages：
https://steven21649151.github.io/kansai-steven21649151-app/

## 內容從哪裡來

- `data/days.json`：逐日行程，依專案資料夾 `3月出國/10_詳細行程_v7.md`（12/13 版）
- `data/days_rain.json`：雨天版（D2 動物園 → 天守閣、D5 方案 B）
- `data/spots.json`：景點、餐廳、飯店（含大阪兩筆重複訂單提醒）
- `data/tips.json`、`packing.json`、`guides.json`、`phrases.json`：攻略、待辦打包、機場流程、日英字卡
- 行程改版時：改 `data/*.json`，有新字就跑 `tools/subset_fonts.py` 重做字型子集

## 開發

- 一般開發：`http://localhost:8080/`（**不會**註冊 Service Worker）
- 測離線：`http://localhost:8080/?sw=1`（註冊 SW；再到 DevTools 勾 Offline）

## 發佈流程

1. 改 `sw.js` 的 `APP_VERSION` 尾碼 +1，`version.json` 的 `app` 同步、`data` 填當下時間；動到新檔案就補進 `SHELL_ASSETS`
2. `git push` 到 main（GitHub Pages 一分鐘左右生效）
3. 等生效後在手機上開一次 App，看到「行程有更新」提示條點下去

**票券、記帳、手帳照片只存在手機裡**（IndexedDB），不會進 repo。

### 跟福岡 app 分開存（v1.1.0 起）

福岡 app 和這個 app 都在 `steven21649151.github.io` 底下，瀏覽器把它們當成同一個網站，
localStorage、IndexedDB、Cache Storage 都是共用的。所以：

- IndexedDB 用 `kansai`（不是 `fukuoka`），localStorage 一律走 `js/lib/store.js`（自動加 `kansai.` 前綴），**不要直接寫 `localStorage.xxx`**
- Service Worker 只清 `kansai-*` 開頭的舊快取，福岡的 `fukuoka-*` 不能動
- `js/lib/migrate.js` 第一次開會把 12/12 之後記的帳、手帳、票券從舊的共用資料庫搬過來，福岡的資料只讀不刪
- 首頁「預計總花費」讀 `data/days.json` 的 `budget`，每日右上的預算讀各天的 `costEstimate`；改行程預算時兩邊一起改GitHub Pages 是公開站，任何被 `git add` 進來的檔案都會公開。

## 外觀

- `css/tokens.css`：顏色、字級（只用 26／20／16／14／12，小膠囊 11）、間距（4／8／12／16／24）、圓角、陰影、深色「夜櫻」
- `css/notebook.css`：早春繪卷手帳的版面（頁首、膠囊分頁、路線點、時間軸、行程卡、今天要注意、小插圖）和內頁共用外觀
- `js/lib/icons.js`：全部圖示（內嵌 SVG 線條圖示）；畫面上殘留的 emoji 會被自動換成同一套圖示
- `js/lib/art.js`：梅枝和每天最下面的小插圖

## 字型

全部放 `fonts/`，SIL OFL 1.1（見 `fonts/OFL.txt`），不連 Google Fonts。來源是 npm 的 @fontsource 套件，`tools/subset_fonts.py` 會重新產生：

- 標題、分頁、時段、對話框、手帳疊字：霞鶩文楷 TC（`wenkai-tc-*.woff2`，Big5 常用字＋App 用到的字）
- 內文：Noto Sans TC（`noto-sans-tc-*.woff2`，只含 App 用到的字）
- 數字、時間、金額：Outfit（`outfit-*.woff2`）

## 照片

`photos/<景點 id>.jpg` 全部來自 Wikimedia Commons（CC BY／CC BY-SA／CC0），來源與授權在 `photos/CREDITS.json`，
景點頁照片右下角會標作者與授權。換照片後跑 `python tools/apply_credits.py` 更新 `data/spots.json`。
餐廳、飯店、伴手禮的照片是同類料理或附近街景的示意照，會標「示意照」。
