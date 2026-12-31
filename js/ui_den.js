// 鬼哭島の賭場の画面。左に平田と雑嚢、右に能力を並べた盤と丼を出す。決まりは den.js、せりふは den_lines.js、演出の部品は ui_den_show.js
import { ABILITY_DEFS } from './abilities.js';
import { isFirstVisit } from './descent.js';
import { bagOf, betCost, canBet, canEnterDen, canSwitch, entryLuck, finishShow, foldBet, gamesLeft, isBusy, isChoosing, leaveDen, moodOf, nextGame, offerTofu, openBowl, otherSide, pairOf, PAIR_GIFTS, peekBag, peekCell, placeBet, SIDES, SPILL_MORALE, stayBet, stopFirst, SWITCH_LUCK, switchBet, yieldTool } from './den.js';
import { badTools, canCleanse, closeTray, isSure, LAST_GAME, openTray, pickTool, setTool, triesLeft, turnTool } from './den_cleanse.js';
import { shelfOf, toolDef, toolId } from './island.js';
import { mendNews, missNews, renderStake, renderTray } from './ui_den_cleanse.js';
import { answerBig, RAISED_TO, stakeBig, stakesOf } from './den_big.js';
import { isEaten } from './den_snack.js';
import { enterDen } from './flow.js';
import { hirataOf, houseOf } from './den_lines.js';
import { ITEM_DEFS } from './items.js';
import { renderAbilityIcon } from './ui_ability.js';
import { renderBag, renderDare, renderHouseLine, renderSeven, renderShow, showMs } from './ui_den_show.js';
import { renderStageHero } from './ui_event.js';
import { renderStatusHeader } from './ui_hud.js';

export const FIRST_MS = 1000; // 1つ目のサイコロが止まるまで。音（tools/sound/dice.py の FIRST_SEC）とそろえる
export const ROLL_MS = 2600; // 2つ目も止まるまで（選ぶのを待つ間は数えない）。音の ROLL_SEC とそろえる
const DICE_FACES = 6;
const KANJI = ['', '一', '二', '三', '四', '五', '六'];
const SIDE_LABELS = { low: '以下', high: '以上' };
// 出目の木札（img/den/tags.png の左からの順）
const TAGS = ['chou', 'han', 'low', 'high', 'house', 'pair'];
const TAG_LABELS = { chou: '丁', han: '半', ...SIDE_LABELS, house: '親の総取り', pair: '揃い' };

// 出目を表す2枚の札。丁（偶数）か半（奇数）か、当たったゾロ目なら揃と、以下・以上・総取りのどれか
export function tagsOf(total, isPair = false) {
  const side = Object.keys(SIDES).find((id) => SIDES[id].includes(total)) ?? 'house';
  return [isPair ? 'pair' : total % 2 === 0 ? 'chou' : 'han', side];
}

const nameOf = (id) => `「${ABILITY_DEFS[id].name}」`;
// 文の切れ目（空白）でだけ折り返す
const speech = (line) => `<span class="dn-says">${`平田「${line}」`.split(' ').map((part) => `<span>${part}</span>`).join('')}</span>`;
const isRed = (id) => ABILITY_DEFS[id]?.type === 'red';

function slipText(state, mood) {
  const { game } = state.den;
  if (mood === 'offer') return '狐が、雑嚢を見ている';
  if (mood === 'dare') return '最後の一番<b>狐の大勝負</b>';
  if (mood === 'pick') return '狐の大勝負<b>どれを賭ける？</b>';
  if (mood === 'tray') return `厄落とし<b>どれを清める？</b>`;
  if (mood === 'bet' && state.den.cleanse) return `浄化に挑む！<b>あと${triesLeft(state)}度</b>`;
  if (game?.isYield) return '狐が、根負けした<b class="is-hit">浄化！</b>';
  if (mood === 'bet' && state.den.big) return `大勝負！<b>${nameOf(state.den.big.stake)}</b>`;
  if (mood === 'bet') return `${betCost(state) === 0 ? '最初の一勝負は、無料' : `ツキ${betCost(state)}つで一勝負`}<b>あと${gamesLeft(state)}番</b>`;
  if (mood === 'taken') return '引き揚げ';
  if (mood === 'rolling') return `「${SIDE_LABELS[game.side]}」に張った！`;
  if (mood === 'choose') return `一つ目は、${KANJI[game.dice[0]]}！<b>どうする？</b>`;
  if (mood === 'half') return `一つ目は、${KANJI[game.dice[0]]}！<b>あと一つ……</b>`;
  if (mood === 'folding') return '降りた<b>二つ目は……</b>';
  if (mood === 'spill') return '二つ目が、こぼれた！<b>やり直し</b>';
  const pair = pairOf(game);
  if (pair) return `${game.dice.join('＋')}＝${game.total}の${TAG_LABELS.chou}<b class="is-hit">${pair === 'pin' ? 'ピンゾロ！' : 'ゾロ目！'}</b>`;
  const result = { saved: '降りた', regret: '降りた', folded: '降りた', miss: '目なし', house: '親の総取り', red: '当たり……' }[mood] ?? '当たり！';
  return `${game.dice.join('＋')}＝${game.total}の${TAG_LABELS[tagsOf(game.total)[0]]}<b class="${game.isHit ? 'is-hit' : ''}">${result}</b>`;
}

// 当たりや没収を知らせる1行
function newsOf(game, isNextSure = false) {
  if (!game?.isOpen) return '';
  if (game.isSniffed && game.cleanse) return `<b>7を、「平田の靴下」で振り直した！</b><br>${newsOf({ ...game, isSniffed: false, isShort: true }, isNextSure)}`;
  if (game.isSniffed) return `<b>7を、「平田の靴下」で振り直した！</b><br>胴元「……ぬ。鼻が、利かぬ」<br>${newsOf({ ...game, isSniffed: false })}`;
  if (game.isSpilled && !game.isFolded) return `<b>${game.cleanse ? 'ツキも番数も度数も、戻った。' : 'ツキと番数は、元に戻った。'}士気${SPILL_MORALE}</b><br>`;
  if (game.mended && !game.isShowing) return mendNews(game);
  if (game.cleanse && !game.isFolded && !game.isSpilled && !game.isHit && !game.isShowing) return missNews(game, isNextSure);
  const gift = pairOf(game) ? ` ツキ+${PAIR_GIFTS[pairOf(game)]}` : '';
  if (game.isLost) return `<b>${nameOf(game.stake)}を、狐に食べられた……</b><br>`;
  if (game.stake && game.abilityId) return `<b>${nameOf(game.stake)}が${nameOf(game.abilityId)}に化けた！${gift}</b><br>`;
  if (game.abilityId) return `<b>${nameOf(game.abilityId)}${isRed(game.abilityId) ? 'が雑嚢に入りこんだ……' : 'を雑嚢に入れた！'}${gift}</b><br>`;
  if (gift) return `<b>${gift.trim()}</b><br>`;
  if (isEaten(game.snack) && !game.isShowing) return `<b>${game.snack.kind === 'food' ? `隊の食糧-${game.snack.food}` : `「${ITEM_DEFS[game.snack.kind].name}」を1つ、食べられた……`}</b><br>`;
  return game.seized?.length > 0 && !game.isShowing ? `<b>雑嚢の${game.seized.length}つを、没収された……</b><br>` : '';
}

// 盆の道具を1つ選んだときの説明。2回外れていれば、狐が根負けしている
function trayMessage(state, line) {
  const { kind } = state.den.cleanse;
  const good = ITEM_DEFS[toolId(kind, true)];
  const isGivenUp = isSure(state, kind);
  const head = `<b class="cz-name">${toolDef(state, kind).name}<i>→</i>${good.name}</b><br>`;
  return `${head}${isGivenUp || state.den.cleanse.isFresh ? `${renderHouseLine(houseOf(state, 'tray'))}` : ''}${speech(line)}${isGivenUp || state.den.cleanse.isFresh ? '' : `<br><small>${shelfOf(state).out.includes(kind) ? '持ち出し中で、害が出ている。' : '棚にある間は、害はない。'}</small>`}`;
}

// 下の欄。盤か雑嚢の能力を押すと、その説明に替わる
function messageOf(state, mood) {
  const { game, board, peek } = state.den;
  const { line } = hirataOf(state, mood);
  if (peek) {
    const id = board[peek] ?? peek;
    return `<b>${board[peek] ? `${peek}の目` : '雑嚢の中'}：${nameOf(id)}</b><br>${ABILITY_DEFS[id].desc}`;
  }
  if (mood === 'choose') return `${speech(line)}<br><small>平田の勘は、4回に3回当たる。</small>`;
  if (mood === 'offer') return `${speech(line)}<br><small>油揚げを供えると、入場と初戦が無料。</small>`;
  if (mood === 'tray') return trayMessage(state, line);
  const house = houseOf(state, mood);
  const houseLine = house ? renderHouseLine(house) : '';
  const isBigShow = game?.isShowing && game.stake && (game.isLost || game.abilityId);
  if (mood === 'bet' && house) return `${houseLine}${speech(line)}<br><small>「浄化」で、悪い道具を賭けられる。</small>`;
  if (game?.isCalling || (game?.mended && game.isShowing) || game?.isSnacking || isBigShow || mood === 'dare' || mood === 'pick') return `${houseLine}${speech(line)}`;
  const isNextSure = Boolean(game?.cleanse) && isSure(state, game.cleanse);
  if (game?.isOpen && game.isSniffed) return newsOf(game, isNextSure);
  const { stake } = state.den.big ?? {};
  const hint = state.den.cleanse ? `当たれば直る。外れても、道具は残る。${bagOf(state).length > 0 ? '<br>7が出たら、雑嚢は没収。' : ''}` : stake ? `当たれば、${RAISED_TO[ABILITY_DEFS[stake].rank]}の能力に化ける。` : bagOf(state).length > 0 ? '引き揚げるまでは、まだ預かり。' : '目を押すと、能力の説明が出る。';
  const isSaid = (isEaten(game?.snack) && !(game.cleanse && game.isShowing)) || game?.stake || game?.mended; // つまみ食いと大勝負のせりふは、演出の間に出し終えている
  if (game?.mended?.pushed && !game.isShowing) return newsOf(game);
  return `${newsOf(game, isNextSure)}${isSaid ? '' : houseLine}${speech(line)}${mood === 'bet' ? `<br><small>${hint}</small>` : ''}`;
}

// 1つ目が止まったら、まだ出る目を光らせ、出ない目を薄くする
function reachOf(game, total) {
  if (!game?.isHalf || game.isOpen) return '';
  const rest = total - game.dice[0];
  return rest >= 1 && rest <= DICE_FACES ? 'is-live' : 'is-off';
}

// こぼれて、やり直しになった勝負か
const isRedo = (game) => game.isSpilled && !game.isFolded;

function renderCell({ board, game, peek, cleanse }, total) {
  const id = cleanse ? null : board[total];
  const looks = [isRed(id) && 'is-red', game?.isOpen && !isRedo(game) && game.total === total && 'is-rolled', peek === total && 'is-peek', reachOf(game, total)].filter(Boolean).join(' ');
  return `<button class="dn-cell ${looks}" data-action="den-peek" data-total="${total}" ${id ? `aria-label="${total}の目 ${ABILITY_DEFS[id].name}"` : 'disabled'}><b>${total}</b>${id ? renderAbilityIcon({ id }) : '<i class="dn-none"></i>'}</button>`;
}

const renderRow = (den, side) => `
          <div class="dn-row is-${side}${den.game?.side === side ? ' is-bet' : ''}"><span>${SIDE_LABELS[side]}</span>${SIDES[side].map((total) => renderCell(den, total)).join('')}</div>`;

// 2つ目は、選び終わるまで本当の目を画面に書かない（動きを減らす設定でも、先に見えないようにする）
const renderDie = (face, index, isUnknown) => `<i class="dn-die is-${index + 1}${isUnknown ? ' is-unknown' : ''}" style="--die:${isUnknown ? 0 : face - 1}"></i>`;

function renderBowl({ game }) {
  const state = !game ? 'is-still' : game.isOpen && isRedo(game) ? `is-open is-spilled${game.isCalling ? ' is-spilling' : ''}` : game.isOpen ? 'is-open' : !game.isHalf ? 'is-rolling' : game.isChosen ? 'is-half' : 'is-choosing';
  const isHidden = Boolean(game) && !game.isOpen && !game.isChosen;
  return `<div class="dn-bowl ${state}" role="img" aria-label="${game?.isOpen && isRedo(game) ? 'サイコロが1つ、丼の外にこぼれた' : game?.isOpen ? `出目は${game.dice.join('と')}` : '丼とサイコロ'}">${(game?.dice ?? [1, 6]).map((face, index) => renderDie(face, index, isHidden && index === 1)).join('')}</div>`;
}

// 丼の左。演出が終わるまでは7の札、そのあとは出目の札が落ちてくる。能力の説明を見ている間は、札を動かさない
function renderVerdict(den) {
  const { game, peek } = den;
  if (!game?.isOpen || game.isShowing || isRedo(game)) return renderSeven(den);
  const tags = tagsOf(game.total, Boolean(pairOf(game)));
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
  if (mood === 'dare') {
    return [
      { label: '大勝負', sub: '能力を1つ賭ける', action: 'den-big' },
      { label: '普通に打つ', sub: `ツキ${betCost(state)}つ`, action: 'den-plain' },
      leaveButton(state, '出る'),
    ];
  }
  if (mood === 'pick') {
    const stakes = stakesOf(state).map((id) => ({ label: ABILITY_DEFS[id].name, sub: `→${RAISED_TO[ABILITY_DEFS[id].rank]}`, action: 'den-stake', id }));
    return [...stakes, { label: 'やめる', action: 'den-plain' }];
  }
  if (mood === 'tray') {
    const isGivenUp = isSure(state, state.den.cleanse.kind);
    return [isGivenUp ? { label: '清めてもらう', sub: `ツキ${betCost(state)}つ・必ず直る`, action: 'den-yield' } : { label: 'これを賭ける', sub: `ツキ${betCost(state)}つ`, action: 'den-tool-set' }, { label: 'やめる', action: 'den-tray-close' }];
  }
  if (mood === 'bet' && state.den.cleanse) return [{ label: '以下', sub: '2〜6', action: 'den-bet', side: 'low' }, { label: '以上', sub: '8〜12', action: 'den-bet', side: 'high' }, { label: 'やめる', action: 'den-tray-close' }];
  if (mood === 'bet') {
    return [
      { label: '以下', sub: '2〜6', action: 'den-bet', side: 'low' },
      { label: '以上', sub: '8〜12', action: 'den-bet', side: 'high' },
      ...(badTools(state).length > 0 ? [{ label: '浄化', sub: state.den.played >= LAST_GAME && triesLeft(state) > 0 ? '4番目まで' : triesLeft(state) > 0 ? `あと${triesLeft(state)}度` : 'また次に', action: 'den-tray', cls: 'cz-btn', isOff: !canCleanse(state) }] : []),
      leaveButton(state, '出る'),
    ];
  }
  if (mood === 'rolling') return [{ label: '丼をのぞく', action: 'den-half' }];
  if (mood === 'choose') {
    const { side } = state.den.game;
    return [
      { label: '待つ', sub: `「${SIDE_LABELS[side]}」のまま`, action: 'den-stay' },
      { label: '降りる', sub: state.den.cleanse && bagOf(state).length === 0 ? '外れに数えない' : '没収を避ける', action: 'den-fold' },
      ...(canSwitch(state) ? [{ label: '張り替え', sub: `「${SIDE_LABELS[otherSide(side)]}」へ ツキ${SWITCH_LUCK}`, action: 'den-switch' }] : []),
    ];
  }
  if (mood === 'half' || mood === 'folding') return [{ label: '丼をのぞく', action: 'den-open' }];
  if (isBusy(state)) return [{ label: 'とばす', action: 'den-done' }];
  return mood !== 'taken' && canBet(state) ? [{ label: mood === 'spill' ? 'やり直す' : 'もう一番', sub: `あと${gamesLeft(state)}番`, action: 'den-next' }, leaveButton(state, '出る')] : [leaveButton(state, '井戸を出る')];
}

const renderButton = ({ label, sub, action, side, id, cls = '', isOff }, isCursor) => `
        <button class="tile-btn tile-wide ${isCursor ? 'is-cursor' : ''} ${cls}" ${isOff ? 'disabled' : ''} data-action="${action}" ${side ? `data-side="${side}"` : ''}${id ? `data-id="${id}"` : ''}><span class="tile-char">${label}</span>${sub ? `<span class="tile-sub">${sub}</span>` : ''}</button>`;

function renderTable(state, mood) {
  const { den } = state;
  if (mood === 'tray') return renderTray(state);
  const isCleanse = Boolean(den.cleanse);
  const mid = `<div class="dn-mid">${den.game?.isYield ? '<i class="dn-dare" style="--face:2"></i>' : `${renderVerdict(den)}${['dare', 'pick'].includes(mood) ? renderDare() : renderBowl(den)}`}</div>`;
  return `${renderRow(den, 'low')}${mid}${isCleanse ? renderStake(state) : ''}${renderRow(den, 'high')}`;
}

export function renderDenScreen(state, cursorIndex = 0) {
  const { den } = state;
  const mood = moodOf(state);
  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      <div class="game-stage stage-den">
        ${renderStageHero(hirataOf(state, mood).face, 'hirata')}${renderBag(den)}
        <div class="dn-table is-${mood}${den.big ? ' is-big' : ''}${den.cleanse ? ' is-cleanse' : ''}">
          <div class="dn-slip">${slipText(state, mood)}</div>${renderTable(state, mood)}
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
  const note = canEnter ? `あと${gamesLeft(state)}番` : gamesLeft(state) > 0 ? `ツキ${entryLuck(state)}〜` : 'また次に';
  return { label: '賭', sub: note, action: 'den-enter', cls: 'tile-den', isOff: !canEnter };
}

// 浄化を1度でも試したら、胴元は誘わない
const learnCleanse = (state) => {
  state.eventFlags = { ...state.eventFlags, hasSmelledCurse: true };
  return state;
};

const ACTIONS = {
  'den-enter': (state) => enterDen(state),
  'den-offer': (state) => offerTofu(state, true),
  'den-keep': (state) => offerTofu(state, false),
  'den-bet': (state, { side }) => placeBet(state.den.cleanse ? learnCleanse(state) : state, side),
  'den-half': (state) => stopFirst(state),
  'den-stay': (state) => stayBet(state),
  'den-fold': (state) => foldBet(state),
  'den-switch': (state) => switchBet(state),
  'den-open': (state) => openBowl(state),
  'den-done': (state) => finishShow(state),
  'den-next': (state) => nextGame(state),
  'den-big': (state) => answerBig(state, true),
  'den-plain': (state) => answerBig(state, false),
  'den-tray': (state) => openTray(state),
  'den-tool': (state, { id }) => pickTool(state, id),
  'den-tool-turn': (state, { dir }) => turnTool(state, dir),
  'den-tool-set': (state) => setTool(state),
  'den-tray-close': (state) => closeTray(state),
  'den-yield': (state) => yieldTool(learnCleanse(state)),
  'den-stake': (state, { id }) => stakeBig(state, id),
  'den-peek': (state, { total }) => peekCell(state, Number(total)),
  'den-peek-bag': (state, { id }) => peekBag(state, id),
  'den-leave': (state) => leaveDen(state),
};

// ひとりでに進む次の場面と、それまでの時間。ないときは null
function nextStep(state) {
  const mood = moodOf(state);
  if (mood === 'rolling') return { action: 'den-half', ms: FIRST_MS };
  if (mood === 'choose') return null; // 選ぶまで待つ
  if (mood === 'half' || mood === 'folding') return { action: 'den-open', ms: ROLL_MS - FIRST_MS };
  return isBusy(state) ? { action: 'den-done', ms: showMs(state.den.game) } : null;
}

// 演出に合わせる音の名前（js/dice_data.js）
function soundOf({ mended, abilityId, isCalling, isSpilled, isSnacking, isLost, stake }) {
  if (isSnacking || isLost) return 'snack';
  if (isCalling) return isSpilled ? 'spill' : 'pair';
  if ((stake && abilityId) || mended) return 'grand';
  if (!abilityId) return 'seize';
  if (isRed(abilityId)) return 'weak';
  return ['kou', 'unique'].includes(ABILITY_DEFS[abilityId].rank) ? 'grand' : 'hit';
}

const CHOICES = ['den-stay', 'den-fold', 'den-switch'];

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
    if (isPeek && wasBusy && !isChoosing(state)) return; // 動いている間に描き直すと、動きが頭に戻ってしまう
    clearTimeout(timer);
    run(state, target?.dataset ?? {});
    commit({ keepsCursor: isPeek });
    if (action === 'den-enter') sound.prepareDice();
    if (wasBusy && target && !isPeek) sound.stopDice(); // 途中で押したら、鳴っている音も止める
    if (action === 'den-next' && moodOf(state) === 'dare') sound.playDice('seize');
    if (action === 'den-bet' && isBusy(state)) sound.playDice('roll');
    if (CHOICES.includes(action) && ['half', 'folding'].includes(moodOf(state))) sound.playDice('settle');
    if (['den-open', 'den-done', 'den-yield'].includes(action) && isBusy(state)) sound.playDice(soundOf(state.den.game));
    const next = isPeek ? null : nextStep(state);
    if (next) timer = setTimeout(() => handleDen(next.action), next.ms);
  };
}
