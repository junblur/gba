import test from 'node:test';
import assert from 'node:assert/strict';
import { createFlow } from '../js/flow.js';

const newFlow = (seed = 123) => createFlow(() => seed);
const snap = f => JSON.stringify(f.getView());

test('最初の画面はタイトル', () => {
  assert.equal(newFlow().getView().screen, 'title');
});
test('正しい順序で進む', () => {
  const f = newFlow();
  assert.equal(f.dispatch({ type: 'START' }), true);
  assert.equal(f.getView().screen, 'training');
  assert.equal(f.dispatch({ type: 'TRAIN', menuId: 'batting' }), true);
  assert.equal(f.getView().screen, 'trained');
  assert.equal(f.dispatch({ type: 'PLAY' }), true);
  assert.equal(f.getView().screen, 'match');
  assert.equal(f.dispatch({ type: 'NEXT' }), true);
  assert.equal(f.getView().screen, 'training');
});
test('順序違いの操作は無視され、状態は変わらない', () => {
  const f = newFlow(), before = snap(f);
  for (const a of [{ type: 'PLAY' }, { type: 'NEXT' }, { type: 'TITLE' }, { type: 'TRAIN', menuId: 'batting' }]) {
    assert.equal(f.dispatch(a), false);
  }
  assert.equal(snap(f), before);
});
test('練習の連打: 2回目は無視され、練習は1回しか効かない', () => {
  const f = newFlow(); f.dispatch({ type: 'START' }); f.dispatch({ type: 'TRAIN', menuId: 'batting' });
  const after1 = snap(f);
  assert.equal(f.dispatch({ type: 'TRAIN', menuId: 'batting' }), false);
  assert.equal(snap(f), after1);
});
test('試合の連打: 2回目は無視され、戦績は1つしか増えない', () => {
  const f = newFlow(); f.dispatch({ type: 'START' }); f.dispatch({ type: 'TRAIN', menuId: 'defense' });
  f.dispatch({ type: 'PLAY' });
  assert.equal(f.dispatch({ type: 'PLAY' }), false);
  const r = f.getView().state.record;
  assert.equal(r.win + r.lose + r.draw, 1);
});
test('不正なメニューは無視される', () => {
  const f = newFlow(); f.dispatch({ type: 'START' });
  assert.equal(f.dispatch({ type: 'TRAIN', menuId: 'nothing' }), false);
  assert.equal(f.getView().screen, 'training');
});
test('戦績は試合の勝敗と一致する', () => {
  const f = newFlow(); f.dispatch({ type: 'START' }); f.dispatch({ type: 'TRAIN', menuId: 'batting' });
  f.dispatch({ type: 'PLAY' });
  const v = f.getView(), key = { away: 'win', home: 'lose', draw: 'draw' }[v.match.winner];
  assert.equal(v.state.record[key], 1);
});
test('次の練習へ進んでも、鍛えた能力と戦績が残る', () => {
  const f = newFlow(); f.dispatch({ type: 'START' }); f.dispatch({ type: 'TRAIN', menuId: 'batting' });
  const trained = f.getView().trained.after;
  f.dispatch({ type: 'PLAY' }); f.dispatch({ type: 'NEXT' });
  assert.deepEqual(f.getView().state.team, trained);
});
// 段階2から、タイトルへ戻っても初期化しない（自動保存と両立しないため。初期化は「はじめから」だけ）
test('タイトルへ戻っても能力と戦績は残り、つづきからで同じ画面に戻る', () => {
  const f = newFlow(); f.dispatch({ type: 'START' }); f.dispatch({ type: 'TRAIN', menuId: 'batting' });
  f.dispatch({ type: 'PLAY' });
  const before = f.getView();
  assert.equal(f.dispatch({ type: 'TITLE' }), true);
  const v = f.getView();
  assert.equal(v.screen, 'title');
  assert.deepEqual(v.state, before.state);
  assert.equal(v.state.record.win + v.state.record.lose + v.state.record.draw, 1);
  assert.equal(f.dispatch({ type: 'CONTINUE' }), true);
  assert.equal(f.getView().screen, 'match');
  assert.deepEqual(f.getView().match, before.match);
});
test('同じシードと同じ操作なら、同じ進行になる', () => {
  const run = () => {
    const f = newFlow(77);
    for (const a of [{ type: 'START' }, { type: 'TRAIN', menuId: 'pitching' }, { type: 'PLAY' }, { type: 'NEXT' }]) f.dispatch(a);
    return snap(f);
  };
  assert.equal(run(), run());
});
test('乱数の状態は、練習と試合のたびに進む', () => {
  const f = newFlow(); f.dispatch({ type: 'START' });
  const s0 = f.getView().state.rngState;
  f.dispatch({ type: 'TRAIN', menuId: 'batting' });
  const s1 = f.getView().state.rngState;
  f.dispatch({ type: 'PLAY' });
  const s2 = f.getView().state.rngState;
  assert.notEqual(s0, s1); assert.notEqual(s1, s2);
});

// ---- 段階3b: 打席の記録（log）は画面の中だけにあり、保存の対象にしない ----

test('試合後: getView().match には打席の記録 log があるが、getPersisted().match には含まれない', () => {
  const f = newFlow();
  f.dispatch({ type: 'START' }); f.dispatch({ type: 'TRAIN', menuId: 'batting' }); f.dispatch({ type: 'PLAY' });
  const view = f.getView();
  assert.ok(Array.isArray(view.match.log) && view.match.log.length >= 54);
  const saved = f.getPersisted();
  assert.equal(Object.prototype.hasOwnProperty.call(saved.match, 'log'), false);
  assert.deepEqual(Object.keys(saved.match).sort(), ['highlights', 'innings', 'score', 'winner']);
  // 画面側の log は、保存の取り出しで消えない
  assert.ok(f.getView().match.log.length >= 54);
});

// ---- 段階3b: 試合直後の再生（replayPending）。保存しない一時的な印。試合結果の画面に出る前に、再生を1回だけ見せるための合図 ----
const toMatch = (f) => { f.dispatch({ type: 'START' }); f.dispatch({ type: 'TRAIN', menuId: 'batting' }); f.dispatch({ type: 'PLAY' }); };

test('再生: 試合の直後は replayPending が true。それ以外の画面では false', () => {
  const f = newFlow();
  assert.equal(f.getView().replayPending, false);
  f.dispatch({ type: 'START' }); assert.equal(f.getView().replayPending, false);
  f.dispatch({ type: 'TRAIN', menuId: 'batting' }); assert.equal(f.getView().replayPending, false);
  f.dispatch({ type: 'PLAY' });
  assert.equal(f.getView().screen, 'match');
  assert.equal(f.getView().replayPending, true);
});

test('再生: REPLAY_DONE で false になり、画面（match）と内容は変わらない。重ねて送っても無視される', () => {
  const f = newFlow(); toMatch(f);
  const before = f.getView();
  assert.equal(f.dispatch({ type: 'REPLAY_DONE' }), true);
  const after = f.getView();
  assert.equal(after.replayPending, false);
  assert.deepEqual({ ...after, replayPending: null }, { ...before, replayPending: null });
  const snapshot = snap(f);
  assert.equal(f.dispatch({ type: 'REPLAY_DONE' }), false);
  assert.equal(snap(f), snapshot);
});

test('再生: REPLAY_DONE は、試合の結果画面以外では受け付けない（状態も変わらない）', () => {
  const f = newFlow(); let before = snap(f);
  assert.equal(f.dispatch({ type: 'REPLAY_DONE' }), false); assert.equal(snap(f), before);   // タイトル
  f.dispatch({ type: 'START' }); before = snap(f);
  assert.equal(f.dispatch({ type: 'REPLAY_DONE' }), false); assert.equal(snap(f), before);   // 練習
  f.dispatch({ type: 'TRAIN', menuId: 'batting' }); before = snap(f);
  assert.equal(f.dispatch({ type: 'REPLAY_DONE' }), false); assert.equal(snap(f), before);   // 練習の結果
});

test('再生: 再生を見ないまま「次の練習へ」「タイトルへ」で離れても、戻ったとき（つづきから）は再生しない', () => {
  const f = newFlow(); toMatch(f);
  assert.equal(f.dispatch({ type: 'TITLE' }), true);
  assert.equal(f.getView().replayPending, false);
  assert.equal(f.dispatch({ type: 'CONTINUE' }), true);
  assert.equal(f.getView().screen, 'match');
  assert.equal(f.getView().replayPending, false);
  const g = newFlow(); toMatch(g);
  assert.equal(g.dispatch({ type: 'NEXT' }), true);
  assert.equal(g.getView().replayPending, false);
});

test('再生: replayPending は保存の内容に入らない。保存から復元した試合結果は、再生なし', () => {
  const f = newFlow(); toMatch(f);
  assert.equal(Object.prototype.hasOwnProperty.call(f.getPersisted(), 'replayPending'), false);
  const g = createFlow(() => 1, f.getPersisted());
  g.dispatch({ type: 'CONTINUE' });
  assert.equal(g.getView().screen, 'match');
  assert.equal(g.getView().replayPending, false);
});

test('再生: REPLAY_DONE の前後で、保存の内容は同じ', () => {
  const f = newFlow(); toMatch(f);
  const before = JSON.stringify(f.getPersisted());
  f.dispatch({ type: 'REPLAY_DONE' });
  assert.equal(JSON.stringify(f.getPersisted()), before);
});

test('再生: 2試合目の PLAY でも、また再生する（1試合ごとに1回）', () => {
  const f = newFlow(); toMatch(f); f.dispatch({ type: 'REPLAY_DONE' }); f.dispatch({ type: 'NEXT' });
  f.dispatch({ type: 'TRAIN', menuId: 'batting' }); f.dispatch({ type: 'PLAY' });
  assert.equal(f.getView().replayPending, true);
});

test('再生: 「はじめから」「保存データを消す」「読み込み」の後も、再生の印は残らない', () => {
  const f = newFlow(); toMatch(f);
  f.dispatch({ type: 'TITLE' }); f.dispatch({ type: 'NEW_ASK' }); f.dispatch({ type: 'NEW_YES' });
  assert.equal(f.getView().replayPending, false);
  const g = newFlow(); toMatch(g); g.dispatch({ type: 'TITLE' }); g.dispatch({ type: 'BACKUP' }); g.dispatch({ type: 'ERASE_ASK' }); g.dispatch({ type: 'ERASE_YES' });
  assert.equal(g.getView().replayPending, false);
});
