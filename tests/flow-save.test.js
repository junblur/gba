import test from 'node:test';
import assert from 'node:assert/strict';
import { createFlow } from '../js/flow.js';
import { createRng } from '../js/rng.js';
import { createOwnTeam } from '../js/data.js';
import { exportTeam } from '../js/teamio.js';
import { applyTraining } from '../js/training.js';
import { IMPORT_MAX_CHARS } from '../js/config.js';

const A = (type, extra = {}) => ({ type, ...extra });
const snap = f => JSON.stringify(f.getView());
const json = o => JSON.parse(JSON.stringify(o));
const VALID_EXPORT = exportTeam(applyTraining(createOwnTeam(), 'batting', 3));

// 操作を順に流す。文字列は種類だけ、オブジェクトはそのまま。
function run(f, ...actions) {
  for (const a of actions) f.dispatch(typeof a === 'string' ? A(a) : a);
  return f;
}
const newFlow = (seed = 123) => createFlow(() => seed);
const IMPORT_OK = A('IMPORT_CHECK', { text: VALID_EXPORT });

test('最初は resume が null で getPersisted は null。START のあとは resume が training', () => {
  const f = newFlow();
  assert.equal(f.getView().resume, null);
  assert.equal(f.getPersisted(), null);
  run(f, 'START');
  assert.equal(f.getView().resume, 'training');
  assert.equal(f.getPersisted().resume, 'training');
});

test('不変条件: 操作を無作為に流しても、受理された操作のあとの状態が常に正しく、無視された操作は何も変えない', () => {
  const ALL = [
    ...['START', 'CONTINUE', 'NEW_ASK', 'NEW_NO', 'NEW_YES', 'BACKUP', 'BACK', 'EXPORT', 'IMPORT_NO', 'IMPORT_YES',
      'ERASE_ASK', 'ERASE_NO', 'ERASE_YES', 'PLAY', 'NEXT', 'TITLE'].map(t => A(t)),
    IMPORT_OK, A('IMPORT_CHECK', { text: 'garbage' }), A('IMPORT_CHECK', { text: 123 }), A('IMPORT_CHECK'),
    A('TRAIN', { menuId: 'batting' }), A('TRAIN', { menuId: 'defense' }), A('TRAIN', { menuId: 'pitching' }),
    A('TRAIN', { menuId: 'nothing' }), A('TRAIN'), A('NOPE'), {},
  ];
  const dice = createRng(2024);
  const acceptedTypes = new Set();
  for (let s = 0; s < 300; s++) {
    let seed = s;
    const f = createFlow(() => ++seed);
    for (let step = 0; step < 50; step++) {
      const a = ALL[Math.floor(dice.next() * ALL.length)];
      const before = snap(f);
      const ok = f.dispatch(a);
      if (!ok) { assert.equal(snap(f), before, `無視した操作が状態を変えた: ${JSON.stringify(a)}`); continue; }
      acceptedTypes.add(a.type);
      const v = f.getView();
      if (['training', 'trained', 'match'].includes(v.screen)) assert.equal(v.resume, v.screen);
      assert.equal(f.getPersisted() === null, v.resume === null);
      assert.ok(Number.isInteger(v.state.rngState) && v.state.rngState >= 0 && v.state.rngState <= 0xffffffff);
      assert.deepEqual(json(v), v);                                  // JSONにできる
      if (v.screen === 'trained') assert.ok(v.trained);
      if (v.screen === 'match') assert.ok(v.match);
    }
  }
  // 流した操作が偏っていないこと: 表にある全種類の操作が、最低1回は受理されている
  const all = ['START', 'CONTINUE', 'NEW_ASK', 'NEW_NO', 'NEW_YES', 'BACKUP', 'BACK', 'EXPORT', 'IMPORT_CHECK', 'IMPORT_NO',
    'IMPORT_YES', 'ERASE_ASK', 'ERASE_NO', 'ERASE_YES', 'TRAIN', 'PLAY', 'NEXT', 'TITLE'];
  assert.deepEqual(all.filter(t => !acceptedTypes.has(t)), []);
});

test('はじめから: NEW_NO で何も変わらない。NEW_YES で能力・戦績が初期になり、新しい乱数で練習選択になる', () => {
  const seeds = [11, 22]; let i = 0;
  const f = createFlow(() => seeds[i++]);
  run(f, 'START', A('TRAIN', { menuId: 'batting' }), 'PLAY', 'NEXT', 'TITLE', 'NEW_ASK');
  assert.equal(f.getView().screen, 'confirmNew');
  const before = f.getView().state;
  run(f, 'NEW_NO');
  assert.equal(f.getView().screen, 'title');
  assert.deepEqual(f.getView().state, before);
  run(f, 'NEW_ASK', 'NEW_YES');
  const v = f.getView();
  assert.equal(v.screen, 'training');
  assert.equal(v.resume, 'training');
  assert.deepEqual(v.state.record, { win: 0, lose: 0, draw: 0 });
  assert.deepEqual(v.state.team, createOwnTeam());
  assert.equal(v.state.rngState, createRng(22).getState());
  assert.equal(i, 2);
});

test('NEW_ASK と NEW_YES は、resume が null のときは無視される', () => {
  const f = newFlow();
  assert.equal(f.dispatch(A('NEW_ASK')), false);
  assert.equal(f.dispatch(A('NEW_YES')), false);
});

test('復元: title で resume が引き継がれ、CONTINUE で同じ画面・同じ結果に戻る。makeSeed は呼ばれない', () => {
  const a = newFlow();
  run(a, 'START', A('TRAIN', { menuId: 'batting' }), 'PLAY', 'TITLE');
  const p = json(a.getPersisted());
  assert.equal(p.resume, 'match');
  let calls = 0;
  const b = createFlow(() => { calls++; return 1; }, p);
  assert.equal(calls, 0);
  assert.equal(b.getView().screen, 'title');
  assert.equal(b.getView().resume, 'match');
  run(b, 'CONTINUE');
  assert.equal(b.getView().screen, 'match');
  // 打席の記録（log）は保存しないので、復元した試合結果には無い。それ以外は同じ
  const { log, ...savedPart } = a.getView().match;
  assert.ok(Array.isArray(log));
  assert.deepEqual(b.getView().match, savedPart);
  assert.equal(Object.prototype.hasOwnProperty.call(b.getView().match, 'log'), false);
  assert.deepEqual(b.getView().state, a.getView().state);
});

test('復元時の notice は title に出て、次の操作で消える', () => {
  const f = createFlow(() => 1, null, { notice: '読み込めませんでした。' });
  assert.equal(f.getView().notice, '読み込めませんでした。');
  run(f, 'START');
  assert.equal(f.getView().notice, null);
});

test('再読み込みで抽選は変わらない（練習選択）: 同じ練習でも別の練習でも、結果が同じ', () => {
  const a = newFlow(5);
  run(a, 'START');
  const p = json(a.getPersisted());
  const viaReload = menuId => run(createFlow(() => 999, json(p)), 'CONTINUE', A('TRAIN', { menuId })).getView();
  const direct = run(a, A('TRAIN', { menuId: 'batting' })).getView();
  const same = viaReload('batting');
  assert.deepEqual(same.trained, direct.trained);
  assert.equal(same.state.rngState, direct.state.rngState);
  assert.equal(viaReload('defense').trained.resultId, direct.trained.resultId);     // メニューを変えても、段階は同じ
  assert.equal(viaReload('pitching').trained.resultId, direct.trained.resultId);
});

test('再読み込みで結果は変わらない（練習結果・試合結果）', () => {
  const a = newFlow(8);
  run(a, 'START', A('TRAIN', { menuId: 'batting' }));
  const b = createFlow(() => 999, json(a.getPersisted()));
  run(b, 'CONTINUE');
  assert.equal(b.getView().screen, 'trained');
  assert.deepEqual(b.getView().trained, a.getView().trained);
  run(a, 'PLAY'); run(b, 'PLAY');
  assert.deepEqual(b.getView().match, a.getView().match);
  assert.deepEqual(b.getView().state, a.getView().state);
});

test('EXPORT は backup でだけ働き、exportText がチームの書き出しと一致する', () => {
  const f = run(newFlow(), 'START', A('TRAIN', { menuId: 'batting' }), 'PLAY', 'NEXT');
  assert.equal(f.dispatch(A('EXPORT')), false);
  run(f, 'TITLE', 'BACKUP');
  assert.equal(f.getView().screen, 'backup');
  assert.equal(f.getView().exportText, null);
  assert.equal(f.dispatch(A('EXPORT')), true);
  assert.equal(f.getView().exportText, exportTeam(f.getView().state.team));
  run(f, 'BACK');
  assert.equal(f.getView().exportText, null);
});

test('IMPORT_CHECK: 不正な文字列は notice が入って backup のまま、チームは変わらず、importText が残る', () => {
  const f = run(newFlow(), 'BACKUP');
  const team = f.getView().state.team;
  assert.equal(f.dispatch(A('IMPORT_CHECK', { text: 'abc' })), true);
  const v = f.getView();
  assert.equal(v.screen, 'backup');
  assert.match(v.notice, /形式/);
  assert.equal(v.importText, 'abc');
  assert.deepEqual(v.state.team, team);
  // 文字列でない text は受け付けない
  for (const text of [123, null, undefined, {}, ['a']]) assert.equal(f.dispatch(A('IMPORT_CHECK', { text })), false);
  // 長すぎる文字列は、読み取りに進まず断る
  assert.equal(f.dispatch(A('IMPORT_CHECK', { text: 'a'.repeat(IMPORT_MAX_CHARS + 1) })), true);
  assert.match(f.getView().notice, /長すぎ/);
  assert.equal(f.getView().screen, 'backup');
  assert.equal(f.getView().importText, '');
});

test('IMPORT: 確認画面でやめれば何も変わらず、置き換えるとチームだけが変わる', () => {
  const f = run(newFlow(), 'START', A('TRAIN', { menuId: 'defense' }), 'PLAY', 'NEXT', 'TITLE', 'BACKUP');
  const before = f.getView().state;
  run(f, IMPORT_OK);
  let v = f.getView();
  assert.equal(v.screen, 'confirmImport');
  assert.deepEqual(v.pendingImport, applyTraining(createOwnTeam(), 'batting', 3));
  run(f, 'IMPORT_NO');
  v = f.getView();
  assert.equal(v.screen, 'backup');
  assert.equal(v.pendingImport, null);
  assert.deepEqual(v.state, before);
  run(f, IMPORT_OK, 'IMPORT_YES');
  v = f.getView();
  assert.equal(v.screen, 'title');
  assert.deepEqual(v.state.team, applyTraining(createOwnTeam(), 'batting', 3));
  assert.deepEqual(v.state.record, before.record);
  assert.equal(v.state.rngState, before.rngState);
  assert.equal(v.resume, 'training');
  assert.equal(v.trained, null);
  assert.equal(v.match, null);
  assert.match(v.notice, /読み込みました/);
  assert.equal(v.importText, '');
});

test('未開始（resume が null）で読み込むと、resume が training になり、保存される状態になる', () => {
  const f = run(newFlow(), 'BACKUP', IMPORT_OK, 'IMPORT_YES');
  assert.equal(f.getView().resume, 'training');
  assert.deepEqual(f.getPersisted().state.team, applyTraining(createOwnTeam(), 'batting', 3));
});

test('消去: ERASE_NO で何も変わらず、ERASE_YES で初期状態（resume が null）に戻る', () => {
  const seeds = [1, 2]; let i = 0;
  const f = createFlow(() => seeds[i++]);
  run(f, 'START', A('TRAIN', { menuId: 'batting' }), 'PLAY', 'NEXT', 'TITLE');
  assert.equal(f.dispatch(A('ERASE_ASK')), false);          // backup 以外では出ない
  run(f, 'BACKUP');
  const before = f.getView().state;
  run(f, 'ERASE_ASK');
  assert.equal(f.getView().screen, 'confirmErase');
  run(f, 'ERASE_NO');
  assert.equal(f.getView().screen, 'backup');
  assert.deepEqual(f.getView().state, before);
  run(f, 'ERASE_ASK', 'ERASE_YES');
  const v = f.getView();
  assert.equal(v.screen, 'title');
  assert.equal(v.resume, null);
  assert.equal(f.getPersisted(), null);
  assert.deepEqual(v.state.record, { win: 0, lose: 0, draw: 0 });
  assert.deepEqual(v.state.team, createOwnTeam());
  assert.equal(v.state.rngState, createRng(2).getState());
  assert.match(v.notice, /消しました/);
});

test('各画面で受け付ける操作は表のとおりで、それ以外はすべて無視され、状態が変わらない', () => {
  const ALL = [...['START', 'CONTINUE', 'NEW_ASK', 'NEW_NO', 'NEW_YES', 'BACKUP', 'BACK', 'EXPORT', 'IMPORT_NO', 'IMPORT_YES',
    'ERASE_ASK', 'ERASE_NO', 'ERASE_YES', 'PLAY', 'NEXT', 'TITLE'].map(t => A(t)), IMPORT_OK, A('TRAIN', { menuId: 'batting' })];
  const screens = {
    'タイトル（未開始）': { path: [], allow: ['START', 'BACKUP'] },
    'タイトル（保存あり）': { path: ['START', 'TITLE'], allow: ['CONTINUE', 'NEW_ASK', 'BACKUP'] },
    '練習選択': { path: ['START'], allow: ['TRAIN', 'TITLE'] },
    '練習結果': { path: ['START', A('TRAIN', { menuId: 'batting' })], allow: ['PLAY'] },
    '試合結果': { path: ['START', A('TRAIN', { menuId: 'batting' }), 'PLAY'], allow: ['NEXT', 'TITLE'] },
    'はじめからの確認': { path: ['START', 'TITLE', 'NEW_ASK'], allow: ['NEW_YES', 'NEW_NO'] },
    'バックアップ': { path: ['BACKUP'], allow: ['BACK', 'EXPORT', 'IMPORT_CHECK', 'ERASE_ASK'] },
    '読み込みの確認': { path: ['BACKUP', IMPORT_OK], allow: ['IMPORT_YES', 'IMPORT_NO'] },
    '消去の確認': { path: ['BACKUP', 'ERASE_ASK'], allow: ['ERASE_YES', 'ERASE_NO'] },
  };
  for (const [label, { path, allow }] of Object.entries(screens)) {
    for (const a of ALL) {
      const f = run(newFlow(), ...path);
      const before = snap(f);
      const ok = f.dispatch(a);
      assert.equal(ok, allow.includes(a.type), `${label} / ${a.type}`);
      if (!ok) assert.equal(snap(f), before, `${label} / ${a.type}`);
    }
  }
});
