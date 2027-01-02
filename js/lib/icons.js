// 早春繪卷版的圖示：全部是內嵌 SVG 線條圖示（24×24、線寬 1.8、圓角端點）
// - 常看到的圖示是自己手繪的和風毛筆線條，在 icons_brush.js（v1.10.0 起，優先用）
// - 這個檔的 P 只剩編輯、分享、設定裡少見的圖示（Lucide 風格），線寬跟著調成一樣
// - ic(name, cls)：回傳 <svg> 字串，放在模板字串裡用
// - iconize(root)：把畫面上殘留的 emoji 換成同一套圖示（舊頁面、資料裡的 ⚠ 🟡 之類）
//   「文A」是文字不是 emoji，不會被換掉。輸入框、選單選項、使用者自己寫的文字（[data-raw]）不動。
// 圖形參考 Lucide（ISC License）；鳥居、梅花、鹿等是自己畫的。
import { keepTogether } from './nobreak.js';
import { BRUSH } from './icons_brush.js';

const P = {
  shinkansen: '<path d="M3 16h14a4 4 0 0 0 4-4c0-3-4-6-10-6H3z"/><path d="M3 11h17M6 20l-1 2M16 20l1 2M3 20h18"/>',
  car: '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
  ship: '<path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1 .6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M19.4 17.9 21 13l-9-4-9 4 1.6 4.9M12 9V3M8 5h8"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v4"/>',
  hospital: '<path d="M12 6v4M14 14h-4M14 18h-4M14 8h-4"/><path d="M18 12h2a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h2"/><path d="M18 22V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v18"/>',
  chat: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z"/>',
  volume: '<path d="M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6A1.4 1.4 0 0 1 5.4 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5z"/><path d="M16 9a5 5 0 0 1 0 6M19.4 18.4a9 9 0 0 0 0-12.8"/>',
  luggage: '<path d="M6 20a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2"/><path d="M8 18V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v14M10 20h4"/><circle cx="16" cy="20" r="2"/><circle cx="8" cy="20" r="2"/>',
  ring: '<circle cx="12" cy="12" r="8"/>',
  dot: '<circle cx="12" cy="12" r="5" fill="currentColor" stroke="none"/>',
  sub: '<path d="M4 4v7a4 4 0 0 0 4 4h12M15 10l5 5-5 5"/>',
  enter: '<path d="M20 4v7a4 4 0 0 1-4 4H4M9 10l-5 5 5 5"/>',
  undo: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  shuffle: '<path d="m18 14 4 4-4 4M18 2l4 4-4 4M2 18h1.97a4 4 0 0 0 3.3-1.7l5.47-8.6a4 4 0 0 1 3.3-1.7H22M2 6h1.97a4 4 0 0 1 3.3 1.7l.53.8M22 18h-5.96a4 4 0 0 1-3.3-1.7l-.53-.8"/>',
  pen: '<path d="M21.2 6.8a2.8 2.8 0 0 0-4-4L3.8 16.2a2 2 0 0 0-.5.8L2 22l5-1.3a2 2 0 0 0 .8-.5z"/><path d="m15 5 4 4"/>',
  sign: '<path d="M12 20h9M16.4 3.6a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4z"/>',
  trash: '<path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2M10 11v6M14 11v6"/>',
  save: '<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7M7 3v4a1 1 0 0 0 1 1h7"/>',
  share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13"/>',
  puzzle: '<path d="M15.4 19.4a1 1 0 0 1 .5.9 2.4 2.4 0 1 1-3.9-1.9c.3-.2.4-.6.3-.9a1 1 0 0 0-.7-.5L4 15.5a1 1 0 0 1-.8-1.2l1.3-6.8a1 1 0 0 1 1.2-.8l1.9.4a1 1 0 0 0 1-.4 2.4 2.4 0 1 1 3.7.7 1 1 0 0 0-.3 1l1.5.3a1 1 0 0 1 .8 1.2l-.4 1.9a1 1 0 0 0 .4 1 2.4 2.4 0 1 1-.7 3.7 1 1 0 0 0-1-.3"/>',
  clip: '<path d="m21.4 11.1-9.2 9.2a6 6 0 0 1-8.5-8.5l8.6-8.6a4 4 0 0 1 5.7 5.7l-8.6 8.6a2 2 0 0 1-2.8-2.8l8.5-8.5"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  star: '<path d="M11.5 2.3a.5.5 0 0 1 1 0l2.3 4.7a2 2 0 0 0 1.5 1.1l5.2.8a.5.5 0 0 1 .3.9l-3.8 3.7a2 2 0 0 0-.6 1.8l.9 5.2a.5.5 0 0 1-.8.6l-4.6-2.5a2 2 0 0 0-1.9 0l-4.6 2.5a.5.5 0 0 1-.8-.6l.9-5.2a2 2 0 0 0-.6-1.8L2.2 9.8a.5.5 0 0 1 .3-.9l5.2-.8a2 2 0 0 0 1.5-1.1z"/>',
  battery: '<rect x="2" y="7" width="16" height="10" rx="2"/><path d="M22 11v2M6 11v2M10 11v2"/>',
  sparkle: '<path d="M9.9 15.5A2 2 0 0 0 8.5 14l-6.1-1.6a.5.5 0 0 1 0-1L8.5 9.9A2 2 0 0 0 9.9 8.5l1.6-6.1a.5.5 0 0 1 1 0l1.6 6.1a2 2 0 0 0 1.4 1.4l6.1 1.6a.5.5 0 0 1 0 1L15.5 14a2 2 0 0 0-1.4 1.4l-1.6 6.1a.5.5 0 0 1-1 0z"/>',
  palette: '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2a10 10 0 0 0 0 20 1.7 1.7 0 0 0 1.7-1.7c0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1a1.7 1.7 0 0 1 1.6-1.6h2A5.6 5.6 0 0 0 22 11c0-5-4.5-9-10-9z"/>',
  archive: '<rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8M10 12h4"/>',
  cone: '<path d="M9.3 6.2 4.5 20h15L14.7 6.2a2.8 2.8 0 0 0-5.4 0z"/><path d="M7.5 12h9M3 20h18"/>',
  shrimp: '<path d="M11 12h.01M13 22c.5-.5 1.1-1 2.5-1-1.4 0-2-.5-2.5-1M14 2a3.3 3.3 0 0 1-3 3"/><path d="M18 2c-6.5 0-12.8 4-13 11a6.3 6.3 0 0 0 6.6 7.9c.4 0 .9 0 1.4-.1M22 8.8C21.8 13 17.7 17 12.9 17h-.9"/><path d="M5.3 9.2C7 10.2 9 11 12 11c3.5 0 6.4-1.3 9-3.3"/>',
  ume: '<circle cx="12" cy="6.2" r="3.2"/><circle cx="17.5" cy="10.2" r="3.2"/><circle cx="15.4" cy="16.6" r="3.2"/><circle cx="8.6" cy="16.6" r="3.2"/><circle cx="6.5" cy="10.2" r="3.2"/><circle cx="12" cy="12" r="1.6"/>',
};

// 手繪圖示：點綴色墊底＋主線＋加粗的幾筆
function brushBody(name) {
  const b = Object.prototype.hasOwnProperty.call(BRUSH, name) && BRUSH[name];
  if (!b) return '';
  const [line, press, tint, shape] = b;
  return `${tint ? `<path d="${shape}" fill="${tint}" fill-opacity=".2" stroke="none"/>` : ''}<path d="${line}"/><path d="${press}" stroke-width="2.4"/>`;
}

// 一個圖示：size 預設 18（按鈕內），小標籤用 'sm'（14px）
export function ic(name, cls = '') {
  const body = brushBody(name) || P[name] || P.ring;
  return `<svg class="ic${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}
export const hasIcon = (name) => Object.prototype.hasOwnProperty.call(P, name) || Object.prototype.hasOwnProperty.call(BRUSH, name);

// 行程類別 → 圖示、中文
export const KIND_ICON = {
  flight: 'plane', transit: 'train', meal: 'bowl', sight: 'torii',
  conference: 'mic', shopping: 'bag', hotel: 'bed', free: 'clock',
};
// 交通方式 → [中文, 圖示]
export const MODE = {
  walk: ['步行', 'walk'], subway: ['地鐵', 'subway'], train: ['電車', 'train'], bus: ['公車', 'bus'],
  taxi: ['計程車', 'car'], boat: ['船', 'ship'], car: ['開車', 'car'], shinkansen: ['新幹線', 'shinkansen'], tram: ['嵐電', 'tram'],
};

// emoji → 圖示（殘留在舊頁面字串或資料裡的）
const EMOJI = {
  '🗺': 'map', '📍': 'pin', '📷': 'camera', '🖼': 'image', '💴': 'banknote', '💰': 'coins', '👛': 'wallet',
  '🎯': 'target', '💳': 'card', '📱': 'phone', '🧾': 'receipt', '🎫': 'ticket', '🎟': 'ticket', '💡': 'bulb',
  '✈': 'plane', '🚇': 'subway', '🚆': 'train', '🚄': 'shinkansen', '🚋': 'tram', '🚌': 'bus', '🚕': 'car',
  '🚗': 'car', '⛴': 'ship', '🚶': 'walk', '🍽': 'food', '🍣': 'fish', '🍱': 'bento', '⛩': 'torii', '🛍': 'bag',
  '🏨': 'bed', '🕐': 'clock', '⏰': 'alarm', '🎤': 'mic', '💱': 'swap', '⚠': 'alert', '🚨': 'siren',
  '🏥': 'hospital', '🗣': 'speech', '💬': 'chat', '🔊': 'volume', '🌐': 'globe', '🛂': 'passport', '🎒': 'backpack',
  '🧳': 'luggage', '📊': 'chart', '📋': 'clipboard', '⚙': 'gear', '✅': 'checkbox', '✓': 'check', '✕': 'x',
  '▾': 'chevdown', '↳': 'sub', '↵': 'enter', '↺': 'undo', '🔀': 'shuffle', '✍': 'sign', '✎': 'pen',
  '🗑': 'trash', '💾': 'save', '📤': 'share', '🧩': 'puzzle', '📅': 'calendar', '🗓': 'calendar', '📎': 'clip',
  '🔎': 'search', '🔗': 'link', '🔒': 'lock', '⭐': 'star', '🔋': 'battery', '☀': 'sun', '🌧': 'rain',
  '🆕': 'sparkle', '✨': 'sparkle', '🎨': 'palette', '🗄': 'archive', '🚧': 'cone', '🦐': 'shrimp', '🟡': 'dot', '⭘': 'ring',
};
const FLAGS = { '🇯🇵': '日', '🇬🇧': '英', '🇺🇸': '英', '🇹🇼': '中' };
const KEYS = Object.keys(EMOJI).sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
const RE = new RegExp(`(${Object.keys(FLAGS).join('|')}|${KEYS.join('|')})[\\uFE0E\\uFE0F]?`, 'gu');
// 先用便宜的範圍篩掉絕大多數沒有 emoji 的文字，再跑上面那條長的
const MAYBE = /[\u2190-\u2BFF\uD83C-\uDBFF]/;
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'svg', 'SVG', 'CANVAS', 'TITLE']);

function hasEmoji(text) {
  if (!MAYBE.test(text)) return false;
  RE.lastIndex = 0;
  return RE.test(text);
}
const isSmall = (el) => { try { return parseFloat(getComputedStyle(el).fontSize) < 14; } catch { return false; } };

function replaceIn(node, small) {
  const text = node.nodeValue;
  const parent = node.parentNode;
  if (!parent) return;
  // 下拉選單的選項放不了 SVG：拿掉 emoji 就好
  if (parent.nodeName === 'OPTION' || parent.nodeName === 'OPTGROUP') {
    node.nodeValue = text.replace(RE, '').replace(/^\s+/, '');
    return;
  }
  const frag = document.createDocumentFragment();
  let last = 0;
  RE.lastIndex = 0;
  text.replace(RE, (m, key, idx) => {
    if (idx > last) frag.appendChild(document.createTextNode(text.slice(last, idx)));
    if (FLAGS[key]) {
      const s = document.createElement('span');
      s.className = 'flag-txt';
      s.textContent = FLAGS[key];
      frag.appendChild(s);
    } else {
      const tpl = document.createElement('template');
      tpl.innerHTML = ic(EMOJI[key], `${small ? 'sm ' : ''}em em-${EMOJI[key]}`);
      frag.appendChild(tpl.content);
    }
    last = idx + m.length;
    return m;
  });
  if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
  parent.replaceChild(frag, node);
}

function skipEl(el) {
  for (let e = el; e && e.nodeType === 1; e = e.parentNode) {
    if (SKIP.has(e.nodeName) || e.isContentEditable || e.hasAttribute('data-raw')) return true;
  }
  return false;
}

/** 把一批節點裡的 emoji 換成圖示，再一起修換行。
    要問瀏覽器的樣式先全部問完才開始改畫面：一問一改交錯的話，瀏覽器每次都要重算一遍 */
export function iconize(...roots) {
  const texts = [];
  const todo = new Set();
  const seen = new Map();   // 同一個父元素只往上爬一次
  const skip = (el) => { let v = seen.get(el); if (v === undefined) { v = skipEl(el); seen.set(el, v); } return v; };
  for (const root of roots) {
    if (!root) continue;
    if (root.nodeType === 3) {
      // 標籤之間的換行空白不處理，不然每一個都會讓整個容器重跑一次
      if (!root.nodeValue.trim() || !root.parentNode || skip(root.parentNode)) continue;
      texts.push(root); todo.add(root.parentNode);
      continue;
    }
    if (root.nodeType !== 1 || skip(root)) continue;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (skip(n.parentNode) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    for (let n = walker.nextNode(); n; n = walker.nextNode()) texts.push(n);
    todo.add(root);
  }
  texts.filter(n => hasEmoji(n.nodeValue)).map(n => [n, isSmall(n.parentNode)]).forEach(([n, small]) => replaceIn(n, small));
  if (todo.size) keepTogether(...todo);
}

let flushNow = () => {};
/** 剛放好新畫面、接著就要量位置或捲動時先呼叫：把排隊中的圖示和換行修正做完，瀏覽器只要排版一次 */
export function settleIcons() { flushNow(); }

// 整份文件：之後畫出來的新節點也一起換（底部面板、浮層、提示條）
export function watchIconize(target = document.body) {
  iconize(target);
  let queued = new Set();
  let scheduled = false;
  const flush = () => {
    scheduled = false;
    const q = queued; queued = new Set();
    // 整棵一起加進來時，只處理最外層；裡面的節點不用再各跑一次
    // iconized：建頁面的人已經自己換好了（滑動換日先建好的那一頁）
    iconize(...[...q].filter(n => n.isConnected && !n.iconized && !hasQueuedParent(n, q)));
    observer.takeRecords();   // 自己剛剛換出來的圖示和 <span> 不用再處理一輪
  };
  const collect = (muts) => {
    for (const m of muts) {
      if (m.type === 'characterData') queued.add(m.target);
      else m.addedNodes.forEach(n => queued.add(n));
    }
  };
  const observer = new MutationObserver((muts) => {
    collect(muts);
    if (!scheduled) { scheduled = true; queueMicrotask(flush); }
  });
  flushNow = () => { collect(observer.takeRecords()); if (queued.size) flush(); };
  observer.observe(target, { childList: true, subtree: true, characterData: true });
}
function hasQueuedParent(n, q) {
  for (let e = n.parentNode; e; e = e.parentNode) if (q.has(e)) return true;
  return false;
}
