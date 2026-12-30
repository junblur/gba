// 闇競蜥蜴の、入口・賭け・精算・セーブの決まり。計算は lizard_race.js、画面は ui_lizard.js
// state.lizard は { seed: 番組の種, race: 次に走るレース, winners: 一着の名前, bet: 走っている賭け }。戦線を選ぶたびに null に戻る
// 賭けは走る前に引いて保存する。着順は種で決まっているので、途中で閉じると、同じレースを始めから見直す
import { BETS, isHit, LIZARDS, NENS, programOf, runRace } from './lizard_race.js';

export const LIZARD_FRONT = 'south';
export const RACES = 3; // 1回の派遣で走る数
export const MAX_STAKE = 5;
const SEED_RANGE = 2 ** 30;

export const isAtTrack = (state) => state.front === LIZARD_FRONT && (state.tourWeeksLeft ?? 0) > 0;
export const racesLeft = (state) => RACES - (state.lizard?.race ?? 0);
export const maxStake = (state) => Math.min(MAX_STAKE, state.pyo ?? 0);
export const payOf = (odds, stake) => Math.floor(odds * stake);

let lastProgram = null; // 掛け率の計算を、画面を描くたびにくり返さない
export function programFor(state) {
  const { seed } = state.lizard;
  if (lastProgram?.seed !== seed) lastProgram = { seed, program: programOf(seed) };
  return lastProgram.program;
}

// 選びかけのとき（広で1匹だけなど）は null
export function oddsOn({ odds }, type, picks) {
  if (picks.length < BETS[type].picks) return null;
  return type === 'wide' ? odds.wide[picks[0]][picks[1]] : odds[type][picks[0]];
}

export function openMeet(state, random = Math.random) {
  state.lizard ??= { seed: Math.floor(random() * SEED_RANGE), race: 0, winners: [], bet: null };
  return state;
}

const canStart = (state) => Boolean(state.lizard) && !state.lizard.bet && racesLeft(state) > 0;

// 賭けて走らせる。賭けられたら true
export function placeBet(state, { type, picks, stake, nen }) {
  if (!canStart(state) || !Number.isInteger(stake) || stake < 1 || stake > maxStake(state)) return false;
  if (!Object.hasOwn(BETS, type) || !Object.hasOwn(NENS, nen) || picks.length !== BETS[type].picks) return false;
  state.pyo -= stake;
  state.lizard = { ...state.lizard, bet: { type, picks, stake, nen } };
  return true;
}

// 賭けずに見物する
export function watchRace(state) {
  if (!canStart(state)) return false;
  state.lizard = { ...state.lizard, bet: { type: 'win', picks: [], stake: 0, nen: 'none' } };
  return true;
}

export function runOf(state) {
  const { race, bet } = state.lizard;
  return runRace(programFor(state).cards[race], bet.nen, bet.picks);
}

// レースを終え、当たりならピョーを渡す。戻り値は、結果の画面に出す物
export function settleRace(state) {
  const { race, winners, bet } = state.lizard;
  const run = runOf(state);
  const isWatching = bet.picks.length === 0;
  const prize = !isWatching && isHit(bet.type, bet.picks, run.order) ? payOf(oddsOn(run.card, bet.type, bet.picks), bet.stake) : 0;
  state.pyo = (state.pyo ?? 0) + prize;
  state.pyoTotal = (state.pyoTotal ?? 0) + Math.max(0, prize - bet.stake); // 集めた合計には、もうけだけを足す
  state.lizard = { ...state.lizard, race: race + 1, winners: [...winners, LIZARDS[run.card.entrants[run.order[0]]].name], bet: null };
  return { ...bet, run, race, prize, isWatching };
}
