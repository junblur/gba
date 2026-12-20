// 時間割の「効果音の合図」（timeline.js の cues）と、再生が合図を出す動き（replay.js の onCue）の試験。
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTimeline } from '../js/timeline.js';
import { createReplay } from '../js/replay.js';
import { REPLAY } from '../js/config.js';
import { SE_NAMES, resultCue } from '../js/sound.js';
import { createGame, stepPlateAppearance } from '../js/match.js';
import { createRng } from '../js/rng.js';
import { createOwnTeam, createOpponentTeam } from '../js/data.js';

function fullLog(seed = 11) {
  const g = createGame(createOwnTeam(), createOpponentTeam());
  const rng = createRng(seed);
  while (!g.done) stepPlateAppearance(g, rng);
  return g.log;
}
const NAMES = { away: '自軍', home: '相手' };

test('合図: 時刻順で、名前はすべて効果音の表にあり、時刻は再生の長さの中に収まる', () => {
  const tl = buildTimeline(fullLog(), NAMES);
  assert.ok(tl.cues.length > 0);
  let prev = -1;
  for (const c of tl.cues) {
    assert.ok(SE_NAMES.includes(c.name), c.name);
    assert.ok(Number.isFinite(c.t) && c.t >= 0 && c.t < tl.duration, `t=${c.t}`);
    assert.ok(c.t >= prev, '時刻順');
    prev = c.t;
  }
});

test('合図: 1打席につき、投球が1回、結果の音が1回。得点があれば得点の音、半回の終わりはチェンジの音', () => {
  const log = fullLog(23);
  const tl = buildTimeline(log, NAMES);
  const count = name => tl.cues.filter(c => c.name === name).length;
  assert.equal(count('pitch'), log.length);
  const results = log.map(e => resultCue(e.result));
  for (const name of new Set(results)) {
    assert.equal(count(name), results.filter(r => r === name).length, `結果の音 ${name}`);
  }
  assert.equal(count('score'), log.filter(e => e.runs > 0).length);
  assert.equal(count('change'), log.filter((e, i) => e.halfEnded && i < log.length - 1).length);
});

test('合図: 各合図の時刻のコマは、投球・結果・保持（得点）・攻守交代の区間に合っている', () => {
  const log = fullLog(5);
  const tl = buildTimeline(log, NAMES);
  const phaseOf = { pitch: 'pitch', score: 'hold', change: 'change' };
  let pitchSeen = 0;
  for (const c of tl.cues) {
    const f = tl.frameAt(c.t + 1e-6);
    if (c.name === 'pitch') { assert.equal(f.phase, 'pitch'); assert.equal(f.idx, pitchSeen++); }
    else if (phaseOf[c.name]) assert.equal(f.phase, phaseOf[c.name], c.name);
    else { assert.equal(f.phase, 'result', c.name); assert.equal(resultCue(log[f.idx].result), c.name); }
  }
});

test('合図: 記録が空なら合図もない。合図の表は書き換えできない', () => {
  assert.deepEqual(buildTimeline([], NAMES).cues, []);
  const tl = buildTimeline(fullLog(), NAMES);
  assert.ok(Object.isFrozen(tl.cues));
});

// ---- 再生 ----
function run({ speed = 1, dtMs = 1000 / 60, log = fullLog(), skipAfterMs = null, onCue, stopAfterMs = null, withCue = true } = {}) {
  let ms = 0, id = 0; const pending = new Map();
  const cues = []; let done = 0;
  const r = createReplay({
    log, names: NAMES, render: () => {}, onCaption: () => {}, onDone: () => { done++; },
    onCue: withCue ? (name => { cues.push(name); if (onCue) onCue(name); }) : undefined,
    requestFrame: cb => { pending.set(++id, cb); return id; }, cancelFrame: i => pending.delete(i), now: () => ms,
  });
  r.setSpeed(speed); r.start();
  let guard = 0;
  while (pending.size && guard++ < 100000) {
    ms += dtMs;
    const entries = [...pending.entries()]; pending.clear();
    for (const [, cb] of entries) cb(ms);
    if (skipAfterMs !== null && ms >= skipAfterMs) { r.skip(); skipAfterMs = null; }
    if (stopAfterMs !== null && ms >= stopAfterMs) { r.stop(); stopAfterMs = null; }
  }
  return { cues, done, tl: buildTimeline(log, NAMES) };
}

test('再生: 合図は、全部、1回ずつ、順番どおりに出る', () => {
  const { cues, done, tl } = run();
  assert.deepEqual(cues, tl.cues.map(c => c.name));
  assert.equal(done, 1);
});

test('再生: 2倍速でも、コマが飛んでも、合図を落とさず、順番を変えない', () => {
  const tl = buildTimeline(fullLog(), NAMES).cues.map(c => c.name);
  assert.deepEqual(run({ speed: 2 }).cues, tl);
  assert.deepEqual(run({ speed: 2, dtMs: REPLAY.maxStep * 1000 }).cues, tl, '最大の刻みで進めても');
  assert.deepEqual(run({ dtMs: 400 }).cues, tl, '極端に長い間隔でも（刻みは上限で切られる）');
});

test('再生: 1回の刻みの間に複数の合図が来ても（刻みの上限を大きくした場合）、全部、順番どおりに出る', () => {
  const saved = REPLAY.maxStep;
  REPLAY.maxStep = 30;          // 上限を外して、1コマの間に何件もの合図が入る状況を作る
  try {
    const tl = buildTimeline(fullLog(), NAMES).cues.map(c => c.name);
    assert.deepEqual(run({ dtMs: 5000 }).cues, tl);
  } finally {
    REPLAY.maxStep = saved;
  }
});

test('再生: とばしたあと、止めたあとは、合図を出さない。そこまでの合図は、先頭からの続き', () => {
  const all = run().cues;
  const skipped = run({ skipAfterMs: 8000 });
  assert.ok(skipped.cues.length > 0 && skipped.cues.length < all.length);
  assert.deepEqual(skipped.cues, all.slice(0, skipped.cues.length));
  assert.equal(skipped.done, 1);
  const stopped = run({ stopAfterMs: 5000 });
  assert.ok(stopped.cues.length < all.length);
  assert.equal(stopped.done, 0);
});

test('再生: 合図の受け取りが例外でも、再生は続いて、ちょうど1回終わる。受け取りがなくても動く', () => {
  const all = run().cues;
  const boom = run({ onCue: () => { throw new Error('音が鳴らない'); } });
  assert.deepEqual(boom.cues, all);
  assert.equal(boom.done, 1);
  const none = run({ withCue: false });
  assert.equal(none.done, 1);
  assert.deepEqual(none.cues, []);
});
