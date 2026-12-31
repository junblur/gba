// お助け犬「タイチョー」の決まり。起きる週・確率と、くわえてくる物・ピョーの額・覚える能力の選び方。会話は taicho_scenes.js、つなぎは events.js
// 隊員（state.team）ではないので、名簿・打順・試合には出ない
import { ABILITY_DEFS } from './abilities.js';
import { rollGood, roleOf } from './ability_awards.js';

export const TAICHO_MEET = 'taicho_meet'; // 名付け親。1回だけ。これを見るまで、ほかの話は起きない
export const TAICHO = 'taicho'; // ランダムの話。何度でも起き、中身が毎回変わる
export const TAICHO_HOME = 'taicho_home'; // 終わったら、うちに。堰口が引き取ると決める。1回だけ
export const MEET_FROM_WEEK = 9; // 堰口との初対面（6週の一服）のあと
export const TAICHO_WEEKS = { from: MEET_FROM_WEEK, to: 195 }; // ランダムの話は、最後の命令（196週）の前まで
export const HOME_WEEKS = { from: 197, to: 199 }; // 最後の命令で、帰れるとわかったあと
export const TAICHO_CHANCE = 0.1; // 任務や休養が1回終わるごとの確率
export const LEARN_CHANCE = 0.1; // 犬の話が起きたとき、能力を覚える話になる割合（作者の指定で、低くする）

export const PYO_GUIDE_ID = 'pyo_guide'; // ピョーを教わったあとだけ、ピョーを拾ってくる（events.js の PYO_GUIDE）

const FRIENDS = ['hirata', 'unique_shortstop'];
const LEARNERS = { hero: '{hero}', hirata: '平田', unique_shortstop: '堰口' }; // 覚えるかもしれない人と、文に出す名前
const ONLY_HEI = { hei: 1 }; // 丙だけ
const PYO_FINDS = [{ share: 0.2, pyo: 1 }, { share: 0.2, pyo: 2 }, { share: 0.2, pyo: 3 }, { share: 0.3, pyo: 5 }, { share: 0.1, pyo: 10 }];

const countOf = ({ eventCounts }, id) => eventCounts?.[id] ?? 0;
const areFriendsHere = ({ team = [] }) => FRIENDS.every((id) => team.some((member) => member.id === id));

// 1回だけの話で、いま起きるもの。なければ null
export function dueTaicho(state) {
  const { week, front } = state;
  if (!areFriendsHere(state)) return null;
  if (countOf(state, TAICHO_MEET) === 0) {
    const isTime = week >= TAICHO_WEEKS.from && week <= TAICHO_WEEKS.to;
    return isTime && front !== 'curse' && countOf(state, 'smoke') > 0 ? TAICHO_MEET : null;
  }
  const isGoingHome = week >= HOME_WEEKS.from && week <= HOME_WEEKS.to && countOf(state, 'release') > 0;
  return isGoingHome && countOf(state, TAICHO_HOME) === 0 ? TAICHO_HOME : null;
}

export function rollPyo(rng = Math.random) {
  let rest = rng();
  return (PYO_FINDS.find(({ share }) => (rest -= share) < 0) ?? PYO_FINDS.at(-1)).pyo;
}

const canLearn = (member) => rollGood(member, roleOf(member), ONLY_HEI, () => 0) !== null;
const learnersIn = ({ team = [] }) => team.filter((member) => Object.hasOwn(LEARNERS, member.id) && canLearn(member));
export const hasLearner = (state) => learnersIn(state).length > 0;

// 能力を覚える人と、その能力 { id, ability }。まだ持っていない丙の能力から選ぶ
export function rollLearner(state, rng = Math.random) {
  const learners = learnersIn(state);
  const member = learners[Math.floor(rng() * learners.length)];
  return { id: member.id, ability: rollGood(member, roleOf(member), ONLY_HEI, rng).id };
}

// 始めに決めた額や、覚える人を、もらえるものに入れる
export const withPyo = (reward, pyo) => ({ ...reward, pyo, text: reward.text.replace('{pyo}', pyo) });
export const withLearner = (reward, { id, ability }) => ({
  ...reward,
  grows: { id, ability },
  text: reward.text.replace('{learner}', LEARNERS[id]).replace('{ability}', ABILITY_DEFS[ability].name),
});
