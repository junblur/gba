// 鬼哭島の賭場。ツキの星を賭けてサイコロを2つ振り、合計が「以下（2〜6）」か「以上（8〜12）」かを当てると、出た目の能力を主人公が覚える
// いまの様子は state.den に残す。{ played: 遊んだ回数, board: { 合計: 能力の id }, game: 勝負の結果か null, peek: 説明を見ている目 }
import { ABILITY_DEFS, addAbility } from './abilities.js';
import { isLearnable, roleOf } from './ability_awards.js';
import { WELL } from './events.js';
import { isTwoWay } from './lineup.js';

export const ENTRY_LUCK = 2; // 入るのに要るツキの星。入るだけでは減らない
export const BET_LUCK = 1; // 1勝負で賭ける星。当たっても戻らない
export const MAX_GAMES = 3; // 1回の派遣で遊べる回数
export const SIDES = { low: [2, 3, 4, 5, 6], high: [8, 9, 10, 11, 12] };
export const DEN_ONLY = ['chouhan', 'itten', 'kitsunebi']; // ここでしか覚えられない能力
export const FOX = 'kitsunetsuki'; // ここでしか付かない弱点
const FOX_CHANCE = 0.25; // 赤い目が「狐憑キ」になる割合
// 決まった出来事で覚える、主人公の固有の能力。生還勲章と、隊員の固有は出さない（作者の指定）
export const HERO_OWN = ['shien', 'imon', 'gunsen', 'karakuri_arm', 'secchu'];

const DICE_FACES = 6;
const DEFS = Object.values(ABILITY_DEFS);
const ranked = (rank) => DEFS.filter((def) => def.rank === rank).map(({ id }) => id);
const [HEI, OTSU, KOU] = ['hei', 'otsu', 'kou'].map(ranked);
const EARNED_WEAK = DEFS.filter(({ isEarned }) => isEarned).map(({ id }) => id);

const heroOf = ({ team = [] }) => team.find(({ id }) => id === 'hero');

// まだ持っていなくて、主人公の役に立つ能力か。二刀流なら、投打のどちらの能力でもよい
function canLearn(hero, id) {
  const roles = isTwoWay(hero) ? ['batter', 'pitcher'] : [roleOf(hero)];
  return roles.some((role) => isLearnable(hero, role)(ABILITY_DEFS[id]));
}

// 盤に能力を並べる。同じ能力は2つ置かない。どの組にも残りがなければ、その目は空（null）にする
export function dealBoard(hero, random = Math.random) {
  const [denEnd, ownEnd] = random() < 0.5 ? [2, 12] : [12, 2]; // 賭場限定と主人公の固有は、左右を勝負ごとに入れ替える
  const weak = () => (random() < FOX_CHANCE ? [[FOX], EARNED_WEAK] : [EARNED_WEAK, [FOX]]);
  const plan = [
    [denEnd, [DEN_ONLY, KOU, OTSU, HEI]], [ownEnd, [HERO_OWN, KOU, OTSU, HEI]],
    [3, [KOU, OTSU, HEI]], [11, [KOU, OTSU, HEI]], [4, [OTSU, KOU, HEI]], [10, [OTSU, KOU, HEI]],
    [5, weak()], [9, weak()], [6, [HEI, OTSU, KOU]], [8, [HEI, OTSU, KOU]],
  ];
  return plan.reduce((board, [total, groups]) => {
    const placed = Object.values(board);
    const pool = groups.map((ids) => ids.filter((id) => !placed.includes(id) && canLearn(hero, id))).find(({ length }) => length > 0);
    return { ...board, [total]: pool ? pool[Math.floor(random() * pool.length)] : null };
  }, {});
}

// 井戸の話を見たあと、鬼哭島にいる間だけ行ける
export const isDenKnown = ({ front, eventCounts }) => front === 'curse' && (eventCounts?.[WELL] ?? 0) > 0;
export const gamesLeft = ({ den }) => MAX_GAMES - (den?.played ?? 0);
export const canEnterDen = (state) => isDenKnown(state) && gamesLeft(state) > 0 && (state.luck ?? 0) >= ENTRY_LUCK;
export const canBet = (state) => gamesLeft(state) > 0 && (state.luck ?? 0) >= BET_LUCK;

const isFresh = (hero, board) => Boolean(board) && Object.values(board).every((id) => !id || canLearn(hero, id));

// 出入りしても、勝負するまでは同じ盤のままにする
export function openDen(state, random = Math.random) {
  if (!canEnterDen(state)) return state;
  const hero = heroOf(state);
  const { played = 0, board } = state.den ?? {};
  state.den = { played, board: isFresh(hero, board) ? board : dealBoard(hero, random), game: null, peek: null };
  state.screen = 'den';
  return state;
}

// 結果は振る前に決めて残し、開き直しても変わらないようにする。side は low か high
export function placeBet(state, side, random = Math.random) {
  const { den } = state;
  if (!Object.hasOwn(SIDES, side) || !den?.board || den.game || !canBet(state)) return state;
  const dice = [random(), random()].map((roll) => 1 + Math.floor(roll * DICE_FACES));
  const total = dice[0] + dice[1];
  const isHit = SIDES[side].includes(total);
  const abilityId = isHit ? den.board[total] : null;
  state.luck -= BET_LUCK;
  if (abilityId) addAbility(heroOf(state), abilityId);
  state.den = { ...den, played: den.played + 1, game: { side, dice, total, isHit, abilityId, isOpen: false }, peek: null };
  return state;
}

export function openBowl(state) {
  if (state.den?.game) state.den = { ...state.den, game: { ...state.den.game, isOpen: true } };
  return state;
}

export function nextGame(state, random = Math.random) {
  if (!state.den?.game?.isOpen || !canBet(state)) return state;
  state.den = { ...state.den, board: dealBoard(heroOf(state), random), game: null, peek: null };
  return state;
}

export function peekCell(state, total) {
  if (state.den?.board?.[total]) state.den = { ...state.den, peek: total };
  return state;
}

export function leaveDen(state) {
  const { den } = state;
  if (den?.game && !den.game.isOpen) return state; // 振っている間は出られない
  state.den = { played: den?.played ?? 0, board: den?.game ? null : den?.board ?? null, game: null, peek: null };
  state.screen = 'base';
  state.message = '井戸から上がった。竹やぶが、ざわざわ鳴っている。';
  return state;
}

// 勝負の様子。平田の反応と、結果の文を選ぶのに使う
export function moodOf({ den }) {
  const game = den?.game;
  if (!game) return 'bet';
  if (!game.isOpen) return 'rolling';
  if (!game.isHit) return SIDES.low.includes(game.total) || SIDES.high.includes(game.total) ? 'miss' : 'house';
  if (!game.abilityId) return 'empty';
  const { type, rank } = ABILITY_DEFS[game.abilityId];
  if (type === 'red') return 'red';
  return rank === 'unique' ? 'unique' : 'hit';
}
