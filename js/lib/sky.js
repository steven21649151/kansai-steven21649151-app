// 華麗版才有的天空與視差：
// - 天色跟著現在時間變（清晨、白天、黃昏、夜晚），太陽、月亮照時間走過頁首
// - 手機左右傾斜，長卷的遠山、霞、金雲會前後錯開一點點（iPhone 沒開放動作感應就沒有，其他照常）
import { fx, onFx } from './fx.js';
import { setTilt } from './emaki.js';

let timer = 0, listening = false, smooth = 0, base = null, sent = 0;

export function initSky() {
  onFx(apply);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) apply(); });
  apply();
}

function apply() {
  clearInterval(timer);
  const pano = document.querySelector('#hero .pano');
  if (!pano || !fx.at('c')) {
    if (pano) { delete pano.dataset.sky; pano.style.removeProperty('--orb-x'); pano.style.removeProperty('--orb-y'); }
    tilt(false);
    return;
  }
  paint(pano);
  timer = setInterval(() => paint(pano), 300000);
  tilt(true);
}

// 早春的京都：日出約 6:15、日落約 17:50（只拿來決定畫面顏色，不用很準）
const RISE = 6.2, SET = 17.9;
function paint(pano) {
  const d = new Date();
  const h = d.getHours() + d.getMinutes() / 60;
  const day = h >= RISE - .6 && h < SET + .5;
  pano.dataset.sky = h >= RISE - .6 && h < RISE + 1.4 ? 'dawn' : h >= SET - 1.6 && h < SET + .5 ? 'dusk' : day ? 'day' : 'night';
  const t = day ? (h - RISE + .6) / (SET - RISE + 1.1) : ((h - SET - .5 + 24) % 24) / (24 - (SET - RISE) - 1.1);
  // 左邊是標題的白霞、右上角是朱印，日月走中間這一段：從霞後面升起，落到朱印後面
  pano.style.setProperty('--orb-x', `${Math.round(57 + t * 28)}%`);
  pano.style.setProperty('--orb-y', `${Math.round(40 - Math.sin(Math.PI * Math.min(1, Math.max(0, t))) * 30)}px`);
}

function tilt(on) {
  if (on === listening) return;
  listening = on;
  if (on) window.addEventListener('deviceorientation', read, { passive: true });
  else { window.removeEventListener('deviceorientation', read); setTilt(0); base = null; smooth = sent = 0; }
}
function read(e) {
  if (e.gamma == null || document.hidden) return;
  base ??= e.gamma;                                          // 拿手機的角度當作正中央，慢慢跟著改
  base += (e.gamma - base) * .01;
  const want = Math.max(-1, Math.min(1, (e.gamma - base) / 18));
  smooth += (want - smooth) * .16;
  if (Math.abs(smooth - sent) > .02) { sent = smooth; setTilt(smooth); }
}
