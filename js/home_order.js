// 作戦を選んでから、打席を進めるまで。2塁の走者を本塁へ走らせるかを自分で決める場面では、先に結果をのぞいて、きく
import { isAskedHome } from './home_rules.js';
import { getRunnerList } from './runners.js';
import { applyMatchTactic, getMatchTeam, getOwnMemberOnField, getRunnerNames, previewPlay } from './royal_match.js';

const keep = (play) => play;

function playOrder(state, { tacticId, side = null, skill = null, dress = keep }) {
  applyMatchTactic(state, state.royalMatch, tacticId, side, skill);
  return dress(state.royalMatch.instructedPlay);
}

// きく場面なら、同じ打席をもう一度進めるための種を付けて返す。きかなくてよければ null
function orderToAsk(state, order) {
  const { tacticId, side = null, skill = null, dress = keep } = order;
  const m = state.royalMatch;
  if (m.half !== 'top' || !getRunnerList(m.runners)[1]) return null;
  const runnerId = getMatchTeam(state, m).find(({ name }) => name === getRunnerNames(m)[1])?.id;
  if (!isAskedHome(m, [getOwnMemberOnField(state, m)?.id, runnerId])) return null;
  const seeded = { ...skill, seed: skill?.seed ?? Math.floor(Math.random() * 2 ** 31) };
  const play = previewPlay(state, m, tacticId, seeded, side);
  return play?.home?.isAsked ? { ...order, skill: seeded, preview: dress(play) } : null;
}

// ask は、映像を途中まで見せてきく（match_stage.js の askRunner）。答えると、onAnswer を呼ぶ
export function createTacticPlay({ getState, ask, onAnswer }) {
  let asking = null;
  return {
    isAsking: () => asking !== null,
    // order は { tacticId, side, skill, dress（映像に足す飾り） }。見せる映像を返す。きくあいだは null
    start(order) {
      asking = orderToAsk(getState(), order);
      if (!asking) return playOrder(getState(), order);
      ask(asking.preview, onAnswer);
      return null;
    },
    answer(isGoing) {
      const play = playOrder(getState(), { ...asking, skill: { ...asking.skill, homeChoice: isGoing } });
      asking = null;
      return play && { ...play, isHomeChosen: true };
    },
  };
}
