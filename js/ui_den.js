// 鬼哭島の賭場の画面。左に平田と雑嚢、右に能力を並べた盤と丼を出す。決まりは den.js、演出の部品は ui_den_show.js
import { ABILITY_DEFS } from './abilities.js';
import { isFirstVisit } from './descent.js';
import { bagOf, betCost, canBet, canEnterDen, entryLuck, finishShow, gamesLeft, isBusy, leaveDen, moodOf, nextGame, offerTofu, openBowl, openDen, peekBag, peekCell, placeBet, SIDES, stopFirst } from './den.js';
import { renderAbilityIcon } from './ui_ability.js';
import { renderBag, renderSeven, renderShow, showMs } from './ui_den_show.js';
import { renderStageHero } from './ui_event.js';
import { renderStatusHeader } from './ui_hud.js';

export const FIRST_MS = 1000; // 1つ目のサイコロが止まるまで。音（tools/sound/dice.py の FIRST_SEC）とそろえる
export const ROLL_MS = 2600; // 2つ目も止まるまで。音の ROLL_SEC とそろえる
const DICE_FACES = 6;
const KANJI = ['', '一', '二', '三', '四', '五', '六'];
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
  offer: { face: 'shock', lines: ['油揚げの匂いで、 狐が寄ってきたッス……！'] },
  bet: { face: 'base', lines: ['赤だけは、かんべんッス……。', '狐と、目が合ったッス……。', '見てるだけで、汗が出るッス。'] },
  risky: { face: 'shock', lines: ['七が出たら、 パーッス……。', 'もう、帰らないッスか……？', '雑嚢が、重いッス……。'] },
  half: { face: 'shock', lines: ['あと一つ……！', '七だけは……！ 七だけは！', '息が、できないッス……！'] },
  rolling: { face: 'shock', lines: ['こ、こぼれるッス！ 丼から落ちるッス！', '回ってる…… まだ回ってるッス……！', '見てられないッス！ でも見るッス！'] },
  hit: { face: 'smirk', lines: ['当たったッス！ 狐が、くやしそうッス！', 'やったッス！ 自分の飯も、倍になるッスか！？'] },
  unique: { face: 'smirk', lines: ['で、出たッス！ 狐に化かされてないッスよね！？'] },
  red: { face: 'cry', lines: ['当たったのに、うれしくないッス……。', 'その目は、当てちゃだめな目ッス！'] },
  miss: { face: 'cry', lines: ['ああっ……。 ツキが、井戸に落ちたッス。', '逆だったッス……。 自分も外したッス。'] },
  house: { face: 'shock', lines: ['七ッス……。 狐の、ひとり勝ちッス……。'] },
  seized: { face: 'cry', lines: ['狐の、ひとり勝ちッス……。', '全部、持っていかれたッス……。'] },
  taken: { face: 'smirk', lines: ['本物ッス！ 葉っぱじゃないッス！'] },
  empty: { face: 'shock', lines: ['皿が、からっぽッス！ もう、教わる技がないッス！'] },
};

// 雑嚢に中身があると、せりふが変わる
function toneOf({ den }, mood) {
  if (mood === 'bet' && den.bag?.length > 0) return 'risky';
  return mood === 'house' && den.game.seized?.length > 0 && !den.game.isShowing ? 'seized' : mood;
}

const hirataOf = (state, mood) => {
  const { den } = state;
  const { face, lines } = HIRATA[toneOf(state, mood)];
  return { face, line: lines[((den.played ?? 0) + (den.game?.isOpen ? den.game.total : 0)) % lines.length] };
};

const nameOf = (id) => `「${ABILITY_DEFS[id].name}」`;
// 文の切れ目（空白）でだけ折り返す
const speech = (line) => `<span class="dn-says">${`平田「${line}」`.split(' ').map((part) => `<span>${part}</span>`).join('')}</span>`;
const isRed = (id) => ABILITY_DEFS[id]?.type === 'red';

function slipText(state, mood) {
  const { game } = state.den;
  if (mood === 'offer') return '狐が、雑嚢を見ている';
  if (mood === 'bet') return `${betCost(state) === 0 ? '最初の一勝負は、無料' : `ツキ${betCost(state)}つで一勝負`}<b>あと${gamesLeft(state)}番</b>`;
  if (mood === 'taken') return '引き揚げ';
  if (mood === 'rolling') return `「${SIDE_LABELS[game.side]}」に張った！`;
  if (mood === 'half') return `一つ目は、${KANJI[game.dice[0]]}！<b>あと一つ……</b>`;
  const result = { miss: '外れ', house: '親の総取り', red: '当たり……' }[mood] ?? '当たり！';
  return `${game.dice.join('＋')}＝${game.total}の${TAG_LABELS[tagsOf(game.total)[0]]}<b class="${game.isHit ? 'is-hit' : ''}">${result}</b>`;
}

// 当たりや没収を知らせる1行
function newsOf(game) {
  if (!game?.isOpen) return '';
  if (game.isSniffed) return `<b>7を、「平田の靴下」で振り直した！</b><br>胴元「……ぬ。鼻が、利かぬ」<br>${newsOf({ ...game, isSniffed: false })}`;
  if (game.abilityId) return `<b>${nameOf(game.abilityId)}${isRed(game.abilityId) ? 'が雑嚢に入りこんだ……' : 'を雑嚢に入れた！'}</b><br>`;
  return game.seized?.length > 0 && !game.isShowing ? `<b>雑嚢の${game.seized.length}つを、没収された……</b><br>` : '';
}

// 下の欄。盤か雑嚢の能力を押すと、その説明に替わる
function messageOf(state, mood) {
  const { game, board, peek } = state.den;
  const { line } = hirataOf(state, mood);
  if (peek) {
    const id = board[peek] ?? peek;
    return `<b>${board[peek] ? `${peek}の目` : '雑嚢の中'}：${nameOf(id)}</b><br>${ABILITY_DEFS[id].desc}`;
  }
  if (mood === 'offer') return `${speech(line)}<br><small>油揚げを供えると、入場と初戦が無料。</small>`;
  if (game?.isOpen && game.isSniffed) return newsOf(game);
  const hint = bagOf(state).length > 0 ? '引き揚げるまでは、まだ預かり。' : '目を押すと、能力の説明が出る。';
  return `${newsOf(game)}${speech(line)}${mood === 'bet' ? `<br><small>${hint}</small>` : ''}`;
}

// 1つ目が止まったら、まだ出る目を光らせ、出ない目を薄くする
function reachOf(game, total) {
  if (!game?.isHalf || game.isOpen) return '';
  const rest = total - game.dice[0];
  return rest >= 1 && rest <= DICE_FACES ? 'is-live' : 'is-off';
}

function renderCell({ board, game, peek }, total) {
  const id = board[total];
  const looks = [isRed(id) && 'is-red', game?.isOpen && game.total === total && 'is-rolled', peek === total && 'is-peek', reachOf(game, total)].filter(Boolean).join(' ');
  return `<button class="dn-cell ${looks}" data-action="den-peek" data-total="${total}" ${id ? `aria-label="${total}の目 ${ABILITY_DEFS[id].name}"` : 'disabled'}><b>${total}</b>${id ? renderAbilityIcon({ id }) : '<i class="dn-none"></i>'}</button>`;
}

const renderRow = (den, side) => `
          <div class="dn-row is-${side}${den.game?.side === side ? ' is-bet' : ''}"><span>${SIDE_LABELS[side]}</span>${SIDES[side].map((total) => renderCell(den, total)).join('')}</div>`;

const renderDie = (face, index) => `<i class="dn-die is-${index + 1}" style="--die:${face - 1}"></i>`;

function renderBowl({ game }) {
  const state = !game ? 'is-still' : game.isOpen ? 'is-open' : game.isHalf ? 'is-half' : 'is-rolling';
  return `<div class="dn-bowl ${state}" role="img" aria-label="${game?.isOpen ? `出目は${game.dice.join('と')}` : '丼とサイコロ'}">${(game?.dice ?? [1, 6]).map(renderDie).join('')}</div>`;
}

// 丼の左。演出が終わるまでは7の札、そのあとは出目の札が落ちてくる。能力の説明を見ている間は、札を動かさない
function renderVerdict(den) {
  const { game, peek } = den;
  if (!game?.isOpen || game.isShowing) return renderSeven(den);
  const tags = tagsOf(game.total);
  return `<div class="dn-tags${peek ? '' : ' is-falling'}" role="img" aria-label="${tags.map((id) => TAG_LABELS[id]).join('、')}">${tags.map((id) => `<i style="--tag:${TAGS.indexOf(id)}"></i>`).join('')}</div>`;
}

const leaveButton = (state, label) => {
  const count = bagOf(state).length;
  return count > 0 ? { label: '引き揚げる', sub: `${count}つ持ち帰る`, action: 'den-leave' } : { label, action: 'den-leave' };
};

function dockOf(state, mood) {
  if (mood === 'offer') {
    const canPay = (state.luck ?? 0) >= entryLuck(state);
    return [{ label: '供える', sub: '油揚げを1つ', action: 'den-offer' }, canPay ? { label: '供えない', action: 'den-keep' } : { label: '引き返す', sub: 'ツキが足りない', action: 'den-keep' }];
  }
  if (mood === 'bet') {
    return [
      { label: '以下', sub: '2〜6', action: 'den-bet', side: 'low' },
      { label: '以上', sub: '8〜12', action: 'den-bet', side: 'high' },
      leaveButton(state, '出る'),
    ];
  }
  if (mood === 'rolling' || mood === 'half') return [{ label: '丼をのぞく', action: 'den-open' }];
  if (isBusy(state)) return [{ label: 'とばす', action: 'den-done' }];
  return mood !== 'taken' && canBet(state) ? [{ label: 'もう一番', sub: `あと${gamesLeft(state)}番`, action: 'den-next' }, leaveButton(state, '出る')] : [leaveButton(state, '井戸を出る')];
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
        ${renderStageHero(hirataOf(state, mood).face, 'hirata')}${renderBag(den)}
        <div class="dn-table is-${mood}">
          <div class="dn-slip">${slipText(state, mood)}</div>${renderRow(den, 'low')}
          <div class="dn-mid">${renderVerdict(den)}${renderBowl(den)}</div>${renderRow(den, 'high')}
        </div>${renderShow(den)}
      </div>
      <div class="msg-bar dn-msg"><div class="msg-inner" role="status">${messageOf(state, mood)}</div></div>
      <div class="cmd-dock">${dockOf(state, mood).map((item, index) => renderButton(item, index === cursorIndex)).join('')}</div>
    </section>
  `;
}

// 拠点の「賭」のボタン。遊べないときは、わけを下に出す
export function denTile(state) {
  const canEnter = canEnterDen(state);
  const note = canEnter ? `あと${gamesLeft(state)}番` : gamesLeft(state) > 0 ? `ツキ${entryLuck(state)}から` : 'また次に';
  return { label: '賭', sub: note, action: 'den-enter', cls: 'tile-den', isOff: !canEnter };
}

const ACTIONS = {
  'den-enter': (state) => openDen(state),
  'den-offer': (state) => offerTofu(state, true),
  'den-keep': (state) => offerTofu(state, false),
  'den-bet': (state, { side }) => placeBet(state, side),
  'den-half': (state) => stopFirst(state),
  'den-open': (state) => openBowl(state),
  'den-done': (state) => finishShow(state),
  'den-next': (state) => nextGame(state),
  'den-peek': (state, { total }) => peekCell(state, Number(total)),
  'den-peek-bag': (state, { id }) => peekBag(state, id),
  'den-leave': (state) => leaveDen(state),
};

// ひとりでに進む次の場面と、それまでの時間。ないときは null
function nextStep(state) {
  const mood = moodOf(state);
  if (mood === 'rolling') return { action: 'den-half', ms: FIRST_MS };
  if (mood === 'half') return { action: 'den-open', ms: ROLL_MS - FIRST_MS };
  return isBusy(state) ? { action: 'den-done', ms: showMs(state.den.game) } : null;
}

// 演出に合わせる音の名前（js/dice_data.js）
function soundOf({ abilityId }) {
  if (!abilityId) return 'seize';
  if (isRed(abilityId)) return 'weak';
  return ['kou', 'unique'].includes(ABILITY_DEFS[abilityId].rank) ? 'grand' : 'hit';
}

// data-action が den- で始まるボタンの操作。サイコロと演出は、しばらくするとひとりでに進む。sound は js/match_sound.js
// showEntrance は、入る前に井戸を下りる差し込みを出し、終わったら渡した関数を呼ぶ
export function createDenHandler({ getState, commit, sound, showEntrance = (onEnd) => onEnd() }) {
  let timer = null;
  return function handleDen(action, target, hasDescended = false) {
    const run = ACTIONS[action];
    const state = getState();
    if (!run || (action !== 'den-enter' && state.screen !== 'den')) return;
    if (action === 'den-enter' && !hasDescended && isFirstVisit(state) && canEnterDen(state)) {
      showEntrance(() => handleDen(action, target, true));
      return;
    }
    const isPeek = action.startsWith('den-peek');
    const wasBusy = isBusy(state);
    if (isPeek && wasBusy) return; // 動いている間に描き直すと、動きが頭に戻ってしまう
    clearTimeout(timer);
    run(state, target?.dataset ?? {});
    commit({ keepsCursor: isPeek });
    if (action === 'den-enter') sound.prepareDice();
    if (wasBusy && target) sound.stopDice(); // 途中で押したら、鳴っている音も止める
    if (action === 'den-bet' && isBusy(state)) sound.playDice('roll');
    if (action === 'den-open' && isBusy(state)) sound.playDice(soundOf(state.den.game));
    const next = isPeek ? null : nextStep(state);
    if (next) timer = setTimeout(() => handleDen(next.action), next.ms);
  };
}
