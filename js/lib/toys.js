// 點得到的小插圖：頁首長卷裡的獅子、鹿、鯨鯊、提燈…，還有每天最下面的小圖。
// 點一下會動、會講一句話。只是好玩，不影響任何行程資料。樣子在 css/toys.css。
import { fx, buzz } from './fx.js';
import { flurry } from './scene.js';

const star = (x, y, s, d) => `<path class="tf-star" style="--d:${d}ms;transform-origin:${x}px ${y}px" d="M${x} ${y - s}l${s * .24} ${s * .76} ${s * .76} ${s * .24} ${-s * .76} ${s * .24} ${-s * .24} ${s * .76} ${-s * .24} ${-s * .76} ${-s * .76} ${-s * .24} ${s * .76} ${-s * .24}z"/>`;
const svg = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${body}</svg>`;

// say 照順序輪流講；over 是疊上去的小動畫（座標＝那張小圖自己的左上角起算）
const TOYS = {
  plane:    { say: { 1: ['いってきます！'], 6: ['ただいま！'] } },
  lantern:  { say: ['ぽっ', '點亮了'], act: (el) => el.classList.toggle('lit') },
  lion:     { say: ['厄運，吃掉了！', '還有嗎？', 'ごちそうさま'], over: () => '<b class="tf-yaku">厄</b>' },
  castle:   { say: ['天下無雙！', '梅花 1,245 株都在我腳下'], over: () => svg(96, 122, star(48, 6, 9, 0) + star(22, 40, 7, 140) + star(76, 38, 7, 260) + star(48, 60, 6, 380)) },
  whale:    { say: ['噗嚕～', '我是海くん', '下午一點半見'], over: () => svg(82, 46, [18, 34, 52, 64].map((x, i) => `<circle class="tf-drop" style="--d:${i * 60 + 380}ms;--x:${(i - 1.5) * 12}px" cx="${x}" cy="30" r="${2 + i % 2}"/>`).join('')) },
  deer:     { say: ['（鞠躬）', '要鹿仙貝嗎？', 'もぐもぐ…', '沒有了啦'], over: (k) => (k % 4 === 1 ? '<i class="tf-senbei"></i>' : '') },
  daibutsu: { say: ['大佛就坐在裡面', '約 15 公尺高喔'], over: () => '<i class="tf-halo"></i>' },
  fox:      { say: ['コン！', '嘴裡是稻穗'] },
  torii:    { say: ['一座、兩座、三座…', '大約一萬座'], over: () => svg(112, 104, [[78, 66], [54, 60], [38, 56], [27, 54], [18, 53], [10, 53]].map(([x, y], i) => `<circle class="tf-lamp" style="--d:${i * 110}ms" cx="${x}" cy="${y}" r="${r(7 - i)}"/>`).join('')) },
  kinkaku:  { say: ['ピカッ！', '風停了才有倒影'], over: () => svg(92, 104, star(46, 18, 9, 0) + star(24, 46, 7, 120) + star(70, 50, 8, 230) + star(46, 72, 6, 350) + star(80, 26, 5, 420)) },
  bamboo:   { say: ['沙沙…', '沙沙沙…'], over: () => svg(44, 168, [4, 14, 24, 34, 10, 30].map((x, i) => `<path class="tf-leaf" style="--d:${i * 130}ms;--x:${-16 - i * 7}px" d="M${x} ${14 + i * 9}c5-1 9 1 12 5-5 1-9 0-12-5z"/>`).join('')) },
  hoodo:    { say: ['10 圓背面就是我', '硬幣拿出來比一比'], lift: 34, over: () => '<i class="tf-coin"><b>10</b></i>' },
};
const r = (n) => Math.max(1.5, n * .55).toFixed(1);
const DAY_TOY = { 1: 'lantern', 2: 'castle', 3: 'deer', 4: 'torii', 5: 'bamboo', 6: 'plane' };
const taps = {};

export function initToys() {
  document.addEventListener('click', (e) => {
    const pz = e.target.closest?.('.pz[data-toy]');
    if (pz) return playPano(pz);
    const art = e.target.closest?.('[data-dayart]');
    if (art) playArt(art);
  });
}

function next(id, toy, n) {
  const list = Array.isArray(toy.say) ? toy.say : toy.say[n] || [''];
  const k = taps[id] = (taps[id] ?? -1) + 1;
  return [list[k % list.length], k];
}
function restart(el, cls, ms) {
  el.classList.remove(cls);
  void el.offsetWidth;                     // 重新點的時候讓動畫從頭開始
  el.classList.add(cls);
  clearTimeout(el.playTimer);
  el.playTimer = setTimeout(() => el.classList.remove(cls), ms);
}

function playPano(el) {
  const toy = TOYS[el.dataset.toy];
  if (!toy) return;
  const [line, k] = next(el.dataset.id, toy, Number(el.dataset.n));
  restart(el, 'play', 1900);
  toy.act?.(el);
  buzz(10);
  const html = toy.over?.(k);
  if (html) {
    el.querySelector('.tf')?.remove();
    const o = document.createElement('span');
    o.className = `tf tf-${el.dataset.toy}`;
    o.innerHTML = html;
    el.append(o);
    setTimeout(() => o.remove(), 2000);
  }
  if (el.dataset.toy === 'bamboo' && fx.at('c')) { const b = el.getBoundingClientRect(); flurry(10, { x: b.left + b.width / 2, y: b.top + 40 }); }
  say(el, line, toy.lift);
}

// 對話泡泡：貼著那個小圖，靠邊時自動往內縮
let bubble = null, bubbleTimer = 0;
function say(el, text, lift = 0) {
  const hero = document.getElementById('hero');
  const box = hero.getBoundingClientRect(), r0 = el.getBoundingClientRect();
  bubble?.remove();
  bubble = document.createElement('span');
  bubble.className = 'toy-say';
  bubble.setAttribute('role', 'status');
  bubble.textContent = text;
  hero.append(bubble);
  const w = bubble.offsetWidth, h = bubble.offsetHeight;
  const cx = r0.left - box.left + r0.width / 2;
  const x = Math.max(8, Math.min(box.width - w - 8, cx - w / 2));
  // 上面放得下就放上面，不行就放在小圖的下緣
  const above = r0.top - box.top - h - 8 - lift;
  bubble.style.left = `${x}px`;
  bubble.style.top = `${above > 4 ? above : Math.min(box.height - h - 40, r0.top - box.top + 26)}px`;
  bubble.style.setProperty('--tail', `${Math.max(12, Math.min(w - 12, cx - x))}px`);
  bubble.classList.toggle('below', above <= 4);
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(() => { bubble?.remove(); bubble = null; }, 1900);
}

// 每天最下面的小圖：對話框的字換成牠講的話，兩秒後換回來
function playArt(btn) {
  const n = Number(btn.dataset.dayart);
  const toy = TOYS[DAY_TOY[n]];
  const p = btn.parentElement.querySelector('.bubble');
  if (!toy || !p) return;
  const [line] = next(`art${n}`, toy, n);
  restart(btn, 'play', 1200);
  buzz(10);
  p.dataset.was ??= p.textContent;
  p.style.minHeight = `${p.offsetHeight}px`;   // 句子變短也不要讓頁面跳一下
  p.textContent = line;
  restart(p, 'pop', 400);
  clearTimeout(p.backTimer);
  p.backTimer = setTimeout(() => { p.textContent = p.dataset.was; delete p.dataset.was; p.style.minHeight = ''; }, 2200);
  if (fx.at('b')) { const b = btn.getBoundingClientRect(); flurry(6, { x: b.left + b.width / 2, y: b.top + 10 }); }
}
