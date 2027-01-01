// 手引書「野球操典」。遊び方を、絵の動く紙の本で見せる。スタートで表紙、セレクトで特殊能力一覧を、どの画面でも開ける。ゲームの状態は変えない
import { FIGURES, PICTURES, startFigure } from './handbook_figures.js';
import { renderList } from './handbook_lists.js';
import { PAGES } from './handbook_pages.js';

const DIGITS = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八'];
const SCROLL_PX = 160;
const KEYS = { Escape: 'b', ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
const chapterName = (index) => `第${DIGITS[index]}章`;

export function renderCover() {
  const list = PAGES.map(({ title, lead }, i) => `<li><button type="button" data-book="${i + 1}"><i>${DIGITS[i + 1]}</i><b>${title}</b><span>${lead}</span></button></li>`).join('');
  return `
    <div class="hb-cover">
      <p class="hb-secret">部隊外秘</p>
      <h2>野球操典</h2>
      <p class="hb-by">第一補給隊　本部編</p>
      <ol class="hb-index">${list}</ol>
    </div>`;
}

const renderFigure = ({ id, caption }) => `<figure>${PICTURES[id] ?? `<canvas data-figure="${id}" aria-hidden="true"></canvas>`}<figcaption>${caption}</figcaption></figure>`;

export function renderPage(index, state, tab = 0) {
  const { title, figures = [], items = [], tip, list } = PAGES[index - 1];
  return `
    <div class="hb-page">
      <h2><small>${chapterName(index)}</small>${title}</h2>
      ${figures.map(renderFigure).join('')}
      ${items.length ? `<ul class="hb-items">${items.map((item) => `<li>${item}</li>`).join('')}</ul>` : ''}
      ${list ? `<div class="hb-listbox">${renderList(list, tab, state)}</div>` : ''}
      ${tip ? `<p class="hb-tip"><b>心得</b>${tip}</p>` : ''}
    </div>`;
}

// 本を開く。state は、？？？を開けてよいかを見るためだけに使う。frameSelector は、重ねる画面の枠
// chapter は、初めに開く章の list の名前。なければ表紙
export function openHandbook(doc, frameSelector, state, chapter) {
  const pageOf = (list) => PAGES.findIndex((one) => list && one.list === list) + 1;
  const layer = doc.createElement('div');
  layer.className = 'hb-layer';
  layer.setAttribute('role', 'dialog');
  layer.setAttribute('aria-label', '手引書');
  let page = 0;
  let stops = [];
  const show = (next) => {
    page = Math.max(0, Math.min(PAGES.length, next));
    stops.forEach((stop) => stop());
    layer.innerHTML = `
      <div class="hb-book">${page === 0 ? renderCover() : renderPage(page, state)}</div>
      <div class="hb-nav">
        <button type="button" data-book="${page - 1}" ${page === 0 ? 'disabled' : ''}>◀ 前</button>
        <button type="button" data-book="0" ${page === 0 ? 'disabled' : ''}>目次</button>
        <button type="button" data-book="close">閉じる</button>
        <button type="button" data-book="${page + 1}" ${page === PAGES.length ? 'disabled' : ''}>次 ▶</button>
      </div>`;
    layer.querySelector('.hb-book').scrollTop = 0;
    stops = [...layer.querySelectorAll('canvas')].map((canvas) => startFigure(canvas, FIGURES[canvas.dataset.figure]));
  };
  const close = () => {
    stops.forEach((stop) => stop());
    doc.removeEventListener('click', onPad, true);
    doc.removeEventListener('keydown', onKey, true);
    doc.defaultView.removeEventListener('resize', place);
    layer.remove();
  };
  layer.addEventListener('click', (event) => {
    event.stopPropagation(); // うしろのゲームを押したことにしない
    const tab = event.target.closest('[data-tab]');
    if (tab) {
      layer.querySelector('.hb-listbox').innerHTML = renderList(PAGES[page - 1].list, Number(tab.dataset.tab), state);
      return;
    }
    const target = event.target.closest('[data-book]');
    if (!target) return;
    if (target.dataset.book === 'close') close();
    else show(Number(target.dataset.book));
  });
  // 開いている間は、十字キーとボタンを本のために使い、うしろのゲームへ渡さない
  const press = (name) => {
    if (name === 'b') close();
    else if (name === 'left') show(page - 1);
    else if (name === 'right') show(page + 1);
    else if (name === 'up' || name === 'down') layer.querySelector('.hb-book').scrollBy({ top: name === 'up' ? -SCROLL_PX : SCROLL_PX, behavior: 'smooth' });
  };
  function onPad(event) {
    const pad = event.target.closest?.('[data-action^="pad-"], [data-action="open-handbook"]');
    if (!pad) return;
    event.stopPropagation();
    if (pad.dataset.action === 'open-handbook') {
      const target = pageOf(pad.dataset.chapter);
      if (target === 0 || target === page) close(); // スタートか、同じ章のセレクトをもう一度押すと、閉じる
      else show(target);
      return;
    }
    press(pad.dataset.dir ?? pad.dataset.action.slice('pad-'.length));
  }
  function onKey(event) {
    if (event.key === 'Tab') return;
    event.stopPropagation();
    if (!KEYS[event.key]) return;
    event.preventDefault();
    press(KEYS[event.key]);
  }
  // 画面が描き直されても消えないように、body に置いて、画面の上に重ねる
  function place() {
    const frame = doc.querySelector(frameSelector)?.getBoundingClientRect();
    if (!frame) return;
    const { scrollX, scrollY } = doc.defaultView;
    Object.assign(layer.style, { left: `${frame.left + scrollX}px`, top: `${frame.top + scrollY}px`, width: `${frame.width}px`, height: `${frame.height}px` });
  }
  doc.addEventListener('click', onPad, true);
  doc.addEventListener('keydown', onKey, true);
  doc.defaultView.addEventListener('resize', place);
  doc.body.append(layer);
  place();
  show(pageOf(chapter));
}
