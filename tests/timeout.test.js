// 時間切れの部品。保存先やブラウザの確認が応答しなくても、画面が出ないままにならないための道具。
import test from 'node:test';
import assert from 'node:assert/strict';
import { withTimeout, orFallback } from '../js/timeout.js';

const never = () => new Promise(() => {});
const later = (ms, v) => new Promise(r => setTimeout(() => r(v), ms));
const laterReject = (ms, e) => new Promise((_, rej) => setTimeout(() => rej(e), ms));

test('withTimeout: 時間内に終われば、その値を返す', async () => {
  assert.equal(await withTimeout(later(5, 'ok'), 200), 'ok');
});

test('withTimeout: 時間内に失敗すれば、その失敗をそのまま返す（時間切れ扱いにしない）', async () => {
  const err = new Error('元の失敗');
  await assert.rejects(withTimeout(laterReject(5, err), 200), e => e === err);
});

test('withTimeout: 応答がなければ、時間切れで失敗する', async () => {
  const t0 = Date.now();
  await assert.rejects(withTimeout(never(), 30), /応答がありません/);
  assert.ok(Date.now() - t0 < 1000);
});

test('withTimeout: 時間切れのあとに終わっても、何も起きない（二重に決着しない）', async () => {
  const p = later(60, 'late');
  await assert.rejects(withTimeout(p, 20));
  assert.equal(await p, 'late');   // 元の約束はそのまま終わる。例外は出ない
});

test('orFallback: 成功ならその値、失敗・時間切れなら代わりの値', async () => {
  assert.equal(await orFallback(later(5, 'v'), 200, 'f'), 'v');
  assert.equal(await orFallback(laterReject(5, new Error('x')), 200, 'f'), 'f');
  assert.equal(await orFallback(never(), 30, 'f'), 'f');
});

test('orFallback: 同期的に例外を出す関数を渡されても、代わりの値を返す', async () => {
  assert.equal(await orFallback(() => { throw new Error('sync'); }, 30, 'f'), 'f');
  assert.equal(await orFallback(() => later(5, 'v'), 200, 'f'), 'v');
});
