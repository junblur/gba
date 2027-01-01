// 作戦を選んでから、打席を進めるまで。2塁の走者を本塁へ走らせるかを自分で決める場面では、先に結果をのぞいて、きく
import { isAskedHome } from './home_rules.js';
import { isAskedThrow } from './third_runner.js';
import { getRunnerList } from './runners.js';
import { applyMatchTactic, getMatchTeam, getOwnMemberOnField, getRunnerNames, previewPlay } from './royal_match.js';

const keep = (play) => play;

function playOrder(state, { tacticId, side = null, skill = null, dress = keep }) {
  applyMatchTactic(state, state.royalMatch, tacticId, side, skill);
  return dress(state.royalMatch.instructedPlay);
}

// 打席を先にのぞく。同じ打席をもう一度進めるための種を付けて返す。のぞくまでもなければ null。preview があれば、きく場面
function orderToAsk(state, order) {
  const { tacticId, side = null, skill = null, dress = keep } = order;
  const m = state.royalMatch;
  const [first, second, third] = getRunnerList(m.runners);
  const canExtra = m.half === 'top' && !first; // 欲張リ走塁（extra_base.js）。先の塁が空いていれば、いつでもありうる
  const canThrow = m.half === 'bottom' && Boolean(second); // 返球ノ選択（throw_choice.js）
  const canAlways = canExtra || canThrow;
  if (!canAlways && !(second && m.half === 'top') && !(third && m.outs < 2)) return null;
  const member = getOwnMemberOnField(state, m)?.id; // 攻撃なら打者、守備なら投手
  const runners = getRunnerNames(m).slice(1).filter(Boolean).map((name) => getMatchTeam(state, m).find((one) => one.name === name)?.id);
  if (!canAlways && !isAskedHome(m, [member, ...runners]) && !isAskedThrow(m, member)) return null;
  const seeded = { ...skill, seed: skill?.seed ?? Math.floor(Math.random() * 2 ** 31) };
  const play = previewPlay(state, m, tacticId, seeded, side);
  return { ...order, skill: seeded, preview: play?.home?.isAsked ? dress(play) : null };
}

// ask は、映像を途中まで見せてきく（match_stage.js の askRunner）。答えると、onAnswer を呼ぶ
export function createTacticPlay({ getState, ask, onAnswer }) {
  let asking = null;
  return {
    isAsking: () => asking !== null,
    // order は { tacticId, side, skill, dress（映像に足す飾り） }。見せる映像を返す。きくあいだは null
    start(order) {
      const seen = orderToAsk(getState(), order);
      if (!seen?.preview) return playOrder(getState(), seen ?? order);
      asking = seen;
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
