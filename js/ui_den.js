// 鬼哭島の賭場の画面。左に平田、右に能力を並べた盤と丼を出す。決まりは den.js
import { ABILITY_DEFS } from './abilities.js';
import { BET_LUCK, canBet, canEnterDen, ENTRY_LUCK, gamesLeft, leaveDen, moodOf, nextGame, openBowl, openDen, peekCell, placeBet, SIDES } from './den.js';
import { renderAbilityIcon } from './ui_ability.js';
import { renderStageHero } from './ui_event.js';
import { renderStatusHeader } from './ui_hud.js';

export const ROLL_MS = 1700; // サイコロが止まるまで。音（tools/sound/dice.py の ROLL_SEC）とそろえる
const SIDE_LABELS = { low: '以下', high: '以上' };
// 出目の木札（img/den/tags.png の左からの順）
const TAGS = ['chou', 'han', 'low', 'high', 'house'];
const TAG_LABELS = { chou: '丁', han: '半', ...SIDE_LABELS, house: '親の総取り' };

// 出目を表す2枚の札。丁（偶数）か半（奇数）かと、以下・以上・総取りのどれか
export function tagsOf(total) {
  const side = Object.keys(SIDES).find((id) => SIDES[id].includes(total)) ?? 'house';
  return [total % 2 === 0 ? 'chou' : 'han', side];
}

// 平田の表情とせりふ。同じ場面でも、勝負の回数と出目で変わる
const HIRATA = {
  bet: { face: 'base', lines: ['赤だけは、かんべんッス……。', '狐と、目が合ったッス……。', '見てるだけで、汗が出るッス。'] },
  rolling: { face: 'shock', lines: ['こ、こぼれるッス！ 丼から落ちるッス！', '回ってる…… まだ回ってるッス……！', '見てられないッス！ でも見るッス！'] },
  hit: { face: 'smirk', lines: ['当たったッス！ 狐が、くやしそうッス！', 'やったッス！ 自分の飯も、倍になるッスか！？'] },
  unique: { face: 'smirk', lines: ['で、出たッス！ 狐に化かされてないッスよね！？'] },
  red: { face: 'cry', lines: ['当たったのに、うれしくないッス……。', 'その目は、当てちゃだめな目ッス！'] },
  miss: { face: 'cry', lines: ['ああっ……。 ツキが、井戸に落ちたッス。', '逆だったッス……。 自分も外したッス。'] },
  house: { face: 'shock', lines: ['七ッス……。 狐の、ひとり勝ちッス……。'] },
  empty: { face: 'shock', lines: ['皿が、からっぽッス！ もう、教わる技がないッス！'] },
};

const hirataOf = ({ den }, mood) => {
  const { face, lines } = HIRATA[mood];
  return { face, line: lines[((den.played ?? 0) + (den.game?.isOpen ? den.game.total : 0)) % lines.length] };
};

const nameOf = (id) => `「${ABILITY_DEFS[id].name}」`;
// 文の切れ目（空白）でだけ折り返す
const speech = (line) => `<span class="dn-says">${`平田「${line}」`.split(' ').map((part) => `<span>${part}</span>`).join('')}</span>`;
const isRed = (id) => ABILITY_DEFS[id]?.type === 'red';

function slipText(state, mood) {
  const { game } = state.den;
  if (mood === 'bet') return `ツキ${BET_LUCK}つで一勝負<b>あと${gamesLeft(state)}番</b>`;
  if (mood === 'rolling') return `「${SIDE_LABELS[game.side]}」に張った！`;
  const result = { miss: '外れ', house: '親の総取り', red: '当たり……' }[mood] ?? '当たり！';
  return `${game.dice.join('＋')}＝${game.total}の${TAG_LABELS[tagsOf(game.total)[0]]}<b class="${game.isHit ? 'is-hit' : ''}">${result}</b>`;
}

// 下の欄。盤の能力を押すと、その説明に替わる
function messageOf(state, mood) {
  const { game, board, peek } = state.den;
  const { line } = hirataOf(state, mood);
  if (peek) return `<b>${peek}の目：${nameOf(board[peek])}</b><br>${ABILITY_DEFS[board[peek]].desc}`;
  const gain = game?.isOpen && game.abilityId ? `<b>${nameOf(game.abilityId)}${isRed(game.abilityId) ? 'が付いてしまった……' : 'を覚えた！'}</b><br>` : '';
  return `${gain}${speech(line)}${mood === 'bet' ? '<br><small>目を押すと、能力の説明が出る。</small>' : ''}`;
}

function renderCell({ board, game, peek }, total) {
  const id = board[total];
  const looks = [isRed(id) && 'is-red', game?.isOpen && game.total === total && 'is-rolled', peek === total && 'is-peek'].filter(Boolean).join(' ');
  return `<button class="dn-cell ${looks}" data-action="den-peek" data-total="${total}" ${id ? `aria-label="${total}の目 ${ABILITY_DEFS[id].name}"` : 'disabled'}><b>${total}</b>${id ? renderAbilityIcon({ id }) : '<i class="dn-none"></i>'}</button>`;
}

const renderRow = (den, side) => `
          <div class="dn-row is-${side}${den.game?.side === side ? ' is-bet' : ''}"><span>${SIDE_LABELS[side]}</span>${SIDES[side].map((total) => renderCell(den, total)).join('')}</div>`;

const renderDie = (face, index) => `<i class="dn-die is-${index + 1}" style="--die:${face - 1}"></i>`;

function renderBowl({ game }) {
  const state = !game ? 'is-still' : game.isOpen ? 'is-open' : 'is-rolling';
  return `<div class="dn-bowl ${state}" role="img" aria-label="${game?.isOpen ? `出目は${game.dice.join('と')}` : '丼とサイコロ'}">${(game?.dice ?? [1, 6]).map(renderDie).join('')}</div>`;
}

// 丼の左。勝負の前は総取りの目、勝負のあとは出目の札が落ちてくる。盤の説明を見ている間は、札を動かさない
function renderVerdict({ game, peek }) {
  if (!game?.isOpen) return '<span><b>7</b>親の総取り</span>';
  const tags = tagsOf(game.total);
  return `<div class="dn-tags${peek ? '' : ' is-falling'}" role="img" aria-label="${tags.map((id) => TAG_LABELS[id]).join('、')}">${tags.map((id) => `<i style="--tag:${TAGS.indexOf(id)}"></i>`).join('')}</div>`;
}

const LEAVE = { label: '出る', action: 'den-leave' };
function dockOf(state, mood) {
  if (mood === 'bet') {
    return [
      { label: '以下', sub: '2〜6', action: 'den-bet', side: 'low' },
      { label: '以上', sub: '8〜12', action: 'den-bet', side: 'high' },
      LEAVE,
    ];
  }
  if (mood === 'rolling') return [{ label: '丼をのぞく', action: 'den-open' }];
  return canBet(state) ? [{ label: 'もう一番', sub: `あと${gamesLeft(state)}番`, action: 'den-next' }, LEAVE] : [{ ...LEAVE, label: '井戸を出る' }];
}

const renderButton = ({ label, sub, action, side }, isCursor) => `
        <button class="tile-btn tile-wide ${isCursor ? 'is-cursor' : ''}" data-action="${action}" ${side ? `data-side="${side}"` : ''}><span class="tile-char">${label}</span>${sub ? `<span class="tile-sub">${sub}</span>` : ''}</button>`;

export function renderDenScreen(state, cursorIndex = 0) {
  const { den } = state;
  const mood = moodOf(state);
  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      <div class="game-stage stage-den">
        ${renderStageHero(hirataOf(state, mood).face, 'hirata')}
        <div class="dn-table is-${mood}">
          <div class="dn-slip">${slipText(state, mood)}</div>${renderRow(den, 'low')}
          <div class="dn-mid">${renderVerdict(den)}${renderBowl(den)}</div>${renderRow(den, 'high')}
        </div>
      </div>
      <div class="msg-bar dn-msg"><div class="msg-inner" role="status">${messageOf(state, mood)}</div></div>
      <div class="cmd-dock">${dockOf(state, mood).map((item, index) => renderButton(item, index === cursorIndex)).join('')}</div>
    </section>
  `;
}

// 拠点の「賭」のボタン。遊べないときは、わけを下に出す
export function denTile(state) {
  const canEnter = canEnterDen(state);
  const note = canEnter ? `あと${gamesLeft(state)}番` : gamesLeft(state) > 0 ? `ツキ${ENTRY_LUCK}から` : 'また次に';
  return { label: '賭', sub: note, action: 'den-enter', cls: 'tile-den', isOff: !canEnter };
}

const ACTIONS = {
  'den-enter': (state) => openDen(state),
  'den-bet': (state, { side }) => placeBet(state, side),
  'den-open': (state) => openBowl(state),
  'den-next': (state) => nextGame(state),
  'den-peek': (state, { total }) => peekCell(state, Number(total)),
  'den-leave': (state) => leaveDen(state),
};

// data-action が den- で始まるボタンの操作。サイコロは、しばらくするとひとりでに止まる。sound は js/match_sound.js
export function createDenHandler({ getState, commit, sound }) {
  let rollTimer = null;
  return function handleDen(action, target) {
    const run = ACTIONS[action];
    const state = getState();
    if (!run || (action !== 'den-enter' && state.screen !== 'den')) return;
    clearTimeout(rollTimer);
    const wasRolling = moodOf(state) === 'rolling';
    run(state, target?.dataset ?? {});
    commit({ keepsCursor: action === 'den-peek' });
    if (action === 'den-enter') sound.prepareDice();
    if (wasRolling && target) sound.stopDice(); // 途中でのぞいたら、転がる音も止める
    if (action !== 'den-bet' || moodOf(state) !== 'rolling') return;
    sound.playDice();
    rollTimer = setTimeout(() => handleDen('den-open'), ROLL_MS);
  };
}
