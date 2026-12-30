// 狐の大勝負。5番目だけ、雑嚢の能力を1つ賭けて、当たれば1段上の能力に変わる。外れるか降りると、賭けた能力だけ失う
// 様子は state.den.big に残す。{ step: 'offer'（受けるか選ぶ）・'pick'（賭ける能力を選ぶ）・'set'（賭けた）, stake: 賭けた能力の id }。勝負の流れは den.js
import { ABILITY_DEFS } from './abilities.js';
import { canLearn, DEN_ONLY, heroOf, HERO_OWN, HEI, KOU, OTSU } from './den_board.js';

// 賭けた能力のレア度ごとの、変わる先。固有と弱点は賭けられない
const RAISES = { hei: OTSU, otsu: KOU, kou: [...DEN_ONLY, ...HERO_OWN] };

export const RAISED_TO = { hei: '乙', otsu: '甲', kou: '固有' }; // 画面に出す、変わる先のレア度

const raisesOf = (state, id) => (RAISES[ABILITY_DEFS[id].rank] ?? []).filter((next) => !state.den.bag.includes(next) && canLearn(heroOf(state), next));

// 賭けられる能力
export const stakesOf = (state) => (state.den?.bag ?? []).filter((id) => raisesOf(state, id).length > 0);

// 当たったときに変わる能力を、張るときに決める
export function pickRaise(state, random) {
  const stake = state.den.big?.stake;
  if (!stake) return null;
  const pool = raisesOf(state, stake);
  return pool[Math.floor(random() * pool.length)] ?? null;
}

const isAt = ({ den }, step) => den?.big?.step === step && !den.game;
export const isBigWaiting = (state) => isAt(state, 'offer') || isAt(state, 'pick'); // 決めるまでは、張れない

const change = (state, big) => {
  state.den = { ...state.den, big, peek: null };
  return state;
};

// 受けるか断る。賭ける能力を選ぶ途中でも、やめられる
export function answerBig(state, isTaken) {
  if (isTaken) return isAt(state, 'offer') ? change(state, { step: 'pick' }) : state;
  return isBigWaiting(state) ? change(state, null) : state;
}

export const stakeBig = (state, id) => (isAt(state, 'pick') && stakesOf(state).includes(id) ? change(state, { step: 'set', stake: id }) : state);
