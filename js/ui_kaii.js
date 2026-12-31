// 九つ目の棚に置いた「三〇七札」と、「気配」の見せ方（ui_shelf.js が使う）。決まりは kaii.js
import { isAtShelf } from './island.js';
import { renderItemIcon } from './item_icon.js';
import { hasTag, isTagPlaced, senseOf, TAG } from './kaii.js';

const MARKS = 10;
const MARK_SIZE = 10; // ゲージ1つ分の「気配」
// 「気配」の段階。from は、その段階が始まる数
const LEVELS = [
  { from: 70, name: '高い', text: '裏に名前がある。……自分の名前だ。', icon: 'tag_polished' },
  { from: 30, name: '中くらい', text: '錆が減った。……誰かが、みがいている。', icon: 'tag_polished' },
  { from: 1, name: '低い', text: '置いたときと、向きが違う気がする。', icon: TAG },
  { from: 0, name: '', text: 'おかしな所は、ない。……はずだ。', icon: TAG },
];
const levelOf = (state) => LEVELS.find(({ from }) => senseOf(state) >= from);
const marksOf = (state) => Math.ceil(senseOf(state) / MARK_SIZE);

export const TAG_DOCK = {
  put: { label: '三〇七札を置く', action: 'shelf-tag-put' },
  lift: { label: '三〇七札を取る', action: 'shelf-tag-lift' },
};
export const TAG_NOTES = {
  put: '<b>三〇七札</b>また、手が勝手に置いていた。',
  lift: '<b>三〇七札</b>棚から取った。……少し、重くなった気がする。',
};

// 九つ目の棚で、いま押せるボタン。なければ null
export const tagDock = (state) => (!isAtShelf(state) || !hasTag(state) ? null : isTagPlaced(state) ? TAG_DOCK.lift : TAG_DOCK.put);

export const renderTagIcon = (state) => (isTagPlaced(state) ? renderItemIcon(levelOf(state).icon) : '');

// 「気配」が見えている間だけ、札が光る。強いほど、光が広がる
export const senseGlow = (state) => (isTagPlaced(state) && senseOf(state) > 0 ? marksOf(state) : 0);

function renderSense(state) {
  const count = marksOf(state);
  if (count === 0) return '';
  const marks = Array.from({ length: MARKS }, (_, index) => `<i${index < count ? ' class="is-on"' : ''}></i>`).join('');
  return `<span class="kaii-sense" role="img" aria-label="気配 ${levelOf(state).name}">気配<span>${marks}</span></span>`;
}

export function ninthMessage(state) {
  if (!isTagPlaced(state)) return '<b>九つ目の棚</b>道具の跡もない。名札は、はがしてある。';
  if (!isAtShelf(state)) return '<b>九つ目の棚</b>三〇七札を、置いてきた。'; // 戦線で見る控えでは、いまの様子はわからない
  return `<div class="kaii-head"><b>九つ目の棚</b>${renderSense(state)}</div>三〇七札が、置いてある。<br>${levelOf(state).text}`;
}

// 道具袋に出す、札の置き場所。手元にあるときは空
export const tagPlace = (state, id) => (id === TAG && isTagPlaced(state) ? '島の棚' : '');
