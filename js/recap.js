// 指示のない打席の記録。得点ボードの画面（board_view.js）で、1打席ずつ見せる材料にする
import { createLine } from './scoreboard.js';

const LABELS = { strikeout: '三振', out: '凡退', error: '不覚', walk: '四球', single: '安打', double: '二塁打', triple: '三塁打', homerun: '本塁打' };
// 記録を始めたときの試合の様子。結果の札が出ている間は、先の点数を見せないために使う
const VIEW_KEYS = ['inning', 'inningNum', 'half', 'outs', 'runners', 'runnerNames', 'score', 'line', 'stamina', 'pitchCount', 'batterIndex', 'enemyBatterIndex', 'activePitcherName', 'enemyRelief'];

export function startRecap(m, sinceInning = m.inningNum) {
  m.line ??= createLine();
  const view = Object.fromEntries(VIEW_KEYS.filter((key) => m[key] !== undefined).map((key) => [key, structuredClone(m[key])]));
  m.recap = { sinceInning, view, logCount: m.logs.length, plays: [], isRiseFirst: Boolean(m.riseScene) }; // 指示した打席で投手が立ち上がった（ash_rise.js）なら、その場面が先
}

export function addRecap(m, play, bases) {
  if (!play || !m.recap) return;
  const isHalfOver = (play.isOwnBatting ? 'top' : 'bottom') !== m.half;
  m.recap.plays.push({
    inningNum: play.inningNum,
    half: play.isOwnBatting ? 'top' : 'bottom',
    name: play.batterName,
    kind: play.kind,
    label: (play.error ? null : play.label) ?? LABELS[play.kind], // 失策は、短い1語にまとめる,
    runs: play.runs,
    outs: isHalfOver ? 3 : m.outs,
    bases: isHalfOver ? [false, false, false] : bases,
  });
}

// 得点ボードを出すのは、間の打席で点が入ったとき、間に回が進んだとき。試合が終わったときは、必ず出す
export function hasBoard(m) {
  if (!m?.recap) return false; // 前のセーブ
  const { plays, sinceInning } = m.recap;
  return m.done || (plays.length > 0 && (m.inningNum !== sinceInning || plays.some(({ runs }) => runs > 0)));
}

// 記録を始めたときの様子に戻した試合。画面に出すだけで、試合は変えない
export function beforeRecap(m) {
  return { ...m, ...m.recap.view, logs: m.logs.slice(0, m.recap.logCount).filter((log) => !log.startsWith('試合終了')), done: false, needsIntervention: false, tactics: [] };
}
