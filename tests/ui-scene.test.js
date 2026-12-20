// 場面の窓（canvas）の組み込みの試験。偽のrootでは描画はされないので、HTMLの印（data-属性）と paint の呼ばれ方を確かめる。
import test from 'node:test';
import assert from 'node:assert/strict';
import { setupUi, makeFakeRoot, samplePersisted } from './helpers.js';
import { createFlow } from '../js/flow.js';
import { mount } from '../js/ui.js';

const sceneTag = html => { const m = html.match(/<canvas class="scene"[^>]*>/); return m ? m[0] : null; };
const attr = (tag, name) => { const m = tag && tag.match(new RegExp(` data-${name}="([^"]*)"`)); return m ? m[1] : null; };
const count = (html, re) => (html.match(re) || []).length;

test('訓練画面に、camp と hero=base の場面が出る。訓練ボタン3つに、batting・defense・pitching の絵の印が付く', () => {
  const { root } = setupUi();
  root.tap('START');
  const tag = sceneTag(root.innerHTML);
  assert.ok(tag, '場面の canvas がない');
  assert.equal(attr(tag, 'scene'), 'camp'); assert.equal(attr(tag, 'hero'), 'base');
  assert.match(tag, /width="240" height="160"/);
  assert.match(tag, /role="img" aria-label="[^"]+"/);
  for (const id of ['batting', 'defense', 'pitching']) {
    assert.match(root.innerHTML, new RegExp(`<button[^>]*data-menu="${id}"[^>]*><canvas class="icon" width="16" height="16" data-icon="${id}" aria-hidden="true"></canvas>`));
  }
  assert.equal(count(root.innerHTML, /data-icon=/g), 3);
});

test('訓練結果は、結果に応じた表情（great→kiai、good→smirk、fail→shock）で、camp の場面', () => {
  for (const [id, face] of [['great', 'kiai'], ['good', 'smirk'], ['fail', 'shock']]) {
    const p = samplePersisted('trained'); p.trained.resultId = id;
    const { root } = setupUi({ persisted: p });
    root.tap('CONTINUE');
    const tag = sceneTag(root.innerHTML);
    assert.equal(attr(tag, 'scene'), 'camp', id); assert.equal(attr(tag, 'hero'), face, id);
    assert.equal(attr(tag, 'opp'), null, id);
  }
});

test('訓練結果の種類が表にないとき（壊れた保存・古い版）は、基本の表情にする', () => {
  for (const id of ['weird', 'constructor', '__proto__']) {
    const p = samplePersisted('trained'); p.trained.resultId = id;
    const { root } = setupUi({ persisted: p });
    root.tap('CONTINUE');
    assert.equal(attr(sceneTag(root.innerHTML), 'hero'), 'base', id);
  }
});

test('試合結果は、field・opp・得点・勝敗に応じた表情（勝ち kiai、負け cry、引き分け base）', () => {
  for (const [winner, face] of [['away', 'kiai'], ['home', 'cry'], ['draw', 'base']]) {
    const p = samplePersisted('match'); p.match.winner = winner; p.match.score = { away: 7, home: 3 };
    const { root } = setupUi({ persisted: p });
    root.tap('CONTINUE');
    const tag = sceneTag(root.innerHTML);
    assert.equal(attr(tag, 'scene'), 'field', winner); assert.equal(attr(tag, 'opp'), '1', winner);
    assert.equal(attr(tag, 'hero'), face, winner);
    assert.equal(attr(tag, 'own'), '7', winner); assert.equal(attr(tag, 'rival'), '3', winner);
  }
});

test('得点が10点以上でも、data-own・data-rival にそのまま入る', () => {
  const p = samplePersisted('match'); p.match.score = { away: 12, home: 10 };
  const { root } = setupUi({ persisted: p });
  root.tap('CONTINUE');
  const tag = sceneTag(root.innerHTML);
  assert.equal(attr(tag, 'own'), '12'); assert.equal(attr(tag, 'rival'), '10');
});

test('タイトル・確認・バックアップ画面の窓には、宿営地の基本の表情の主人公が出る（外枠版から。前は窓がなかった）', () => {
  const { root, advance } = setupUi({ persisted: samplePersisted('training') });
  const camp = () => { const t = sceneTag(root.innerHTML); return t && attr(t, 'scene') === 'camp' && attr(t, 'hero') === 'base'; };
  assert.ok(camp(), '題名');
  root.tap('NEW_ASK'); advance();
  assert.match(root.innerHTML, /入隊し直しますか/); assert.ok(camp(), '入隊し直しの確認');
  root.tap('NEW_NO'); advance();
  root.tap('BACKUP');
  assert.match(root.innerHTML, /バックアップ/); assert.ok(camp(), 'バックアップ');
  assert.equal(count(root.innerHTML, /<canvas class="scene"/g), 1);
});

test('paint は、描き直すたびに root を渡されて呼ばれる（画面遷移3回で、最初の描画と合わせて4回以上）', () => {
  const calls = [];
  const { root, steps } = setupUi({ paint: r => calls.push(r) });
  const first = calls.length;
  assert.ok(first >= 1, '最初の描画でも呼ばれる');
  steps('START', ['TRAIN', 'batting'], 'PLAY');
  assert.ok(calls.length >= first + 3, `呼ばれた回数: ${calls.length}`);
  assert.ok(calls.every(r => r === root));
});

test('受け付けなかった操作（連打のロック中、いまの画面にない操作）では、paint は呼ばれない', () => {
  const calls = [];
  const { root, setTime } = setupUi({ paint: r => calls.push(r) });
  root.tap('START');
  const n = calls.length;
  setTime(100);                                  // ロック中
  root.tap('TRAIN', 'batting');
  assert.equal(calls.length, n);
  setTime(1000);                                 // ロックは切れたが、訓練選択の画面に PLAY はない
  root.tap('PLAY');
  assert.match(root.innerHTML, /打撃訓練/);
  assert.equal(calls.length, n);
});

test('paint が例外を投げても、画面の操作は続く（次のボタンが押せる）', () => {
  const { root, steps } = setupUi({ paint: () => { throw new Error('絵が壊れている'); } });
  steps('START', ['TRAIN', 'batting']);
  assert.match(root.innerHTML, /試合へ/);
  steps('PLAY');
  assert.match(root.innerHTML, /次の訓練へ/);
});

test('paint なしでも、これまでどおり動く', () => {
  const { root, steps } = setupUi();
  steps('START', ['TRAIN', 'batting'], 'PLAY');
  assert.match(root.innerHTML, /次の訓練へ/);
});

test('mount は repaint を返し、呼ぶと paint が1回呼ばれる（画面の大きさが変わったときの描き直し用）', () => {
  const calls = [];
  const root = makeFakeRoot();
  const m = mount(root, createFlow(() => 1, null), { now: () => 0, paint: r => calls.push(r) });
  const n = calls.length;
  m.repaint();
  assert.equal(calls.length, n + 1);
  // paint なしでも repaint は安全
  const m2 = mount(makeFakeRoot(), createFlow(() => 1, null), { now: () => 0 });
  assert.doesNotThrow(() => m2.repaint());
});

test('タイトルに「GBA風UI版 v1」が出る', () => {
  const { root } = setupUi();
  assert.match(root.innerHTML, /GBA風UI版 v1/);
});
