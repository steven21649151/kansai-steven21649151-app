// 每日天氣預報（12/25 A1 C）：Open-Meteo 免費預報（不用金鑰），最多 16 天。
// - 出發前 16 天起（約 2/14），行程頁每天頭卡多一條：天氣、最高／最低溫、降雨機率
// - 降雨機率 ≥ 60%：有雨天版的天（D2、D5）多一顆「切到雨天版」；其他天提醒帶傘
// - 已經是雨天版、降雨機率 ≤ 30%：多一顆「切回一般版」
// - 抓到的存在 store（kansai.wx.cache），離線顯示最後一次的資料和「幾小時前」
// 1/1 A1 C：16 天前還沒有預報的時候，先顯示「往年」：過去 10 年同一天的平均高／低溫和下雨比例（Open-Meteo 歷史資料，
//   抓一次存在 kansai.wx.climate，不會過期），加一句穿搭提醒；打包清單頁另外有 6 天的範圍（climateSummary）。
//   預報範圍內但預報沒抓到（離線）也退回往年。
// 畫面：itinerary.js 在頭卡放 <div class="wx-slot" data-…>，這裡填內容；背景抓到新資料就把畫面上所有 slot 重填。
import { store } from './store.js';
import { ic } from './icons.js';
import { escapeHtml } from './md.js';
import { todayISO } from './nowitem.js';

const LS_CACHE = 'wx.cache';            // { fetchedAt(ISO), byLoc: { osaka: { '2027-03-01': { hi, lo, pop, code } } } }
const MAX_AGE  = 3 * 3600 * 1000;       // 3 小時內抓過就不再抓
const TIMEOUT  = 6000;
export const WINDOW_DAYS = 15;          // 今天＋15 天＝Open-Meteo 的 16 天
export const RAIN_ON = 60;              // ≥ 這個 % 建議雨天版
const RAIN_OFF = 30;                    // 雨天版時 ≤ 這個 % 建議切回

// 每天看哪個城市的預報（宇治跟京都差不多，D6 用京都）
const LOCS = {
  osaka: { lat: 34.6937, lon: 135.5023, name: '大阪' },
  nara:  { lat: 34.6851, lon: 135.8048, name: '奈良' },
  kyoto: { lat: 35.0116, lon: 135.7681, name: '京都' },
};
const DAY_LOC = { 1: 'osaka', 2: 'osaka', 3: 'nara', 4: 'kyoto', 5: 'kyoto', 6: 'kyoto' };
const LOC_KEYS = Object.keys(LOCS);

// WMO 天氣代碼 → 文字＋圖示
function describe(code) {
  const c = Number(code);
  if (c === 0) return { text: '晴', icon: 'sun' };
  if (c <= 2) return { text: '晴時多雲', icon: 'sun' };
  if (c === 3) return { text: '陰', icon: 'sun' };
  if (c === 45 || c === 48) return { text: '霧', icon: 'sun' };
  if (c >= 51 && c <= 57) return { text: '毛毛雨', icon: 'rain' };
  if (c >= 61 && c <= 67) return { text: c >= 65 ? '大雨' : '雨', icon: 'rain' };
  if (c >= 71 && c <= 77) return { text: '雪', icon: 'rain' };
  if (c >= 80 && c <= 82) return { text: '陣雨', icon: 'rain' };
  if (c === 85 || c === 86) return { text: '陣雪', icon: 'rain' };
  if (c >= 95) return { text: '雷雨', icon: 'rain' };
  return { text: '—', icon: 'sun' };
}

const dayDiff = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 86400000);
// 這天在不在預報範圍內（今天到 15 天後；已經過去的天不顯示）
export const inWindow = (date, today = todayISO()) => {
  const d = dayDiff(today, date);
  return d >= 0 && d <= WINDOW_DAYS;
};

function readCache() {
  try {
    const o = JSON.parse(store.getItem(LS_CACHE) || 'null');
    return o && o.byLoc ? o : null;
  } catch { return null; }
}
function writeCache(o) { try { store.setItem(LS_CACHE, JSON.stringify(o)); } catch { /* 無痕模式等 */ } }

export function forecastFor(n, date) {
  const c = readCache();
  const f = c && c.byLoc[DAY_LOC[n] || 'kyoto'];
  const v = f && f[date];
  return v ? { ...v, fetchedAt: c.fetchedAt, loc: LOCS[DAY_LOC[n] || 'kyoto'].name } : null;
}

function ago(iso) {
  const ms = Date.now() - new Date(iso).getTime();
  if (!(ms >= 0)) return '';
  const h = Math.floor(ms / 3600000);
  if (h < 1) return '剛更新';
  if (h < 24) return `${h} 小時前更新`;
  return `${Math.floor(h / 24)} 天前更新`;
}

// 一條天氣列（沒資料或不在範圍內回 ''）。opts：{ plan:'sunny'|'rain', rainable:boolean }
export function wxInner(n, date, { plan = 'sunny', rainable = false } = {}) {
  if (!date) return '';
  const today = todayISO();
  if (dayDiff(today, date) < 0) return '';                     // 過去的天不顯示
  const f = inWindow(date, today) ? forecastFor(n, date) : null;
  if (!f) return climateInner(n, date);
  const d = describe(f.code);
  const pop = Number.isFinite(f.pop) ? f.pop : null;
  const wet = pop != null && pop >= RAIN_ON;
  let act = '';
  if (wet && rainable && plan !== 'rain') {
    act = `<button type="button" class="wx-act" data-wx-plan="rain">${ic('rain', 'sm')}切到雨天版</button>`;
  } else if (wet && !rainable) {
    act = `<span class="wx-note">記得帶傘</span>`;
  } else if (rainable && plan === 'rain' && pop != null && pop <= RAIN_OFF) {
    act = `<button type="button" class="wx-act sunny" data-wx-plan="sunny">${ic('sun', 'sm')}切回一般版</button>`;
  }
  return `
    <div class="wx-strip${wet ? ' wet' : ''}" role="group" aria-label="${escapeHtml(f.loc)}天氣預報">
      <span class="wx-ic">${ic(d.icon, 'sm')}</span>
      <span class="wx-main"><b>${escapeHtml(d.text)}</b><span class="num">${Math.round(f.hi)}° / ${Math.round(f.lo)}°</span>${pop != null ? `<span class="wx-pop num">降雨 ${pop}%</span>` : ''}</span>
      ${act}
      <span class="wx-src">${escapeHtml(f.loc)}預報 · ${escapeHtml(ago(f.fetchedAt))}</span>
    </div>`;
}

export function wxSlot(day, ctx) {
  const rainable = (ctx.data.rainDayNums || []).includes(day.n);
  const plan = ctx.data.plan === 'rain' ? 'rain' : 'sunny';
  return `<div class="wx-slot" data-wx-n="${day.n}" data-wx-date="${escapeHtml(day.date || '')}" data-wx-plan-now="${plan}" data-wx-rainable="${rainable ? 1 : 0}">${wxInner(day.n, day.date, { plan, rainable })}</div>`;
}

export function repaint() {
  document.querySelectorAll('.wx-slot[data-wx-n]').forEach(el => {
    el.innerHTML = wxInner(Number(el.dataset.wxN), el.dataset.wxDate, {
      plan: el.dataset.wxPlanNow, rainable: el.dataset.wxRainable === '1',
    });
  });
}

// 背景更新：有任何一天進入預報範圍、在線上、超過 3 小時沒抓才抓。失敗就安靜地用舊資料
let pending = null;
export function refreshWeather(dates) {
  if (pending) return pending;
  const today = todayISO();
  if (!(dates || []).some(d => inWindow(d, today))) return Promise.resolve(false);
  const c = readCache();
  if (c && Date.now() - new Date(c.fetchedAt).getTime() < MAX_AGE) return Promise.resolve(false);
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return Promise.resolve(false);
  const q = new URLSearchParams({
    latitude: LOC_KEYS.map(k => LOCS[k].lat).join(','),
    longitude: LOC_KEYS.map(k => LOCS[k].lon).join(','),
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    timezone: 'Asia/Tokyo',
    forecast_days: '16',
  });
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), TIMEOUT);
  pending = fetch(`https://api.open-meteo.com/v1/forecast?${q}`, { signal: ac.signal, cache: 'no-store' })
    .then(r => { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
    .then(json => {
      const list = Array.isArray(json) ? json : [json];
      const byLoc = (c && c.byLoc) || {};
      LOC_KEYS.forEach((k, i) => {
        const dly = list[i] && list[i].daily;
        if (!dly || !Array.isArray(dly.time)) return;
        const m = byLoc[k] || {};
        dly.time.forEach((date, j) => {
          m[date] = {
            hi: dly.temperature_2m_max?.[j], lo: dly.temperature_2m_min?.[j],
            pop: dly.precipitation_probability_max?.[j] ?? null, code: dly.weather_code?.[j],
          };
        });
        byLoc[k] = m;
      });
      writeCache({ fetchedAt: new Date().toISOString(), byLoc });
      repaint();
      return true;
    })
    .catch(() => false)
    .finally(() => { clearTimeout(t); pending = null; });
  return pending;
}

/* ---------- 往年（過去 10 年同一天）---------- */
const LS_CLIMATE = 'wx.climate';        // { fetchedAt, years:[...], byLoc: { osaka: { '03-01': { hi, lo, wet } } } }（wet＝0–1，下雨年數比例）
const CLIMATE_YEARS = 10;
const TRIP_MD = ['03-01', '03-02', '03-03', '03-04', '03-05', '03-06'];
const WET_MM = 1;                       // 一天累積 ≥ 1 mm 算「有下雨」

function readClimate() {
  try {
    const o = JSON.parse(store.getItem(LS_CLIMATE) || 'null');
    return o && o.byLoc ? o : null;
  } catch { return null; }
}
export function climateFor(n, date) {
  const c = readClimate();
  const m = c && c.byLoc[DAY_LOC[n] || 'kyoto'];
  const v = m && m[String(date).slice(5)];
  return v ? { ...v, years: c.years?.length || CLIMATE_YEARS, loc: LOCS[DAY_LOC[n] || 'kyoto'].name } : null;
}

// 穿搭提醒（只看往年平均，粗略就好）
export function wearTip(lo, wet) {
  const parts = [];
  if (lo <= 3) parts.push('早晚很冷，帶發熱衣和手套');
  else if (lo <= 7) parts.push('早晚涼，穿大衣或薄羽絨');
  else parts.push('薄外套就夠');
  if (wet >= 0.4) parts.push('放一把折傘');
  return parts.join('；');
}

function climateInner(n, date) {
  const c = climateFor(n, date);
  if (!c) return '';
  const rainy = Math.round(c.wet * c.years);
  return `
    <div class="wx-strip clim" role="group" aria-label="${escapeHtml(c.loc)}往年天氣">
      <span class="wx-ic">${ic(c.wet >= 0.4 ? 'rain' : 'sun', 'sm')}</span>
      <span class="wx-main"><b>往年</b><span class="num">${Math.round(c.hi)}° / ${Math.round(c.lo)}°</span><span class="wx-pop">${c.years} 年有 <span class="num">${rainy}</span> 年下雨</span></span>
      <span class="wx-tip">${escapeHtml(wearTip(c.lo, c.wet))}</span>
      <span class="wx-src">${escapeHtml(c.loc)}過去 ${c.years} 年同一天平均 · 出發前 16 天起換成預報</span>
    </div>`;
}

// 打包清單頁：6 天的範圍
export function climateSummary(days) {
  const rows = (days || []).map(d => climateFor(d.n, d.date)).filter(Boolean);
  if (!rows.length) return null;
  const hi = rows.map(r => r.hi), lo = rows.map(r => r.lo);
  const wet = Math.max(...rows.map(r => r.wet));
  const minLo = Math.min(...lo);
  return {
    hi: [Math.round(Math.min(...hi)), Math.round(Math.max(...hi))],
    lo: [Math.round(minLo), Math.round(Math.max(...lo))],
    tip: wearTip(minLo, wet),
    years: rows[0].years,
  };
}

// 抓一次就好：10 個年份各一個小請求（3 個點、3/1–3/6），全部成功才存
let climPending = null;
export function refreshClimate() {
  if (climPending) return climPending;
  if (readClimate()) return Promise.resolve(false);
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return Promise.resolve(false);
  const last = new Date().getFullYear() - 1;
  const years = Array.from({ length: CLIMATE_YEARS }, (_, i) => last - i);
  const one = (y) => {
    const q = new URLSearchParams({
      latitude: LOC_KEYS.map(k => LOCS[k].lat).join(','),
      longitude: LOC_KEYS.map(k => LOCS[k].lon).join(','),
      start_date: `${y}-${TRIP_MD[0]}`, end_date: `${y}-${TRIP_MD[TRIP_MD.length - 1]}`,
      daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum',
      timezone: 'Asia/Tokyo',
    });
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), 10000);
    return fetch(`https://archive-api.open-meteo.com/v1/archive?${q}`, { signal: ac.signal, cache: 'no-store' })
      .then(r => { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(j => (Array.isArray(j) ? j : [j]))
      .finally(() => clearTimeout(t));
  };
  climPending = Promise.all(years.map(one))
    .then(all => {
      const acc = {};                                   // acc[loc][md] = { hi:[], lo:[], wet:[] }
      all.forEach(list => LOC_KEYS.forEach((k, i) => {
        const dly = list[i] && list[i].daily;
        if (!dly || !Array.isArray(dly.time)) return;
        dly.time.forEach((date, j) => {
          const md = String(date).slice(5);
          const a = ((acc[k] ||= {})[md] ||= { hi: [], lo: [], wet: [] });
          const hi = dly.temperature_2m_max?.[j], lo = dly.temperature_2m_min?.[j], pr = dly.precipitation_sum?.[j];
          if (Number.isFinite(hi)) a.hi.push(hi);
          if (Number.isFinite(lo)) a.lo.push(lo);
          if (Number.isFinite(pr)) a.wet.push(pr >= WET_MM ? 1 : 0);
        });
      }));
      const avg = (xs) => xs.reduce((x, y) => x + y, 0) / xs.length;
      const byLoc = {};
      for (const k of Object.keys(acc)) {
        for (const [md, a] of Object.entries(acc[k])) {
          if (!a.hi.length || !a.lo.length || !a.wet.length) continue;
          (byLoc[k] ||= {})[md] = { hi: avg(a.hi), lo: avg(a.lo), wet: avg(a.wet) };
        }
      }
      if (!Object.keys(byLoc).length) return false;
      try { store.setItem(LS_CLIMATE, JSON.stringify({ fetchedAt: new Date().toISOString(), years, byLoc })); } catch { /* 無痕模式等 */ }
      repaint();
      window.dispatchEvent(new CustomEvent('wxclimate'));
      return true;
    })
    .catch(() => false)
    .finally(() => { climPending = null; });
  return climPending;
}
