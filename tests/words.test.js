// 言葉づかい版（画面の言葉を旧日本軍風にした版）の試験。
// 画面に出る言葉が新しい言葉になっていること、旧語が残らないこと、保存データの古い文字に引きずられないことを確かめる。
import test from 'node:test';
import assert from 'node:assert/strict';
import { setupUi, samplePersisted } from './helpers.js';
import { TRAINING_TABLE, TRAINING_MENUS } from '../js/config.js';
import { createInitialState, createOpponentTeam } from '../js/data.js';
import { createRng } from '../js/rng.js';
import { playGame } from '../js/match.js';
import { buildTimeline } from '../js/timeline.js';

// 画面に出てはいけない旧語（段階3c v2までの言葉）
const OLD_WORDS = ['練習', 'チーム', 'ランナー', '2倍速', '1倍速', 'タイトルへ', 'はじめ', 'つづき', 'とばす', '野営地', '大成功', '失敗！'];
const noOldWords = (html, where) => {
  for (const w of OLD_WORDS) assert.ok(!html.includes(w), `${where}に旧語「${w}」が残っている`);
};

// 偽の再生（画面だけ見たいので、何もしない）
const fakeReplay = () => ({ start() {}, skip() {}, stop() {}, setSpeed() {}, redraw() {} });

test('訓練の結果の言葉: 大成功→会心、成功→成果、失敗→不首尾', () => {
  const byId = Object.fromEntries(TRAINING_TABLE.map(r => [r.id, r.label]));
  assert.deepEqual(byId, { great: '会心', good: '成果', fail: '不首尾' });
});

test('訓練メニューの言葉: 打撃訓練・走塁・守備訓練・投球訓練', () => {
  assert.deepEqual(Object.values(TRAINING_MENUS).map(m => m.label), ['打撃訓練', '走塁・守備訓練', '投球訓練']);
});

test('訓練の結果の画面は、保存された古い言葉（大成功）ではなく、いまの言葉（会心）を出す', () => {
  const persisted = samplePersisted('trained');
  persisted.trained.resultId = 'great';
  persisted.trained.label = '大成功';          // 古い版で保存された文字
  const { root, steps } = setupUi({ persisted });
  steps('CONTINUE');
  const html = root.innerHTML;
  assert.match(html, /会心！/);
  assert.ok(!html.includes('大成功'));
});

test('訓練の結果の画面: 古い保存に結果の印（resultId）が表の外のものでも、保存された文字を出して落ちない', () => {
  const persisted = samplePersisted('trained');
  persisted.trained.resultId = 'unknown';
  persisted.trained.label = '不明の結果';
  const { root, steps } = setupUi({ persisted });
  steps('CONTINUE');
  assert.match(root.innerHTML, /不明の結果/);
});

test('試合結果の判定の言葉: 勝利・敗北・引き分け', () => {
  const expected = { away: '勝利', home: '敗北', draw: '引き分け' };
  for (const [winner, word] of Object.entries(expected)) {
    const persisted = samplePersisted('match');
    persisted.match.winner = winner;
    const { root, steps } = setupUi({ persisted });
    steps('CONTINUE');
    assert.match(root.innerHTML, new RegExp(`class="result-label">${word}<`), `${winner} → ${word}`);
  }
});

test('得点板の行の名前は「自」「他」。注記も「他」', () => {
  const { root, steps } = setupUi({ persisted: samplePersisted('match') });
  steps('CONTINUE');
  const html = root.innerHTML;
  assert.match(html, /<td>自<\/td>/);
  assert.match(html, /<td>他<\/td>/);
  assert.ok(!html.includes('<td>相</td>'));
  assert.match(html, /自: .*（表）／他: .*（裏）/);
});

test('両方とも無得点の試合の文言は「両部隊とも、得点なし。」', () => {
  const persisted = samplePersisted('match');
  persisted.match.highlights = [];
  const { root, steps } = setupUi({ persisted });
  steps('CONTINUE');
  assert.match(root.innerHTML, /両部隊とも、得点なし。/);
});

test('どの画面にも、旧語が出ない（タイトル、確認、控え、訓練、結果、再生）', () => {
  // 未開始のタイトル
  noOldWords(setupUi().root.innerHTML, '未開始のタイトル');
  // 保存ありのタイトル → 入隊し直す確認
  const started = setupUi({ persisted: samplePersisted('training') });
  noOldWords(started.root.innerHTML, '保存ありのタイトル');
  started.steps('NEW_ASK');
  noOldWords(started.root.innerHTML, '入隊し直す確認');
  // 控え（バックアップ）→ 書き出し → 消去の確認
  const backup = setupUi();
  backup.steps('BACKUP', 'EXPORT');
  noOldWords(backup.root.innerHTML, '控え（書き出し後）');
  backup.steps('ERASE_ASK');
  noOldWords(backup.root.innerHTML, '消去の確認');
  // 訓練、訓練の結果、試合の結果
  const play = setupUi();
  play.steps('START');
  noOldWords(play.root.innerHTML, '訓練の画面');
  play.steps(['TRAIN', 'batting']);
  noOldWords(play.root.innerHTML, '訓練の結果');
  play.steps('PLAY');
  noOldWords(play.root.innerHTML, '試合の結果');
  // 再生の画面
  const replay = setupUi({ makeReplay: fakeReplay });
  replay.steps('START', ['TRAIN', 'batting'], 'PLAY');
  assert.match(replay.root.innerHTML, /data-replay/);
  noOldWords(replay.root.innerHTML, '再生の画面');
});

test('訓練の画面の言葉: 「訓練を1つ選ぶと、そのあと試合です。」と「営門へ」', () => {
  const { root, steps } = setupUi({ persisted: samplePersisted('training') });
  steps('CONTINUE');
  assert.match(root.innerHTML, /訓練を1つ選ぶと、そのあと試合です。/);
  assert.match(root.innerHTML, /営門へ/);
});

test('絵の説明文（aria-label）も新しい言葉: 宿営地、訓練の結果', () => {
  const t = setupUi({ persisted: samplePersisted('training') });
  t.steps('CONTINUE');
  assert.match(t.root.innerHTML, /宿営地に立つ主人公/);
  const r = setupUi({ persisted: samplePersisted('trained') });
  r.steps('CONTINUE');
  assert.match(r.root.innerHTML, /訓練の結果に応じた主人公の表情/);
});

test('再生の文字: 名前が渡されないときの呼び名は「自軍」「他部隊」', () => {
  const log = playGame(createInitialState(3).team, createOpponentTeam(), createRng(3)).log;
  const tl = buildTimeline(log);
  const bodies = [];
  for (let t = 0; t <= tl.duration; t += 0.05) bodies.push(tl.frameAt(t).caption.body);
  assert.ok(bodies.some(b => b.startsWith('自軍 ')), '自軍の打者');
  assert.ok(bodies.some(b => b.startsWith('他部隊 ')), '他部隊の打者');
  assert.ok(!bodies.some(b => b.startsWith('相手 ')), '旧語「相手」は出ない');
});

test('題名の下の版の表示は「GBA風UI版 v1」', () => {
  const { root } = setupUi();
  assert.match(root.innerHTML, /GBA風UI版 v1/);
  assert.ok(!root.innerHTML.includes('段階3c 試作'));
});
