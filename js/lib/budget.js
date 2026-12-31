// 預算顯示：首頁 hero 的「預計總花費」＋每日頭卡的「行程預估／已花」小圖示
// 資料來源：data/days.json 的 budget（全程，NT$，依 10_詳細行程「04 預算」）與每天的 costEstimate（日圓）
// 「行程預估」和「每天平均」全 App 都從這裡拿（每日頭卡、記帳頁、帳務分析），不要在別的地方另外寫一個每日預算

import { ic } from './icons.js';

const fmtInt = (n) => Math.round(Number(n) || 0).toLocaleString('en-US');
const yen = (n) => '¥' + fmtInt(n);

// 某一天的行程預估 { min, max }（日圓）；不在行程內的日期 → null
export function dayEstimate(day) {
  const e = day && day.costEstimate;
  const max = Number(e?.max) || Number(e?.min) || 0;
  return max > 0 ? { min: Number(e.min) || max, max } : null;
}
// 每天平均可花（日圓）：每天行程預估的上限加起來 ÷ 天數
export function averagePerDay(days) {
  const all = (days || []).map(dayEstimate).filter(Boolean);
  return all.length ? Math.round(all.reduce((s, e) => s + e.max, 0) / all.length) : 0;
}
// 「¥4,300–5,500」「NT$897–1,148」
export const estimateYen = (e) => (e.min !== e.max ? `${yen(e.min)}–${fmtInt(e.max)}` : yen(e.max));
export const estimateTwd = (e, rate) => (e.min !== e.max ? `NT$${fmtInt(e.min * rate)}–${fmtInt(e.max * rate)}` : `NT$${fmtInt(e.max * rate)}`);

// 一天的實際花費（日圓）：記帳的 dayN 對到這天，或日期等於這天
export function spentForDay(day, rows) {
  if (!day) return 0;
  return (rows || []).reduce((s, r) => {
    const hit = r && (r.dayN === day.n || r.date === day.date);
    return hit ? s + (Number(r.jpy) || 0) : s;
  }, 0);
}

// 每日頁首右上：圓環（實花／預算上限）＋兩行文字
export function renderDayMoney(day, rows, rate) {
  const est = dayEstimate(day);
  if (!est) return '';
  const cap = est.max;
  const spent = spentForDay(day, rows);
  const pct = Math.round(spent / cap * 100);
  const over = spent > cap;
  const R = 14, C = 2 * Math.PI * R;
  const len = Math.min(1, spent / cap) * C;
  const budgetText = estimateYen(est);
  const label = `這天行程預估 ${budgetText} 日圓，已記帳 ${yen(spent)}，${pct}%`;
  return `
    <a class="day-money${over ? ' over' : ''}${spent > 0 ? ' has' : ''}" href="#/tools/stats" aria-label="${label}">
      <span class="dm-lines">
        <span class="dm-row"><span class="dm-ic" aria-hidden="true">${ic('target', 'sm')}</span><span class="dm-k">行程預估</span><span class="dm-v">${budgetText}</span></span>
        <span class="dm-row spent"><span class="dm-ic" aria-hidden="true">${ic('wallet', 'sm')}</span><span class="dm-k">已花</span><span class="dm-v">${yen(spent)}</span></span>
        ${rate > 0 ? `<span class="dm-twd">≈${estimateTwd(est, rate)}</span>` : ''}
      </span>
      <span class="dm-ringbox" aria-hidden="true">
        <svg class="dm-ring" viewBox="0 0 36 36">
          <circle cx="18" cy="18" r="${R}" class="bg"/>
          <circle cx="18" cy="18" r="${R}" class="fg" stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}" transform="rotate(-90 18 18)"/>
        </svg>
        <span class="dm-pct">${spent > 0 ? pct + '%' : '—'}</span>
      </span>
    </a>`;
}

// hero「二〇二七 · 早春 · 3/1–3/6」下面那一行
export function renderHeroTotal(ctx, rows = []) {
  const el = document.getElementById('heroTotal');
  const b = ctx?.data?.budget;
  if (!el) return;
  if (!b || !b.totalTwd) { el.hidden = true; return; }
  const prepaid = (b.lines || []).filter(l => l.prepaid);
  const prepaidTwd = prepaid.reduce((s, l) => s + (l.twd || 0), 0);
  const localTwd = b.totalTwd - prepaidTwd;
  const spentTwd = (rows || []).reduce((s, r) => s + (Number(r.twd) || 0), 0);
  const parts = prepaid.map(l => `${l.short || l.label} ${fmtInt(l.twd)}`);
  parts.push(`當地 ≈${fmtInt(localTwd)}`);
  if (spentTwd > 0) parts.push(`已記帳 ${fmtInt(spentTwd)}`);
  el.hidden = false;
  el.innerHTML = `
    <a class="ht-pill" href="#/tools/stats" aria-label="預計總花費 新台幣 ${fmtInt(b.totalTwd)} 元，看帳務分析">
      <span class="ht-ic" aria-hidden="true">${ic('coins', 'sm')}</span>
      <span class="ht-k">預計總花費</span>
      <span class="ht-v">NT$${fmtInt(b.totalTwd)}</span>
    </a>
    <span class="ht-sub">${parts.map((p, i) => `<span class="nw">${p}${i < parts.length - 1 ? ' ·' : ''}</span>`).join(' ')}</span>`;
}
