// 得点ボードの画面。指示のない打席を、球場の大きな得点板で1打席ずつ見せる。試合の計算には影響しない
import { drawCrowd } from './crowd.js';
import { sidesOf } from './innings.js';
import { cellOf, recordPlay, turnTitle, visibleInnings } from './scoreboard.js';
import { renderTeamBadge, shortTeamName } from './team_badge.js';
import { ownTeamName } from './team_colors.js';

const STEP_MS = { play: 500, run: 1200, turn: 600, start: 500 };
const LONGEST_MS = 8000; // 打席が多いときは、全体がこの長さに収まるように速める
const END_MS = { normal: 1100, done: 2600 };
const LOG_LINES = 5;

const winnerOf = ({ team, enemy }) => (team === enemy ? null : team > enemy ? 'team' : 'enemy');

// 得点板を1回進めるごとの、場面の一覧
export function boardScenes(m) {
  const { view, plays } = m.recap;
  const now = { ...structuredClone(view), enemyTeam: m.enemyTeam, isGuest: Boolean(m.isGuest), isHome: Boolean(m.isHome), done: false, bases: [false, false, false], log: [] };
  const scenes = [];
  const push = (kind, change = {}) => scenes.push({ ...structuredClone(now), kind, ...change });

  plays.forEach((play, i) => {
    const isTurn = play.half !== now.half || play.inningNum !== now.inningNum;
    if (i === 0 || isTurn) {
      Object.assign(now, { half: play.half, inningNum: play.inningNum, log: [] });
      if (isTurn) Object.assign(now, { outs: 0, bases: [false, false, false] });
      push(i === 0 ? 'start' : 'turn');
    }
    const side = play.half === 'top' ? 'team' : 'enemy';
    recordPlay(now, play.runs, play.kind);
    now.score[side] += play.runs;
    Object.assign(now, { outs: play.outs, bases: play.bases, log: [...now.log, play].slice(-LOG_LINES) });
    push(play.runs > 0 ? 'run' : 'play', { scoredSide: play.runs > 0 ? side : null });
  });
  // 最後の打席でその回が終わったら、次の回の札まで進める
  // 敵の重盗でサヨナラになると、その1点は打席の記録に残らない。終わりの札は、試合の本当の点数に合わせる
  if (m.done) Object.assign(now, structuredClone({ score: m.score, line: m.line ?? now.line }));
  if (m.done) push('end', { done: true, resultText: m.resultText, scoredSide: winnerOf(m.score) });
  else if (m.half !== now.half || m.inningNum !== now.inningNum) {
    Object.assign(now, { half: m.half, inningNum: m.inningNum, outs: 0, bases: [false, false, false], log: [] });
    push('turn');
  }
  return scenes;
}

// 場面ごとに見せる時間
export function sceneTimes(scenes) {
  const times = scenes.map(({ kind }) => STEP_MS[kind] ?? 0);
  const total = times.reduce((sum, ms) => sum + ms, 0);
  return times.map((ms) => Math.round(ms * Math.min(1, LONGEST_MS / total)));
}

const plate = (text, className = '', isFlipped = false) => `<td class="${className}"><b class="${isFlipped ? 'is-turned' : ''}">${text}</b></td>`;

export function renderBoardFace(scene, before = null) {
  const innings = visibleInnings(scene);
  const isAttack = scene.half === 'top';
  const row = (side, name, isGuest = false) => {
    const isBatting = !scene.done && (side === 'team') === isAttack;
    const cell = (inning) => {
      const text = cellOf(scene, side, inning);
      return plate(text, isBatting && inning === scene.inningNum ? 'is-now' : '', Boolean(before) && text !== cellOf(before, side, inning));
    };
    return `
      <tr class="${isBatting ? 'is-batting' : ''}">
        <th scope="row">${renderTeamBadge(name, { isGuest, isLarge: true })}${shortTeamName(name, isGuest)}</th>
        ${innings.map(cell).join('')}
        ${plate(scene.score[side], 'bd-total', Boolean(before) && scene.score[side] !== before.score[side])}
        ${plate(scene.line[side].hits, 'bd-hits', Boolean(before) && scene.line[side].hits !== before.line[side].hits)}
      </tr>
    `;
  };
  const lamps = [1, 2].map((n) => `<i class="${scene.outs >= n ? 'is-on' : ''}"></i>`).join('');
  const bases = scene.bases.map((isOn, i) => `<i class="bd-base${i + 1} ${isOn ? 'is-on' : ''}"></i>`).join('');
  const log = scene.log.map((play, i) => {
    const isHit = !['out', 'strikeout'].includes(play.kind);
    const tone = play.runs > 0 ? (isAttack ? 'is-good' : 'is-bad') : isHit ? 'is-hit' : '';
    return `<li class="${tone} ${i === scene.log.length - 1 ? 'is-new' : ''}"><span>${play.name}</span><b>${play.label}</b><em>${play.runs > 0 ? `${play.runs}点` : ''}</em></li>`;
  }).join('');
  return `
    <table>
      <tr><th></th>${innings.map((inning) => `<th scope="col">${inning}</th>`).join('')}<th scope="col">計</th><th scope="col">安</th></tr>
      ${sidesOf(scene).map((side) => (side === 'team' ? row('team', ownTeamName()) : row('enemy', scene.enemyTeam ?? '相手', scene.isGuest))).join('')}
    </table>
    <div class="bd-status">
      <strong>${scene.done ? '試合終了' : turnTitle(scene)}</strong>
      ${scene.done ? '' : `<span class="bd-side ${isAttack ? 'is-atk' : 'is-def'}">${isAttack ? '攻撃' : '守備'}</span><span class="bd-bases">${bases}</span><span class="bd-outs">死${lamps}</span>`}
    </div>
    ${scene.done ? `<p class="bd-result">${scene.resultText ?? ''}</p>` : `<ol class="bd-log">${log}</ol>`}
  `;
}

// 試合画面の上に得点ボードを重ねて、最後まで進める。押すと最後の場面へ飛び、もう1度押すと閉じる。onScene は場面が変わるたびに呼ぶ。
// 試合が終わったときは、次の差し込み（finish.js）の奥に見せるため、閉じても得点ボードを片づけない（画面を描き直すと消える）
export function startBoard({ screen, match, onDone, onScene = () => {}, timer = globalThis }) {
  const scenes = boardScenes(match);
  const times = sceneTimes(scenes);
  const doc = screen.ownerDocument;
  const layer = doc.createElement('div');
  layer.className = 'bd-screen';
  layer.dataset.action = 'board-tap';
  layer.innerHTML = '<div class="bd-frame"></div><div class="bd-stand"><canvas data-side="team"></canvas><canvas data-side="enemy"></canvas></div><p class="bd-hint">画面を押すと先へ進む</p>';
  screen.append(layer);
  // 下へずらした画面では得点板が隠れるので、上へ戻す。閉じたら、元の位置に戻す
  const page = doc.defaultView;
  const scrolledTo = page?.scrollY ?? 0;
  const isHidden = Boolean(page) && layer.getBoundingClientRect().top < 0;
  if (isHidden) layer.scrollIntoView({ block: 'start' });
  const face = layer.querySelector('.bd-frame');
  const crowds = [...layer.querySelectorAll('canvas')];
  crowds.forEach((canvas) => drawCrowd(canvas, canvas.dataset.side === 'team' ? null : match.enemyTeam));

  let index = -1;
  let timerId = null;
  const isLast = () => index >= scenes.length - 1;
  const close = () => {
    timer.clearTimeout(timerId);
    if (!match.done) layer.remove();
    onDone();
    if (isHidden) page.scrollTo(0, scrolledTo);
  };
  const show = (next) => {
    timer.clearTimeout(timerId);
    const before = scenes[index] ?? null;
    index = next;
    const scene = scenes[index];
    face.innerHTML = renderBoardFace(scene, before);
    onScene(scene);
    crowds.forEach((canvas) => canvas.classList.toggle('is-cheering', canvas.dataset.side === scene.scoredSide));
    if (isLast()) timerId = timer.setTimeout(close, times[index] + (scene.done ? END_MS.done : END_MS.normal));
    else timerId = timer.setTimeout(() => show(index + 1), times[index]);
  };
  show(0);
  return { tap: () => (isLast() ? close() : show(scenes.length - 1)) };
}
