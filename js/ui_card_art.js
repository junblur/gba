// 作戦カードの絵（card_art.js のドット）を、拡大してもぼけない SVG にする
import { CARD_ART, CARD_COLORS } from './card_art.js';

const cache = new Map();

// 同じ色が横に続くドットを、1つの四角にまとめる
function toRects(row, y) {
  return [...row.matchAll(/([^.])\1*/g)].map(({ 0: run, 1: code, index }) =>
    `<path fill="${CARD_COLORS[code]}" d="M${index} ${y}h${run.length}v1h-${run.length}z"/>`).join('');
}

// 絵のない作戦（おまかせ）は、さいころにする
// 左打ちでは、打つ方向とコースの絵を左右逆にする
const SIDED = ['pull', 'opposite', 'low_ball', 'inside', 'outside'];

export function renderCardArt(tacticId, isLeft = false) {
  const id = Object.hasOwn(CARD_ART, tacticId) ? tacticId : 'auto';
  if (isLeft && SIDED.includes(id)) return renderCardArt(id).replace('<svg', '<svg class="is-flipped"');
  if (!cache.has(id)) {
    const rows = CARD_ART[id];
    cache.set(id, `<svg viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges" aria-hidden="true">${rows.map(toRects).join('')}</svg>`);
  }
  return cache.get(id);
}
