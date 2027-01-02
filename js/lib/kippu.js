// 交通列的車票樣式（切符，v1.10.0）：哪些列做成車票、左邊路線色條是誰的顏色。外觀在 css/kippu.css。
// 要改路線顏色或加新的鐵路公司，只改下面的 LINES。

// 搭車才是車票；走路、寄行李不是
const RIDES = new Set(['train', 'subway', 'bus', 'tram', 'shinkansen']);
export const isRide = (mode) => RIDES.has(mode);

const LINES = [
  { id: 'jr',      color: '#E8772E', re: /JR|HARUKA/ },
  { id: 'keihan',  color: '#0B7A4B', re: /京阪/ },
  { id: 'nankai',  color: '#1E4FA0', re: /南海/ },
  { id: 'hankyu',  color: '#7A1F2B', re: /阪急/ },
  { id: 'kintetsu', color: '#C8323C', re: /近鐵|近鉄/ },
  { id: 'metro',   color: '#2F8FCE', re: /地下鐵|地下鉄|地鐵/, mode: 'subway' },
  { id: 'randen',  color: '#6A3D7C', re: /嵐電|京福/, mode: 'tram' },      // 京紫
  { id: 'tymetro', color: '#8246AF', re: /機場捷運|機捷/ },
  { id: 'citybus', color: '#3F8F5A', re: /市巴士|市バス/, mode: 'bus' },
];
const OTHER = '#8A8177';      // 判斷不到

/** 這一段是哪家公司的車 → 顏色。
    地鐵、公車、嵐電看交通方式就知道；電車先看標題、再看說明，說明裡有好幾家時（「搭京阪；不想走就市巴士」）用最先寫到的 */
export function lineColor(mode, ...texts) {
  const sure = LINES.find(l => l.mode === mode);
  if (sure) return sure.color;
  for (const t of texts) {
    const hits = LINES.map(l => [String(t || '').search(l.re), l]).filter(([at]) => at >= 0).sort((a, b) => a[0] - b[0]);
    if (hits.length) return hits[0][1].color;
  }
  return OTHER;
}

/** 「A → B」的箭頭換成細長的樣子（字還在，只是畫面上改用畫的）。html 是已經跳脫過的字串 */
export const thinArrow = (html) => html.replace(/→/g, '<span class="kp-arr">→</span>');
