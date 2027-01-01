// 挟殺。塁の間に取り残された走者を、守りが追いつめる。1手ごとに、守りは「追う・投げる」、走者は「粘る・切り返す」を選び、相手の気配を読み合う。
// 起きるのは、走る気の走者への牽制（こちらが守り）と、しくじった奪塁（こちらが走者）のとき。数字はすべてここで調整する
import { carryOn, moveRunners } from './pickoff.js';
import { notePlay } from './player_record.js';
import { startRecap } from './recap.js';
import { createRng } from './rng.js';
import { getRunnerList, getRunnerNames } from './runners.js';
import { recordPlay } from './scoreboard.js';

export const RUNDOWN = {
  turns: 2, // この手数を逃げ切れば、元の塁へ戻れる
  // アウトになる割合。[守りの手][走者の手]
  out: { throw: { hold: 0.72, cut: 0.12 }, chase: { hold: 0.18, cut: 0.6 } },
  wild: { throw: { hold: 0.04, cut: 0.16 }, chase: { hold: 0, cut: 0 } }, // 送球が逸れて、走者が次の塁へ進む割合
  press: 0.12, // 1手ごとに、間合いが詰まる
  honest: 0.75, // 見えている気配が、本当の割合
  score: 0.25, // 粘っているあいだに、3塁の走者が本塁を突く割合（2死でないとき）
  steal: 0.4, // しくじった奪塁のうち、挟まれて粘れる割合
  pickOut: 0.5, pickSafe: 0.2, // 走る気の走者への牽制で、刺したはずが・戻られたはずが、挟殺になる割合
};
export const CHOICES = {
  defense: [{ id: 'chase', name: '追う', note: '間合いを詰める' }, { id: 'throw', name: '投げる', note: '塁の味方へ' }],
  offense: [{ id: 'hold', name: '粘る', note: 'そのまま逃げる' }, { id: 'cut', name: '切り返す', note: '急に逆へ' }],
};
const FOE = { defense: ['hold', 'cut'], offense: ['chase', 'throw'] };
export const SIGNS = {
  hold: '走者は、塁へ逃げようとしている', cut: '走者が、腰を落とした！',
  chase: '敵は、球を持って追ってくる！', throw: '敵が、腕を振りかぶった！',
};
const HINTS = { hold: '「投げる」が効きそうだ', cut: '「追う」が効きそうだ', chase: '「粘る」が安全そうだ', throw: '「切り返す」でかわせそうだ' };
// 追う人と、元の塁で待つ人。元の塁（0〜2）ごと
const FIELDERS = [['遊', '一'], ['三', '遊'], ['捕', '三']];

const other = (list, id) => list.find((one) => one !== id);

export function startRundown(m, { from, runner }, random = Math.random) {
  const [chaser, receiver] = FIELDERS[from];
  m.rundown = { from, runner, chaser, receiver, isOwnBatting: m.half === 'top', turn: 0, scored: false, seed: Math.floor(random() * 2 ** 31) };
}

// 奪塁をしくじったとき、まれに挟まれるだけで済む。special は small_ball.js の結果
export function catchRunner(m, special, tacticId, names, random = Math.random) {
  if (tacticId !== 'steal' || !special || special.isGood || m.isRushing || m.isGuest || random() >= RUNDOWN.steal) return special;
  return { ...special, isCaught: true, outs: 0, bases: names, label: '挟まれた！' };
}

// いまの手番の、相手の手と、見えている気配。同じ手番なら、何度見ても変わらない
export function readTurn({ seed, turn, isOwnBatting }) {
  const { next } = createRng(seed + turn * 7919);
  const moves = FOE[isOwnBatting ? 'offense' : 'defense'];
  const move = moves[Math.floor(next() * moves.length)];
  const seen = next() < RUNDOWN.honest ? move : other(moves, move);
  return { move, sign: SIGNS[seen], hint: HINTS[seen], rolls: [next(), next(), next()] };
}

// 1手進める。{ defense, runner（それぞれの手）, result: 'out'・'wild'・'on'（まだ続く）・'back'（元の塁へ戻った）, isScored } を返す
export function playTurn(rundown, choice, { outs = 0, hasThird = false } = {}) {
  const { move, rolls } = readTurn(rundown);
  const [defense, runner] = rundown.isOwnBatting ? [move, choice] : [choice, move];
  const out = RUNDOWN.out[defense][runner] + RUNDOWN.press * rundown.turn;
  const isLast = rundown.turn + 1 >= RUNDOWN.turns;
  const result = rolls[0] < out ? 'out' : rolls[1] < RUNDOWN.wild[defense][runner] ? 'wild' : isLast ? 'back' : 'on';
  const isScored = !rundown.scored && result !== 'out' && result !== 'wild' && hasThird && rundown.from === 0 && outs < 2 && rolls[2] < RUNDOWN.score;
  return { defense, runner, result, isScored };
}

// ゲームの進みを使わずに、最後まで決める（自動で進めるときと、途中で閉じたとき）。手は気配のとおりに選ぶ
export function autoRundown(m) {
  const scene = { outs: m.outs, hasThird: Boolean(getRunnerList(m.runners)[2]) };
  let { rundown } = m;
  for (;;) {
    const { hint } = readTurn(rundown);
    const choice = CHOICES[rundown.isOwnBatting ? 'offense' : 'defense'].find(({ name }) => hint.includes(name)).id;
    const { result, isScored } = playTurn(rundown, choice, scene);
    rundown = { ...rundown, turn: rundown.turn + 1, scored: rundown.scored || isScored };
    if (result !== 'on') return { result, scored: rundown.scored };
  }
}

// 結果を試合に入れる。hands は { redraw（札を引き直す）, advance（次に指示を出す場面まで進める） }
export function finishRundown(m, { result, scored }, hands, pitcherName) {
  const { from, runner, isOwnBatting } = m.rundown;
  m.rundown = null;
  const lines = [];
  let runs = 0;
  if (scored) { // 粘っているあいだに、3塁の走者が返った
    const names = getRunnerNames(m);
    lines.push(`その間に、${names[2] ?? '3塁走者'}が生還！`);
    Object.assign(m, { runners: m.runners === '満塁' ? '1・2塁' : '1塁', runnerNames: [names[0], names[1], null] });
    m.score[isOwnBatting ? 'team' : 'enemy'] += 1;
    recordPlay(m, 1, null);
    runs = 1;
  }
  if (result === 'back') lines.unshift(`${runner}は、粘って${from + 1}塁へ戻った。`);
  else runs += moveRunners(m, from, result);
  if (result === 'out') lines.unshift(isOwnBatting ? `${runner}は、挟まれて刺された。（${m.outs}死）` : `${runner}を挟んで、刺した！（${m.outs}死）`);
  if (result === 'wild') lines.unshift(`送球が逸れた！ ${runner}は次の塁へ！`);
  m.logs.push(`${m.inning}：${lines.join('')}`);
  notePlay(m, { isOwnBatting, keepsBatter: true, outs: Number(result === 'out'), runs, pitcher: pitcherName });
  startRecap(m); // ここまでの点は、もう場面で見せた。前の記録を残すと、得点ボードの数字がずれる
  carryOn(m, hands);
}
