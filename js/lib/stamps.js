// 集印帳：走過一站，在行程卡左邊的「印」蓋一枚朱印；點蓋好的印會打開大張的紀念頁。
//
// - 存在 store 的 "stamps"（以景點 id 為鍵，值是蓋章時間），晴天版、雨天版共用
// - 出發前蓋的是「試蓋」，另外存在 "stamps.trial"、顏色比較淡，3/1 起自動作廢，正式的集印帳從空白開始
// - 住宿和航班沒有印
// - 印有兩種：時間軸、景點頁、集印帳上的小印是 shuinSvg（圓形朱印，印文＝景點名前 2～4 字）；
//   大張紀念頁和存成的圖片是 sealSvg／drawSeal（五種形狀、兩個字），因為上面還要疊毛筆大字
import { store } from './store.js';
import { escapeHtml } from './md.js';
import { fx, buzz } from './fx.js';
import { flurry } from './scene.js';
import { todayISO, TRIP_START } from './nowitem.js';
import { toast, shareFiles, withLock } from './ui.js';

const KEY = 'stamps', TRIAL = 'stamps.trial';

// seal：印面兩個字；shape：c 圓（寺社）s 方（吃）p 梅花 h 六角（館、城）o 橢圓（動物、自然）
// brush：大張紀念頁的毛筆字，| 換行（由右往左）；note：右上角的小字
// face：小印上的字（2～4 個）。沒寫就取景點名前 4 個字，會切得不自然的才寫
const TEMPLE = '奉拝', FOOD = 'ごちそうさま', HERE = '参上';
export const STAMPS = {
  'namba-yasaka':   { seal: '獅子', shape: 'c', note: TEMPLE, brush: '難波|八阪神社' },
  'doguyasuji':     { seal: '道具', face: '千日前', shape: 'h', note: HERE, brush: '千日前|道具屋筋' },
  'dotonbori':      { seal: '道頓', shape: 'o', note: HERE, brush: '道頓堀' },
  'fukutaro':       { seal: '葱焼', face: '福太郎', shape: 's', note: FOOD, brush: '福太郎' },
  'osakajo-plum':   { seal: '梅林', face: '大阪城', shape: 'p', note: HERE, brush: '大阪城|梅林' },
  'osakajo-tenshukaku': { seal: '天守', face: '天守閣', shape: 'h', note: HERE, brush: '大阪城|天守閣' },
  'tennoji-zoo':    { seal: '動物', face: '天王寺', shape: 'o', note: HERE, brush: '天王寺|動物園' },
  'usamitei':       { seal: '狐麺', shape: 's', note: FOOD, brush: 'うさみ亭' },
  'kaiyukan':       { seal: '鯨鯊', shape: 'o', note: HERE, brush: '海遊館' },
  'hozenji':        { seal: '水掛', face: '法善寺', shape: 'c', note: TEMPLE, brush: '水掛|不動尊' },
  'rikusui':        { seal: '寿司', face: 'りくすい', shape: 's', note: FOOD, brush: 'りくすい' },
  'nara-park':      { seal: '神鹿', shape: 'o', note: HERE, brush: '奈良公園' },
  'todaiji':        { seal: '大佛', face: '東大寺', shape: 'c', note: TEMPLE, brush: '東大寺|大仏殿' },
  'shizuka':        { seal: '釜飯', shape: 's', note: FOOD, brush: '志津香' },
  'kasuga-taisha':  { seal: '春日', shape: 'c', note: TEMPLE, brush: '春日大社' },
  'narahaku':       { seal: '水取', shape: 'h', note: HERE, brush: '奈良|博物館' },
  'nigatsudo':      { seal: '二月', shape: 'c', note: TEMPLE, brush: '二月堂' },
  'kakinoha':       { seal: '柿葉', shape: 's', note: FOOD, brush: '柿の葉|寿司' },
  'shunie':         { seal: '松明', shape: 'c', note: TEMPLE, brush: 'お松明' },
  'fushimi-inari':  { seal: '稻荷', shape: 'c', note: TEMPLE, brush: '伏見|稲荷大社' },
  'kiyomizu':       { seal: '清水', shape: 'c', note: TEMPLE, brush: '清水寺' },
  'sanjusangendo':  { seal: '千手', shape: 'c', note: TEMPLE, brush: '三十|三間堂' },
  'yuyama':         { seal: '懷石', shape: 's', note: FOOD, brush: 'ゆやま' },
  'chionin':        { seal: '知恩', shape: 'c', note: TEMPLE, brush: '知恩院' },
  'gion':           { seal: '祇園', shape: 'c', note: TEMPLE, brush: '祇園|八坂神社' },
  'nishiki':        { seal: '錦市', shape: 'h', note: HERE, brush: '錦市場' },
  'aburiya':        { seal: '燒肉', shape: 's', note: FOOD, brush: 'あぶりや' },
  'bamboo':         { seal: '竹林', shape: 'o', note: HERE, brush: '嵐山|竹林' },
  'tenryuji':       { seal: '天龍', face: '天龍寺', shape: 'c', note: TEMPLE, brush: '天龍寺' },
  'togetsukyo':     { seal: '渡月', shape: 'o', note: HERE, brush: '渡月橋' },
  'kitano':         { seal: '天神', face: '北野', shape: 'p', note: TEMPLE, brush: '北野|天満宮' },
  'sakuraiya':      { seal: '湯葉', shape: 's', note: FOOD, brush: '桜井屋' },
  'kinkakuji':      { seal: '金閣', shape: 'c', note: TEMPLE, brush: '金閣寺' },
  'toji':           { seal: '東寺', face: '東寺', shape: 'c', note: TEMPLE, brush: '東寺' },
  'genpin-karasuma': { seal: '河豚', shape: 's', note: FOOD, brush: '玄品' },
  'kyoto-aquarium': { seal: '山椒', shape: 'o', note: HERE, brush: '京都|水族館' },
  'byodoin':        { seal: '鳳凰', face: '平等院', shape: 'c', note: TEMPLE, brush: '平等院' },
  'ujigami':        { seal: '最古', face: '宇治上', shape: 'c', note: TEMPLE, brush: '宇治上|神社' },
  'nakamura-tokichi': { seal: '抹茶', shape: 's', note: FOOD, brush: '中村藤吉' },
  'kyoto-omiyage':  { seal: '伴手', face: '京都站', shape: 'h', note: HERE, brush: '京みやげ' },
};

/* ---------- 讀寫 ---------- */
export const isTrial = () => todayISO() < TRIP_START;
function load(key) { try { return JSON.parse(store.getItem(key) || '{}') || {}; } catch { return {}; } }
function save(key, v) { try { store.setItem(key, JSON.stringify(v)); } catch { /* 無痕模式等 */ } }
export function allStamps() {
  if (isTrial()) return load(TRIAL);
  try { if (store.getItem(TRIAL)) store.removeItem(TRIAL); } catch { /* 同上 */ }     // 出發了：試蓋的作廢
  return load(KEY);
}
function putStamp(id, on) {
  const all = allStamps();
  if (on) all[id] = new Date().toISOString(); else delete all[id];
  save(isTrial() ? TRIAL : KEY, all);
}

/** 某一天可以蓋的站（照行程順序、不重複） */
export function stopsOfDay(day) {
  const seen = new Set();
  return (day.items || []).filter(it => it.spotId && STAMPS[it.spotId] && !seen.has(it.spotId) && seen.add(it.spotId)).map(it => it.spotId);
}

/** 地方小（格子下面、紀念頁）時用的短名：去掉括號與「、」後面的補充 */
export const shortName = (s) => String(s).replace(/（.*?）|\(.*?\)/g, '').split(/[・｜、「]/)[0].trim();

/* ---------- 印章的圖 ---------- */
const PATHS = {
  c: 'M32 3a29 29 0 1 1 0 58a29 29 0 1 1 0-58z',
  s: 'M10 5h44q5 0 5 5v44q0 5-5 5H10q-5 0-5-5V10q0-5 5-5z',
  h: 'M32 3l26 14.5v29L32 61 6 46.5v-29z',
  o: 'M32 8c17 0 29 10 29 24S49 56 32 56 3 46 3 32 15 8 32 8z',
  p: 'M32 4c7 0 11 5 11 11 6-2 13 1 15 7s-1 12-7 14c4 5 3 12-2 16s-13 2-17-3c-4 5-12 7-17 3s-6-11-2-16c-6-2-9-8-7-14s9-9 15-7c0-6 4-11 11-11z',
};
const INNER = { c: .86, s: .84, h: .84, o: .85, p: .82 };
function rng(id) { let h = 7; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return () => ((h = (h * 1103515245 + 12345) >>> 0) / 4294967296); }
export const tiltOf = (id) => Math.round((rng(id)() * 16 - 8) * 10) / 10;      // -8°～8°，同一個景點永遠一樣
const solid = (d) => d.note !== FOOD;                     // 寺社、景點＝紅底白字；吃的＝白底紅字

// 印泥沒沾勻的小白點：多半在邊緣，每一枚固定長一樣
function flecks(id) {
  const r = rng(id + '印');
  return Array.from({ length: 10 }, () => { const a = r() * 6.28, d = 19 + r() * 9; return [32 + Math.cos(a) * d, 32 + Math.sin(a) * d * .82, .4 + r() * .9].map(v => Math.round(v * 10) / 10); });
}
// 印文兩個字的字級與上下位置
const FACE = { c: [22, 31, 53], s: [23, 30, 53.5], h: [21, 31, 52], o: [19, 30.5, 49.5], p: [18, 32, 50] };
export function sealSvg(id, size = 40) {
  const d = STAMPS[id];
  if (!d) return '';
  const k = INNER[d.shape];
  const [fs, y1, y2] = FACE[d.shape];
  return `<svg class="seal${solid(d) ? ' solid' : ''}" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true" focusable="false">
    <path class="sl-a" d="${PATHS[d.shape]}"/><path class="sl-b" d="${PATHS[d.shape]}" transform="translate(${32 - 32 * k} ${32 - 32 * k}) scale(${k})"/>
    <text class="sl-t" x="32" y="${y1}" font-size="${fs}">${d.seal[0]}</text><text class="sl-t" x="32" y="${y2}" font-size="${fs}">${d.seal[1]}</text>
    ${flecks(id).map(([x, y, r]) => `<circle class="sl-f" cx="${x}" cy="${y}" r="${r}"/>`).join('')}</svg>`;
}

/* ---------- 小印：像真的御朱印 ---------- */
// 印文：景點名去掉括號和補充後的前 2～4 個字，寧可少放字也不用「…」
export function faceText(id, name) {
  const t = STAMPS[id]?.face || shortName(name || '').split(/\s/)[0] || STAMPS[id]?.seal || '印';
  return [...t].slice(0, 4);
}
// 每個字的位置（44×44 畫布）：2、3 字一行直書；4 字排兩行，由右往左讀
const SPOTS = {
  1: [20, [[22, 22]]],
  2: [14.5, [[22, 14.6], [22, 29.4]]],
  3: [11, [[22, 11], [22, 22], [22, 33]]],
  4: [12.5, [[28.4, 15.6], [28.4, 28.6], [15.6, 15.6], [15.6, 28.6]]],
};
export function shuinSvg(id, name, size = 44) {
  const t = faceText(id, name);
  const [fs, pos] = SPOTS[t.length];
  inkFilter();
  return `<svg class="shuin" viewBox="0 0 44 44" width="${size}" height="${size}" aria-hidden="true" focusable="false">
    <g filter="url(#shuin-ink)"><circle class="sh-a" cx="22" cy="22" r="22"/><circle class="sh-b" cx="22" cy="22" r="19.2"/></g>
    ${t.map((c, i) => `<text class="sh-t" x="${pos[i][0]}" y="${pos[i][1]}" font-size="${fs}" dy=".36em">${escapeHtml(c)}</text>`).join('')}
    ${flecks(id).map(([x, y, r]) => `<circle class="sh-f" cx="${Math.round((x - 32) * 7 + 220) / 10}" cy="${Math.round((y - 32) * 7 + 220) / 10}" r="${Math.round(r * 6) / 10}"/>`).join('')}</svg>`;
}
// 邊緣像墨沒印滿：整頁共用一個 SVG 濾鏡（不能用 display:none 藏，有些瀏覽器會讓濾鏡失效）
function inkFilter() {
  if (document.getElementById('shuin-ink')) return;
  document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><filter id="shuin-ink" x="-6%" y="-6%" width="112%" height="112%"><feTurbulence type="fractalNoise" baseFrequency=".22" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.5" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`);
}
/** 印下面的小字：蓋章日期（3/4）；舊資料讀不出日期就寫「已蓋」 */
export function stampDate(at) {
  const d = new Date(at);
  return typeof at === 'string' && !Number.isNaN(d.getTime()) ? `${d.getMonth() + 1}/${d.getDate()}` : '已蓋';
}

/** 蓋印位：行程卡時間下面的小格；big＝集印帳裡的大格 */
// 圓圈裡是「印」或蓋好的印，下面一行小字：還沒蓋寫「蓋章」，蓋好寫日期
const face = (id, name, at, big) => `<span class="st-c">${at ? shuinSvg(id, name, big ? 62 : 44) : '<span class="st-e" aria-hidden="true">印</span>'}</span><span class="st-l${at ? ' num' : ''}">${at ? stampDate(at) : '蓋章'}</span>`;
export function stampSlot(id, name, { big = false } = {}) {
  if (!STAMPS[id]) return '';
  const at = allStamps()[id];
  const on = !!at;
  const cls = ['stamp-slot', big && 'big', on && 'on', isTrial() && 'trial'].filter(Boolean).join(' ');
  return `<button type="button" class="${cls}" data-stamp="${escapeHtml(id)}" data-name="${escapeHtml(name || '')}" style="--tilt:${tiltOf(id)}deg" aria-label="${on ? '看印章' : '蓋印章'}：${escapeHtml(name || '')}">${face(id, name, at, big)}</button>`;
}

/* ---------- 蓋章 ---------- */
let ctx = null;
export function initStamps(c) {
  ctx = c;
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-stamp]');
    if (!b) return;
    e.preventDefault();
    const id = b.dataset.stamp;
    if (allStamps()[id]) openPage(id); else press(b, id);
  });
}

function press(btn, id) {
  putStamp(id, true);
  btn.classList.add('on', 'is-new');
  btn.setAttribute('aria-label', `看印章：${btn.dataset.name || ''}`);
  btn.innerHTML = face(id, btn.dataset.name, allStamps()[id] || new Date().toISOString(), btn.classList.contains('big'));
  setTimeout(() => btn.classList.remove('is-new'), 400);
  buzz(12);
  const r = btn.getBoundingClientRect();
  const row = btn.closest('.tl-row')?.querySelector('.card');
  if (row && fx.at('b')) { row.classList.add('thump'); setTimeout(() => row.classList.remove('thump'), 500); }
  setTimeout(() => flurry(fx.at('c') ? 16 : 7, { x: r.left + r.width / 2, y: r.top + r.height / 2 }), 150);

  const day = (ctx.data.days || []).find(d => stopsOfDay(d).includes(id));
  const stops = day ? stopsOfDay(day) : [];
  const all = allStamps();
  const full = stops.length && stops.every(s => all[s]);
  let first = false;
  try { first = isTrial() && !store.getItem('stamps.hint'); if (first) store.setItem('stamps.hint', '1'); } catch { /* 同上 */ }
  if (full) setTimeout(() => { flurry(70); toast(`滿願！第 ${day.n} 天的 ${stops.length} 枚都蓋好了`, 3000); }, 700);
  else if (first) toast('試蓋成功！3/1 出發那天會自動清空，正式開始', 3200);
  window.dispatchEvent(new CustomEvent('stamped', { detail: { id, on: true } }));
}

function remove(id) {
  putStamp(id, false);
  document.querySelectorAll(`[data-stamp="${CSS.escape(id)}"]`).forEach(b => {
    b.classList.remove('on');
    b.setAttribute('aria-label', `蓋印章：${b.dataset.name || ''}`);
    b.innerHTML = face(id, b.dataset.name, null, b.classList.contains('big'));
  });
  window.dispatchEvent(new CustomEvent('stamped', { detail: { id, on: false } }));
}

/* ---------- 大張紀念頁 ---------- */
const NUM = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
const kan = (n) => (n <= 10 ? NUM[n] : n < 20 ? `十${n % 10 ? NUM[n % 10] : ''}` : `${NUM[Math.floor(n / 10)]}十${n % 10 ? NUM[n % 10] : ''}`);
const waDate = (iso) => { const d = new Date(iso); return [`令和${kan(d.getFullYear() - 2018)}年`, `${kan(d.getMonth() + 1)}月${kan(d.getDate())}日`]; };
const stack = (t) => [...t].map(c => `<i>${c}</i>`).join('');

function openPage(id) {
  const d = STAMPS[id];
  const at = allStamps()[id];
  const spot = (ctx.data.spots || []).find(s => s.id === id);
  const name = spot?.nameZh || spot?.name || '';
  const cols = d.brush.split('|');
  const longest = Math.max(...cols.map(c => c.length));
  const [y, md] = waDate(at);
  const dlg = document.createElement('dialog');
  dlg.className = `goshuin${isTrial() ? ' trial' : ''}`;
  dlg.setAttribute('aria-label', `${name} 的紀念印`);
  dlg.innerHTML = `
    <div class="gs-paper" style="--n:${longest};--cols:${cols.length}">
      <div class="gs-note">${stack(d.note)}</div>
      <div class="gs-seal" style="--tilt:${tiltOf(id)}deg">${sealSvg(id, 148)}</div>
      <div class="gs-name">${cols.map(c => `<span>${stack(c)}</span>`).join('')}</div>
      <div class="gs-date"><span>${stack(y)}</span><span>${stack(md)}</span></div>
      <div class="gs-trip">${sealTrip()}</div>
    </div>
    <p class="gs-cap">${escapeHtml(shortName(name))}${isTrial() ? '・試蓋' : ''}<br><span>這是 App 裡的紀念印；真的御朱印要到寺社的授與所請。</span></p>
    <div class="gs-acts">
      <button type="button" class="btn btn-primary" data-a="save">存成圖片</button>
      <button type="button" class="btn" data-a="off">收回這枚印</button>
      <button type="button" class="btn" data-a="x">關閉</button>
    </div>`;
  document.body.append(dlg);
  dlg.showModal();
  dlg.addEventListener('close', () => dlg.remove());
  dlg.addEventListener('click', (e) => {
    const a = e.target.closest('button')?.dataset.a;
    if (e.target === dlg || a === 'x') dlg.close();
    else if (a === 'off') { remove(id); dlg.close(); }
    else if (a === 'save') withLock(e.target.closest('button'), () => savePage(id, d, at, name));
  });
}
const sealTrip = () => `<svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"><rect x="2" y="2" width="36" height="36" rx="4"/><text x="12.5" y="18">早</text><text x="27.5" y="18">関</text><text x="12.5" y="33">春</text><text x="27.5" y="33">西</text></svg>`;

// 畫成 1080×1620 的圖，分享或下載
async function savePage(id, d, at, name) {
  await Promise.all([
    document.fonts.load('120px YujiBoku', d.brush + d.note + '令和年月日' + NUM.join('')),
    document.fonts.load('700 60px WenKaiTC', d.seal + '早春関西'),
  ]).catch(() => {});
  const W = 1080, H = 1620;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#FFFBF3'; g.fillRect(0, 0, W, H);
  const r = rng(id);
  g.strokeStyle = 'rgba(160,130,100,.1)'; g.lineWidth = 2;                     // 和紙的纖維
  for (let i = 0; i < 90; i++) { const x = r() * W, y = r() * H, a = r() * 6.28, l = 20 + r() * 60; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + 8, y + Math.sin(a) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  g.strokeStyle = 'rgba(201,31,55,.55)'; g.lineWidth = 3; g.strokeRect(44, 44, W - 88, H - 88);
  drawSeal(g, id, W / 2, H * .47, 460, isTrial() ? .55 : .92);
  const col = (t, x, y, size, step) => { g.font = `${size}px YujiBoku, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; [...t].forEach((ch, i) => g.fillText(ch, x, y + i * step)); };
  g.fillStyle = '#1E1A1A';
  const cols = d.brush.split('|'), n = Math.max(...cols.map(x => x.length));
  const size = Math.min(cols.length > 1 ? 250 : 300, 1080 / n);
  cols.forEach((t, i) => { const step = size * 1.04; col(t, W / 2 + ((cols.length - 1) / 2 - i) * size * 1.08, H * .5 - (t.length - 1) * step / 2 + (i ? size * .28 : 0), size, step); });
  col(d.note, W - 150, 190, 84, 92);
  const [y, md] = waDate(at);
  col(y, 220, 620, 70, 78); col(md, 130, 700, 70, 78);
  g.save(); g.translate(W - 170, H - 190); g.rotate(.08);
  g.strokeStyle = g.fillStyle = '#C91F37'; g.lineWidth = 6; g.strokeRect(-62, -62, 124, 124);
  g.font = '700 46px WenKaiTC, serif'; [['早', -26, -24], ['春', -26, 28], ['関', 26, -24], ['西', 26, 28]].forEach(([t, x, yy]) => g.fillText(t, x, yy));
  g.restore();
  const blob = await new Promise(res => c.toBlob(res, 'image/png'));
  const res = await shareFiles([new File([blob], `集印帳_${name.replace(/[\\/:*?"<>|（）]/g, '_')}.png`, { type: 'image/png' })], { title: name });
  if (res === 'downloaded') toast('已存成圖片');
}
function drawSeal(g, id, x, y, size, alpha) {
  const d = STAMPS[id], k = size / 64, inner = INNER[d.shape];
  g.save();
  g.globalAlpha = alpha;
  g.translate(x, y); g.rotate(tiltOf(id) * Math.PI / 180); g.scale(k, k); g.translate(-32, -32);
  const p = new Path2D(PATHS[d.shape]);
  g.fillStyle = g.strokeStyle = '#C91F37';
  if (solid(d)) g.fill(p); else { g.lineWidth = 3; g.stroke(p); }
  g.save(); g.translate(32 - 32 * inner, 32 - 32 * inner); g.scale(inner, inner);
  g.lineWidth = 1.2; g.strokeStyle = solid(d) ? '#FFFBF3' : '#C91F37'; g.stroke(p); g.restore();
  g.fillStyle = solid(d) ? '#FFFBF3' : '#C91F37';
  const [fs, y1, y2] = FACE[d.shape];
  g.font = `700 ${fs}px WenKaiTC, serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillText(d.seal[0], 32, y1); g.fillText(d.seal[1], 32, y2);
  g.fillStyle = '#FFFBF3';
  flecks(id).forEach(([a, b, r]) => { g.beginPath(); g.arc(a, b, r, 0, 6.29); g.fill(); });
  g.restore();
}
