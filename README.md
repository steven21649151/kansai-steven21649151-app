# 關西六日 · 隨身 App

2027/3/1–3/6 大阪・奈良・京都六日行程的離線 PWA。架構沿用福岡 app（`fukuoka-steven21649151-app`），美術是「早春繪卷手帳」（櫻白和紙、韓紅、藍墨、梅枝、朱印；v1.2.0 起），v1.5.0 加上會動的六日繪卷、集印帳和御神籤。
開發用 `serve.ps1` 或 `python -m http.server 8080` 開，正式站是 GitHub Pages：
https://steven21649151.github.io/kansai-steven21649151-app/

## 內容從哪裡來

- `data/days.json`：逐日行程，依專案資料夾 `3月出國/10_詳細行程_v11.md`（1/1 版）
- `data/days_rain.json`：雨天版（D2 動物園 → 天守閣、D5 方案 B）
- `data/spots.json`：景點、餐廳、飯店（含大阪兩筆重複訂單提醒）
- `data/tips.json`、`packing.json`、`guides.json`、`phrases.json`：攻略、待辦打包、機場流程、日英字卡
- 行程改版時：改 `data/*.json`，有新字就跑 `tools/subset_fonts.py` 重做字型子集

## 開發

- 一般開發：`http://localhost:8080/`（**不會**註冊 Service Worker）
- 測離線：`http://localhost:8080/?sw=1`（註冊 SW；再到 DevTools 勾 Offline）

## 發佈流程

1. 改 `sw.js` 的 `APP_VERSION` 尾碼 +1，`version.json` 的 `app` 同步、`data` 填當下時間；動到新檔案就補進 `SHELL_ASSETS`
   （開 App 就會用到的模組，也補進 `index.html` 的 `modulepreload`）
2. `git push` 到 main（GitHub Pages 一分鐘左右生效）
3. 等生效後在手機上開一次 App，看到「行程有更新」提示條點下去

**票券、記帳、手帳照片只存在手機裡**（IndexedDB），不會進 repo。

### 跟福岡 app 分開存（v1.1.0 起）

福岡 app 和這個 app 都在 `steven21649151.github.io` 底下，瀏覽器把它們當成同一個網站，
localStorage、IndexedDB、Cache Storage 都是共用的。所以：

- IndexedDB 用 `kansai`（不是 `fukuoka`），localStorage 一律走 `js/lib/store.js`（自動加 `kansai.` 前綴），**不要直接寫 `localStorage.xxx`**
- Service Worker 只清 `kansai-*` 開頭的舊快取，福岡的 `fukuoka-*` 不能動
- `js/lib/migrate.js` 第一次開會把 12/12 之後記的帳、手帳、票券從舊的共用資料庫搬過來，福岡的資料只讀不刪
- 首頁「預計總花費」讀 `data/days.json` 的 `budget`，每日頭卡的「行程預估」讀各天的 `costEstimate`；改行程預算時兩邊一起改
- 記帳頁的「今天行程預估」「每天平均可花」和帳務分析的「行程預估」也都從 `costEstimate` 算（`js/lib/budget.js`），不要另外寫固定的每日預算

GitHub Pages 是公開站，任何被 `git add` 進來的檔案都會公開。

## 外觀

- `css/tokens.css`：顏色、字級（只用 26／20／16／14／12，小膠囊 11）、間距（4／8／12／16／24）、圓角、陰影、深色「夜櫻」
- `css/notebook.css`：早春繪卷手帳的版面（頁首、膠囊分頁、路線點、時間軸、行程卡、今天要注意、小插圖）和內頁共用外觀
- `css/washi.css`：卡片的和紙質感（v1.7.0 起，最後載入）。紙片只有紙紋、很淡的紙邊和柔和陰影，不畫深色框；**可以按的東西才有框線**。新增卡片類的容器時，把 class 補進這個檔的清單
- 行程卡只留一種強調（v1.8.0 起）：左邊的類型色條。標題不畫螢光筆、航班交通空檔不畫虛線框；開始時間只寫在時間軸，卡片裡寫「到幾點」；背景花紋只留在頁首附近
- 只有圖示的按鈕一律加 2～4 字短標籤，點擊範圍至少 44px（行程卡的 `.act`、交通列的 `.mapmini`、蓋印位的 `.st-l`）
- 小工具頁的分組在 `js/views/tools.js` 的 `GROUPS`；頁首插畫是 `js/lib/panorama.js` 的 `toolsScene()`
- `tools/make_washi.py`：產生 `img/washi-light.webp`、`img/washi-dark.webp`，要改紙紋濃淡才需要跑（要 pillow、numpy）；換了圖一樣要升版本號
- `js/lib/icons.js`：圖示的入口 `ic()`；畫面上殘留的 emoji 會被自動換成同一套圖示
- `js/lib/icons_brush.js`（v1.10.0 起）：自己畫的手繪和風圖示，主線 1.8＋加粗的幾筆 2.4。看得到的圖示都在這裡，少見的編輯、分享圖示才留在 `icons.js`
- `css/kippu.css`、`js/lib/kippu.js`（v1.10.0 起）：電車、地鐵、公車、嵐電的列做成車票。**路線顏色和判斷規則只在 `kippu.js` 的 `LINES`**；走路、寄行李和說明灰字不在車票裡
- `js/lib/art.js`：梅枝和每天最下面的小插圖

## 動態效果（v1.5.0 起）

設定頁的「動態效果」有四級，記在 `kansai.fx`，畫面上是 `<html data-fx="off|a|b|c">`；預設值是 `js/lib/fx.js` 的 `DEFAULT_LEVEL`（12/24 選定「適中」）。

| 等級 | 內容 |
| --- | --- |
| 關閉 off | 沒有動畫；左右滑一樣能換天 |
| 低調 a | 新的一天像紙推進來、打開和換天時飄幾片花瓣就停；頁首沒有長卷 |
| 適中 b | 頁首六日長卷、捲軸換天、櫻花或細雨、蓋印動畫、夜櫻燈光 |
| 華麗 c | 再加開場、天色跟著時間、長卷分層視差（手機傾斜也會動）、小旅人、搖一搖花吹雪 |

- 手機開了「減少動態效果」一律變成關閉；電量低於 20% 又沒充電時最高只到低調（Android）
- 25 秒沒碰畫面，花瓣、燈光、小動畫全部停下來；切到別的 App 立刻停
- 動畫只動 `transform`／`opacity`；要量位置的地方先全部量完再改畫面，不要一量一改交錯
- `js/lib/`：`fx.js` 等級、`emaki.js` 換天的捲軸與頁首長卷、`panorama.js` 長卷的圖、`turn.js` 換頁、`scene.js` 櫻花與雨（唯一一張畫布）、
  `reveal.js` 卡片滑入與墨線、`toys.js` 點得到的小插圖、`sky.js` 天色與傾斜、`opening.js` 開場、`shake.js` 搖手機
- 樣式：`css/motion.css`（時間、動作）、`css/pano.css`（長卷顏色）、`css/toys.css`（小插圖、夜櫻燈光）、`css/play.css`（集印帳、御神籤）

### 換頁（`js/router.js`）

- 最後點哪裡就馬上到哪裡。前一頁還在讀照片、記帳就點了別頁時，不等它：`#outlet` 換成新的，舊的留給它自己去畫，晚到的內容寫不到畫面上
- 所以 `#outlet` 不要存成變數一直用，要用時再找；頁面 `await` 完要改全域的東西之前，先看 `root.isConnected`
- 內容一放上去，頁首、分頁、捲動位置同一刻換好。要讀比較久的（照片、版本號、用量）先放外殼，讀到再填

### 旅行當天的對時

- `js/app.js` 的時鐘每到整分、還有從別的 App 切回來時送出 `minute` 事件；`itinerary.js` 收到後，「正在進行／接下來」換到下一格就原地重畫（捲動位置不動），「還有幾分」只改字，`reveal.js` 的墨線跟著走
- 昨天停在當天那一頁、隔天才切回來，會翻到新的一天；停在別天的頁面就不動
- 正在進行的卡捲出畫面時，底下浮出「回到現在」

### 天氣預報與現金（v1.6.0 起）

- `js/lib/weather.js`：Open-Meteo 免費預報（不用金鑰，最多 16 天），出發前 16 天起每天頭卡多一條天氣（大阪／奈良／京都三個點，一次抓）。3 小時內抓過就不再抓，存在 `wx.cache`，離線顯示舊資料和「幾小時前更新」
- 降雨機率 ≥ 60%：有雨天版的天（D2、D5）出「切到雨天版」，其他天出「記得帶傘」；已經是雨天版、≤ 30% 出「切回一般版」。按了跟設定頁一樣存好重開
- 還沒進預報範圍（16 天前）或預報沒抓到：顯示「往年」＝過去 10 年同一天的平均高／低溫、下雨年數，加一句穿搭提醒（Open-Meteo 歷史資料 archive-api，10 個年份各一個小請求，抓一次存在 `wx.climate`，不會過期）。打包清單頁也有 6 天範圍
- 頭卡的「今天現金約 ¥…」＝當天標 `pay: "cash"` 的項目（含 `transit.pay`）預估費用加總，點開看是哪幾項。新項目要付現就記得標 `pay`

### 出國前離線檢查（v1.9.0 起）

- 設定頁的按鈕用 `MessageChannel` 問目前的 Service Worker（`OFFLINE_CHECK`）：`SHELL_ASSETS`、`DATA_ASSETS`、有 `photoCredit` 的景點照片各存了幾個；`OFFLINE_FILL` 把缺的重抓一次。新增要離線的檔案照樣放進 `SHELL_ASSETS`，檢查會自動算進去

### 集印帳與御神籤

- 每一站左邊時間下面有一個蓋印位，點一下蓋印，再點一次看紀念頁（可以存成圖片）。印文、形狀、毛筆字在 `js/lib/stamps.js` 的 `STAMPS`，key 是景點 id；**行程換景點時記得補一枚**
- 時間軸、景點頁、集印帳上的小印（v1.10.0 起）是圓形朱印，印文取景點名前 2～4 字（切得不自然就在 `STAMPS` 寫 `face`），下面寫蓋章日期；大張紀念頁維持原本兩字、五種形狀的印
- 3/1 以前是試蓋（`stamps.trial`），出發那天自動清空，正式的記在 `stamps`
- 御神籤一天一支（`js/lib/omikuji.js`，沒有凶），小任務會依當天行程和晴雨版本挑；結過的籤掛在集印帳的梅枝上
- 「一鍵匯出全部」的 `設定.json` 會一起帶走集印帳、御神籤和動態等級

## 字型

全部放 `fonts/`，SIL OFL 1.1（見 `fonts/OFL.txt`），不連 Google Fonts。來源是 npm 的 @fontsource 套件，`tools/subset_fonts.py` 會重新產生：

- 標題、分頁、時段、對話框、手帳疊字：霞鶩文楷 TC，拆成兩份：`wenkai-tc-*-core.woff2` 是畫面上真的會出現的字（開 App 就載），
  `wenkai-tc-*-ext.woff2` 是其餘 Big5 常用字（手帳打字用到才載）。哪些字屬於哪一份寫在 `css/fonts.css`，由腳本產生
- 內文：Noto Sans TC（`noto-sans-tc-*.woff2`，只含 App 用到的字），日文漢字（焼、桜、横…）從 Noto Sans JP 補（`noto-sans-jp-*.woff2`）
- 每日標題、「關西六日」、時段短冊、小工具頁的分組短冊和標題、車票站名、小印印文：Noto Serif TC（`noto-serif-*.woff2`；昼、乗、桜等日文字形從 Noto Serif JP 補）
- 集印帳、御神籤、開場的毛筆字：Yuji Boku（`yuji-boku-400.woff2`，只含 `brush: '…'` 用到的字）
- 數字、時間、金額：Outfit（`outfit-*.woff2`）

## 照片

`photos/<景點 id>.jpg` 全部來自 Wikimedia Commons（CC BY／CC BY-SA／CC0），來源與授權在 `photos/CREDITS.json`，
景點頁照片右下角會標作者與授權。換照片後跑 `python tools/apply_credits.py` 更新 `data/spots.json`。
餐廳、飯店、伴手禮的照片是同類料理或附近街景的示意照，會標「示意照」。
