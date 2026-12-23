// 試玩用的切換器：只有網址帶 ?fx=a|b|c 而且不是正式站時才會載入（app.js）。
// 三個版本選定之後，這個檔案和 app.js 裡載入它的那一行會拿掉。
//
//   ?fx=b                       用哪一版打開
//   ?fx=c&now=2027-03-03T10:20  假裝現在是旅途中的這個時間
import { forceLevel, fx, onFx } from './fx.js';
import { store } from './store.js';
import { getPlan, setPlan } from './plan.js';
import { setTheme } from './theme.js';

const NAMES = { a: ['A', '低調'], b: ['B', '適中'], c: ['C', '華麗'] };
const TRIP = '2027-03-03T10:20';

export async function initPreview() {
  const q = new URLSearchParams(location.search);
  const lv = NAMES[q.get('fx')] ? q.get('fx') : 'b';
  window.__preview = true;
  if (q.get('now')) fakeNow(q.get('now'));
  if (!store.getItem('theme')) setTheme('light');          // 試玩先用淺色，按「夜櫻」再換
  forceLevel(lv);
  const css = document.createElement('style');
  css.textContent = `
    body { padding-bottom: 104px; }
    body:has(.pv:not(.min)) .to-now { bottom: calc(var(--pv-h, 94px) + 18px + env(safe-area-inset-bottom, 0px)); }
    .pv { position: fixed; left: 50%; bottom: calc(10px + env(safe-area-inset-bottom, 0px)); z-index: 60; width: min(94vw, 372px); transform: translateX(-50%); padding: 8px; border: 1.5px solid var(--frame); border-radius: 18px; background: var(--card); color: var(--ink); box-shadow: 0 10px 30px -10px rgba(40, 20, 20, .5); font-family: var(--sans); }
    .pv-main { display: flex; gap: 6px; }
    .pv button { min-height: 36px; padding: 0 6px; border: 1px solid var(--rule); border-radius: 12px; background: transparent; color: var(--ink); font: inherit; font-size: 14px; white-space: nowrap; }
    .pv-main button[data-lv] { flex: 1; }
    .pv button[aria-pressed="true"] { background: var(--indigo); border-color: var(--indigo); color: var(--indigo-ink); font-weight: 700; }
    .pv-main .pv-x { flex: 0 0 36px; }
    .pv-sub { display: flex; gap: 6px; margin-top: 6px; }
    .pv-sub button { flex: 1; font-size: 12px; min-height: 32px; }
    .pv-note { margin: 6px 4px 0; font-size: 12px; line-height: 1.5; color: var(--accent-ink); }
    .pv.min { width: auto; left: auto; right: 10px; transform: none; padding: 0; border-radius: 999px; }
    .pv.min > :not(.pv-open) { display: none; }
    .pv-open { display: none; }
    .pv.min .pv-open { display: block; min-width: 52px; min-height: 44px; border: 0; font-weight: 700; }`;
  document.head.append(css);
  window.addEventListener('DOMContentLoaded', mount, { once: true });
  if (document.readyState !== 'loading') mount();

  function mount() {
    if (document.querySelector('.pv')) return;
    const bar = document.createElement('div');
    bar.className = 'pv';
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', '試玩切換');
    document.body.append(bar);
    const paint = () => {
      const now = document.documentElement.dataset.fx;
      const rain = getPlan() === 'rain';
      const dark = document.documentElement.dataset.theme === 'dark';
      bar.innerHTML = `
        <div class="pv-main">${Object.entries(NAMES).map(([k, [id, t]]) => `<button type="button" data-lv="${k}" aria-pressed="${q.get('fx') === k}">${id} ${t}</button>`).join('')}<button type="button" class="pv-x" data-a="min" aria-label="收起">－</button></div>
        <div class="pv-sub">
          <button type="button" data-a="rain" aria-pressed="${rain}">雨天版</button>
          <button type="button" data-a="dark" aria-pressed="${dark}">夜櫻</button>
          <button type="button" data-a="trip" aria-pressed="${q.has('now')}">假裝旅途中</button>
          ${q.get('fx') === 'c' ? '<button type="button" data-a="open">重播開場</button>' : ''}
        </div>
        ${now === 'off' ? '<p class="pv-note">你的手機開了「減少動態效果」，所以看不到動畫；到手機設定關掉就能試。</p>' : ''}
        <button type="button" class="pv-open" data-a="max">試玩</button>`;
      if (!bar.classList.contains('min')) document.documentElement.style.setProperty('--pv-h', `${bar.offsetHeight}px`);
    };
    const url = () => { history.replaceState(null, '', `?${q}${location.hash}`); };
    const reload = () => { url(); location.reload(); };
    bar.addEventListener('click', async (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.lv) { q.set('fx', b.dataset.lv); url(); forceLevel(b.dataset.lv); if (b.dataset.lv === 'c') (await import('./opening.js')).playOpening({ again: true }); paint(); return; }
      const a = b.dataset.a;
      if (a === 'min' || a === 'max') bar.classList.toggle('min', a === 'min');
      else if (a === 'rain') { setPlan(getPlan() === 'rain' ? 'sunny' : 'rain'); if (!/day\/[25]/.test(location.hash)) location.hash = '#/day/5'; setTimeout(reload, 60); }
      else if (a === 'dark') { setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); paint(); }
      else if (a === 'trip') { if (q.has('now')) q.delete('now'); else { q.set('now', TRIP); location.hash = '#/day/3'; } setTimeout(reload, 60); }
      else if (a === 'open') (await import('./opening.js')).playOpening({ again: true });
    });
    onFx(paint);
    new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    paint();
  }
}

// 把整個 App 的「現在」換成指定的時間（時鐘照走）
function fakeNow(iso) {
  const Real = Date;
  const off = new Real(iso).getTime() - Real.now();
  if (!Number.isFinite(off)) return;
  window.Date = class extends Real {
    constructor(...a) { if (a.length) super(...a); else super(Real.now() + off); }
    static now() { return Real.now() + off; }
  };
}
