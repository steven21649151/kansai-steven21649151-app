// 早春繪卷的小插圖（內嵌 SVG，細墨線＋柔和色）。顏色走 CSS 變數，深色模式（夜櫻）跟著換。
// - plumBranch()：每日頭卡右上斜出的梅枝（約 120×70）
// - dayArt(n)：每天最下面的小插圖（1 燈籠、2 大阪城、3 奈良鹿、4 鳥居、5 竹林、6 飛機）

const blossom = (cx, cy, r, cls) => `<g class="${cls}" transform="translate(${cx} ${cy})">${
  [0, 72, 144, 216, 288].map(d => `<ellipse rx="${(r * 0.55).toFixed(2)}" ry="${(r * 0.8).toFixed(2)}" cy="${(-r * 0.75).toFixed(2)}" transform="rotate(${d})"/>`).join('')
}<circle class="core" r="${(r * 0.3).toFixed(2)}"/></g>`;

export function plumBranch() {
  return `<svg class="plum-branch" viewBox="0 0 120 70" width="120" height="70" aria-hidden="true" focusable="false">
    <path class="branch" d="M118 4C96 10 84 22 70 26S40 30 22 50M84 20c-2 10 2 18 8 24M52 30c6 4 8 10 6 18"/>
    <circle class="bud" cx="104" cy="9" r="2.2"/><circle class="bud" cx="33" cy="40" r="1.8"/>
    ${blossom(70, 26, 7, 'bl pink')}${blossom(40, 36, 6, 'bl white')}${blossom(92, 42, 6, 'bl pink')}${blossom(22, 50, 5, 'bl pink')}${blossom(56, 48, 4.5, 'bl white')}
  </svg>`;
}

const ART = {
  // 燈籠（道頓堀的提燈）
  1: `<path class="ln" d="M30 4v6M24 10h12"/><rect class="f-red" x="16" y="10" width="28" height="38" rx="12"/><path class="ln" d="M16.5 22h27M16.5 36h27M24 48v4h12v-4M30 52v5"/><path class="ln thin" d="M30 14v30"/>`,
  // 大阪城
  2: `<path class="f-paper" d="M14 52V40h32v12z"/><path class="f-green" d="M8 41l22-10 22 10z"/><path class="f-paper" d="M19 31v-8h22v8z"/><path class="f-green" d="M13 24l17-10 17 10z"/><path class="ln" d="M14 52V40h32v12M8 41l22-10 22 10zM19 31v-8h22v8M13 24l17-10 17 10zM27 52v-6h6v6M4 52h52"/><circle class="f-gold" cx="30" cy="12" r="2"/>`,
  // 奈良鹿
  3: `<ellipse class="f-tan" cx="33" cy="38" rx="15" ry="9"/><circle class="f-tan" cx="18" cy="25" r="7"/><path class="ln" d="M14 18l-4-7M12 13l-4 1M22 18l4-7M24 13l4 1"/><path class="ln" d="M24 30c2 2 4 4 7 4M27 46v8M38 46v8M44 33l4-2"/><ellipse class="ln-only" cx="33" cy="38" rx="15" ry="9"/><circle class="ln-only" cx="18" cy="25" r="7"/><circle class="f-ink" cx="16" cy="24" r="1"/><circle class="f-paper" cx="31" cy="36" r="1.4"/><circle class="f-paper" cx="38" cy="40" r="1.4"/>`,
  // 鳥居
  4: `<path class="f-red" d="M8 13c15 3 29 3 44 0l-2 6H10z"/><path class="ln" d="M8 13c15 3 29 3 44 0l-2 6H10zM14 26h32"/><path class="f-red-stroke" d="M19 20v34M41 20v34"/><path class="ln" d="M30 19v7M4 54h52"/>`,
  // 竹林
  5: `${[12, 24, 36, 48].map((x, i) => `<rect class="f-green" x="${x - 3}" y="${4 + i % 2 * 3}" width="6" height="${50 - i % 2 * 3}" rx="3"/><path class="ln thin" d="M${x - 3} ${18 + i * 2}h6M${x - 3} ${34 + i}h6"/>`).join('')}<path class="ln" d="M15 14c4-2 7-2 10 0M39 22c4-3 7-3 10-1M27 30c-4-2-7-2-9 0"/><path class="ln" d="M4 56h52"/>`,
  // 飛機
  6: `<path class="f-sky" d="M6 40l48-18-14 22-8-5-6 8-3-10z"/><path class="ln" d="M6 40l48-18-14 22-8-5-6 8-3-10zM23 37l31-15"/><circle class="f-gold" cx="46" cy="12" r="6"/><circle class="ln-only" cx="46" cy="12" r="6"/><path class="ln thin" d="M6 52c8-3 16-3 24 0s16 3 24 0"/>`,
};

export function dayArt(n) {
  const body = ART[n] || ART[1];
  return `<svg class="day-art" viewBox="0 0 60 60" width="56" height="56" aria-hidden="true" focusable="false">${body}</svg>`;
}

/**
 * 會開花的梅枝：open 朵已經開了（最多 12 朵），其餘是花苞。
 * knots：結在枝上的御神籤 [{ label, luck, trial }]，最多 6 支。
 * 打包清單（完成越多開越多）和集印帳共用。
 */
const BUDS = [[34, 58, 7], [62, 44, 8], [86, 60, 6.5], [108, 34, 8], [132, 52, 7], [158, 26, 8.5], [180, 46, 7], [206, 30, 8], [230, 50, 7], [254, 24, 8], [278, 40, 7], [300, 18, 8.5]];
const KNOTS = [[60, 54], [109, 43], [156, 38], [205, 34], [254, 30], [298, 19]];   // 剛好六天六支
export const PLUM_MAX = BUDS.length;
export function plumGrow({ open = 0, pop = -1, knots = [] } = {}) {
  const tall = knots.length ? 104 : 78;
  return `<svg class="plum-grow" viewBox="0 0 320 ${tall}" aria-hidden="true" focusable="false">
    <path class="branch" d="M2 66C40 60 70 50 104 44S170 36 206 34S280 28 318 10M62 53C60 49 61 47 62 44M104 44C105 40 107 37 108 34M150 38C154 34 156 30 158 26M206 34v-4M250 31C252 28 253 26 254 24M34 61v-3M86 48C86 53 86 57 86 60M130 41C132 45 132 48 132 52M178 36C180 40 180 43 180 46M228 33C230 40 230 45 230 50M276 27C278 32 278 36 278 40"/>
    ${BUDS.map(([x, y, r], i) => (i < open
      ? `<g class="pg-b${i === pop ? ' pop' : ''}" style="transform-origin:${x}px ${y}px">${blossom(x, y, r, `bl ${i % 3 === 1 ? 'white' : 'pink'}`)}</g>`
      : `<circle class="bud" cx="${x}" cy="${y}" r="2.6"/>`)).join('')}
    ${knots.slice(-6).map((k, i) => { const [x, y] = KNOTS[i]; return `<g class="pg-k${k.trial ? ' trial' : ''}" style="transform-origin:${x}px ${y}px"><path d="M${x - 6} ${y - 4}l12 6-1 5-12-6zM${x + 6} ${y - 4}l-12 6 1 5 12-6z"/><path d="M${x - 3} ${y + 5}l-4 20 6 1 3-20zM${x + 2} ${y + 5}l3 21 6-1-5-20z"/><text x="${x}" y="${y + 40}">${k.label}</text></g>`; }).join('')}
  </svg>`;
}
/** 完成比例 → 開幾朵：有做就至少一朵，全部做完才全開 */
export const plumOpen = (done, total) => (!done || !total ? 0 : done >= total ? PLUM_MAX : Math.min(PLUM_MAX - 1, Math.max(1, Math.floor(done / total * PLUM_MAX))));
