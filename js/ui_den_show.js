// 賭場の見せ方の部品: 雑嚢・7の札・当たりと総取りの演出・引き揚げの紙。画面の組み立ては ui_den.js、動きは style.css の .dn-*
import { ABILITY_DEFS } from './abilities.js';
import { MAX_GAMES, SIDES } from './den.js';
import { renderAbilityBadge, renderAbilityIcon, renderRankMark } from './ui_ability.js';

// 雑嚢の枠の位置と間隔（tools/art/den_parts.py の bag とそろえる）。縦に3つ並べたら、右の列へ移る
const SLOT = { left: 4, top: 26, across: 27, down: 23, rows: 3 };
const MANY_TAKEN = 4; // 引き揚げの紙で、説明を省いて詰める数
const HOUSE_MS = 1500; // 総取り。没収される物があれば、1つごとに長くなる
const SEIZE_MS = 2700;
const SEIZE_EACH_MS = 450;
const HIT_MS = { hei: 900, otsu: 1100, kou: 1600, unique: 2400, weak: 1200 };
const SPARK_COUNT = { hei: 0, otsu: 8, kou: 18, unique: 26, weak: 0 };

const lookOf = (id) => ABILITY_DEFS[id].rank ?? 'weak';
const slotSpot = (index) => `--slot:${index};--slot-left:${SLOT.left + Math.floor(index / SLOT.rows) * SLOT.across}px;--slot-top:${SLOT.top + (index % SLOT.rows) * SLOT.down}px`;

// 演出の長さ（ミリ秒）。押せば飛ばせる
export function showMs({ abilityId, seized = [] }) {
  if (abilityId) return HIT_MS[lookOf(abilityId)] ?? HIT_MS.hei;
  return seized.length > 0 ? SEIZE_MS + seized.length * SEIZE_EACH_MS : HOUSE_MS;
}

const renderSlot = (id, index) => `<button class="dn-slot" style="${slotSpot(index)}" data-action="den-peek-bag" data-id="${id}" aria-label="雑嚢の中の ${ABILITY_DEFS[id].name}">${renderAbilityIcon({ id })}</button>`;

// 雑嚢。当たりの演出の間は、まだ飛んでいる能力を入れない。没収の間は、消えていく中身を見せる
export function renderBag({ bag = [], game }) {
  const isShowing = Boolean(game?.isShowing);
  const seized = isShowing ? game.seized : [];
  const held = isShowing && game.abilityId ? bag.slice(0, -1) : bag;
  const look = seized.length > 0 ? ' is-seized' : '';
  return `<div class="dn-bag${look}" role="group" aria-label="雑嚢 ${bag.length}／${MAX_GAMES}"><b>雑嚢</b>${(seized.length > 0 ? seized : held).map(renderSlot).join('')}</div>`;
}

// 丼の左の、7の札。雑嚢に中身が多いほど、強く脈打つ
export function renderSeven({ bag = [], game }) {
  const count = game?.isShowing && game.abilityId ? bag.length - 1 : (game?.seized?.length || bag.length);
  return `<span class="dn-seven${game?.isHalf && !game.isOpen ? ' is-close' : ''}" style="--risk:${count}"><b>7</b><span>${count > 0 ? `雑嚢の<br><em>${count}つ没収</em>` : '親の<br>総取り'}</span></span>`;
}

// 粒は毎回同じ並びで、中心から輪に広げる
const renderSparks = (count) => Array.from({ length: count }, (_, index) => {
  const angle = index * 2.4;
  const reach = 60 + (index * 37) % 80;
  return `<i class="dn-spark" style="--dx:${Math.round(Math.cos(angle) * reach)}px;--dy:${Math.round(Math.sin(angle) * reach)}px"></i>`;
}).join('');

function renderHit({ abilityId, total }, slot) {
  const ability = ABILITY_DEFS[abilityId];
  const side = SIDES.low.includes(total) ? 'low' : 'high';
  const vars = `--show:${showMs({ abilityId })}ms;--cell:${SIDES[side].indexOf(total)};${slotSpot(slot)}`;
  return `<div class="dn-fx is-${lookOf(abilityId)} from-${side}" style="${vars}" aria-hidden="true"><i class="dn-shade"></i><i class="dn-rays"></i>${renderSparks(SPARK_COUNT[lookOf(abilityId)] ?? 0)}<div class="dn-word">${ability.name}<br>${renderRankMark(ability)}</div><div class="dn-fly">${renderAbilityIcon(ability)}</div></div>`;
}

const renderSeize = (game) => `<div class="dn-fx is-house${game.seized.length > 0 ? '' : ' is-bare'}" style="--show:${showMs(game)}ms" aria-hidden="true"><i class="dn-shade"></i><i class="dn-fox"></i><div class="dn-word">総取リ</div>${game.seized.map((id, index) => `<div class="dn-lost" style="${slotSpot(index)}">${renderAbilityIcon({ id })}</div>`).join('')}</div>`;

function renderTaken(taken) {
  const isMany = taken.length >= MANY_TAKEN;
  const rows = taken.map((id, index) => `<p style="--slot:${index}">${renderAbilityIcon({ id })}<span>${renderAbilityBadge(ABILITY_DEFS[id])} ${ABILITY_DEFS[id].type === 'red' ? 'が付いてしまった……' : 'を覚えた！'}${isMany ? '' : `<br>${ABILITY_DEFS[id].desc}`}</span></p>`).join('');
  return `<div class="dn-paper"><h2>雑嚢ヲ改メル</h2>${rows}</div>`;
}

// 画面に重ねるもの。何もないときは空
export function renderShow({ bag = [], game, taken }) {
  if (taken) return renderTaken(taken);
  if (!game?.isShowing) return '';
  return game.abilityId ? renderHit(game, bag.length - 1) : renderSeize(game);
}
