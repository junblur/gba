// 鬼哭島の賭場。ツキの星を賭けてサイコロを2つ振り、合計が「以下（2〜6）」か「以上（8〜12）」かを当てると、出た目の能力が雑嚢に入る
// 雑嚢の中身は、引き揚げるときに主人公が覚える。7が出たら、全部没収される
// いまの様子は state.den に残す。{ played: 遊んだ回数, board: { 合計: 能力の id }, bag: 雑嚢の能力の id, game: 勝負の結果か null,
//   hasSwitched: 張り替えたか（1回の派遣で1度だけ）, hasSpilled: サイコロがこぼれたか（同じく1度だけ）, isOffering: 入口で、油揚げを供えるか選んでいるか, isFree: 供えて、最初の1勝負が無料か, hasSniffed: 靴下で振り直したか, hasSnacked: 狐がつまみ食いしたか（1度だけ）,
//   big: 5番目の「狐の大勝負」の様子（den_big.js）, peek: 説明を見ている目（雑嚢の中なら能力の id）, taken: 持ち帰った能力の id, isClosed: もう入れないか }
import { ABILITY_DEFS, addAbility } from './abilities.js';
import { FULL_LUCK } from './config.js';
import { isBigWaiting, pickRaise, stakesOf } from './den_big.js';
import { countMiss, isPicking, isSure, mend } from './den_cleanse.js';
import { canLearn, dealBoard, heroOf } from './den_board.js';
import { isEaten, pickSnack } from './den_snack.js';
import { WELL } from './events.js';
import { hasItem } from './items.js';
import { heroWarEffect } from './war_abilities.js';

export const ENTRY_LUCK = 2; // 入るのに要るツキの星。入るだけでは減らない
export const BET_LUCK = 1; // 1勝負で賭ける星。当たっても戻らない
export const SWITCH_LUCK = 1; // 1つ目を見てから、以下と以上を張り替えるのに要る星
export const MAX_GAMES = 5; // 1回の派遣で遊べる回数。雑嚢の枠の数も同じ
const HUNCH_RIGHT = 0.75; // 平田の勘が当たる割合
export const PAIR_GIFTS = { pin: 2, pair: 1 }; // ゾロ目で当てたときに増える星。pin はピンゾロ（1と1）
const SPILL_CHANCE = 0.05; // サイコロが丼からこぼれる（ションベン）割合
export const SPILL_MORALE = -2; // こぼしたときの士気。勝負はやり直しで、星も1番分も戻る
export const HOUSE_TOTAL = 7; // 親の総取りになる合計
export const SIDES = { low: [2, 3, 4, 5, 6], high: [8, 9, 10, 11, 12] };
export const TOFU = 'fried_tofu'; // 供えると、入場と最初の1勝負が無料になる
export const SOCK = 'smelly_sock'; // 7が出たとき、1回だけ振り直す
const DICE_FACES = 6;

// 井戸の話を見たあと、鬼哭島にいる間だけ行ける
export const isDenKnown = ({ front, eventCounts }) => front === 'curse' && (eventCounts?.[WELL] ?? 0) > 0;
export const bagOf = ({ den }) => den?.bag ?? [];
export const gamesLeft = ({ den }) => (den?.isClosed ? 0 : MAX_GAMES - (den?.played ?? 0));
export const entryLuck = (state) => ENTRY_LUCK + heroWarEffect(state).denEntryAdd; // 「木戸御免」の主人公は、少なくてよい
const hasEntryLuck = (state) => Boolean(state.den?.isFree) || (state.luck ?? 0) >= entryLuck(state);
export const canEnterDen = (state) => isDenKnown(state) && gamesLeft(state) > 0 && (hasEntryLuck(state) || hasItem(state, TOFU));
export const betCost = ({ den }) => (den?.isFree && (den.played ?? 0) === 0 ? 0 : BET_LUCK);
export const canBet = (state) => gamesLeft(state) > 0 && (state.luck ?? 0) >= betCost(state);

// 道具袋から1つ使う
const spend = (state, itemId) => state.items.map((item) => (item.id === itemId ? { ...item, qty: item.qty - 1 } : item)).filter(({ qty }) => qty > 0);

const isFresh = (hero, board) => Boolean(board) && Object.values(board).every((id) => !id || canLearn(hero, id));

// 出入りしても、勝負するまでは同じ盤のままにする
export function openDen(state, random = Math.random) {
  if (!canEnterDen(state)) return state;
  const hero = heroOf(state);
  const { played = 0, board, isFree = false, hasSpilled = false } = state.den ?? {};
  state.den = { played, board: isFresh(hero, board) ? board : dealBoard(hero, random), bag: [], game: null, peek: null, isFree, hasSpilled, isOffering: !isFree && hasItem(state, TOFU) };
  state.screen = 'den';
  return state;
}

// 油揚げを供えるか選ぶ。供えずに入るには、ツキの星が要る。足りなければ、井戸を出る
export function offerTofu(state, isGiven) {
  if (!state.den?.isOffering) return state;
  if (!isGiven && !hasEntryLuck(state)) return leaveDen(state);
  if (isGiven) state.items = spend(state, TOFU);
  state.den = { ...state.den, isOffering: false, isFree: isGiven };
  return state;
}

const rollDice = (random) => [random(), random()].map((roll) => 1 + Math.floor(roll * DICE_FACES));
const totalOf = ([first, second]) => first + second;

// 平田の勘。2つの合計が7になりそうなら true。たまに外れる
const smellsHouse = (total, random) => (random() < HUNCH_RIGHT) === (total === HOUSE_TOTAL);

// raised は、大勝負で当たったときに変わる能力。盤の能力の代わりにもらう
function outcomeOf(board, side, total, raised) {
  const isHit = SIDES[side].includes(total);
  return { side, isHit, abilityId: isHit ? raised ?? board[total] ?? null : null };
}

// 道具を賭けた番は、盤の能力はもらえない
const boardFor = ({ board }, kind) => (kind ? {} : board);

// 結果は振る前に決めて残し、開き直しても変わらないようにする。side は low か high
export function placeBet(state, side, random = Math.random) {
  const { den } = state;
  if (!Object.hasOwn(SIDES, side) || !den?.board || den.game || den.isOffering || isBigWaiting(state) || isPicking(state) || !canBet(state)) return state;
  const cleanse = den.cleanse?.kind ?? null;
  const cost = betCost(state);
  const first = rollDice(random);
  const isSniffed = totalOf(first) === HOUSE_TOTAL && !den.hasSniffed && hasItem(state, SOCK); // 靴下で、7を1回だけ振り直す
  if (isSniffed) state.items = spend(state, SOCK);
  const dice = isSniffed ? rollDice(random) : first;
  const total = totalOf(dice);
  const isSmelly = smellsHouse(total, random);
  const isSpilled = random() >= 1 - SPILL_CHANCE && !den.hasSpilled && !isSniffed;
  const raised = pickRaise(state, random);
  const game = { ...outcomeOf(boardFor(den, cleanse), side, total, raised), cleanse, mended: null, stake: den.big?.stake ?? null, raised, isSniffed, dice, total, isSmelly, isSpilled, cost, seized: [], isHalf: false, isChosen: false, isFolded: false, isOpen: false, isShowing: false };
  state.luck -= cost;
  state.den = { ...den, played: den.played + 1, hasSniffed: Boolean(den.hasSniffed) || isSniffed, cleanseTries: (den.cleanseTries ?? 0) + (cleanse ? 1 : 0), game, peek: null };
  return state;
}

// 1つ目のサイコロが止まった。ここで、そのまま・降りる・張り替えるのどれかを選ぶまで待つ
export function stopFirst(state) {
  const game = state.den?.game;
  if (game && !game.isOpen) state.den = { ...state.den, game: { ...game, isHalf: true } };
  return state;
}

export const isChoosing = ({ den }) => Boolean(den?.game?.isHalf) && !den.game.isChosen && !den.game.isOpen;
export const canSwitch = (state) => isChoosing(state) && !state.den.hasSwitched && (state.luck ?? 0) >= SWITCH_LUCK;
export const otherSide = (side) => (side === 'low' ? 'high' : 'low');

const choose = (state, change = {}) => {
  state.den = { ...state.den, game: { ...state.den.game, ...change, isChosen: true }, peek: null };
  return state;
};

export const stayBet = (state) => (isChoosing(state) ? choose(state) : state);

// 降りる。賭けた星は戻らず、1番分も使うが、7でも没収されない
export const foldBet = (state) => (isChoosing(state) ? choose(state, { isFolded: true, isHit: false, abilityId: null }) : state);

// 星を払って、以下と以上を入れ替える
export function switchBet(state) {
  if (!canSwitch(state)) return state;
  const { board, game } = state.den;
  state.luck -= SWITCH_LUCK;
  choose(state, { ...outcomeOf(boardFor(state.den, game.cleanse), otherSide(game.side), game.total, game.raised), isSwitched: true });
  state.den = { ...state.den, hasSwitched: true };
  return state;
}

// 当たったゾロ目。pin・pair か、ちがえば null
export const pairOf = ({ dice: [first, second], isHit }) => (isHit && first === second ? (first === 1 ? 'pin' : 'pair') : null);

// こぼれたら、なかったことにする。賭けた星・張り替え・1番分を戻し、士気だけ下がる
function spillBowl(state) {
  const { den } = state;
  const { cost = 0, isSwitched } = den.game;
  state.luck += cost + (isSwitched ? SWITCH_LUCK : 0);
  state.morale = Math.max(0, (state.morale ?? 0) + SPILL_MORALE);
  state.den = {
    ...den, played: den.played - 1, cleanseTries: (den.cleanseTries ?? 0) - (den.game.cleanse ? 1 : 0), hasSpilled: true, hasSwitched: Boolean(den.hasSwitched) && !isSwitched,
    game: { ...den.game, isHit: false, abilityId: null, isOpen: true, isShowing: true, isCalling: true }, peek: null,
  };
  return state;
}

// 狐が食べた分を、道具袋か食糧から減らす
function feedFox(state, { kind, food }) {
  if (kind === 'food') state.food -= food;
  else state.items = spend(state, kind);
}

// 出目を見る。ゾロ目とこぼれたときは、先に掛け声の演出（isCalling）が入る。選ぶ前には見られない。当たりは雑嚢へ入り、7なら雑嚢の中身を没収される。どちらも、見せる演出が終わるまで isShowing になる
export function openBowl(state) {
  const { den } = state;
  if (!den?.game?.isChosen || den.game.isOpen) return state;
  const { abilityId, total, isFolded, isSpilled, stake, cleanse, isHit } = den.game;
  if (isSpilled && !isFolded) return spillBowl(state);
  const pair = pairOf(den.game);
  if (pair) state.luck = Math.min(FULL_LUCK, state.luck + PAIR_GIFTS[pair]);
  const isHouse = total === HOUSE_TOTAL && !isFolded;
  const bag = bagOf(state);
  const kept = bag.filter((id) => id !== stake); // 大勝負に賭けた能力は、当たれば変わり、外れるか降りると失う
  const isLost = Boolean(stake) && !isHouse && !abilityId;
  const snack = isHouse && bag.length === 0 ? pickSnack(state) : null; // 雑嚢が空の7だけ。没収とは重ねない
  if (isEaten(snack)) feedFox(state, snack);
  if (cleanse && !isHit && !isFolded) countMiss(state, cleanse);
  const mended = cleanse && isHit ? mend(state, cleanse) : null;
  state.den = {
    ...den,
    hasSnacked: Boolean(den.hasSnacked) || isEaten(snack),
    bag: isHouse ? [] : abilityId ? [...kept, abilityId] : kept,
    game: { ...den.game, mended, seized: isHouse ? bag : [], snack, isLost, isOpen: true, isCalling: Boolean(pair), isShowing: isHouse || isLost || Boolean(abilityId || pair || mended) },
    peek: null,
  };
  return state;
}

// 演出を1つ終える。掛け声のあとは当たった能力の演出へ、総取りのあとはつまみ食いの演出（isSnacking）へ続く
export function finishShow(state) {
  const game = state.den?.game;
  if (!game?.isShowing) return state;
  const isSnacking = isEaten(game.snack) && !game.isSnacking;
  state.den = { ...state.den, game: { ...game, isCalling: false, isSnacking, isShowing: isSnacking || Boolean(game.isCalling && (game.abilityId || game.mended)) } };
  return state;
}

// 2回外れた道具は、狐が根負けして、振らずに直す。星と1番分は、いつもどおり使う
export function yieldTool(state) {
  const { den } = state;
  const kind = den?.cleanse?.kind;
  if (!isPicking(state) || !isSure(state, kind) || !canBet(state)) return state;
  state.luck -= betCost(state);
  state.den = { ...den, played: den.played + 1, cleanseTries: (den.cleanseTries ?? 0) + 1, game: { isYield: true, dice: [0, 1], total: 0, side: null, cleanse: kind, mended: mend(state, kind), isHit: true, abilityId: null, seized: [], isHalf: true, isChosen: true, isOpen: true, isShowing: true }, peek: null };
  return state;
}

// サイコロか演出が動いている間か
export const isBusy = ({ den }) => Boolean(den?.game) && (!den.game.isOpen || Boolean(den.game.isShowing));

export function nextGame(state, random = Math.random) {
  if (!state.den?.game?.isOpen || isBusy(state) || !canBet(state)) return state;
  const { board, game } = state.den;
  const isRedo = game.isSpilled && !game.isFolded; // やり直しは、同じ盤で
  state.den = { ...state.den, board: isRedo ? board : dealBoard(heroOf(state), random, bagOf(state)), game: null, big: null, cleanse: isRedo ? state.den.cleanse : null, peek: null };
  if (gamesLeft(state) === 1 && stakesOf(state).length > 0) state.den = { ...state.den, big: { step: 'offer' } };
  return state;
}

// 盤の目か、雑嚢の中の能力の説明を見る。同じものをもう一度押すと閉じる。選ぶのを待っている間も見られる
const canPeek = (state) => !isBusy(state) || isChoosing(state);
const togglePeek = (state, key) => {
  state.den = { ...state.den, peek: state.den.peek === key ? null : key };
};

export function peekCell(state, total) {
  if (canPeek(state) && state.den?.board?.[total]) togglePeek(state, total);
  return state;
}

export function peekBag(state, id) {
  if (canPeek(state) && bagOf(state).includes(id)) togglePeek(state, id);
  return state;
}

// 引き揚げる。雑嚢に中身があれば、まず全部覚えて見せ、もう一度押すと拠点へ戻る
// 1番でも勝負したら、この派遣ではもう入れない（当たるたびに出入りして、没収を避けられないようにする）
export function leaveDen(state) {
  const { den } = state;
  if (isBusy(state)) return state;
  const taken = bagOf(state);
  const played = den?.played ?? 0;
  if (taken.length > 0) {
    taken.forEach((id) => addAbility(heroOf(state), id));
    state.den = { ...den, bag: [], game: null, big: null, peek: null, taken, isClosed: true };
    return state;
  }
  state.den = { played, board: played > 0 ? null : den?.board ?? null, bag: [], game: null, peek: null, isFree: Boolean(den?.isFree) && played === 0, hasSpilled: Boolean(den?.hasSpilled), isClosed: played > 0 };
  state.screen = 'base';
  state.message = '井戸から上がった。竹やぶが、ざわざわ鳴っている。';
  return state;
}

// 勝負の様子。平田の反応と、結果の文を選ぶのに使う
export function moodOf({ den }) {
  if (den?.taken) return 'taken';
  if (den?.isOffering) return 'offer';
  const game = den?.game;
  if (!game && den?.big && den.big.step !== 'set') return den.big.step === 'offer' ? 'dare' : 'pick';
  if (isPicking({ den })) return 'tray';
  if (!game) return 'bet';
  if (isChoosing({ den })) return 'choose';
  if (!game.isOpen) return !game.isHalf ? 'rolling' : game.isFolded ? 'folding' : 'half';
  if (game.isFolded) return game.total === HOUSE_TOTAL ? 'saved' : SIDES[game.side].includes(game.total) ? 'regret' : 'folded';
  if (game.isSpilled) return 'spill';
  if (!game.isHit) return game.total === HOUSE_TOTAL ? 'house' : 'miss';
  if (game.mended) return 'mended';
  if (!game.abilityId) return 'empty';
  const { type, rank } = ABILITY_DEFS[game.abilityId];
  if (type === 'red') return 'red';
  return rank === 'unique' ? 'unique' : 'hit';
}
