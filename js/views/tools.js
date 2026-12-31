// 小工具選單
import { store } from '../lib/store.js';
import { escapeHtml } from '../lib/md.js';
import { pendingBeforeStats } from './packing.js';
import { todayLedgerYen } from './ledger.js';
import { ledgerTotalYen } from './stats.js';
import { yen } from '../lib/fmt.js';
import { ic } from '../lib/icons.js';
import { allStamps, stopsOfDay } from '../lib/stamps.js';
import { toolsScene } from '../lib/panorama.js';

// 分組：緊急（整列、紅色）→ 出發前 → 旅途中 → 設定（縮小放最後）
const SOS = { key: 'sos', icon: 'siren', label: '出事了', hint: '護照不見、卡不能用、生病受傷' };
const GROUPS = [
  { tz: '行前', desc: '出發前', cls: 'wide', tools: [
    { key: 'packing', icon: 'backpack', label: '打包清單' },
    { key: 'tickets', icon: 'ticket', label: '票券' },
    { key: 'flight',  icon: 'plane', label: '航班' },
    { key: 'tips',    icon: 'bulb', label: '攻略 Tips' },
  ] },
  { tz: '旅中', desc: '旅途中', cls: '', tools: [
    { key: 'phrases', icon: 'speech', label: '日英字卡' },
    { key: 'ledger',  icon: 'wallet', label: '記帳' },
    { key: 'rate',    icon: 'swap', label: '匯率' },
    { key: 'journal', icon: 'book', label: '手帳' },
    { key: 'stamps',  icon: 'seal', label: '集印帳' },
    { key: 'stats',   icon: 'chart', label: '帳務分析' },
  ] },
  { cls: 'small', tools: [
    { key: 'settings', icon: 'gear', label: '設定', hint: '雨天版、深色、動態、備份' },
  ] },
];
const TOOLS = [SOS, ...GROUPS.flatMap(g => g.tools)];

export async function render(root, params, ctx) {
  const sub = params && params.sub;

  if (!sub) {
    // 計算格子上的數量、進度
    const packing = ctx.data.packingGroups || [];
    const packingTotal = packing.reduce((n, g) => n + (g.items?.length || 0), 0);
    const packingDone = countPackingDone(packing);
    const tipCount = (ctx.data.tips || []).length;
    // 今天／全程記了多少（只讀）。null → 不可用；0 → 沒紀錄
    const [ledgerToday, ledgerTotal] = await Promise.all([todayLedgerYen(), ledgerTotalYen()]);

    const stops = [...new Set((ctx.data.days || []).flatMap(stopsOfDay))];
    const got = allStamps();
    const stamps = `${stops.filter(id => got[id]).length} / ${stops.length}`;

    const stats = pendingBeforeStats(ctx);
    const reminder = renderReminder(stats);

    root.innerHTML = `
      <div class="wrap">
        <div class="topnav"><a class="back" href="#/">← 回行程</a></div>
        <header class="tool-hero">
          ${toolsScene()}
          <h1 class="page-title">小工具</h1>
        </header>
        <a href="#/tools/sos" class="tool-sos">
          <span class="ts-ic">${ic(SOS.icon)}</span>
          <span class="ts-t"><b>${SOS.label}</b><span>${SOS.hint}</span></span>
          ${ic('chevright')}
        </a>
        ${GROUPS.map((g, gi) => `
          <section class="tool-group">
            ${g.tz ? `<h2 class="segdiv"><span class="tz">${g.tz}</span><span class="seg-rule"><span class="seg-desc">${g.desc}</span></span></h2>` : ''}
            ${gi === 0 ? reminder : ''}
            <div class="tool-menu ${g.cls}">
              ${g.tools.map((t) => renderTile(t, { packingDone, packingTotal, tipCount, ledgerToday, ledgerTotal, stamps }, TOOLS.indexOf(t))).join('')}
            </div>
          </section>`).join('')}

        <section style="margin-top:24px">
          <div class="set-h" style="margin-bottom:8px">${ic('link', 'sm')}常用 App</div>
          <div class="ext-row">
            <a class="ext-btn" href="https://translate.google.com/?sl=ja&tl=zh-TW&op=translate" target="_blank" rel="noopener">
              <span class="ico">${ic('globe')}</span><span class="lbl">Google 翻譯</span>
              <span class="ext-hint">會開 App 或網頁版</span>
            </a>
            <a class="ext-btn" href="https://services.digital.go.jp/visit-japan-web/" target="_blank" rel="noopener">
              <span class="ico">${ic('passport')}</span><span class="lbl">Visit Japan Web</span>
              <span class="ext-hint">會開 App 或網頁版</span>
            </a>
            <a class="ext-btn" href="https://www.google.com/maps/" target="_blank" rel="noopener">
              <span class="ico">${ic('map')}</span><span class="lbl">Google 地圖</span>
              <span class="ext-hint">會開 App 或網頁版</span>
            </a>
            <a class="ext-btn" href="https://world.jorudan.co.jp/mln/zh-TW/" target="_blank" rel="noopener">
              <span class="ico">${ic('train')}</span><span class="lbl">Jorudan 轉乘</span>
              <span class="ext-hint">網頁版</span>
            </a>
            <a class="ext-btn" href="https://www.hotpepper.jp/strJ003624554/" target="_blank" rel="noopener">
              <span class="ico">${ic('fish')}</span><span class="lbl">HotPepper Rikusui</span>
              <span class="ext-hint">3/2 晚餐訂位</span>
            </a>
            <a class="ext-btn" href="https://restaurant.ikyu.com/102108/" target="_blank" rel="noopener">
              <span class="ico">${ic('bento')}</span><span class="lbl">一休 祇園 ゆやま</span>
              <span class="ext-hint">3/4 午餐訂位</span>
            </a>
          </div>
        </section>
      </div>
    `;

    return;
  }

  // fallback：未知的子頁（不會走到，因為 router 已直接接管 phrases/tips/packing/flight/rate）
  const item = TOOLS.find(t => t.key === sub);
  root.innerHTML = `
    <div class="wrap">
      <div class="topnav"><a class="back" href="#/tools">← 回小工具</a></div>
      <div class="empty">
        <div style="font-size:var(--f-xl);margin-bottom:8px">${ic(item?.icon || 'cone')}</div>
        <div style="font-family:var(--dis);font-size:var(--f-m);color:var(--ink)">${escapeHtml(item?.label || sub)}</div>
        <div class="small" style="margin-top:8px">這個功能還在準備中</div>
      </div>
    </div>
  `;
}

function renderTile(t, s, i = 0) {
  const href = `#/tools/${t.key}`;
  const status = t.soon ? '<span class="status">準備中</span>' : '';
  let meta = t.hint ? `<span class="hint">${t.hint}</span>` : '';
  if (t.key === 'packing') meta = `<span class="meta">${s.packingDone} / ${s.packingTotal}</span>`;
  else if (t.key === 'stamps') meta = `<span class="meta">${s.stamps}</span>`;
  else if (t.key === 'tips') meta = `<span class="meta">${s.tipCount} 條</span>`;
  else if (t.key === 'stats') {
    meta = s.ledgerTotal ? `<span class="meta">全程 ${yen(s.ledgerTotal)}</span>` : `<span class="meta">還沒記帳</span>`;
  }
  else if (t.key === 'ledger') {
    if (s.ledgerToday == null)   meta = '';
    else if (s.ledgerToday === 0) meta = `<span class="meta">還沒記帳</span>`;
    else                          meta = `<span class="meta">今日 ${yen(s.ledgerToday)}</span>`;
  }
  return `
    <a href="${href}" class="tool-tile" style="--k:${i}">
      <span class="emoji tile-ic" data-tool="${t.key}">${ic(t.icon)}</span>
      <span class="label">${escapeHtml(t.label)}</span>
      ${meta || status}
    </a>
  `;
}

function countPackingDone(groups) {
  let n = 0;
  for (const g of groups) {
    for (const it of (g.items || [])) {
      try { if (store.getItem('packing.' + it.id) === '1') n++; } catch {}
    }
  }
  return n;
}

function renderReminder(stats) {
  if (!stats || stats.pending === 0) return '';
  const next = stats.next;
  const line = next
    ? (next.overdue
        ? `<b>已逾期</b>：${escapeHtml(next.text)}（${formatMD(next.deadline)}）`
        : `最近一件：${escapeHtml(next.text)}（${formatMD(next.deadline)} 到期）`)
    : '';
  return `
    <a class="pk-reminder" href="#/tools/packing">
      <span class="ico">${ic('alarm')}</span>
      <div class="body">
        出發前還有 <b>${stats.pending}</b> 件事沒做。<br>
        <span class="small">${line}</span>
      </div>
      <span class="go">看清單</span>
    </a>
  `;
}

function formatMD(iso) {
  if (!iso || iso.length < 10) return iso || '';
  return `${Number(iso.slice(5, 7))}/${Number(iso.slice(8, 10))}`;
}
