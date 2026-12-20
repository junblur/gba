import test from 'node:test';
import assert from 'node:assert/strict';
import { setupUi, samplePersisted, flush } from './helpers.js';
import { exportTeam } from '../js/teamio.js';
import { createOwnTeam } from '../js/data.js';

// ---- 段階1から: 連打で、次の画面のボタンを押さない ----

test('画面が切り替わった直後のタップは無視される（連打で次の画面のボタンを押さない）', () => {
  const { root, setTime } = setupUi();
  root.tap('START');
  assert.match(root.innerHTML, /打撃訓練/);
  setTime(100);                       // 切り替えの直後（ロック中）
  root.tap('TRAIN', 'batting');
  assert.match(root.innerHTML, /打撃訓練/);   // 訓練選択のまま
  assert.doesNotMatch(root.innerHTML, /試合へ/);
});
test('ロックが切れたあとのタップは受け付けられる', () => {
  const { root, setTime } = setupUi();
  root.tap('START');
  setTime(500);
  root.tap('TRAIN', 'batting');
  assert.match(root.innerHTML, /試合へ/);
});
test('試合へ進んだ直後の連打で、営門へ戻らない', () => {
  const { root, setTime } = setupUi();
  root.tap('START'); setTime(500);
  root.tap('TRAIN', 'batting'); setTime(1000);
  root.tap('PLAY');
  assert.match(root.innerHTML, /次の訓練へ/);
  setTime(1050);
  root.tap('TITLE');                  // 直後の誤タップ
  assert.match(root.innerHTML, /次の訓練へ/);   // 試合結果のまま
});

// ---- 段階2: タイトル・確認・バックアップ ----

test('タイトル（未開始）: 入隊・バックアップがあり、原隊復帰はない', () => {
  const { root } = setupUi();
  assert.match(root.innerHTML, /入隊/);
  assert.match(root.innerHTML, /バックアップ/);
  assert.doesNotMatch(root.innerHTML, /原隊復帰/);
});
test('タイトル（保存あり）: 原隊復帰・入隊し直す・戦績が出る。notice も出る', () => {
  const persisted = samplePersisted('match');
  const r = persisted.state.record;
  const { root } = setupUi({ persisted, notice: '前回のデータは読み込めませんでした。' });
  assert.match(root.innerHTML, /原隊復帰/);
  assert.match(root.innerHTML, /入隊し直す/);
  assert.doesNotMatch(root.innerHTML, /data-action="START"/);   // 開始の「入隊」ボタンは出ない（「入隊し直す」は出る）
  assert.ok(root.innerHTML.includes(`戦績 ${r.win}勝${r.lose}敗${r.draw}分`));
  assert.match(root.innerHTML, /前回のデータは読み込めませんでした。/);
});
test('入隊し直す: 1回のタップでは消えない（確認画面になり、状態が変わらない）。「やめる」が先に並ぶ', () => {
  const persisted = samplePersisted('match');
  const { root, flow } = setupUi({ persisted });
  root.tap('NEW_ASK');
  assert.equal(flow.getView().screen, 'confirmNew');
  assert.deepEqual(flow.getView().state, persisted.state);
  const html = root.innerHTML;
  assert.ok(html.indexOf('やめる') > -1 && html.indexOf('やめる') < html.indexOf('消して、入隊し直す'));
});
test('確認画面に切り替わった直後の連打（NEW_YES）は無視される', () => {
  const persisted = samplePersisted('match');
  const { root, flow, setTime } = setupUi({ persisted });
  root.tap('NEW_ASK'); setTime(50);
  root.tap('NEW_YES');
  assert.equal(flow.getView().screen, 'confirmNew');
  assert.deepEqual(flow.getView().state, persisted.state);
});
test('書き出し: EXPORT のあと、読み取り専用の textarea に HG. で始まる文字列が入る', () => {
  const { root, steps } = setupUi();
  steps('BACKUP', 'EXPORT');
  assert.match(root.innerHTML, /<textarea[^>]*id="export-text"[^>]*readonly/);
  assert.ok(root.els['#export-text'].value.startsWith('HG.'));
});
test('読み込み: 入力欄の値が IMPORT_CHECK に渡る。正しければ確認画面、不正ならお知らせが出て入力欄の文字が残る', () => {
  const ok = setupUi();
  ok.steps('BACKUP');
  ok.root.els['#import-text'].value = exportTeam(createOwnTeam());
  ok.steps('IMPORT_CHECK');
  assert.equal(ok.flow.getView().screen, 'confirmImport');
  assert.match(ok.root.innerHTML, /この部隊を読み込みますか/);
  assert.match(ok.root.innerHTML, /灰ヶ丘中/);

  const ng = setupUi();
  ng.steps('BACKUP');
  ng.root.els['#import-text'].value = 'abc';
  ng.steps('IMPORT_CHECK');
  assert.equal(ng.flow.getView().screen, 'backup');
  assert.match(ng.root.innerHTML, /形式/);
  assert.equal(ng.root.els['#import-text'].value, 'abc');
});
test('書き出しを押しても、貼り付けて入力中の文字は消えない', () => {
  const { root, steps } = setupUi();
  steps('BACKUP');
  root.els['#import-text'].value = '貼り付け中の文字';
  steps('EXPORT');
  assert.equal(root.els['#import-text'].value, '貼り付け中の文字');
});
test('HTMLの記号は文字として表示される（部隊名、お知らせ、入力欄）', () => {
  const evil = { ...createOwnTeam(), name: '<img src=x>' };
  const a = setupUi();
  a.steps('BACKUP');
  a.root.els['#import-text'].value = exportTeam(evil);
  a.steps('IMPORT_CHECK');
  assert.match(a.root.innerHTML, /&lt;img src=x&gt;/);
  assert.doesNotMatch(a.root.innerHTML, /<img/);

  const b = setupUi({ notice: '<b>お知らせ</b>' });
  assert.match(b.root.innerHTML, /&lt;b&gt;お知らせ&lt;\/b&gt;/);
  assert.doesNotMatch(b.root.innerHTML, /<b>/);

  const c = setupUi();
  c.steps('BACKUP');
  c.root.els['#import-text'].value = 'abc</textarea><script>alert(1)</script>';
  c.steps('IMPORT_CHECK');
  assert.doesNotMatch(c.root.innerHTML, /<script/);
  assert.equal(c.root.els['#import-text'].value, 'abc</textarea><script>alert(1)</script>');   // 入力欄には文字として戻る
});

// ---- 保存の連携 ----

test('onChange は、受け付けた操作のあとにだけ呼ばれ、(view, action) が渡る', () => {
  const calls = [];
  const { root, setTime, advance } = setupUi({ onChange: (v, a) => { calls.push([v.screen, a.type]); } });
  root.tap('START');
  setTime(50); root.tap('TRAIN', 'batting');   // ロック中: 無視
  advance(); root.tap('PLAY');                 // 訓練選択で PLAY は受け付けない: 無視
  advance(); root.tap('TRAIN', 'batting');
  assert.deepEqual(calls, [['training', 'START'], ['trained', 'TRAIN']]);
});
test('保存が失敗すると #save-status にお知らせが出て、画面全体は描き直されない', async () => {
  const { root, steps } = setupUi({ onChange: () => Promise.reject(new Error('容量不足')) });
  steps('BACKUP');
  root.tap('EXPORT');                                   // 保存が失敗する操作
  root.els['#import-text'].value = '失敗の通知より前に入力した文字';
  await flush();
  assert.match(root.els['#save-status'].textContent, /自動保存に失敗/);
  assert.equal(root.els['#import-text'].value, '失敗の通知より前に入力した文字');   // 描き直されていない
});
test('保存の失敗表示は、画面を描き直しても残り、次の保存が成功すると消える', async () => {
  const pending = [];
  const { root, steps } = setupUi({ onChange: () => pending.shift() });
  pending.push(Promise.reject(new Error('x')));
  steps('BACKUP');
  await flush();
  assert.match(root.els['#save-status'].textContent, /自動保存に失敗/);
  pending.push(new Promise(() => {}));                  // 次の保存は、まだ終わらない
  steps('BACK');                                        // 画面が描き直されても、失敗の表示は残る
  await flush();
  assert.match(root.els['#save-status'].textContent, /自動保存に失敗/);
  pending.push(Promise.resolve());                      // その次の保存が成功すると、消える
  steps('BACKUP');
  await flush();
  assert.equal(root.els['#save-status'].textContent, '');
});
test('onChange が同期的に例外を出しても、画面は進み、保存失敗として表示される', async () => {
  const { root, flow } = setupUi({ onChange: () => { throw new Error('同期の失敗'); } });
  root.tap('START');
  await flush();
  assert.equal(flow.getView().screen, 'training');
  assert.match(root.els['#save-status'].textContent, /自動保存に失敗/);
});

// ---- コピーと、保存の保護状況 ----

test('コピー: ボタンで copyText に書き出し文字列が渡り、結果が #copy-status に出る（成功・失敗）', async () => {
  for (const [ok, pattern] of [[true, /コピーしました/], [false, /コピーできませんでした/]]) {
    const copied = [];
    const { root, steps } = setupUi({ copyText: async t => { copied.push(t); return ok; } });
    steps('BACKUP', 'EXPORT');
    root.tapUi('copy');
    await flush();
    assert.equal(copied.length, 1);
    assert.ok(copied[0].startsWith('HG.'));
    assert.match(root.els['#copy-status'].textContent, pattern);
  }
});
test('コピーの処理が例外を出しても、失敗として表示される', async () => {
  const { root, steps } = setupUi({ copyText: async () => { throw new Error('権限なし'); } });
  steps('BACKUP', 'EXPORT');
  root.tapUi('copy');
  await flush();
  assert.match(root.els['#copy-status'].textContent, /コピーできませんでした/);
});
test('バックアップ画面に、保存の保護状況が出る', () => {
  const text = persist => {
    const { root, steps } = setupUi({ env: { persist } });
    steps('BACKUP');
    return root.innerHTML.match(/<p class="muted" id="persist-status">([^<]*)<\/p>/)[1];
  };
  const seen = new Set(['granted', 'denied', 'unsupported', 'unknown'].map(text));
  assert.equal(seen.size, 4);                                  // 4つの状態で、文言がすべて違う
  assert.match(text('granted'), /保護/);
  assert.match(text('denied'), /消える/);
});

// ---- 段階3b: 題名 ----

test('タイトル画面の見出しは「外野戦線異状なし」で、旧題名は出ない', () => {
  const { root } = setupUi();
  assert.match(root.innerHTML, /<h1>外野戦線異状なし<\/h1>/);
  assert.doesNotMatch(root.innerHTML, /灰色/);
  assert.match(root.innerHTML, /人物描き直し版 v3/);
});
