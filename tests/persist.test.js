import test from 'node:test';
import assert from 'node:assert/strict';
import {
  toSaveText, parseSave, createMemoryBackend, createSaveStore, persistAfter, SAVE_KEY, RESCUE_KEY,
} from '../js/persist.js';
import { samplePersisted } from './helpers.js';

const RESUMES = ['training', 'trained', 'match'];
// 保存文字列のJSONを、関数で書き換えた文字列にする
const mut = (text, fn) => { const o = JSON.parse(text); fn(o); return JSON.stringify(o); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

test('保存して読み込むと同じになる（練習選択・練習結果・試合結果）', () => {
  for (const resume of RESUMES) {
    const p = samplePersisted(resume);
    const r = parseSave(toSaveText(p));
    assert.equal(r.ok, true, resume);
    assert.deepEqual(r.persisted, p, resume);
  }
});
test('保存データの外側の形と、保存する項目', () => {
  const p = { ...samplePersisted('trained'), notice: '保存しない', pendingImport: { x: 1 } };
  const o = JSON.parse(toSaveText(p));
  assert.equal(o.app, 'haiiro-ground');
  assert.equal(o.saveVersion, 1);
  assert.deepEqual(Object.keys(o.persisted).sort(), ['match', 'resume', 'state', 'trained']);
});
test('壊れた入力は corrupt', () => {
  const good = toSaveText(samplePersisted('training'));
  const inputs = ['', 'x', '{', 'null', '[]', '{}', '5',
    mut(good, o => { o.app = 'other'; }),
    mut(good, o => { delete o.persisted; }),
    mut(good, o => { delete o.saveVersion; }),
    mut(good, o => { o.saveVersion = 'x'; })];
  for (const t of inputs) {
    const r = parseSave(t);
    assert.equal(r.ok, false, t.slice(0, 30));
    assert.equal(r.code, 'corrupt');
    assert.match(r.message, /[\u3040-\u30ff\u4e00-\u9fff]/);
  }
});
test('新しい版（saveVersion 2）は newer', () => {
  const r = parseSave(mut(toSaveText(samplePersisted('training')), o => { o.saveVersion = 2; }));
  assert.equal(r.ok, false);
  assert.equal(r.code, 'newer');
  assert.match(r.message, /新しい版/);
});
test('古い版は移行されてから読まれる', () => {
  const p = samplePersisted('trained');
  // 版1では resume が resumeScreen という名前だった、という想定
  const old = mut(toSaveText(p), o => { o.persisted.resumeScreen = o.persisted.resume; delete o.persisted.resume; });
  const opts = { current: 2, migrations: { 1: d => {
    const { resumeScreen, ...rest } = d.persisted;
    return { ...d, persisted: { ...rest, resume: resumeScreen } };
  } } };
  const r = parseSave(old, opts);
  assert.equal(r.ok, true);
  assert.deepEqual(r.persisted, p);
  assert.equal(parseSave(old).ok, false);   // 移行の手順がなければ読めない
});
test('項目の検証: 乱数の状態・戦績・チーム・resume', () => {
  const good = toSaveText(samplePersisted('trained'));
  const cases = {
    '乱数が-1': o => { o.persisted.state.rngState = -1; },
    '乱数が小数': o => { o.persisted.state.rngState = 1.5; },
    '乱数が2の32乗': o => { o.persisted.state.rngState = 2 ** 32; },
    '乱数が文字列': o => { o.persisted.state.rngState = '1'; },
    '戦績が負': o => { o.persisted.state.record.win = -1; },
    '戦績が小数': o => { o.persisted.state.record.lose = 0.5; },
    '戦績の欠け': o => { delete o.persisted.state.record.draw; },
    'チームが不正': o => { o.persisted.state.team.players.pop(); },
    'stateの版が違う': o => { o.persisted.state.version = 2; },
    'resumeがtitle': o => { o.persisted.resume = 'title'; },
    'resumeが未知': o => { o.persisted.resume = 'x'; },
    'resumeがnull': o => { o.persisted.resume = null; },
  };
  for (const [label, fn] of Object.entries(cases)) {
    const r = parseSave(mut(good, fn));
    assert.equal(r.ok, false, label);
    assert.equal(r.code, 'corrupt', label);
  }
});
test('練習結果・試合結果が不正なら、練習選択に落ちる。練習選択なら結果は捨てる', () => {
  const trainedBad = parseSave(mut(toSaveText(samplePersisted('trained')), o => { o.persisted.trained.gain = -1; }));
  assert.equal(trainedBad.ok, true);
  assert.equal(trainedBad.persisted.resume, 'training');
  assert.equal(trainedBad.persisted.trained, null);
  assert.equal(trainedBad.persisted.match, null);

  const matchBad = parseSave(mut(toSaveText(samplePersisted('match')), o => { o.persisted.match.innings.away.pop(); }));
  assert.equal(matchBad.ok, true);
  assert.equal(matchBad.persisted.resume, 'training');
  assert.equal(matchBad.persisted.match, null);

  const extra = parseSave(mut(toSaveText(samplePersisted('match')), o => { o.persisted.resume = 'training'; }));
  assert.equal(extra.persisted.resume, 'training');
  assert.equal(extra.persisted.trained, null);
  assert.equal(extra.persisted.match, null);

  const stale = parseSave(mut(toSaveText(samplePersisted('match')), o => { o.persisted.resume = 'trained'; }));
  assert.equal(stale.persisted.resume, 'trained');     // 練習結果が正しければ、そのまま練習結果の画面
  assert.equal(stale.persisted.match, null);           // 練習結果の画面に、試合結果は要らない
});
test('練習結果の各項目の検証', () => {
  const good = toSaveText(samplePersisted('trained'));
  const bad = {
    '未知のメニュー': o => { o.persisted.trained.menuId = 'nothing'; },
    '増分が小数': o => { o.persisted.trained.gain = 1.5; },
    '増分が文字列': o => { o.persisted.trained.gain = '1'; },
    'ラベルが文字列でない': o => { o.persisted.trained.label = 5; },
    'ラベルが長すぎる': o => { o.persisted.trained.label = 'あ'.repeat(21); },
    '練習前のチームが不正': o => { o.persisted.trained.before.players = []; },
    '練習後のチームが不正': o => { delete o.persisted.trained.after; },
  };
  for (const [label, fn] of Object.entries(bad)) {
    assert.equal(parseSave(mut(good, fn)).persisted.resume, 'training', label);
  }
  // 確率表の名前や増分を調整しても、古い保存が読めなくなってはいけない
  const tuned = parseSave(mut(good, o => {
    o.persisted.trained.resultId = 'legend'; o.persisted.trained.label = '伝説'; o.persisted.trained.gain = 7;
  }));
  assert.equal(tuned.persisted.resume, 'trained');
  assert.equal(tuned.persisted.trained.label, '伝説');
});
test('試合結果の各項目の検証', () => {
  const good = toSaveText(samplePersisted('match'));
  const bad = {
    '得点が負': o => { o.persisted.match.score.away = -1; },
    'イニングが短い': o => { o.persisted.match.innings.home.pop(); },
    'イニングに小数': o => { o.persisted.match.innings.home[0] = 0.5; },
    '勝敗が未知': o => { o.persisted.match.winner = 'x'; },
    '場面が配列でない': o => { o.persisted.match.highlights = 'x'; },
    '場面に文字列でないもの': o => { o.persisted.match.highlights = [5]; },
    '場面が長すぎる': o => { o.persisted.match.highlights = ['あ'.repeat(31)]; },
  };
  for (const [label, fn] of Object.entries(bad)) {
    assert.equal(parseSave(mut(good, fn)).persisted.resume, 'training', label);
  }
});
test('記憶上の入れ物: 無いキーは null、set した値が返り、remove で消える', async () => {
  const b = createMemoryBackend({ a: '1' });
  assert.equal(await b.get('a'), '1');
  assert.equal(await b.get('none'), null);
  await b.set('k', 'v');
  assert.equal(await b.get('k'), 'v');
  await b.remove('k');
  assert.equal(await b.get('k'), null);
});
test('store.load: 保存がなければ none、あれば ok', async () => {
  const b = createMemoryBackend();
  const store = createSaveStore(b);
  assert.deepEqual(await store.load(), { status: 'none' });
  const p = samplePersisted('match');
  await store.save(p);
  const r = await store.load();
  assert.equal(r.status, 'ok');
  assert.deepEqual(r.persisted, p);
});
test('store.load: 壊れた保存は failed になり、元の文字列が rescue に残り、save は消えない', async () => {
  const b = createMemoryBackend({ [SAVE_KEY]: '{壊れた' });
  const r = await createSaveStore(b).load();
  assert.equal(r.status, 'failed');
  assert.equal(r.code, 'corrupt');
  assert.match(r.message, /[\u3040-\u30ff\u4e00-\u9fff]/);
  assert.equal(await b.get(RESCUE_KEY), '{壊れた');
  assert.equal(await b.get(SAVE_KEY), '{壊れた');
});
test('store.load: 新しい版の保存も failed（newer）になり、元の文字列が rescue に残る', async () => {
  const text = mut(toSaveText(samplePersisted('training')), o => { o.saveVersion = 9; });
  const b = createMemoryBackend({ [SAVE_KEY]: text });
  const r = await createSaveStore(b).load();
  assert.equal(r.status, 'failed');
  assert.equal(r.code, 'newer');
  assert.equal(await b.get(RESCUE_KEY), text);
});
test('store.clear: save と rescue の両方が消える', async () => {
  const b = createMemoryBackend({ [SAVE_KEY]: 'a', [RESCUE_KEY]: 'b' });
  await createSaveStore(b).clear();
  assert.equal(await b.get(SAVE_KEY), null);
  assert.equal(await b.get(RESCUE_KEY), null);
});
test('保存の順序: 1回目の書き込みを遅らせても、最後に残るのは2回目の内容', async () => {
  const inner = createMemoryBackend();
  let n = 0;
  const slow = { ...inner, async set(k, t) { await sleep(n++ === 0 ? 40 : 0); return inner.set(k, t); } };
  const store = createSaveStore(slow);
  const p1 = samplePersisted('training'), p2 = samplePersisted('match');
  await Promise.all([store.save(p1), store.save(p2)]);
  assert.deepEqual(parseSave(await inner.get(SAVE_KEY)).persisted, p2);
});
test('保存の内容は、save を呼んだ時点のもの', async () => {
  const inner = createMemoryBackend();
  const slow = { ...inner, async set(k, t) { await sleep(20); return inner.set(k, t); } };
  const p = samplePersisted('training');
  const done = createSaveStore(slow).save(p);
  p.state.record.win = 99;               // 保存が終わる前に、元のオブジェクトが変わっても
  await done;
  assert.equal(parseSave(await inner.get(SAVE_KEY)).persisted.state.record.win, 0);
});
test('書き込みが失敗すると save は reject し、次の save は成功する', async () => {
  const inner = createMemoryBackend();
  let fail = true;
  const flaky = { ...inner, async set(k, t) { if (fail) throw new Error('容量不足'); return inner.set(k, t); } };
  const store = createSaveStore(flaky);
  await assert.rejects(store.save(samplePersisted('training')), /容量不足/);
  fail = false;
  await store.save(samplePersisted('match'));
  assert.equal(parseSave(await inner.get(SAVE_KEY)).persisted.resume, 'match');
});
test('persistAfter: ERASE_YES は clear、persisted が null なら何も書かない、それ以外は save', async () => {
  const calls = [];
  const store = { save: async p => { calls.push(['save', p.resume]); }, clear: async () => { calls.push(['clear']); } };
  await persistAfter(store, samplePersisted('training'), { type: 'ERASE_YES' });
  await persistAfter(store, null, { type: 'BACKUP' });
  await persistAfter(store, samplePersisted('trained'), { type: 'TRAIN' });
  assert.deepEqual(calls, [['clear'], ['save', 'trained']]);
});

test('段階3b: 保存の中に試合の打席の記録（log）が紛れていても、読み込み時に捨てられる', () => {
  const p = samplePersisted('match');
  const o = JSON.parse(toSaveText(p));
  o.persisted.match.log = [{ n: 1, result: 'HR' }];
  const r = parseSave(JSON.stringify(o));
  assert.equal(r.ok, true);
  assert.equal(Object.prototype.hasOwnProperty.call(r.persisted.match, 'log'), false);
  assert.deepEqual(r.persisted.match, p.match);
});
