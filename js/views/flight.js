// 航班頁：索引 + 硬資訊。流程細節連 guides.json 四份
import { escapeHtml, mdInline } from '../lib/md.js';
import { md } from '../lib/fmt.js';

export async function render(root, params, ctx) {
  const days = ctx.data.days || [];
  const flights = [];
  days.forEach(d => {
    (d.items || []).forEach(it => {
      if (it.kind === 'flight') flights.push({ day: d, it });
    });
  });

  root.innerHTML = `
    <div class="wrap">
      <div class="topnav"><a class="back" href="#/tools">← 回小工具</a></div>
      <h1 style="font-family:var(--dis);font-size:22px;margin:14px 0 6px">航班</h1>

      <section class="fl-section">
        <div class="fl-section-h">✈️ 兩班機（預定）</div>
        <div class="fl-flights">
          ${flights.map(renderFlight).join('')}
        </div>
      </section>

      <div class="fl-note faint" style="margin:-4px 0 14px">⚠ 機票還沒買（最晚 1/9）。現在顯示的是預定的華航早班，買好後告訴我班號，我更新這頁。</div>

      <section class="fl-section fl-baggage">
        <div class="fl-section-h">🧳 行李規定</div>
        <ul class="fl-list">
          <li><b>華航、星宇經濟艙</b>：託運 <span class="nw">1 × 23kg</span>、手提 <span class="nw">7kg</span>（以購票時的票種為準）</li>
          <li>伴手禮只買少量，一件託運就夠</li>
        </ul>
      </section>

      <section class="fl-section">
        <div class="fl-section-h">🔋 鋰電池／行動電源</div>
        <div class="fl-note">
          <b>只能手提，不能託運；機上不能用來充電。</b>100Wh 以下沒問題。
          <a class="fl-inline-link" href="#/tools/tips?highlight=tp-battery">看整條攻略 →</a>
        </div>
      </section>

      <section class="fl-section">
        <div class="fl-section-h">📋 流程頁</div>
        <div class="fl-guides">
          <a class="fl-guide" href="#/guide/dep-tpe"><span class="tag">3/1</span><span class="lbl">出發：桃園機場流程</span><span class="chev">›</span></a>
          <a class="fl-guide" href="#/guide/onboard"><span class="tag">機上</span><span class="lbl">機上：餐、廁所、落地前</span><span class="chev">›</span></a>
          <a class="fl-guide" href="#/guide/arr-kix"><span class="tag">3/1</span><span class="lbl">落地：關西機場到南海</span><span class="chev">›</span></a>
          <a class="fl-guide" href="#/guide/dep-kix"><span class="tag">3/6</span><span class="lbl">回程：關西機場出境</span><span class="chev">›</span></a>
          <a class="fl-guide" href="#/guide/arr-tpe"><span class="tag">3/6</span><span class="lbl">回到桃園</span><span class="chev">›</span></a>
        </div>
      </section>

      <section class="fl-section">
        <div class="fl-section-h">🚇 機場交通</div>
        <ul class="fl-list">
          <li><b>桃園</b>：機場捷運，華航 <b>T2</b>（A13）、星宇 <b>T1</b>（A12）。07:00 前到。</li>
          <li><b>去程</b>：關西機場 → 南海 <b>空港急行</b> → なんば，約 <span class="nw">45 分</span>、<span class="nw">≈¥970</span>，刷 ICOCA。</li>
          <li><b>回程</b>：JR 京都 <b>16:22 HARUKA</b> → 17:36 關西機場，指定席 <span class="nw">¥3,590</span>，30 號月台。</li>
        </ul>
      </section>
    </div>
  `;
}

function renderFlight({ day, it }) {
  const title = it.title || '';
  // 標題格式：「華航 CI152　桃園 T2 → 關西機場 T1」——用全形空格分航空/航段，用 → 分起訖
  let airline = title;
  let from = '';
  let to = '';
  const parts = title.split('　');
  if (parts.length >= 2) {
    airline = parts[0].trim();
    const rest = parts.slice(1).join('　');
    const arrow = rest.split(/\s*→\s*/);
    from = (arrow[0] || '').trim();
    to = (arrow[1] || '').trim();
  }

  // 航班跨時區，時鐘相減會錯 → 一律用資料的 durationMin
  const durMin = Number.isFinite(it.durationMin) ? it.durationMin : timeDurationMin(it.time, it.endTime);
  const dur = durMin ? `${Math.floor(durMin / 60)} 小時 ${durMin % 60} 分` : '';
  const dateStr = day.date ? `${md(day.date)}（${day.weekday || ''}）` : '';

  return `
    <article class="fl-card">
      <div class="fl-head">
        <span class="fl-flag">✈️</span>
        <div class="fl-name">
          <div class="fl-airline">${escapeHtml(airline)}</div>
          <div class="fl-date">${escapeHtml(dateStr)}</div>
        </div>
      </div>
      ${from && to ? `
        <div class="fl-route">
          <div class="fl-city">
            <div class="fl-time mono">${escapeHtml(it.time || '')}</div>
            <div class="fl-place">${escapeHtml(from)}</div>
          </div>
          <div class="fl-line">
            <span class="dash"></span>
            <span class="dur">${escapeHtml(dur)}</span>
            <span class="dash"></span>
          </div>
          <div class="fl-city">
            <div class="fl-time mono">${escapeHtml(it.endTime || '')}</div>
            <div class="fl-place">${escapeHtml(to)}</div>
          </div>
        </div>
      ` : ''}
      ${it.seat || it.pnr ? `
        <div class="fl-seat">
          ${it.seat ? `<span>座位 <b>${escapeHtml(it.seat)}</b></span>` : ''}
          ${it.pnr ? `<span>訂位代號 <b class="mono">${escapeHtml(it.pnr)}</b></span>` : ''}
        </div>
      ` : ''}
      ${it.guideId ? `
        <a class="fl-card-link" href="#/guide/${encodeURIComponent(it.guideId)}">看流程 →</a>
      ` : ''}
    </article>
  `;
}

function timeDurationMin(a, b) {
  if (!a || !b) return 0;
  const [ah, am] = a.split(':').map(Number);
  const [bh, bm] = b.split(':').map(Number);
  let mins = (bh * 60 + bm) - (ah * 60 + am);
  if (mins < 0) mins += 24 * 60;
  return mins;
}
