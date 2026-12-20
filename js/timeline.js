// 試合の再生の時間軸。打席ごとの記録（match.js の log）から、「時刻 → 窓に描く内容」を決める。
// 画面（DOM・canvas）には依存しない。描くのは pixels.js の composePlay、時計で進めるのは replay.js。
//
// 1打席 = ready（構え）→ pitch（投球）→ result（結果）。得点が入った打席のあとは hold（保持）。
// 半回の最後の打席のあとは change（攻守交代）、記録の最後の打席のあとは end（試合終了）。
// 効果音の合図（cues）: 投球の始め、結果の始め（結果の種類別）、得点の保持の始め、攻守交代の始め。
import { REPLAY } from './config.js';
import { resultCue } from './sound.js';

const R = REPLAY;
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

// 窓（240×160）の中のボールの出発点と本塁。投球はマウンドから本塁へ、打球は本塁から飛ぶ。
export const BALL = { from: [120, 90], plate: [120, 146] };
const W = 240, H = 160;

const RESULT_WORD = { K: '三振', BB: '四球', '1B': '単打', '2B': '二塁打', HR: '本塁打', OUT: '凡退' };
// バットを振る結果（四球は振らない）
const SWINGS = new Set(['K', 'OUT', '1B', '2B', 'HR']);
// 打球の行き先: dx（本塁からの横の距離）、ty（行き着く縦の位置）、arc（山なりの高さ）
const HIT_PATH = {
  OUT: { dx: 34, ty: 118, arc: 6 },
  '1B': { dx: 34, ty: 88, arc: 14 },
  '2B': { dx: 56, ty: 58, arc: 26 },
  HR: { dx: 24, ty: -8, arc: 30 },
};

function runnersText(bases) {
  const n = bases.filter(Boolean).length;
  if (n === 0) return 'ランナーなし';
  if (n === 3) return 'ランナー満塁';
  const names = ['一', '二', '三'].filter((_, i) => bases[i]);
  return `ランナー${names.join('、')}塁`;
}

const headText = (inning, side, outs, bases) =>
  `${inning}回${side === 'away' ? '表' : '裏'} ${outs}アウト ${runnersText(bases)}`;

// 窓の中に入るときだけ、整数の座標のボールを返す
function ballAt(x, y, big) {
  const rx = Math.round(x), ry = Math.round(y);
  if (rx < 0 || rx >= W || ry < 0 || ry >= H) return null;
  return { x: rx, y: ry, big };
}

// 外れる向き（四球の外角）: 打者と反対側
const outsideDir = e => (e.side === 'away' ? 1 : -1);
// 打球が飛ぶ向き: 打席の番号で左右に振り分ける（見た目だけで、結果には関係しない）
const hitDir = e => (e.n % 2 === 0 ? 1 : -1);

function pitchBall(e, p) {
  const x = BALL.from[0] + (e.result === 'BB' ? outsideDir(e) * 14 * p * p : 0);
  const y = BALL.from[1] + (BALL.plate[1] - BALL.from[1]) * p;
  return ballAt(x, y, p >= 0.55);
}

function resultBall(e, q) {
  const [px, py] = BALL.plate;
  if (e.result === 'K') return ballAt(px, py + 14 * q, true);
  if (e.result === 'BB') return ballAt(px + outsideDir(e) * (14 + 6 * q), py + 14 * q, true);
  const h = HIT_PATH[e.result];
  if (!h) return null;
  const x = px + hitDir(e) * h.dx * q;
  const y = py + (h.ty - py) * q - h.arc * 4 * q * (1 - q);
  return ballAt(x, y, q < 0.35);
}

// log: match.js の打席の記録。names: { away: 自軍のチーム名, home: 相手のチーム名 }
// 戻り値: { duration（秒）, frameAt(t), cues }。frameAt の t は秒。範囲外は端に丸める。
// cues: [{ t（秒）, name（sound.js の効果音の名前） }]。時刻順。書き換えできない。
export function buildTimeline(log, names) {
  if (!Array.isArray(log)) throw new Error('打席の記録が配列ではありません');
  const team = {
    away: (names && typeof names.away === 'string' && names.away) || '自軍',
    home: (names && typeof names.home === 'string' && names.home) || '相手',
  };

  // 区間（セグメント）を時刻順に並べる
  const segs = [];
  let total = 0;
  const push = (phase, i, dur) => { segs.push({ start: total, end: total + dur, phase, i }); total += dur; };
  const cues = [];
  const cue = name => { if (name) cues.push(Object.freeze({ t: total, name })); };   // いまの時刻（次の区間の始め）に合図を置く
  log.forEach((e, i) => {
    push('ready', i, R.ready);
    cue('pitch');
    push('pitch', i, R.pitch);
    cue(resultCue(e.result));
    push('result', i, R.result);
    if (e.runs > 0) { cue('score'); push('hold', i, R.holdRun); }
    if (i === log.length - 1) push('end', i, R.tail);
    else if (e.halfEnded) { cue('change'); push('change', i, R.change); }
  });

  const bat = (e, withResult, withRuns) =>
    `${team[e.side]} ${e.order}番 ${e.batter}` +
    (withResult ? ` ― ${RESULT_WORD[e.result]}${withRuns && e.runs > 0 ? ` ${e.runs}点！` : ''}` : '');
  const scoreBefore = e => ({
    own: e.score.away - (e.side === 'away' ? e.runs : 0),
    opp: e.score.home - (e.side === 'home' ? e.runs : 0),
  });

  function build(seg, t) {
    const e = log[seg.i];
    const span = seg.end - seg.start;
    const p = span > 0 ? clamp((t - seg.start) / span, 0, 1) : 1;
    const base = {
      idx: seg.i, phase: seg.phase, batting: e.side,
      batterPose: 'ready', pitcherPose: 'ready', ball: null,
    };
    const hudAfter = { own: e.score.away, opp: e.score.home, outs: e.outsAfter, bases: [...e.basesAfter] };
    switch (seg.phase) {
      case 'ready':
      case 'pitch': {
        const b = scoreBefore(e);
        return {
          ...base,
          pitcherPose: seg.phase === 'pitch' && p >= 0.5 ? 'throw' : 'ready',
          ball: seg.phase === 'pitch' ? pitchBall(e, p) : null,
          hud: { own: b.own, opp: b.opp, outs: e.outsBefore, bases: [...e.basesBefore] },
          caption: { head: headText(e.inning, e.side, e.outsBefore, e.basesBefore), body: bat(e, false) },
        };
      }
      case 'result':
      case 'hold':
        return {
          ...base,
          batterPose: SWINGS.has(e.result) ? 'swing' : 'ready',
          pitcherPose: seg.phase === 'result' && p < 0.5 ? 'throw' : 'ready',
          ball: seg.phase === 'result' ? resultBall(e, p) : null,
          hud: hudAfter,
          caption: { head: headText(e.inning, e.side, e.outsAfter, e.basesAfter), body: bat(e, true, true) },
        };
      case 'change': {
        const next = log[seg.i + 1];
        const side = next ? next.side : (e.side === 'away' ? 'home' : 'away');
        const inning = next ? next.inning : (e.side === 'away' ? e.inning : e.inning + 1);
        return {
          ...base, idx: next ? seg.i + 1 : seg.i, batting: side,
          hud: { own: e.score.away, opp: e.score.home, outs: 0, bases: [false, false, false] },
          caption: { head: headText(inning, side, 0, [false, false, false]), body: '攻守交代' },
        };
      }
      default: // end
        return {
          ...base,
          hud: hudAfter,
          caption: { head: headText(e.inning, e.side, e.outsAfter, e.basesAfter), body: '試合終了' },
        };
    }
  }

  const emptyFrame = () => ({
    idx: 0, phase: 'end', batting: 'away', batterPose: 'ready', pitcherPose: 'ready', ball: null,
    hud: { own: 0, opp: 0, outs: 0, bases: [false, false, false] },
    caption: { head: '', body: '試合終了' },
  });

  function frameAt(t) {
    if (segs.length === 0) return emptyFrame();
    let x = Number.isNaN(t) ? 0 : t;
    x = clamp(x, 0, total);
    if (x >= total) return build(segs[segs.length - 1], total);
    // 開始時刻が x 以下の、最後の区間を二分探索で探す
    let lo = 0, hi = segs.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (segs[mid].start <= x) lo = mid; else hi = mid - 1;
    }
    return build(segs[lo], x);
  }

  return { duration: total, frameAt, cues: Object.freeze(cues) };
}
