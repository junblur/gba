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
