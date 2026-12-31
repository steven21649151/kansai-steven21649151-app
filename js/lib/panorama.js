// 頁首的「六日全景繪卷」：一張連續的長卷，六天各一段，換天時整張橫移到當天的景。
// 全部是手畫的內嵌 SVG（細墨線＋柔和色，跟 art.js 同一套畫法），顏色走 css/pano.css 的變數，夜櫻會換成夜景。
//
// 分成四層（後面的走慢、前面的走快，做出遠近）：far 遠山、mist 霞雲、main 地標、front 近景金雲。
// 每一層的間距都照自己的速度排，所以停在任何一天時構圖都一樣，只有移動中看得出遠近差。
// 適中版四層同速（只有一個合成層，比較省電）。
//
// 會動、可以點的東西（飛機、提燈、鯨鯊、鹿、狐狸、竹葉）另外拆成小圖 SPRITES，
// 疊在地標層上面：動畫只動小圖，不會讓整張長卷重畫。

export const SCENE_W = 420;
export const SCENE_H = 200;
const G = 188;              // 地平線
export const SCENES = 6;
export const SPEED = { far: .35, mist: .62, main: 1, front: 1.22 };
const r1 = (n) => Math.round(n * 10) / 10;

/* ---------- 小工具 ---------- */
const at = (x, y, body, s = 1, extra = '') => `<g transform="translate(${r1(x)} ${r1(y)})${s !== 1 ? ` scale(${s})` : ''}${extra}">${body}</g>`;
const rect = (x, y, w, h, c, rx = 0) => `<rect class="${c}" x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}"${rx ? ` rx="${rx}"` : ''}/>`;
const path = (d, c) => `<path class="${c}" d="${d}"/>`;
const dot = (x, y, r, c) => `<circle class="${c}" cx="${r1(x)}" cy="${r1(y)}" r="${r}"/>`;

// 入母屋屋頂：cx 中心、y 屋脊高、rw 屋脊寬、ew 屋簷寬、h 高、l 簷角翹起
const roofD = (cx, y, rw, ew, h, l = 3) => {
  const a = rw / 2, b = ew / 2, k = (ew - rw) / 2;
  return `M${r1(cx - a)} ${r1(y)}H${r1(cx + a)}C${r1(cx + a + k * .2)} ${r1(y + h * .55)} ${r1(cx + a + k * .62)} ${r1(y + h * .88)} ${r1(cx + b)} ${r1(y + h - l)}`
    + `Q${r1(cx + b * .55)} ${r1(y + h + 1)} ${r1(cx)} ${r1(y + h + 1)}Q${r1(cx - b * .55)} ${r1(y + h + 1)} ${r1(cx - b)} ${r1(y + h - l)}`
    + `C${r1(cx - a - k * .62)} ${r1(y + h * .88)} ${r1(cx - a - k * .2)} ${r1(y + h * .55)} ${r1(cx - a)} ${r1(y)}Z`;
};
const roof = (cx, y, rw, ew, h, l, c = 'z-roof') => path(roofD(cx, y, rw, ew, h, l), c);
// 屋瓦的幾條淡線
const tiles = (cx, y, rw, ew, h, n = 5) => {
  let d = '';
  for (let i = 1; i < n; i++) { const t = i / n - .5; d += `M${r1(cx + t * rw)} ${r1(y + 1)}Q${r1(cx + t * (rw + ew) / 2)} ${r1(y + h * .6)} ${r1(cx + t * ew * .92)} ${r1(y + h - .5)}`; }
  return path(d, 'z-thin');
};
const pillars = (x, y, w, h, n, c = 'z-pil') => {
  let d = '';
  for (let i = 0; i <= n; i++) d += `M${r1(x + w * i / n)} ${r1(y)}v${r1(h)}`;
  return path(d, c);
};

// 梅花
const ume = (x, y, r, c = 'z-ume') => `<g transform="translate(${r1(x)} ${r1(y)})">${[0, 72, 144, 216, 288].map(a => `<circle class="${c}" r="${r1(r * .52)}" cy="${r1(-r * .56)}" transform="rotate(${a})"/>`).join('')}<circle class="z-core" r="${r1(r * .26)}"/></g>`;

// 源氏雲：先畫一圈外框，再整片填色，中間不會有接縫線
const cloud = (x, y, bars, c = 'z-gold') => {
  const caps = bars.map(([dx, dy, w, h]) => `<rect x="${r1(x + dx)}" y="${r1(y + dy)}" width="${w}" height="${h}" rx="${h / 2}"/>`).join('');
  return `<g class="${c}-o">${caps}</g><g class="${c}">${caps}</g>`;
};

// 松樹
const pine = (x, y, s = 1) => at(x, y, `
  ${path('M0 0C1 -8 -4 -12 -1 -20C1 -26 4 -28 3 -34', 'z-trunk')}
  ${path('M-16 -14c2-5 8-6 12-4 4-3 11-2 13 2 1 3-2 5-5 5h-15c-4 0-6-1-5-3zM-8 -25c1-5 7-7 11-5 5-1 10 1 10 5 0 3-3 4-6 4h-11c-3 0-5-2-4-4zM-3 -35c1-4 4-6 7-5 4 0 6 2 6 5 0 2-2 3-4 3h-6c-2 0-4-1-3-3z', 'z-pine')}`, s);

/* ---------- 第一天：難波八阪神社獅子殿、道頓堀的橋 ---------- */
function lion(x, y, s = 1) {
  const curl = (cx, cy, r) => path(`M${cx - r} ${cy}a${r} ${r} 0 1 1 ${r} ${r}a${r * .55} ${r * .55} 0 1 1 ${r * .1} ${-r * 1.05}`, 'z-curl');
  return at(x, y, `
    ${path('M-48 0V-40C-52 -66 -30 -82 0 -82S52 -66 48 -40V0z', 'z-lion')}
    ${curl(-36, -58, 9)}${curl(-20, -72, 9)}${curl(0, -77, 9)}${curl(20, -72, 9)}${curl(37, -57, 9)}${curl(-44, -36, 8)}${curl(45, -35, 8)}
    ${path('M-33 -53c5-6 15-7 21-1M33 -53c-5-6-15-7-21-1', 'z-brow')}
    ${dot(-20, -44, 8.5, 'z-y')}${dot(20, -44, 8.5, 'z-y')}${dot(-18, -43, 3.4, 'z-ink')}${dot(18, -43, 3.4, 'z-ink')}
    ${path('M-15 -30C-14 -38 -7 -41 0 -41S14 -38 15 -30C10 -25 -10 -25 -15 -30z', 'z-lion2')}${dot(-6, -31, 2.4, 'z-ink')}${dot(6, -31, 2.4, 'z-ink')}
    ${path('M-37 0V-14C-34 -24 -16 -26 0 -26S34 -24 37 -14V0z', 'z-mouth')}
    ${path('M-34 -17C-26 -24 -14 -25 0 -25S26 -24 34 -17L31 -11 26 -17 21 -12 15 -18 8 -13 0 -19 -8 -13 -15 -18 -21 -12 -26 -17 -31 -11z', 'z-w')}
    ${rect(-30, -4, 60, 4, 'z-t')}`, s);
}

function scene1(x) {
  return [
    // 道頓堀：河、橋、掛提燈的繩子（提燈在 SPRITES）
    path(`M${x + 132} ${SCENE_H}C${x + 138} ${G + 1} ${x + 160} ${G} ${x + 184} ${G}H${x + 270}C${x + 284} ${G} ${x + 296} ${G + 2} ${x + 300} ${SCENE_H}z`, 'z-b0'),
    path(`M${x + 168} ${G + 3}q8-3 16 0t16 0M${x + 214} ${G + 7}q8-3 16 0t16 0`, 'z-wave'),
    at(x + 226, G, `${path('M-46 0C-30 -17 30 -17 46 0H36C22 -9 -22 -9 -36 0z', 'z-bridge')}${path('M-40 -4C-26 -22 26 -22 40 -4M-34 -9v5M-22 -14v5M-8 -17v5M8 -17v5M22 -14v5M34 -9v5', 'z-line')}`),
    path(`M${x + 184} 112C${x + 208} 132 ${x + 244} 132 ${x + 280} 108`, 'z-line'),
    lion(x + 338, G, 1.12),
    pine(x + 404, G, .9),
  ].join('');
}

/* ---------- 第二天：大阪城梅林、海遊館 ---------- */
function castle(x, y, s = 1) {
  const gable = (cx, cy, w, h) => path(`M${cx - w} ${cy}Q${cx - w * .4} ${cy - h * .3} ${cx} ${cy - h}Q${cx + w * .4} ${cy - h * .3} ${cx + w} ${cy}z`, 'z-w');
  return at(x, y, `
    ${path('M-50 0C-46 -10 -42 -18 -40 -26H40C42 -18 46 -10 50 0z', 'z-stone')}
    ${path('M-45 -9h22M-15 -9h26M20 -9h24M-41 -18h14M-19 -18h20M9 -18h24M-24 -9v9M11 -9v9M-19 -18v9M9 -26v8', 'z-thin')}
    ${rect(-35, -38, 70, 12, 'z-w')}${path('M-28 -32h8M-12 -32h8M4 -32h8M20 -32h8', 'z-win')}
    ${roof(0, -50, 56, 88, 13, 4)}${tiles(0, -50, 56, 88, 13, 8)}${gable(-20, -37.5, 13, 9)}${gable(20, -37.5, 13, 9)}
    ${rect(-26, -61, 52, 12, 'z-w')}${path('M-18 -55h7M-4 -55h8M11 -55h7', 'z-win')}
    ${roof(0, -73, 40, 68, 13, 4)}${tiles(0, -73, 40, 68, 13, 6)}${gable(0, -60.5, 14, 11)}
    ${rect(-19, -83, 38, 11, 'z-w')}${path('M-12 -77.5h6M-3 -77.5h6M6 -77.5h6', 'z-win')}
    ${roof(0, -94, 28, 52, 12, 4)}${tiles(0, -94, 28, 52, 12, 5)}
    ${rect(-14, -105, 28, 12, 'z-dark')}${path('M-10 -99c2-3 5-3 7 0M3 -99c2-3 5-3 7 0', 'z-goldline')}
    ${roof(0, -119, 20, 44, 15, 4)}${tiles(0, -119, 20, 44, 15, 5)}
    ${path('M-10 -119c-3-1-5-5-3-8 1 3 3 4 5 5zM10 -119c3-1 5-5 3-8-1 3-3 4-5 5z', 'z-y')}`, s);
}
// 青海波
const seigaiha = (x, y, cols, rows, R = 13) => {
  let out = '';
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const cx = x + i * R * 2 + (j % 2 ? R : 0), cy = y + j * R * .62;
    out += `<circle class="z-sea" cx="${r1(cx)}" cy="${r1(cy)}" r="${R}"/><circle class="z-sea2" cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(R * .62)}"/><circle class="z-sea2" cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(R * .28)}"/>`;
  }
  return out;
};
const plumTree = (x, y, s, c = 'z-ume') => at(x, y, `
  ${path('M0 0C-2 -9 3 -14 0 -24M0 -15C6 -18 10 -23 12 -30M0 -20C-6 -22 -11 -27 -13 -33M0 -24C2 -29 1 -33 3 -38', 'z-trunk')}
  ${ume(-13, -34, 6, c)}${ume(12, -31, 6.5, c)}${ume(3, -40, 6.5, c)}${ume(-5, -27, 5.5, c)}${ume(7, -22, 5, c)}${ume(-19, -27, 4.6, c)}${ume(19, -26, 4.8, c)}${ume(-7, -42, 4.6, c)}`, s);


function scene2(x) {
  return [
    castle(x + 310, G),
    plumTree(x + 374, G + 2, 1.02), plumTree(x + 397, G + 4, .78, 'z-umew'),
  ].join('');
}

/* ---------- 第三天：奈良，大佛殿、五重塔 ---------- */
function daibutsuden(x, y, s = 1) {
  return at(x, y, `
    ${rect(-66, -5, 132, 5, 'z-stone')}
    ${rect(-60, -28, 120, 23, 'z-w')}${pillars(-60, -28, 120, 23, 9)}${rect(-10, -24, 20, 19, 'z-door')}
    ${roof(0, -46, 108, 156, 19, 5)}${tiles(0, -46, 108, 156, 19, 12)}
    ${path('M-20 -27.5C-14 -29 -10 -37 0 -37S14 -29 20 -27.5z', 'z-w')}
    ${rect(-44, -57, 88, 11, 'z-w')}${pillars(-44, -57, 88, 11, 9)}
    ${roof(0, -83, 62, 122, 27, 6)}${tiles(0, -83, 62, 122, 27, 9)}
    ${path('M-31 -83c-4-1-6-6-4-11 1 4 4 6 7 7zM31 -83c4-1 6-6 4-11-1 4-4 6-7 7z', 'z-y')}`, s);
}
// 塔：x,y 為塔底中心；n 層
function pagoda(x, y, n, w, step, c = 'z-roof', wall = 'z-w') {
  let out = '';
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), ew = w * (1 - t * .34), top = -(i + 1) * step;
    out += rect(-ew * .27, top + step * .42, ew * .54, step * .6, wall) + pillars(-ew * .27, top + step * .42, ew * .54, step * .6, 3)
      + roof(0, top, ew * (i === n - 1 ? .1 : .5), ew, step * .5, 2.4, c);
  }
  const t = -n * step;
  out += path(`M0 ${t}v-${r1(step * 1.25)}`, 'z-line') + path(`M-2.6 ${r1(t - step * .25)}h5.2M-2.2 ${r1(t - step * .45)}h4.4M-1.9 ${r1(t - step * .65)}h3.8M-1.5 ${r1(t - step * .85)}h3`, 'z-goldline');
  return at(x, y, out);
}
function scene3(x) {
  return [
    pagoda(x + 222, G - 4, 5, 42, 12.6),
    daibutsuden(x + 330, G, .98),
    pine(x + 258, G, .8),
    path(`M${x + 190} ${G + 4}q3-6 5 0M${x + 280} ${G + 7}q3-6 5 0M${x + 352} ${G + 8}q3-6 5 0`, 'z-grass'),
  ].join('');
}

/* ---------- 第四天：東山，千本鳥居、八坂塔、清水舞台 ---------- */
const torii = (x, y, w, h) => {
  const p = w * .355, t = Math.max(1.6, w * .055);
  return at(x, y, `
    ${path(`M${r1(-p - t)} 0L${r1(-p + t * .1)} ${r1(-h + 4)}h${r1(t * 1.7)}L${r1(-p + t)} 0zM${r1(p + t)} 0L${r1(p - t * .1)} ${r1(-h + 4)}h${r1(-t * 1.7)}L${r1(p - t)} 0z`, 'z-tr')}
    ${path(`M${r1(-p - t * 1.15)} 0l${r1(t * .3)} ${r1(-h * .1)}h${r1(t * 2)}l${r1(-t * .2)} ${r1(h * .1)}zM${r1(p + t * 1.15)} 0l${r1(-t * .3)} ${r1(-h * .1)}h${r1(-t * 2)}l${r1(t * .2)} ${r1(h * .1)}z`, 'z-k')}
    ${rect(-w * .43, -h * .72, w * .86, Math.max(2, h * .055), 'z-tr')}
    ${path(`M${r1(-w * .5)} ${r1(-h)}Q0 ${r1(-h + h * .06)} ${r1(w * .5)} ${r1(-h)}L${r1(w * .47)} ${r1(-h + h * .11)}Q0 ${r1(-h + h * .15)} ${r1(-w * .47)} ${r1(-h + h * .11)}z`, 'z-tr')}
    ${path(`M${r1(-w * .53)} ${r1(-h - h * .035)}Q0 ${r1(-h + h * .025)} ${r1(w * .53)} ${r1(-h - h * .035)}L${r1(w * .5)} ${r1(-h + h * .02)}Q0 ${r1(-h + h * .07)} ${r1(-w * .5)} ${r1(-h + h * .02)}z`, 'z-k')}`);
};

function scene4(x) {
  // 千本鳥居：由遠到近，沿著彎進來的石階
  const T = [[280, 171, 20, 26], [285, 172, 24, 31], [291, 173, 29, 37], [298, 175, 35, 45], [306, 177, 43, 55], [316, 180, 53, 68], [329, 184, 66, 85], [346, 190, 83, 107]];
  const gates = path(`M${x + 272} 171C${x + 278} 178 ${x + 290} 186 ${x + 306} 202H${x + 390}C${x + 350} 190 ${x + 312} 178 ${x + 286} 171z`, 'z-path')
    + T.map(([a, b, w, h]) => torii(x + a, b, w, h)).join('');
  // 清水舞台（遠一點）
  const kiyo = at(x + 210, G - 2, `
    ${path('M-34 0L-30 -34M-22 0L-20 -34M-10 0V-34M2 0V-34M14 0L13 -34M-33 -11H15M-32 -22H14', 'z-pil')}
    ${rect(-37, -38, 56, 4, 'z-t')}${path('M-36 -38v-5M-27 -38v-5M-18 -38v-5M-9 -38v-5M0 -38v-5M9 -38v-5M18 -38v-5M-37 -43H19', 'z-line')}
    ${rect(-26, -56, 36, 18, 'z-w')}${pillars(-26, -56, 36, 18, 5)}
    ${roof(-8, -76, 26, 62, 22, 5, 'z-bark')}`, .92);
  return [kiyo, pagoda(x + 256, G - 6, 5, 40, 12.4), pine(x + 233, G + 2, .72), gates, pine(x + 408, G + 2, 1.05)].join('');
}

/* ---------- 第五天：嵐山竹林、渡月橋、金閣 ---------- */
function kinkaku(x, y, s = 1) {
  const body = `
    ${rect(-36, -4, 72, 4, 'z-stone')}
    ${rect(-30, -20, 60, 16, 'z-w')}${pillars(-30, -20, 60, 16, 6)}
    ${roof(0, -30, 58, 80, 9, 3, 'z-bark')}
    ${rect(-27, -43, 54, 13, 'z-y')}${pillars(-27, -43, 54, 13, 6, 'z-goldd')}${path('M-32 -30v-6H32v6M-32 -33H32', 'z-goldd')}
    ${roof(0, -54, 44, 72, 10, 3.5, 'z-bark')}
    ${rect(-16, -66, 32, 12, 'z-y')}${pillars(-16, -66, 32, 12, 3, 'z-goldd')}${path('M-20 -54v-5H20v5M-20 -57H20', 'z-goldd')}
    ${roof(0, -82, 5, 48, 16, 4, 'z-bark')}
    ${path('M0 -82v-3M0 -85c-3-1-6-1-8-4 3 0 5 0 7 1-1-3 0-5 2-6 0 2 1 4 1 6 2-1 4-1 6 0-2 2-5 3-8 3z', 'z-y')}`;
  return at(x, y, `${body}<g class="z-reflect" transform="scale(1 -.42)">${body}</g>`, s);
}
const bamboo = (x, y, h, w, c) => {
  let d = '';
  for (let i = 1; i < 7; i++) d += `M${r1(x - w / 2)} ${r1(y - h * i / 7)}h${w}`;
  return rect(x - w / 2, y - h, w, h, c, 1.5) + path(d, 'z-line');
};

function scene5(x) {
  const leaf = (a, b) => path(`M${x + a} ${b}c-4 -4 -9 -5 -15 -3c3 4 9 6 15 3z`, 'z-leaf');
  return [
    // 桂川與渡月橋
    path(`M${x + 104} ${SCENE_H}C${x + 110} ${G - 1} ${x + 126} ${G - 2} ${x + 146} ${G - 2}H${x + 290}V${SCENE_H}z`, 'z-b0'),
    path(`M${x + 150} ${G + 4}q9-3 18 0t18 0M${x + 205} ${G + 8}q9-3 18 0t18 0M${x + 256} ${G + 3}q8-3 16 0t16 0`, 'z-wave'),
    at(x + 200, G - 2, `${path('M-68 -9Q0 -20 68 -9V-5Q0 -16 -68 -5z', 'z-t')}${path('M-66 -15Q0 -26 66 -15M-60 -15.5v6M-44 -17.8v6M-28 -19.5v6M-12 -20.4v6M4 -20.5v6M20 -20v6M36 -18.8v6M52 -16.8v6', 'z-line')}${path('M-50 -8v10M-30 -10v12M-10 -11v13M10 -11v13M30 -10v12M50 -8v10', 'z-pil')}`),
    // 鏡湖池與金閣
    path(`M${x + 284} ${G + 2}c10-7 92-8 112 0 6 5 6 10 0 12h-112c-8-3-8-8 0-12z`, 'z-b0'),
    pine(x + 282, G + 2, .86),
    kinkaku(x + 334, G, 1.16),
    // 竹林
    bamboo(x + 386, G + 12, 190, 7, 'z-g'), bamboo(x + 398, G + 12, 200, 8, 'z-gl'), bamboo(x + 411, G + 12, 200, 7.5, 'z-g'), bamboo(x + 424, G + 12, 200, 8, 'z-gl'),
    leaf(383, 62), leaf(384, 76), leaf(400, 46), leaf(394, 98),
  ].join('');
}

/* ---------- 第六天：宇治平等院鳳凰堂、茶園 ---------- */
function hoodo(x, y, s = 1) {
  const phx = (a, f) => at(a, -71, path('M0 0v-3c-3-1-6-2-7-5 3 1 5 1 6 1-1-3 0-5 2-6 0 2 1 4 1 6 2-1 4-1 5 0-1 2-3 4-5 4v3z', 'z-y'), .82, f ? ' scale(-1 1)' : '');
  const wing = (f) => `<g transform="scale(${f} 1)">
    ${path('M26 -16v13M36 -16v13M46 -16v13M56 -16v13M66 -16v13M76 -16v13', 'z-pilr')}${rect(24, -26, 54, 10, 'z-w')}${path('M28 -26v10M38 -26v10M48 -26v10M58 -26v10M68 -26v10M76 -26v10', 'z-pilr')}${rect(23, -17, 57, 2, 'z-r2')}
    ${path(roofD(52, -34, 50, 66, 9, 3), 'z-roof')}
    ${rect(60, -44, 14, 10, 'z-w')}${path('M60 -44v10M67 -44v10M74 -44v10', 'z-pilr')}${path(roofD(67, -54, 6, 30, 11, 3), 'z-roof')}</g>`;
  const body = `
    ${rect(-86, -3, 172, 4, 'z-stone')}${wing(1)}${wing(-1)}
    ${rect(-22, -28, 44, 25, 'z-w')}${path('M-22 -28v25M-13 -28v25M13 -28v25M22 -28v25M-5 -28v25M5 -28v25', 'z-pilr')}${dot(0, -21, 4, 'z-y')}
    ${roof(0, -42, 40, 66, 15, 4)}${path('M-12 -29C-8 -30 -6 -35 0 -35S8 -30 12 -29z', 'z-w')}
    ${rect(-17, -50, 34, 9, 'z-w')}${path('M-17 -50v9M-8.5 -50v9M0 -50v9M8.5 -50v9M17 -50v9', 'z-pilr')}
    ${roof(0, -71, 28, 64, 21, 5)}${tiles(0, -71, 28, 64, 21, 6)}${phx(-13, false)}${phx(13, true)}`;
  return at(x, y, `${body}<g class="z-reflect" transform="translate(0 2) scale(1 -.3)">${body}</g>`, s);
}

function scene6(x) {
  const tea = (a, b, w) => path(`M${x + a} ${b}q${w / 8}-6 ${w / 4} 0t${w / 4} 0 ${w / 4} 0 ${w / 4} 0v5h-${w}z`, 'z-tea');
  return [
    path(`M${x + 210} ${G + 1}c20-8 184-8 206 0 4 5 4 9 0 13h-206c-5-4-5-8 0-13z`, 'z-b0'),
    hoodo(x + 318, G - 2, 1.04),
    tea(146, G - 4, 60), tea(136, G + 3, 78), pine(x + 218, G + 2, .8),
  ].join('');
}

/* ---------- 遠山、霞雲、近景金雲 ---------- */
function farLayer(W) {
  const ridge = (y, amp, step, seed) => {
    let d = `M-300 ${SCENE_H}V${y}`;
    let x = -300, i = 0;
    while (x < W + 600) {
      const a = Math.sin(seed + i * 1.9) * amp, b = Math.cos(seed * 2 + i * 1.3) * amp;
      d += `C${r1(x + step * .3)} ${r1(y - amp + a)} ${r1(x + step * .6)} ${r1(y - amp * .6 + b)} ${r1(x + step)} ${r1(y + a * .4)}`;
      x += step; i++;
    }
    return d + `V${SCENE_H}z`;
  };
  return path(ridge(132, 20, 176, 1.1), 'z-m1') + path(ridge(154, 15, 132, 2.7), 'z-m2');
}
// 霞雲：每一天一組，間距＝這一層一天走的距離
function mistLayer(step) {
  let s = '';
  for (let i = -2; i <= SCENES + 1; i++) {
    const x = i * step + 20;
    s += cloud(x + 150, 92, [[0, 0, 74, 9], [26, -7, 92, 9], [52, 7, 60, 9]], 'z-mist');
    s += cloud(x + 282, 36, [[0, 0, 96, 9], [28, 7, 104, 9]], 'z-mist');
  }
  return s;
}
// 金雲：左下角墊「預計總花費」，右下角收邊；也是繪卷「換場」的畫法
function frontLayer(step) {
  let s = '';
  for (let i = -1; i <= SCENES; i++) {
    const x = i * step;
    s += cloud(x + 8, 184, [[0, 0, 128, 13], [30, -9, 78, 13], [-34, 9, 196, 14]], 'z-gold');
    s += cloud(x + 356, 189, [[0, 0, 60, 9], [18, 6, 96, 11]], 'z-gold');
  }
  return s;
}

/* ---------- 會動、可以點的小圖 ----------
   n 第幾天；x、y、w、h 是在那一天場景裡的位置（左上角與大小）；toy 對到 js/lib/toys.js */
const spr = (vb, w, h, body) => `<svg viewBox="${vb}" width="${w}" height="${h}" aria-hidden="true" focusable="false">${body}</svg>`;

const planeBody = (up) => up
  ? `${path('M-24 9L18 -5c5-1.5 9-1 8 1.5-1 2-4 3.6-8 5L-18 14z', 'z-w')}${path('M-24 9l-8-7 6-1 9 6zM0 2l-6-15 5 1.5L9 -1z', 'z-r')}`
  : `${path('M-24 -7L16 5c5 1.5 7 4 4 5-2 1-6 .6-9-.4L-18 1z', 'z-w')}${path('M-24 -7l-6-10 6 1 8 11zM-2 1l-10 12 5 .5L8 5z', 'z-r')}`;

const whaleBody = `
  ${path('M-44 2C-44 -10 -28 -16 -8 -14C12 -12 26 -5 38 0L56 -14C55 -6 53 0 50 4C53 9 55 14 55 21L38 8C26 14 10 18 -10 17C-30 16 -44 12 -44 2z', 'z-shark')}
  ${path('M-43 5C-38 13 -24 16 -10 17C10 18 26 14 38 8C22 10 -18 11 -43 5z', 'z-w0')}
  ${path('M-6 -14C-2 -22 4 -26 10 -27C10 -20 12 -15 15 -11zM-14 13C-12 21 -7 26 0 28C-1 22 0 18 2 15z', 'z-shark')}
  ${path('M-43 4c5 1 9 1 13 0M-24 -4v9M-20 -5v10', 'z-thin2')}${dot(-35, -2, 1.7, 'z-ink')}
  ${[[-14, -8], [-6, -4], [2, -8], [8, -2], [16, -5], [22, 1], [-12, 0], [-2, 3], [30, 1], [12, 5], [-28, -8]].map(([a, b]) => dot(a, b, 1.3, 'z-spot')).join('')}`;

// 鹿（面向左）；頭頸是另一組，點頭時只轉這一組
const deerBody = `${path('M22 30C24 26 40 25 46 28C50 30 50 36 48 39L47.4 54H44.6L43 43C38 45 32 45 28 43L27.4 54H24.6L23.4 41C21 38 20.5 34 22 30z', 'z-deer')}${path('M47 28.5c3-1 4 1 3.4 4-1.6 0-2.6-1-3.4-2z', 'z-w')}${[[32, 32], [37, 30.5], [41, 33], [35, 36], [29, 35.5]].map(([a, b]) => dot(a, b, 1.1, 'z-spot')).join('')}`;
const deerHead = `${path('M14.5 18.5C13 13 10 11 9.5 6.5M12.8 12.6L8.6 11.6M16.5 18.5C17 13 19 11 18.8 6.5M17 12.6L20.8 11', 'z-antler')}${path('M23.5 31C21 26 19.5 21.5 16.5 18.8C12.5 18.2 8 20.6 6.4 22.4C5.8 24 7.4 25 10 25C13.2 25.3 14.8 27.6 16.2 31.5C17.8 36 20.5 39 24.5 40z', 'z-deer')}${path('M16.5 19.5c2-3 4.5-3.5 6-2.8-.4 2-2.6 3.8-5 4.2z', 'z-deer')}${dot(11.5, 21.8, 1, 'z-ink')}${dot(6.7, 22.8, .9, 'z-ink')}`;
export const deerSvg = (w = 52, flip = false) => `<svg viewBox="0 0 54 56" width="${w}" height="${r1(w * 56 / 54)}" aria-hidden="true" focusable="false">${flip ? '<g transform="translate(54 0) scale(-1 1)">' : '<g>'}${deerBody}<g class="deer-head">${deerHead}</g></g></svg>`;

// 稻荷的狐狸（白狐，繫紅圍兜，嘴裡叼稻穗）
const foxBody = `
  ${path('M31 40C40 38 44 28 39 17C37 13 41 9 44 13C49 22 47 36 36 43z', 'z-fox')}
  ${path('M13 21C11 28 9 36 9 46H34C35 36 31 27 26 21z', 'z-fox')}
  ${path('M6 4L11 9H22L27 4C28 9 28 13 26 17C23 21 19 24 16.5 24S10 21 7 17C5 13 5 9 6 4z', 'z-fox')}
  ${path('M8 8l2.6 3M25 8l-2.6 3', 'z-thin2')}
  ${path('M10.6 14.6c1.2-1.2 2.6-1.2 3.6 0M18.8 14.6c1.2-1.2 2.6-1.2 3.6 0', 'z-line')}${dot(16.5, 19, 1.1, 'z-ink')}
  ${path('M9.5 25C13 28.5 21 28.5 25 25L26.5 30C21 34 12 34 8.4 30z', 'z-r')}
  ${path('M5 21.5L28 20.5M27 20.6l4-3M27.5 20.6l4.6-.8M27.6 20.8l4 1.8', 'z-goldline')}`;

// 夜櫻才看得到的燈光（一團暖光，疊在建築上）
const glow = (n, id, cx, cy, w, h) => ({ n, id: `glow-${id}`, cls: 'pz-glow', x: cx - w / 2, y: cy - h / 2, w, h, svg: '' });

export const SPRITES = [
  glow(1, 'river', 226, 186, 130, 40), glow(1, 'lion', 338, 176, 92, 46),
  glow(2, 'castle1', 310, 158, 96, 52), glow(2, 'castle2', 310, 116, 62, 52),
  glow(3, 'hall', 330, 174, 120, 52), glow(3, 'pagoda', 222, 160, 44, 66),
  glow(4, 'stage', 204, 146, 74, 50), glow(4, 'gate', 318, 158, 120, 74), glow(4, 'yasaka', 256, 150, 44, 76),
  glow(5, 'bridge', 200, 176, 150, 34), glow(5, 'gold', 334, 142, 124, 92),
  glow(6, 'hoodo', 318, 162, 184, 66), glow(6, 'phoenix', 318, 132, 74, 44),
  { n: 1, id: 'plane1', cls: 'pz-plane', toy: 'plane', x: 288, y: 32, w: 72, h: 44, svg: spr('-46 -26 72 44', 72, 44, path('M-26 -9c-6-2-12-4-20-7', 'z-trail') + planeBody(false)) },
  ...[[192, 121, 1], [211, 128, 0], [231, 129, 1], [251, 125, 0], [268, 118, 1]].map(([x, y, red], i) => (
    { n: 1, id: `lan${i}`, cls: 'pz-lan', toy: 'lantern', x: x - 9, y: y - 4, w: 18, h: 24, svg: spr('-9 -5 18 26', 18, 26, `${path('M0 -4v4', 'z-line')}${rect(-4, 0, 8, 2, 'z-k')}${path('M-4.4 2C-7 6 -7 12 -4.4 15.5H4.4C7 12 7 6 4.4 2z', red ? 'z-r lan-f' : 'z-w lan-f')}${path('M-6 6.6h12M-6 11h12', 'z-thin')}${rect(-4, 15.5, 8, 2, 'z-k')}`) })),
  { n: 1, id: 'lion', cls: 'pz-hit', toy: 'lion', x: 286, y: 96, w: 106, h: 92, svg: '' },
  { n: 2, id: 'castle', cls: 'pz-hit', toy: 'castle', x: 262, y: 66, w: 96, h: 122, svg: '' },
  { n: 2, id: 'whale', cls: 'pz-whale', toy: 'whale', x: 148, y: 120, w: 82, h: 46, svg: spr('-46 -30 104 60', 82, 47.3, whaleBody) },
  { n: 2, id: 'sea', cls: 'pz-sea', x: 126, y: 168, w: 128, h: 32, svg: spr('0 0 128 32', 128, 32, `<clipPath id="pzSea"><path d="M0 32C2 14 14 4 30 2H98C114 4 126 14 128 32z"/></clipPath><g clip-path="url(#pzSea)">${seigaiha(6, 12, 6, 5)}</g>`) },
  { n: 3, id: 'deer1', cls: 'pz-deer', toy: 'deer', x: 208, y: 150, w: 45, h: 46.7, svg: deerSvg(45, true) },
  { n: 3, id: 'deer2', cls: 'pz-deer d2', toy: 'deer', x: 366, y: 148, w: 49, h: 50.8, svg: deerSvg(49) },
  { n: 3, id: 'daibutsu', cls: 'pz-hit', toy: 'daibutsu', x: 256, y: 104, w: 108, h: 84, svg: '' },
  { n: 4, id: 'fox', cls: 'pz-fox', toy: 'fox', x: 378, y: 146, w: 40, h: 42, svg: spr('0 0 50 48', 42, 40.3, foxBody) },
  { n: 4, id: 'torii', cls: 'pz-hit', toy: 'torii', x: 276, y: 84, w: 112, h: 104, svg: '' },
  { n: 5, id: 'kinkaku', cls: 'pz-hit', toy: 'kinkaku', x: 288, y: 84, w: 92, h: 104, svg: '' },
  { n: 5, id: 'bamboo', cls: 'pz-hit', toy: 'bamboo', x: 380, y: 20, w: 44, h: 168, svg: '' },
  { n: 6, id: 'plane6', cls: 'pz-plane up', toy: 'plane', x: 276, y: 34, w: 84, h: 44, svg: spr('-56 -18 84 44', 84, 44, path('M-24 10c-8 3-18 6-30 8', 'z-trail') + planeBody(true)) },
  { n: 6, id: 'hoodo', cls: 'pz-hit', toy: 'hoodo', x: 232, y: 108, w: 172, h: 80, svg: '' },
];

const SCENE_FN = [scene1, scene2, scene3, scene4, scene5, scene6];

// parallax＝true：四層各走各的速度（華麗版）；false：同速（適中版）
export function panoramaHtml({ parallax = false } = {}) {
  const W = SCENE_W * SCENES;
  const layer = (name, body) => `<div class="pano-l" data-l="${name}"><svg viewBox="-300 0 ${W + 900} ${SCENE_H}" width="${W + 900}" height="${SCENE_H}" aria-hidden="true" focusable="false">${body}</svg>${name === 'main' ? spritesHtml() : ''}</div>`;
  const step = (name) => SCENE_W * (parallax ? SPEED[name] : 1);
  const ground = path(`M-300 ${G}H${W + 600}V${SCENE_H + 10}H-300z`, 'z-ground');
  const main = SCENE_FN.map((f, i) => `<g>${f(i * SCENE_W)}</g>`).join('');
  return layer('far', farLayer(W)) + layer('mist', mistLayer(step('mist'))) + layer('main', ground + main) + layer('front', frontLayer(step('front')));
}

// 標題後面的白霞（不跟著長卷移動）：不管哪一天的地標走到這裡，字都看得清楚
export const brandCloud = () => `<svg class="brand-cloud" viewBox="0 0 270 78" width="270" height="78" aria-hidden="true" focusable="false">${cloud(0, 0, [[-40, 2, 246, 24], [-40, 20, 304, 32], [-40, 48, 286, 26]], 'z-mist')}</svg>`;

// 小工具頁首的一小段繪卷（不會動）：八坂塔、鳥居、梅樹、背著包袱的鹿。跟長卷同一套畫法和顏色
export const toolsScene = () => `<svg class="pano-art" viewBox="0 78 420 122" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" focusable="false">
  ${farLayer(SCENE_W)}${cloud(196, 96, [[0, 0, 74, 9], [26, -7, 92, 9]], 'z-mist')}${path(`M-10 ${G}H430V${SCENE_H + 4}H-10z`, 'z-ground')}
  ${pagoda(262, G - 2, 5, 38, 11.6)}${pine(232, G, .74)}${torii(318, G + 2, 50, 50)}
  ${plumTree(388, G + 3, 1.25)}${plumTree(292, G + 3, .72, 'z-umew')}
  ${at(328, 143, `${deerBody}${deerHead}${path('M25 27C24 19 30 15 36 15S48 19 46 28C40 31 31 31 25 27z', 'z-r')}${path('M33 16c-4-5-8-4-7-1 1 2 4 2 7 1zM37 16c3-5 8-4 7-1-1 2-4 2-7 1z', 'z-r')}${path('M29 21c4 2 10 2 14 0', 'z-thin2')}`, .92)}
  ${cloud(10, 187, [[0, 0, 118, 12], [34, -8, 70, 12]], 'z-gold')}${cloud(372, 191, [[0, 0, 70, 9], [18, 5, 60, 9]], 'z-gold')}
</svg>`;

function spritesHtml() {
  return SPRITES.map((s, i) => `<span class="pz ${s.cls}" data-id="${s.id}"${s.toy ? ` data-toy="${s.toy}"` : ''} data-n="${s.n}" style="left:${(s.n - 1) * SCENE_W + s.x}px;top:${s.y}px;width:${s.w}px;height:${s.h}px${/glow|lan/.test(s.cls) ? `;--fd:${-(i * 37 % 50) / 10}s` : ''}">${s.svg}</span>`).join('');
}
