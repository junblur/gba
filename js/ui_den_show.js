// 賭場の見せ方の部品: 雑嚢・7の札・ゾロ目とこぼれたときの掛け声・当たりと総取りとつまみ食いと大勝負の演出・胴元の声・引き揚げの紙。画面の組み立ては ui_den.js、動きは style.css の .dn-*
import { ABILITY_DEFS } from './abilities.js';
import { MAX_GAMES, pairOf, SIDES } from './den.js';
import { renderItemIcon } from './item_icon.js';
import { ITEM_DEFS } from './items.js';
import { renderAbilityBadge, renderAbilityIcon, renderRankMark } from './ui_ability.js';

// 雑嚢の枠の位置と間隔（tools/art/den_parts.py の bag とそろえる）。縦に3つ並べたら、右の列へ移る
const SLOT = { left: 4, top: 26, across: 27, down: 23, rows: 3 };
const MANY_TAKEN = 4; // 引き揚げの紙で、説明を省いて詰める数
const HOUSE_MS = 1500; // 総取り。没収される物があれば、1つごとに長くなる
const SEIZE_MS = 2700;
const SEIZE_EACH_MS = 450;
const CALLS = { pin: { word: 'ピンゾロ', ms: 1900 }, pair: { word: 'ゾロ目', ms: 1500 }, spill: { word: 'ションベン', ms: 1700 } }; // 能力の演出より先に出る、掛け声
const FACES = ['glare', 'smile', 'surprised']; // 狐の面の目（img/den/fox.png の左からの順）
const SNACK_MS = 2000; // 狐が、食べ物を1つ食べ終えるまで
const MEND_MS = 2600; // 厄が落ちて、道具が直る
const RAISE_MS = 2600; // 大勝負に当たって、札がめくれる
const HIT_MS = { hei: 900, otsu: 1100, kou: 1600, unique: 2400, weak: 1200 };
const SPARK_COUNT = { hei: 0, otsu: 8, kou: 18, unique: 26, weak: 0 };

const callOf = (game) => (game.isSpilled ? 'spill' : pairOf(game));
const faceVar = (face) => `--face:${FACES.indexOf(face)}`;
const lookOf = (id) => ABILITY_DEFS[id].rank ?? 'weak';
const slotSpot = (index) => `--slot:${index};--slot-left:${SLOT.left + Math.floor(index / SLOT.rows) * SLOT.across}px;--slot-top:${SLOT.top + (index % SLOT.rows) * SLOT.down}px`;

// 演出の長さ（ミリ秒）。押せば飛ばせる
export function showMs(game) {
  if (game.isCalling) return CALLS[callOf(game)].ms;
  if (game.isSnacking || game.isLost) return SNACK_MS;
  if (game.mended) return MEND_MS;
  const { abilityId, seized = [] } = game;
  if (game.stake && abilityId) return RAISE_MS;
  if (abilityId) return HIT_MS[lookOf(abilityId)] ?? HIT_MS.hei;
  return seized.length > 0 ? SEIZE_MS + seized.length * SEIZE_EACH_MS : HOUSE_MS;
}

const renderSlot = (stake) => (id, index) => `<button class="dn-slot${id === stake ? ' is-stake' : ''}" style="${slotSpot(index)}" data-action="den-peek-bag" data-id="${id}" aria-label="雑嚢の中の ${ABILITY_DEFS[id].name}">${renderAbilityIcon({ id })}</button>`;

// 雑嚢。当たりの演出の間は、まだ飛んでいる能力を入れない。没収の間は、消えていく中身を見せる
export function renderBag({ bag = [], game, big }) {
  const isShowing = Boolean(game?.isShowing);
  const seized = isShowing ? game.seized : [];
  const held = isShowing && game.abilityId ? bag.slice(0, -1) : bag;
  const look = seized.length > 0 ? ' is-seized' : '';
  return `<div class="dn-bag${look}" role="group" aria-label="雑嚢 ${bag.length}／${MAX_GAMES}"><b>雑嚢</b>${(seized.length > 0 ? seized : held).map(renderSlot(big?.stake)).join('')}</div>`;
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

// 掛け声。ピンゾロは、赤い目の狐と、赤い1の目が2つ。ゾロ目は、驚いた狐と「揃」の札。こぼれたときは、丼の外へ転がるサイコロを隠さない
const CALL_PARTS = {
  pin: `<i class="dn-fox" style="${faceVar('glare')}"></i><i class="dn-pip is-left"></i><i class="dn-pip is-right"></i>`,
  pair: `<i class="dn-fox" style="${faceVar('surprised')}"></i><i class="dn-match"></i>`,
  spill: '',
};

function renderCall(game) {
  const call = callOf(game);
  return `<div class="dn-fx is-call is-${call}" style="--show:${CALLS[call].ms}ms" aria-hidden="true"><i class="dn-shade"></i>${CALL_PARTS[call]}<div class="dn-word">${CALLS[call].word}</div></div>`;
}

// 胴元の声。体は出さず、狐の面だけを添える
export const renderHouseLine = ({ face, line }) => `<span class="dn-house"><i style="${faceVar(face)}"></i><span class="dn-says">${`胴元『${line}』`.split(' ').map((part) => `<span>${part}</span>`).join('')}</span></span>`;

const renderSeize = (game) => `<div class="dn-fx is-house${game.seized.length > 0 ? '' : ' is-bare'}" style="--show:${showMs(game)}ms" aria-hidden="true"><i class="dn-shade"></i><i class="dn-fox"></i><div class="dn-word">総取リ</div>${game.seized.map((id, index) => `<div class="dn-lost" style="${slotSpot(index)}">${renderAbilityIcon({ id })}</div>`).join('')}</div>`;

// 狐が食べる。食べ物が狐の口もとへ上がり、3口でなくなる
const renderEat = (food, word) => `<div class="dn-fx is-call is-snack" style="--show:${SNACK_MS}ms" aria-hidden="true"><i class="dn-shade"></i><i class="dn-fox" style="${faceVar('smile')}"></i><div class="dn-bite">${food}</div><div class="dn-word">${word}</div></div>`;

// つまみ食い。隊の食糧は、上の帯と同じ絵にする
const renderSnack = ({ snack: { kind } }) => renderEat(kind === 'food' ? '<i class="dn-ration"></i>' : renderItemIcon(kind), 'ツマミ食イ');

// 大勝負に当たった。賭けた能力の札がめくれて、1段上の能力に変わる
function renderRaise({ stake, abilityId }) {
  const ability = ABILITY_DEFS[abilityId];
  return `<div class="dn-fx is-raise is-${lookOf(abilityId)}" style="--show:${RAISE_MS}ms" aria-hidden="true"><i class="dn-shade"></i><i class="dn-rays"></i>${renderSparks(SPARK_COUNT[lookOf(abilityId)])}<div class="dn-turn is-old">${renderAbilityIcon({ id: stake })}</div><div class="dn-turn is-new">${renderAbilityIcon(ability)}</div><div class="dn-word">${ability.name}<br>${renderRankMark(ability)}</div></div>`;
}

// 浄化に当たった。狐が厄を食べて、下から良い道具が出てくる
const renderMend = ({ mended: { from, to } }) => `<div class="dn-fx is-raise is-mend" style="--show:${MEND_MS}ms" aria-hidden="true"><i class="dn-shade"></i><i class="dn-rays"></i>${renderSparks(SPARK_COUNT.kou)}<div class="dn-turn is-old">${renderItemIcon(from)}</div><div class="dn-turn is-new">${renderItemIcon(to)}</div><div class="dn-word">${ITEM_DEFS[to].name}</div></div>`;

// 大勝負に誘う、目の光る狐の面。丼の代わりに出す
export const renderDare = () => `<i class="dn-dare" style="${faceVar('glare')}" role="img" aria-label="目の光る狐の面"></i>`;

function renderTaken(taken) {
  const isMany = taken.length >= MANY_TAKEN;
  const rows = taken.map((id, index) => `<p style="--slot:${index}">${renderAbilityIcon({ id })}<span>${renderAbilityBadge(ABILITY_DEFS[id])} ${ABILITY_DEFS[id].type === 'red' ? 'が付いてしまった……' : 'を覚えた！'}${isMany ? '' : `<br>${ABILITY_DEFS[id].desc}`}</span></p>`).join('');
  return `<div class="dn-paper"><h2>雑嚢ヲ改メル</h2>${rows}</div>`;
}

// 画面に重ねるもの。何もないときは空
export function renderShow({ bag = [], game, taken }) {
  if (taken) return renderTaken(taken);
  if (!game?.isShowing) return '';
  if (game.isCalling) return renderCall(game);
  if (game.isSnacking) return renderSnack(game);
  if (game.mended) return renderMend(game);
  if (game.isLost) return renderEat(renderAbilityIcon({ id: game.stake }), 'イタダキ');
  if (game.stake && game.abilityId) return renderRaise(game);
  return game.abilityId ? renderHit(game, bag.length - 1) : renderSeize(game);
}
