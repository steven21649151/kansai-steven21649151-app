// hash router：#/…  →  { view, params }  →  view module render 到 #outlet
// 附帶「回上一頁停在原位」的捲動記憶。

import { render as renderItinerary } from './views/itinerary.js';
import { render as renderSpot }      from './views/spot.js';
import { render as renderStory }     from './views/story.js';
import { render as renderTools }     from './views/tools.js';
import { render as renderGuide }     from './views/guide.js';
import { render as renderRate }      from './views/rate.js';
import { render as renderPhrases }   from './views/phrases.js';
import { render as renderTips }      from './views/tips.js';
import { render as renderPacking }   from './views/packing.js';
import { render as renderFlight }    from './views/flight.js';
import { render as renderLedger }    from './views/ledger.js';
import { render as renderStats }     from './views/stats.js';
import { render as renderJournal }   from './views/journal.js';
import { render as renderSettings }  from './views/settings.js';
import { render as renderSos }       from './views/sos.js';
import { render as renderTickets }   from './views/tickets.js';

const VIEWS = {
  home:    renderItinerary,
  day:     renderItinerary,
  spot:    renderSpot,
  story:   renderStory,
  guide:   renderGuide,
  tools:   renderTools,
  toolsub: renderTools,
  rate:    renderRate,
  phrases: renderPhrases,
  tips:    renderTips,
  packing: renderPacking,
  flight:  renderFlight,
  ledger:  renderLedger,
  stats:   renderStats,
  journal: renderJournal,
  settings: renderSettings,
  sos:     renderSos,
  tickets: renderTickets,
};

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

export function initRouter(ctx) {
  const outlet = document.getElementById('outlet');
  const hero = document.getElementById('hero');

  async function run() {
    // 離開這頁之前把位置記下來（第一次開 App 還沒有「上一頁」，不記，
    // 否則打開的那一頁會被當成「返回」，不會自動捲到正在進行的卡）
    if (booted) scrollMemory.set(normalizeHash(lastHash), window.scrollY);
    booted = true;

    const currentHash = normalizeHash(location.hash);
    const prevRoute = parseHash(lastHash);
    const route = parseHash(location.hash);

    // 從 tabbar 切換日期算「換頁」，不是「返回」→ 清目標記錄
    if (prevRoute.view === 'day' && route.view === 'day' && prevRoute.params.n !== route.params.n) {
      scrollMemory.delete(currentHash);
    }

    if (currentHash !== lastHash) prevHash = lastHash;
    lastHash = currentHash;

    const showHero = route.view === 'home' || route.view === 'day';
    if (hero) hero.hidden = !showHero;
    document.body.classList.toggle('script-open', route.view === 'script');   // 提詞頁：藏掉 tabbar 與 hero

    const fn = VIEWS[route.view] || VIEWS.home;
    const restored = scrollMemory.has(currentHash);

    try {
      await fn(outlet, route.params, ctx, { restored });
    } catch (e) {
      console.error(e);
      outlet.innerHTML = `<div class="empty">畫面壞了：${e.message}</div>`;
    }

    const saved = scrollMemory.get(currentHash);
    if (saved != null) {
      // 返回：回到原本位置。用 setTimeout 而不是 rAF：tab 在背景時 rAF 會被 throttle，但捲動位置仍要準確
      setTimeout(() => {
        window.scrollTo({ top: saved, behavior: 'instant' });
      }, 0);
    } else {
      // 新開的頁：馬上回到最上面；行程頁之後會在下一個 frame 自己捲到正在進行的卡
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    updateTabbar(route);
  }

  window.addEventListener('hashchange', run);
  run();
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
      || route.view === 'sos' || route.view === 'tickets') ? 'tools' : null;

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
