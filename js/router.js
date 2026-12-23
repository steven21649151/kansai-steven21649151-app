// hash router：#/…  →  { view, params }  →  view module render 到 #outlet
// 附帶「回上一頁停在原位」的捲動記憶。換一天的動畫在 lib/emaki.js，換頁的動畫在 lib/turn.js。

import { render as renderItinerary } from './views/itinerary.js';
import { takePage } from './lib/emaki.js';
import { turnPage } from './lib/turn.js';
import { settleIcons } from './lib/icons.js';

// 行程頁一定會用到，直接載；其他頁第一次打開才載（開 App 之後空檔會先載好，所以點下去不用等）
const VIEWS = {
  home:    renderItinerary,
  day:     renderItinerary,
  spot:    () => import('./views/spot.js'),
  story:   () => import('./views/story.js'),
  guide:   () => import('./views/guide.js'),
  tools:   () => import('./views/tools.js'),
  toolsub: () => import('./views/tools.js'),
  rate:    () => import('./views/rate.js'),
  phrases: () => import('./views/phrases.js'),
  tips:    () => import('./views/tips.js'),
  packing: () => import('./views/packing.js'),
  flight:  () => import('./views/flight.js'),
  ledger:  () => import('./views/ledger.js'),
  stats:   () => import('./views/stats.js'),
  journal: () => import('./views/journal.js'),
  settings: () => import('./views/settings.js'),
  sos:     () => import('./views/sos.js'),
  tickets: () => import('./views/tickets.js'),
  stamps:  () => import('./views/stamps.js'),
};
async function viewOf(name) {
  const v = VIEWS[name] || VIEWS.home;
  return v === renderItinerary ? v : (await v()).render;
}
const idle = window.requestIdleCallback ? (fn) => requestIdleCallback(fn, { timeout: 4000 }) : (fn) => setTimeout(fn, 600);
function preloadViews() {
  const rest = ['spot', 'tools', 'ledger', 'packing', 'flight', 'tickets', 'phrases', 'tips', 'stats', 'journal', 'settings', 'sos', 'guide', 'rate', 'story', 'stamps'];
  const next = () => {
    const name = rest.shift();
    if (name) VIEWS[name]().catch(() => {}).then(() => idle(next));
  };
  setTimeout(() => idle(next), 1500);
}

const TOOL_VIEWS = {
  rate: 'rate',
  phrases: 'phrases',
  tips: 'tips',
  packing: 'packing',
  flight: 'flight',
  ledger: 'ledger',
  stats:  'stats',
  journal: 'journal',
  settings: 'settings',
  sos:     'sos',
  tickets: 'tickets',
  stamps:  'stamps',
};

export function parseHash(hash) {
  const raw = (hash || '').replace(/^#/, '').replace(/^\/+/, '');
  if (!raw) return { view: 'home', params: {} };

  // 拆掉 query
  const [path, queryStr] = raw.split('?');
  const query = {};
  if (queryStr) {
    for (const kv of queryStr.split('&')) {
      if (!kv) continue;
      const [k, v = ''] = kv.split('=');
      query[decodeURIComponent(k)] = decodeURIComponent(v);
    }
  }

  const parts = path.split('/').filter(Boolean);
  const [head, a] = parts;

  if (head === 'day')   return { view: 'day',   params: { n: Number(a) || 1, query } };
  if (head === 'spot')  return { view: 'spot',  params: { id: a, query } };
  if (head === 'story') return { view: 'story', params: { id: a, query } };
  if (head === 'guide') return { view: 'guide', params: { id: a, query } };
  if (head === 'tools') {
    if (a && TOOL_VIEWS[a]) return { view: TOOL_VIEWS[a], params: { query } };
    return { view: a ? 'toolsub' : 'tools', params: { sub: a || null, query } };
  }
  return { view: 'home', params: {} };
}

// 自己管捲動，不要讓瀏覽器插手
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

const scrollMemory = new Map();   // hash → scrollY
let lastHash = location.hash || '#/';
let prevHash = null;              // 上一頁的 hash（給返回鍵決定要回哪）
let booted = false;               // 第一次 run() 之後才開始記捲動位置

function normalizeHash(h) { return h || '#/'; }

// 給 view 用：拿到「進到這頁之前的那個 hash」——比 backTo 精準
export function getPrevHash() { return prevHash; }

const isDayRoute = (r) => r.view === 'home' || r.view === 'day';

export function initRouter(ctx) {
  const outlet = document.getElementById('outlet');
  const hero = document.getElementById('hero');
  const topbar = document.querySelector('.topbar');

  async function run() {
    const currentHash = normalizeHash(location.hash);
    const route = parseHash(location.hash);
    let view = null, failed = null;
    try { view = await viewOf(route.view); } catch (e) { failed = e; }
    if (normalizeHash(location.hash) !== currentHash) return;   // 載入途中又點了別頁，讓後面那次來畫

    // 離開這頁之前把位置記下來（第一次開 App 還沒有「上一頁」，不記，
    // 否則打開的那一頁會被當成「返回」，不會自動捲到正在進行的卡）
    const first = !booted;
    booted = true;
    if (!first) scrollMemory.set(normalizeHash(lastHash), window.scrollY);

    const prevRoute = parseHash(lastHash);
    const dayToDay = !first && isDayRoute(prevRoute) && isDayRoute(route) && currentHash !== lastHash;

    // 從 tabbar 切換日期算「換頁」，不是「返回」→ 清目標記錄
    if (dayToDay) scrollMemory.delete(currentHash);

    if (currentHash !== lastHash) prevHash = lastHash;
    lastHash = currentHash;

    const restored = scrollMemory.has(currentHash);

    // 換一天：停在原本的高度（頁首已經捲走就讓新的一天從分頁列下面開始），不用每次都捲回最上面
    const keepY = dayToDay ? Math.min(window.scrollY, stuckY()) : 0;

    const paint = async () => {
      if (hero) hero.hidden = !isDayRoute(route);
      document.body.classList.toggle('script-open', route.view === 'script');   // 提詞頁：藏掉 tabbar 與 hero
      try {
        if (failed) throw failed;
        await view(outlet, route.params, ctx, { restored, page: isDayRoute(route) ? takePage() : null });
      } catch (e) {
        console.error(e);
        if (normalizeHash(location.hash) === currentHash) outlet.innerHTML = `<div class="empty">畫面壞了：${e.message}</div>`;
      }
      settleIcons();
      updateTabbar(route);
      const y = restored ? scrollMemory.get(currentHash) : keepY;
      window.scrollTo({ top: y, behavior: 'instant' });
      // 有些頁的內容晚一點才長高（照片、記帳），返回時再對一次位置。
      // 用 setTimeout 而不是 rAF：tab 在背景時 rAF 會被 throttle，但捲動位置仍要準確
      if (restored) setTimeout(() => { if (Math.abs(window.scrollY - y) > 1) window.scrollTo({ top: y, behavior: 'instant' }); }, 0);
    };

    if (first || dayToDay) await paint();
    else await turnPage({ from: prevRoute, to: route, back: restored }, paint);
    window.dispatchEvent(new CustomEvent('routed', { detail: { route, prevRoute, first, dayToDay } }));
  }

  // 頁首捲走、只剩分頁列黏在上面時的捲動位置
  function stuckY() {
    const bar = topbar.offsetHeight + (parseFloat(getComputedStyle(topbar).top) || 0);
    return Math.max(0, outlet.offsetTop - bar);
  }

  // 一次只畫一頁：前一頁還在讀資料時又點了別頁，等它畫完，再直接畫最後點的那頁。
  // （兩頁同時畫的話，慢的那頁會後來居上，把新的蓋掉。）最多等 4 秒，前一頁卡住也不會整個不能動
  const draw = () => run().catch(e => console.error(e));
  let painting = draw(), latest = 0;
  window.addEventListener('hashchange', async () => {
    const me = ++latest;
    await Promise.race([painting, new Promise(res => setTimeout(res, 4000))]);
    if (me === latest) painting = draw();
  });
  preloadViews();

  // 點目前這一頁的分頁／日期點：回到最上面
  document.querySelector('.topbar').addEventListener('click', (e) => {
    const a = e.target.closest('a[aria-current="page"]');
    if (!a || a.getAttribute('href') !== normalizeHash(location.hash)) return;
    e.preventDefault();
    const top = a.closest('#routeline') ? Math.min(window.scrollY, stuckY()) : 0;
    window.scrollTo({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  });
}

function updateTabbar(route) {
  const activeDay =
    route.view === 'day' ? route.params.n :
    route.view === 'home' ? (window.__currentDay || 1) :
    null;
  // 膠囊分頁：行程＝每日頁；航班、記帳直接開原本的頁；其他小工具內頁算「小工具」
  const role =
    activeDay != null ? 'plan' :
    route.view === 'flight' ? 'flight' :
    route.view === 'ledger' ? 'ledger' :
    (route.view === 'tools' || route.view === 'toolsub'
      || route.view === 'rate' || route.view === 'phrases' || route.view === 'tips'
      || route.view === 'packing' || route.view === 'stats'
      || route.view === 'journal' || route.view === 'settings'
      || route.view === 'sos' || route.view === 'tickets' || route.view === 'stamps') ? 'tools' : null;

  document.querySelectorAll('#tabbar a').forEach((a) => {
    a.removeAttribute('aria-current');
    if (a.dataset.role === role) a.setAttribute('aria-current', 'page');
    // 「行程」回到上次看的那一天（沒看過就交給首頁挑今天）
    if (a.dataset.role === 'plan') a.setAttribute('href', window.__currentDay ? `#/day/${window.__currentDay}` : '#/');
  });

  // 路線點只在行程頁出現
  const line = document.getElementById('routeline');
  if (line) line.hidden = activeDay == null;
  document.querySelectorAll('#routeline a').forEach((a) => {
    a.removeAttribute('aria-current');
    if (activeDay != null && Number(a.dataset.day) === activeDay) a.setAttribute('aria-current', 'page');
  });
}
