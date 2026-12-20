// 試合直後の再生の画面（ui.js）の試験。偽の makeReplay（手で進める）で、画面の切り替え・ボタン・失敗時の扱いを確かめる。
import test from 'node:test';
import assert from 'node:assert/strict';
import { setupUi, samplePersisted, makeFakeRoot } from './helpers.js';
import { createFlow } from '../js/flow.js';
import { mount } from '../js/ui.js';

// 偽の再生。呼ばれた回数と引数を記録し、onDone は試験から呼ぶ。
function fakeMaker(opts = {}) {
  const made = [];
  const make = args => {
    if (opts.throwOnMake) throw new Error('作れない');
    const r = { args, started: 0, skipped: 0, stopped: 0, redrawn: 0, speeds: [] };
    r.start = () => { r.started++; if (opts.throwOnStart) throw new Error('始められない'); if (opts.doneInStart) args.onDone(); };
    r.skip = () => { r.skipped++; args.onDone(); };
    r.stop = () => { r.stopped++; };
    r.setSpeed = n => { r.speeds.push(n); };
    r.redraw = () => { r.redrawn++; };
    made.push(r);
    return r;
  };
  return { make, made };
}
// 試合の結果まで進める（再生の画面が出る）
const toReplay = ctx => { ctx.steps('START', ['TRAIN', 'batting'], 'PLAY'); };

test('再生の画面: 試合の直後は、再生用の canvas と「とばす」「2倍速」が出る。「次の練習へ」「タイトルへ」は出ない', () => {
  const { make, made } = fakeMaker();
  const ctx = setupUi({ makeReplay: make });
  toReplay(ctx);
  const html = ctx.root.innerHTML;
  assert.match(html, /<canvas[^>]*data-replay/);
  assert.match(html, /data-ui="skip"/); assert.match(html, /data-ui="speed"/);
  assert.match(html, /とばす/); assert.match(html, /2倍速/);
  assert.doesNotMatch(html, /次の練習へ/); assert.doesNotMatch(html, /タイトルへ/);
  assert.match(html, /id="replay-head"/); assert.match(html, /id="replay-body"/);
  assert.equal(ctx.flow.getView().replayPending, true);
  assert.equal(made.length, 1); assert.equal(made[0].started, 1);
});

test('再生の画面: makeReplay には canvas・打席の記録・チーム名が渡る', () => {
  const { make, made } = fakeMaker();
  const ctx = setupUi({ makeReplay: make });
  toReplay(ctx);
  const a = made[0].args;
  assert.ok(a.canvas && a.canvas.dataset.replay === '1');
  assert.ok(Array.isArray(a.log) && a.log.length >= 54);
  assert.equal(a.names.away, ctx.flow.getView().state.team.name);
  assert.equal(typeof a.names.home, 'string'); assert.ok(a.names.home.length > 0);
  assert.equal(typeof a.onCaption, 'function'); assert.equal(typeof a.onDone, 'function');
});

test('再生の画面: onCaption の文字が、見出しと本文に出る（文字は画面の描き直しなしで更新）', () => {
  const { make, made } = fakeMaker();
  const ctx = setupUi({ makeReplay: make });
  toReplay(ctx);
  made[0].args.onCaption({ head: '1回表 0アウト ランナーなし', body: '自軍 1番 森下 剛' });
  assert.equal(ctx.root.els['#replay-head'].textContent, '1回表 0アウト ランナーなし');
  assert.equal(ctx.root.els['#replay-body'].textContent, '自軍 1番 森下 剛');
  assert.equal(made.length, 1, '再生を作り直していない');
});

test('再生の画面: 「とばす」で再生が止まり、結果の画面（次の練習へ・タイトルへ）になる。再生の印は消える', () => {
  const { make, made } = fakeMaker();
  const ctx = setupUi({ makeReplay: make });
  toReplay(ctx);
  ctx.advance(500);
  ctx.root.tapUi('skip');
  assert.equal(made[0].skipped, 1);
  const html = ctx.root.innerHTML;
  assert.match(html, /次の練習へ/); assert.match(html, /タイトルへ/);
  assert.doesNotMatch(html, /data-replay/);
  assert.equal(ctx.flow.getView().screen, 'match');
  assert.equal(ctx.flow.getView().replayPending, false);
});

test('再生の画面: 自然に終わっても（onDone）、結果の画面になる。結果は再生しない版と同じ内容', () => {
  const { make, made } = fakeMaker();
  const a = setupUi({ makeReplay: make }); toReplay(a);
  made[0].args.onDone();
  const b = setupUi(); toReplay(b);          // 再生なし
  assert.equal(a.root.innerHTML, b.root.innerHTML);
});

test('再生の画面: 終わった直後の連打で、結果の画面の「次の練習へ」を押さない。ロックが切れれば押せる', () => {
  const { make, made } = fakeMaker();
  const ctx = setupUi({ makeReplay: make, lockMs: 400 });
  toReplay(ctx);
  ctx.advance(500);
  ctx.root.tapUi('skip');                   // 結果の画面へ
  ctx.advance(100);
  ctx.root.tap('NEXT');                     // ダブルタップの2回目
  assert.equal(ctx.flow.getView().screen, 'match');
  ctx.advance(500);
  ctx.root.tap('NEXT');
  assert.equal(ctx.flow.getView().screen, 'training');
});

test('再生の画面: 「試合へ」の直後（ロック中）の「とばす」は無視される', () => {
  const { make, made } = fakeMaker();
  const ctx = setupUi({ makeReplay: make, lockMs: 400 });
  ctx.steps('START', ['TRAIN', 'batting']);
  ctx.root.tap('PLAY');
  ctx.advance(100);
  ctx.root.tapUi('skip');
  assert.equal(made[0].skipped, 0);
  assert.match(ctx.root.innerHTML, /data-replay/);
});

test('再生の画面: 再生中は、flow の操作（NEXT・TITLE・PLAY など）のボタン操作を受け付けない', () => {
  const { make, made } = fakeMaker();
  const ctx = setupUi({ makeReplay: make });
  toReplay(ctx);
  ctx.advance(500);
  for (const a of ['NEXT', 'TITLE', 'PLAY', 'REPLAY_DONE']) ctx.root.tap(a);
  assert.equal(ctx.flow.getView().screen, 'match');
  assert.equal(ctx.flow.getView().replayPending, true);
  assert.match(ctx.root.innerHTML, /data-replay/);
  assert.equal(made.length, 1);
});

test('再生の画面: 「2倍速」で setSpeed(2)、もう一度で setSpeed(1)', () => {
  const { make, made } = fakeMaker();
  const ctx = setupUi({ makeReplay: make });
  toReplay(ctx); ctx.advance(500);
  ctx.root.tapUi('speed'); ctx.root.tapUi('speed'); ctx.root.tapUi('speed');
  assert.deepEqual(made[0].speeds, [2, 1, 2]);
});

test('再生の画面: 次の試合の再生は、いつも等速から始まる（前の2倍速を引きずらない）', () => {
  const { make, made } = fakeMaker();
  const ctx = setupUi({ makeReplay: make });
  toReplay(ctx); ctx.advance(500);
  ctx.root.tapUi('speed');                  // 2倍速
  ctx.root.tapUi('skip'); ctx.advance(500);
  ctx.root.tap('NEXT'); ctx.advance(500);
  ctx.root.tap('TRAIN', 'batting'); ctx.advance(500);
  ctx.root.tap('PLAY');
  assert.match(ctx.root.innerHTML, /2倍速/, 'ボタンの文字が等速に戻っている');
  assert.doesNotMatch(ctx.root.innerHTML, /1倍速/);
  assert.equal(made.length, 2);
});

test('再生の画面: makeReplay が渡されていなければ、再生せず、結果の画面を出す（再生の印も消える）', () => {
  const ctx = setupUi();
  toReplay(ctx);
  assert.match(ctx.root.innerHTML, /次の練習へ/);
  assert.equal(ctx.flow.getView().replayPending, false);
});

test('再生の画面: 端末の「動きを減らす」設定は見ない。reduceMotion を渡されても、再生する', () => {
  const { make, made } = fakeMaker();
  const ctx = setupUi({ makeReplay: make, reduceMotion: true });
  toReplay(ctx);
  assert.equal(made.length, 1);
  assert.equal(ctx.flow.getView().replayPending, true);
  assert.match(ctx.root.innerHTML, /とばす/);
});

test('再生の画面: makeReplay が例外でも、結果の画面になる（例外は外へ出ない）', () => {
  const { make } = fakeMaker({ throwOnMake: true });
  const ctx = setupUi({ makeReplay: make });
  assert.doesNotThrow(() => toReplay(ctx));
  assert.match(ctx.root.innerHTML, /次の練習へ/);
  assert.equal(ctx.flow.getView().replayPending, false);
});

test('再生の画面: start() が例外でも、結果の画面になる', () => {
  const { make } = fakeMaker({ throwOnStart: true });
  const ctx = setupUi({ makeReplay: make });
  assert.doesNotThrow(() => toReplay(ctx));
  assert.match(ctx.root.innerHTML, /次の練習へ/);
  assert.equal(ctx.flow.getView().replayPending, false);
});

test('再生の画面: start() のなかで onDone（絵が壊れているとき）でも、結果の画面になる', () => {
  const { make } = fakeMaker({ doneInStart: true });
  const ctx = setupUi({ makeReplay: make });
  assert.doesNotThrow(() => toReplay(ctx));
  assert.match(ctx.root.innerHTML, /次の練習へ/);
  assert.doesNotMatch(ctx.root.innerHTML, /data-replay/);
});

test('再生の画面: onDone を2回呼んでも、1回しか効かない（結果の画面のまま）。遅れた通知で、画面を描き直さない', () => {
  const { make, made } = fakeMaker();
  let paints = 0;
  const ctx = setupUi({ makeReplay: make, paint: () => { paints++; } });
  toReplay(ctx); ctx.advance(500);
  made[0].args.onDone();
  ctx.root.tap('NEXT');                     // ロック中なので、まだ結果の画面
  made[0].args.onDone();
  assert.equal(ctx.flow.getView().screen, 'match');
  ctx.advance(500);
  ctx.root.tap('NEXT');
  assert.equal(ctx.flow.getView().screen, 'training');
  const before = paints;
  made[0].args.onDone();                    // 遅れて呼ばれても、いまの画面は変わらず、描き直しもしない
  assert.equal(ctx.flow.getView().screen, 'training');
  assert.equal(paints, before);
});

test('再生の画面: 保存から復元した試合結果（つづきから）は、再生せず結果の画面', () => {
  const { make, made } = fakeMaker();
  const ctx = setupUi({ persisted: samplePersisted('match'), makeReplay: make });
  ctx.root.tap('CONTINUE');
  assert.match(ctx.root.innerHTML, /次の練習へ/);
  assert.equal(made.length, 0);
});

test('再生の画面: 再生を見ずにタイトルへ戻る方法はない。結果の画面で「タイトルへ」→「つづきから」は、再生しない', () => {
  const { make, made } = fakeMaker();
  const ctx = setupUi({ makeReplay: make });
  toReplay(ctx); ctx.advance(500);
  ctx.root.tapUi('skip'); ctx.advance(500);
  ctx.root.tap('TITLE'); ctx.advance(500);
  ctx.root.tap('CONTINUE');
  assert.match(ctx.root.innerHTML, /次の練習へ/);
  assert.equal(made.length, 1);
});

test('再生の画面: repaint() は、再生中なら再生のコマを描き直し、paint も呼ぶ。再生していなければ redraw は呼ばない', () => {
  const { make, made } = fakeMaker();
  let t = 0; const paints = [];
  const flow = createFlow(() => 123);
  const root = makeFakeRoot();
  const ui = mount(root, flow, { now: () => t, lockMs: 400, makeReplay: make, paint: () => paints.push(1) });
  const tap = (a, m) => { root.tap(a, m); t += 500; };
  tap('START'); tap('TRAIN', 'batting');
  ui.repaint();
  assert.equal(made.length, 0); assert.equal(paints.length > 0, true);
  const p0 = paints.length;
  tap('PLAY');
  assert.equal(made.length, 1);
  ui.repaint();
  assert.equal(made[0].redrawn, 1);
  assert.ok(paints.length > p0);
  root.tapUi('skip');
  ui.repaint();
  assert.equal(made[0].redrawn, 1, '終わったあとは redraw しない');
});
