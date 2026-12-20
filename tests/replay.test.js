// 再生の時間管理（replay.js）の試験。偽の時計と偽の描画で、コマの進み方・速さ・終わり方・失敗時の扱いを確かめる。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createReplay } from '../js/replay.js';
import { buildTimeline } from '../js/timeline.js';
import { REPLAY } from '../js/config.js';
import { createGame, stepPlateAppearance } from '../js/match.js';
import { createRng } from '../js/rng.js';
import { createOwnTeam, createOpponentTeam } from '../js/data.js';

// 数打席ぶんの本物の記録（試合の途中まで）
function sampleLog(n = 8, seed = 5) {
  const g = createGame(createOwnTeam(), createOpponentTeam());
  const rng = createRng(seed);
  for (let i = 0; i < n && !g.done; i++) stepPlateAppearance(g, rng);
  return g.log;
}
const NAMES = { away: '自軍', home: '相手' };

// 偽の時計と、手で進める requestFrame。ms は偽の時刻。
function harness(opts = {}) {
  let ms = 1000, nextId = 1; const pending = new Map();
  const rec = { frames: [], captions: [], done: 0, requested: 0, cancelled: [] };
  const h = {
    rec,
    advance(dtMs) { ms += dtMs; },
    // 予約されたコールバックを1回だけ呼ぶ（dtMs だけ進めてから）
    tick(dtMs = 1000 / 60) {
      ms += dtMs;
      const entries = [...pending.entries()]; pending.clear();
      for (const [, cb] of entries) cb(ms);
      return entries.length;
    },
    pendingCount: () => pending.size,
    // 終わるまで、実時間で dtMs ずつ進める。進めた回数を返す（無限に回らないよう上限つき）
    run(dtMs = 1000 / 60, limit = 20000) {
      let n = 0;
      while (pending.size && n < limit) { h.tick(dtMs); n++; }
      return n;
    },
  };
  const log = opts.log || sampleLog();
  h.replay = createReplay({
    log, names: NAMES,
    render: opts.render || (f => rec.frames.push(f)),
    onCaption: opts.onCaption || (c => rec.captions.push(c)),
    onDone: opts.onDone || (() => { rec.done++; }),
    requestFrame: cb => { rec.requested++; const id = nextId++; pending.set(id, cb); return id; },
    cancelFrame: id => { rec.cancelled.push(id); pending.delete(id); },
    now: () => ms,
  });
  h.log = log;
  h.tl = buildTimeline(log, NAMES);
  return h;
}

test('createReplay: start() で、最初のコマを描き、見出しの文字を出す。まだ終わらない', () => {
  const h = harness();
  assert.equal(h.rec.frames.length, 0, 'start 前には描かない');
  h.replay.start();
  assert.equal(h.rec.frames.length, 1);
  assert.deepEqual(h.rec.frames[0], h.tl.frameAt(0));
  assert.equal(h.rec.captions.length, 1);
  assert.deepEqual(h.rec.captions[0], h.tl.frameAt(0).caption);
  assert.equal(h.rec.done, 0);
  assert.equal(h.pendingCount(), 1, '次のコマを予約している');
});

test('createReplay: 実時間で進み、時刻を 1/12 秒に区切ったコマを描く。終わったら onDone が1回だけ', () => {
  const h = harness();
  h.replay.start();
  const steps = h.run(1000 / 60);
  assert.equal(h.rec.done, 1);
  assert.equal(h.pendingCount(), 0, '終わったら予約しない');
  // 描いたコマは、区切った時刻の frameAt と一致する
  const q = x => Math.floor(x * REPLAY.fps + 1e-9) / REPLAY.fps;
  const expected = new Set();
  for (let k = 0; k <= Math.ceil(h.tl.duration * REPLAY.fps); k++) expected.add(JSON.stringify(h.tl.frameAt(Math.min(h.tl.duration, k / REPLAY.fps))));
  for (const f of h.rec.frames) assert.ok(expected.has(JSON.stringify(f)), `区切った時刻のコマではない: ${JSON.stringify(f).slice(0, 80)}`);
  // 描画の回数は、1秒あたり fps 回程度（毎ティックには描かない）
  assert.ok(h.rec.frames.length <= h.tl.duration * REPLAY.fps + 3, `描いた回数 ${h.rec.frames.length}`);
  assert.ok(h.rec.frames.length >= h.tl.duration * REPLAY.fps * 0.8, `描いた回数が少なすぎる ${h.rec.frames.length}`);
  // 実時間（60Hz でのティック数）が、再生時間とおよそ一致する
  assert.ok(Math.abs(steps / 60 - h.tl.duration) < 0.5, `ティック ${steps} / duration ${h.tl.duration}`);
  void q;
});

test('createReplay: 同じコマは描き直さない（時刻が同じコマに入っている間は render を呼ばない）', () => {
  const h = harness();
  h.replay.start();
  const n0 = h.rec.frames.length;
  h.tick(5); h.tick(5); h.tick(5); // 計15ms、1/12秒（約83ms）より短い
  assert.equal(h.rec.frames.length, n0);
  h.tick(100);
  assert.ok(h.rec.frames.length > n0);
});

test('createReplay: 1回の間隔が極端に長くても（アプリを離れて戻るなど）、0.1秒ぶんしか進まない', () => {
  const h = harness();
  h.replay.start();
  h.tick(16);     // 最初のティックは基準の時刻を決めるだけ
  h.tick(5000);
  const last = h.rec.frames[h.rec.frames.length - 1];
  // 0.1秒進んだ時刻のコマ（ready 区間の最初）。5秒進んでいたら、別の打席になっている
  assert.equal(last.idx, 0);
  assert.equal(h.rec.done, 0);
});

test('createReplay: setSpeed(2) で、およそ半分の実時間で終わる', () => {
  const a = harness(); a.replay.start(); const n1 = a.run(1000 / 60);
  const b = harness(); b.replay.start(); b.replay.setSpeed(2); const n2 = b.run(1000 / 60);
  assert.equal(a.rec.done, 1); assert.equal(b.rec.done, 1);
  assert.ok(Math.abs(n2 - n1 / 2) < 6, `${n1} → ${n2}`);
});

test('createReplay: setSpeed は 1 と 2 だけ受け付ける。ほかの値は無視（いまの速さのまま）', () => {
  const a = harness(); a.replay.start(); a.replay.setSpeed(2);
  for (const bad of [0, -1, 3, NaN, Infinity, '2', null, undefined, {}]) a.replay.setSpeed(bad);
  const n = a.run(1000 / 60);
  const b = harness(); b.replay.start(); const m = b.run(1000 / 60);
  assert.ok(n < m * 0.6, `駆け足のまま: ${n} と ${m}`);
  a.replay.setSpeed(1);   // 戻せる
});

test('createReplay: skip() で、すぐ onDone が1回だけ呼ばれ、予約は取り消され、その後は何も描かない', () => {
  const h = harness();
  h.replay.start(); h.tick(200);
  const frames = h.rec.frames.length;
  h.replay.skip();
  assert.equal(h.rec.done, 1);
  assert.equal(h.pendingCount(), 0);
  assert.ok(h.rec.cancelled.length >= 1);
  h.replay.skip(); h.replay.skip();
  h.tick(1000); h.tick(1000);
  assert.equal(h.rec.done, 1, 'skip を重ねても1回');
  assert.equal(h.rec.frames.length, frames, 'skip 後は描かない');
});

test('createReplay: 終わったあとの skip() は、onDone を重ねて呼ばない', () => {
  const h = harness();
  h.replay.start(); h.run(1000 / 60);
  assert.equal(h.rec.done, 1);
  h.replay.skip();
  assert.equal(h.rec.done, 1);
});

test('createReplay: stop() は、予約を取り消し、onDone は呼ばない。その後 skip しても呼ばない', () => {
  const h = harness();
  h.replay.start(); h.tick(200);
  h.replay.stop();
  assert.equal(h.pendingCount(), 0);
  h.replay.skip();
  h.tick(1000);
  assert.equal(h.rec.done, 0);
});

test('createReplay: start() を重ねて呼んでも、予約は1つだけ', () => {
  const h = harness();
  h.replay.start(); h.replay.start(); h.replay.start();
  assert.equal(h.pendingCount(), 1);
  assert.equal(h.rec.frames.length, 1);
});

test('createReplay: 描画が最初から失敗したら、onDone を1回呼んで終わる（予約しない）', () => {
  const h = harness({ render: () => { throw new Error('絵が壊れている'); } });
  assert.doesNotThrow(() => h.replay.start());
  assert.equal(h.rec.done, 1);
  assert.equal(h.pendingCount(), 0);
  h.replay.skip();
  assert.equal(h.rec.done, 1);
});

test('createReplay: 途中で描画が失敗したら、そこで onDone を1回呼んで終わる', () => {
  let calls = 0;
  const h = harness({ render: () => { calls++; if (calls === 4) throw new Error('途中で失敗'); } });
  h.replay.start();
  h.run(1000 / 60);
  assert.equal(h.rec.done, 1);
  assert.equal(calls, 4, '失敗のあとは描かない');
  assert.equal(h.pendingCount(), 0);
});

test('createReplay: 記録が空なら、start() のなかで onDone（描かず、予約もしない）。配列でないなら createReplay が Error', () => {
  const h = harness({ log: [] });
  h.replay.start();
  assert.equal(h.rec.done, 1);
  assert.equal(h.rec.frames.length, 0);
  assert.equal(h.pendingCount(), 0);
  assert.throws(() => createReplay({
    log: null, names: NAMES, render() {}, onCaption() {}, onDone() {}, requestFrame() {}, cancelFrame() {}, now: () => 0,
  }), Error);
});

test('createReplay: 見出しの文字は、変わったときだけ onCaption に渡す。onCaption が例外を投げても再生は続く', () => {
  const h = harness();
  h.replay.start(); h.run(1000 / 60);
  for (let i = 1; i < h.rec.captions.length; i++) {
    assert.notDeepEqual(h.rec.captions[i], h.rec.captions[i - 1], `${i}番目が前と同じ`);
  }
  assert.ok(h.rec.captions.length >= 3);
  let thrown = 0;
  const g = harness({ onCaption: () => { thrown++; throw new Error('文字の更新に失敗'); } });
  g.replay.start(); g.run(1000 / 60);
  assert.equal(g.rec.done, 1);
  assert.ok(thrown >= 3);
});

test('createReplay: redraw() は、いまのコマを描き直す（画面の大きさが変わったとき用）。終わったあとは何もしない。失敗しても例外にしない', () => {
  const h = harness();
  h.replay.start(); h.tick(300);
  const n = h.rec.frames.length;
  h.replay.redraw();
  assert.equal(h.rec.frames.length, n + 1);
  assert.deepEqual(h.rec.frames[n], h.rec.frames[n - 1]);
  h.replay.skip();
  h.replay.redraw();
  assert.equal(h.rec.frames.length, n + 1);
  let fail = false;
  const g = harness({ render: () => { if (fail) throw new Error('x'); } });
  g.replay.start(); fail = true;
  assert.doesNotThrow(() => g.replay.redraw());
  assert.equal(g.rec.done, 0, 'redraw の失敗では終わらせない');
});

test('createReplay: onDone が例外を投げても、状態は「終わり」になり、重ねて呼ばれない', () => {
  let n = 0;
  const h = harness({ onDone: () => { n++; throw new Error('次の画面の描画に失敗'); } });
  h.replay.start();
  assert.throws(() => h.replay.skip(), Error);
  assert.equal(n, 1);
  assert.doesNotThrow(() => h.replay.skip());
  assert.equal(n, 1);
  assert.equal(h.pendingCount(), 0);
});

test('createReplay: 最後のコマ（試合終了）まで描いてから終わる', () => {
  const h = harness();
  h.replay.start(); h.run(1000 / 60);
  const last = h.rec.frames[h.rec.frames.length - 1];
  assert.equal(last.phase, 'end');
  assert.equal(last.caption.body, '試合終了');
});
