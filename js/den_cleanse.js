// 賭場の浄化。能力の代わりに、悪い道具を1つ賭ける。当たれば良い道具に直り、外れても道具は残る。勝負の流れは den.js
// 様子は state.den.cleanse に残す。{ step: 'pick'（選ぶ）・'set'（賭けた）, kind, isFresh: 盆を開いたばかりか }。挑んだ回数は state.den.cleanseTries、外れた回数は state.toolMisses（派遣をまたいで残る）
import { isBadTool, landTools, mendTool, shelfOf, TOOL_KINDS, toolDef } from './island.js';

export const MAX_TRIES = 2; // 1回の派遣で挑める回数
export const LAST_GAME = 4; // 何番目まで挑めるか。5番目は、狐の大勝負
export const SURE_MISSES = 2; // これだけ外れた道具は、次は振らずに直る

export const badTools = (state) => TOOL_KINDS.filter((kind) => isBadTool(state, kind));
export const missesOf = (state, kind) => state.toolMisses?.[kind] ?? 0;
export const triesLeft = ({ den }) => MAX_TRIES - (den?.cleanseTries ?? 0);
export const canCleanse = (state) => badTools(state).length > 0 && triesLeft(state) > 0 && (state.den?.played ?? 0) < LAST_GAME;
export const isPicking = ({ den }) => den?.cleanse?.step === 'pick' && !den.game;
export const isSure = (state, kind) => missesOf(state, kind) >= SURE_MISSES;

const change = (state, cleanse) => {
  state.den = { ...state.den, cleanse, peek: null };
  return state;
};

export const openTray = (state) => (canCleanse(state) && !state.den.game ? change(state, { step: 'pick', kind: badTools(state)[0], isFresh: true }) : state);
export const pickTool = (state, kind) => (isPicking(state) && isBadTool(state, kind) ? change(state, { step: 'pick', kind }) : state);
// 十字キーの上下で、盆の道具を順に替える
export function turnTool(state, dir) {
  if (!isPicking(state)) return state;
  const kinds = badTools(state);
  const step = dir === 'up' ? kinds.length - 1 : 1;
  return pickTool(state, kinds[(kinds.indexOf(state.den.cleanse.kind) + step) % kinds.length]);
}
export const setTool = (state) => (isPicking(state) && !isSure(state, state.den.cleanse.kind) ? change(state, { step: 'set', kind: state.den.cleanse.kind }) : state);
export const closeTray = (state) => (state.den?.cleanse && !state.den.game ? change(state, null) : state);

export function countMiss(state, kind) {
  state.toolMisses = { ...state.toolMisses, [kind]: missesOf(state, kind) + 1 };
}

// 直して、画面に出す分を返す。棚に次の厄があれば、空いた枠をふさぐ
export function mend(state, kind) {
  const from = toolDef(state, kind).id;
  state.items = mendTool(state.items, kind);
  state.toolMisses = { ...state.toolMisses, [kind]: 0 };
  const before = shelfOf(state).out;
  const note = landTools(state, kind); // 直したばかりの道具は、枠に残す
  const pushed = before.find((other) => !shelfOf(state).out.includes(other));
  return { from, to: toolDef(state, kind).id, note, pushed: pushed ? toolDef(state, pushed).id : null, isLast: badTools(state).length === 0 };
}
