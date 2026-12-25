// 今日御神籤：搖手機或點籤筒，每天一支，附一個當天的小任務；抽完結在集印帳的梅枝上。
//
// - 沒有「凶」；純粹好玩，不影響行程
// - 任務都跟當天真的會去的地方有關（資料裡查過的事實），雨天版沒去的地方不會出現
// - 存在 store 的 "omikuji"：{ "2027-03-01": { i 第幾支, m 任務編號, done } }；出發前抽的是「試抽」
import { store } from './store.js';
import { escapeHtml } from './md.js';
import { fx, buzz } from './fx.js';
import { flurry } from './scene.js';
import { ic } from './icons.js';
import { toast } from './ui.js';
import { todayISO, TRIP_START, TRIP_END } from './nowitem.js';
import { onShake, shakeNeedsAsk, askShake } from './shake.js';

const KEY = 'omikuji';

// brush＝籤運（毛筆字）；poem 兩句；go 旅途、eat 吃的、sky 天氣、lost 找東西
const SLIPS = [
  { brush: '大吉', poem: ['霞散花開', '一路向晴'], go: '轉車剛好有位子', eat: '隨手挑的店就是好店', sky: '傘放包裡，最安心', lost: '在另一個口袋' },
  { brush: '中吉', poem: ['梅香引路', '不急自達'], go: '繞一點路反而好', eat: '湯頭讓人安靜三秒', sky: '早晚涼，多帶一件', lost: '問站務員最快' },
  { brush: '小吉', poem: ['竹影輕搖', '心靜聞風'], go: '早十分鐘出門就全順', eat: '跟著排隊的當地人', sky: '有風，帽子壓好', lost: '先坐下來再找' },
  { brush: '大吉', poem: ['鹿鳴春山', '好事先到'], go: '會遇到計畫外的小風景', eat: '第一口就知道點對了', sky: '日頭剛剛好', lost: '回頭走十步就看到' },
  { brush: '吉', poem: ['一池春水', '倒影成雙'], go: '多等一下，人就散了', eat: '留一點胃給下午', sky: '傍晚的光最好看', lost: '在背包最底層' },
  { brush: '中吉', poem: ['石板微雨', '燈火可親'], go: '走路比搭車有趣', eat: '甜的鹹的各來一份', sky: '雲多，拍照反而柔和', lost: '在外套內袋' },
  { brush: '末吉', poem: ['霧裡看塔', '越近越清'], go: '月台看兩次再上車', eat: '先問有沒有蝦蟹', sky: '別忘了暖暖包', lost: '早就收好了，只是忘了' },
  { brush: '小吉', poem: ['春水煎茶', '慢慢才香'], go: '坐下來歇十分鐘不虧', eat: '抹茶配甜點剛剛好', sky: '午後最暖', lost: '在今天第一站' },
  { brush: '大吉', poem: ['千燈一照', '前路分明'], go: '該到的時候就會到', eat: '晚餐會是今天的高潮', sky: '夜裡的燈比星星亮', lost: '有人會幫你撿起來' },
  { brush: '吉', poem: ['橋上回望', '山色正好'], go: '回頭看的那一眼最美', eat: '小店的老闆很親切', sky: '薄外套剛好', lost: '在上一張照片裡' },
  { brush: '中吉', poem: ['鐘聲入夜', '萬事皆安'], go: '今天可以早點回去休息', eat: '熱的東西最對味', sky: '入夜偏冷，圍巾帶著', lost: '在飯店桌上' },
  { brush: '吉', poem: ['風起花落', '落在肩上'], go: '走散了就約在車站', eat: '試吃的那個最好吃', sky: '記得抬頭看天空', lost: '找到之前先喝口水' },
];

// 任務：spot 有寫的，當天行程（目前的晴雨版本）真的有去才會出現
const MISSIONS = [
  { n: 1, spot: 'namba-yasaka', text: '站在獅子殿前跟獅子一起張大嘴，把厄運交給牠吃掉' },
  { n: 1, spot: 'doguyasuji', text: '在道具屋筋找出一個最像真的食品模型' },
  { n: 1, spot: 'dotonbori', text: '在戎橋上跟固力果跑跑人擺一樣的姿勢' },
  { n: 2, spot: 'osakajo-plum', text: '1,245 株梅花裡，挑一株最喜歡的拍下來' },
  { n: 2, spot: 'kaiyukan', text: '等鯨鯊海くん游過面前，跟牠揮揮手' },
  { n: 2, spot: 'hozenji', text: '舀一杓水輕輕潑在水掛不動尊身上，許一個願' },
  { n: 3, spot: 'nara-park', text: '對一頭鹿鞠躬，看牠回不回禮' },
  { n: 3, spot: 'kasuga-taisha', text: '在參道上找一座青苔最厚的石燈籠' },
  { n: 3, spot: 'shunie', text: '數一數今晚有幾支松明跑過二月堂的迴廊' },
  { n: 4, spot: 'fushimi-inari', text: '走到一半回頭看：鳥居背面寫著奉納者的名字' },
  { n: 4, spot: 'sanjusangendo', text: '1,001 尊觀音裡，找一尊長得像你想見的人' },
  { n: 4, spot: 'kiyomizu', text: '音羽瀑布三道水，只選一道喝' },
  { n: 5, spot: 'bamboo', text: '在竹林裡停三十秒，閉上眼睛聽風' },
  { n: 5, spot: 'kitano', text: '找一尊臥牛像摸摸牠的頭' },
  { n: 5, spot: 'kinkakuji', text: '等風停，拍一張完整的金閣倒影' },
  { n: 5, spot: 'toji', text: '在五重塔下面抬頭，找找看塔尖在哪' },
  { n: 6, spot: 'byodoin', text: '拿一枚 10 圓硬幣，跟鳳凰堂合照' },
  { n: 6, spot: 'ujigami', text: '在宇治神社找一隻回頭看的兔子，自己也回頭看一眼宇治川' },
  { n: 6, spot: 'nakamura-tokichi', text: '點一份抹茶甜點，寫一句心得到手帳' },
  { n: 6, text: '把今天的印章蓋滿，再出發去機場' },
];
const BEFORE = [
  { text: '出發前的待辦，今天劃掉一件', href: '#/tools/packing' },
  { text: '跟著字卡唸一次「すみません」', href: '#/tools/phrases' },
  { text: '翻一翻六天行程，選出最期待的一站', href: '#/day/3' },
  { text: '打開手帳，試拍一張照片', href: '#/tools/journal' },
];
const AFTER = [{ text: '翻翻手帳，挑一張最喜歡的照片', href: '#/tools/journal' }];

/* ---------- 讀寫 ---------- */
function load() { try { return JSON.parse(store.getItem(KEY) || '{}') || {}; } catch { return {}; } }
function save(v) { try { store.setItem(KEY, JSON.stringify(v)); } catch { /* 無痕模式等 */ } }
const isTrial = () => todayISO() < TRIP_START;
export const todayKuji = () => load()[todayISO()] || null;
/** 結在梅枝上的籤：旅行開始後只留旅行期間的 */
export function kujiHistory() {
  const all = load();
  return Object.keys(all).sort().filter(d => isTrial() || d >= TRIP_START).slice(-6).map(d => ({ date: d, ...all[d], luck: SLIPS[all[d].i]?.brush || '' }));
}

let ctx = null;
function missionPool() {
  const t = todayISO();
  if (t < TRIP_START) return BEFORE;
  if (t > TRIP_END) return AFTER;
  const day = ctx.data.days.find(d => d.date === t);
  const ids = new Set((day?.items || []).map(it => it.spotId).filter(Boolean));
  const list = MISSIONS.filter(m => m.n === day?.n && (!m.spot || ids.has(m.spot)));
  return list.length ? list : AFTER;
}
function draw() {
  const all = load();
  const used = Object.keys(all).sort().slice(-4).map(d => all[d].i);     // 最近四天抽過的先不出
  const left = SLIPS.map((_, i) => i).filter(i => !used.includes(i));
  const pool = missionPool();
  const rec = { i: left[Math.floor(Math.random() * left.length)], m: Math.floor(Math.random() * pool.length), done: false };
  all[todayISO()] = rec;
  save(all);
  return rec;
}
function setDone(on) {
  const all = load();
  const rec = all[todayISO()];
  if (!rec) return;
  rec.done = on;
  save(all);
}

/* ---------- 行程頁最下面、集印帳裡的入口 ---------- */
export const kujiTube = (w = 26) => `<svg class="kj-mini" viewBox="0 0 26 32" width="${w}" height="${Math.round(w * 32 / 26)}" aria-hidden="true" focusable="false"><path class="kt-stick" d="M12 9L14 1h2.4L14.6 9z"/><path class="kt-a" d="M5 9h16l1.5 20H3.5z"/><path class="kt-b" d="M5 9l3-3h10l3 3z"/><path class="kt-l" d="M10.5 9.5L10 28.5M15.5 9.5L16 28.5"/></svg>`;
function kujiStatus() {
  const k = todayKuji();
  if (!k) return isTrial() ? '搖一支看看（試抽）' : '還沒抽，搖一支看看';
  return `${SLIPS[k.i].brush}・${k.done ? '任務完成' : '小任務還沒完成'}`;
}
export function kujiButton() {
  return `<button type="button" class="kuji-go" data-kuji>${kujiTube()}<span class="kg-t"><b>今日御神籤</b><span class="kg-s">${kujiStatus()}</span></span>${ic('chevright', 'sm')}</button>`;
}
function refresh() {
  document.querySelectorAll('.kuji-go .kg-s').forEach(el => { el.textContent = kujiStatus(); });
  window.dispatchEvent(new CustomEvent('kuji'));
}

export function initOmikuji(c) {
  ctx = c;
  document.addEventListener('click', (e) => { if (e.target.closest?.('[data-kuji]')) { e.preventDefault(); openKuji(); } });
}

/* ---------- 籤筒 ---------- */
const NUM = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const tube = () => `<svg viewBox="0 0 150 210" width="150" height="210" aria-hidden="true" focusable="false">
  <path class="kt-b" d="M30 40L52 24H98L120 40z"/><ellipse class="kt-h" cx="75" cy="33" rx="9" ry="3.2"/>
  <path class="kt-a" d="M30 40H120L126 196H24z"/><path class="kt-c" d="M30 40H54L50 196H24zM96 40H120L126 196H100z"/>
  <path class="kt-l" d="M54 40L50 196M96 40L100 196M28 62H122M25 178H125"/>
  <rect class="kt-p" x="56" y="74" width="38" height="92" rx="2"/>
  <text class="kt-t" x="75" y="100">御</text><text class="kt-t" x="75" y="128">神</text><text class="kt-t" x="75" y="156">籤</text></svg>`;

export function openKuji() {
  const dlg = document.createElement('dialog');
  dlg.className = 'kuji';
  dlg.setAttribute('aria-label', '今日御神籤');
  document.body.append(dlg);
  let off = null, busy = false;
  const had = todayKuji();
  if (had) paper(dlg, had, false); else stage();
  dlg.showModal();
  dlg.addEventListener('close', () => { off?.(); dlg.remove(); refresh(); });
  dlg.addEventListener('click', async (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (e.target === dlg || a === 'x') dlg.close();
    else if (a === 'draw') shakeIt();
    else if (a === 'ask') { const ok = await askShake(); dlg.querySelector('[data-a="ask"]')?.remove(); if (ok) listen(); else toast('沒有開放也沒關係，點籤筒一樣能抽'); }
    else if (a === 'tie') tie();
    else if (a === 'go') dlg.close();                               // 連結照常跳頁
  });
  dlg.addEventListener('change', (e) => {
    if (!e.target.matches('[data-done]')) return;
    setDone(e.target.checked);
    if (e.target.checked) { buzz([12, 50, 20]); flurry(36); const r = e.target.closest('.kj-task'); r.classList.add('ok'); setTimeout(() => r.classList.remove('ok'), 900); }
  });

  function listen() { off?.(); off = onShake(shakeIt); }
  function stage() {
    dlg.innerHTML = `<div class="kj-box">
      <button type="button" class="kj-x" data-a="x" aria-label="關閉">${ic('x', 'sm')}</button>
      <button type="button" class="kj-tube" data-a="draw" aria-label="抽一支籤"><span class="kj-stick"><b></b></span>${tube()}</button>
      <p class="kj-hint">搖一搖手機，或點一下籤筒${isTrial() ? '<br><span>出發前是試抽，3/1 起正式一天一支</span>' : '<br><span>一天一支，抽到什麼就是什麼</span>'}</p>
    </div>`;
    listen();
    shakeNeedsAsk().then((need) => { if (need && !busy) dlg.querySelector('.kj-hint')?.insertAdjacentHTML('afterend', '<button type="button" class="btn" data-a="ask">開啟搖手機</button>'); });
  }
  function shakeIt() {
    if (busy) return;
    busy = true;
    off?.(); off = null;
    const rec = draw();
    const t = dlg.querySelector('.kj-tube');
    if (!t || !fx.at('a')) { paper(dlg, rec, false); return; }
    dlg.querySelector('[data-a="ask"]')?.remove();
    t.querySelector('.kj-stick b').textContent = NUM[rec.i];
    t.classList.add('go');
    dlg.querySelector('.kj-hint').textContent = '喀啦喀啦…';
    buzz([30, 60, 30, 60, 30, 60, 30, 220, 45]);
    setTimeout(() => { if (dlg.isConnected) paper(dlg, rec, true); }, fx.at('b') ? 1750 : 1000);
  }
  function tie() {
    const p = dlg.querySelector('.kj-paper');
    const done = () => { dlg.close(); toast('籤結在集印帳的梅枝上了'); };
    if (!p || !fx.at('b')) { done(); return; }
    p.classList.add('tie');
    setTimeout(done, 520);
  }
}

function paper(dlg, rec, fresh) {
  const s = SLIPS[rec.i];
  const pool = missionPool();
  const m = pool[rec.m % pool.length];
  dlg.innerHTML = `<div class="kj-paper${fresh ? ' fresh' : ''}">
    <button type="button" class="kj-x" data-a="x" aria-label="關閉">${ic('x', 'sm')}</button>
    <div class="kj-head"><span>第${NUM[rec.i]}番</span><b>${s.brush}</b><span>${isTrial() ? '試抽' : escapeHtml(todayISO().slice(5).replace('-', '/'))}</span></div>
    <p class="kj-poem">${s.poem.map(x => `<span>${x}</span>`).join('')}</p>
    <dl class="kj-list"><dt>旅途</dt><dd>${s.go}</dd><dt>食緣</dt><dd>${s.eat}</dd><dt>天氣</dt><dd>${s.sky}</dd><dt>失物</dt><dd>${s.lost}</dd></dl>
    <label class="kj-task"><input type="checkbox" data-done${rec.done ? ' checked' : ''}><span><b>今天的小任務</b>${escapeHtml(m.text)}</span></label>
    <div class="kj-acts">${m.href ? `<a class="btn btn-outline" data-a="go" href="${m.href}">去看看${ic('right', 'sm')}</a>` : ''}<button type="button" class="btn btn-primary" data-a="tie">結在梅枝上</button></div>
  </div>`;
  if (fresh) {
    buzz(18);
    if (s.brush === '大吉') setTimeout(() => flurry(60), 420);
  }
}
