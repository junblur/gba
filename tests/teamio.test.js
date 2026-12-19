import test from 'node:test';
import assert from 'node:assert/strict';
import { exportTeam, importTeam, TEAM_EXPORT_VERSION } from '../js/teamio.js';
import { encodeExport } from '../js/codec.js';
import { createOwnTeam } from '../js/data.js';
import { applyTraining } from '../js/training.js';
import { deepFreeze } from './helpers.js';

const trainedTeam = () => applyTraining(applyTraining(createOwnTeam(), 'batting', 3), 'pitching', 1);

test('書き出して読み込むと、同じチームに戻る（初期チームと、練習後のチーム）', () => {
  for (const team of [createOwnTeam(), trainedTeam()]) {
    const r = importTeam(exportTeam(team));
    assert.equal(r.ok, true);
    assert.deepEqual(r.team, team);
  }
});
test('書き出しは毎回同じ文字列になり、読み込んで書き出し直しても変わらない', () => {
  const s = exportTeam(trainedTeam());
  assert.equal(exportTeam(trainedTeam()), s);
  assert.equal(exportTeam(importTeam(s).team), s);
});
test('貼り付けで改行・空白が混ざっても読める', () => {
  const s = exportTeam(trainedTeam());
  const r = importTeam(`\n  ${s.match(/.{1,50}/g).join('\n ')}  \n`);
  assert.equal(r.ok, true);
  assert.deepEqual(r.team, trainedTeam());
});
test('別の種類は kind、新しい版は newer、版が欠けているか不正なら unknown', () => {
  const team = createOwnTeam();
  assert.equal(importTeam(encodeExport({ kind: 'save', version: 1, team })).code, 'kind');
  assert.equal(importTeam(encodeExport({ version: 1, team })).code, 'kind');
  const newer = importTeam(encodeExport({ kind: 'team', version: TEAM_EXPORT_VERSION + 1, team }));
  assert.equal(newer.code, 'newer');
  assert.match(newer.message, /新しい版/);
  for (const version of [undefined, 0, 1.5, '1', null]) {
    assert.equal(importTeam(encodeExport({ kind: 'team', version, team })).code, 'unknown', String(version));
  }
});
test('外側が正しくても、チームの中身が不正なら team', () => {
  const team = createOwnTeam();
  team.players[0].stats.contact = 100;
  const r = importTeam(encodeExport({ kind: 'team', version: 1, team }));
  assert.equal(r.ok, false);
  assert.equal(r.code, 'team');
});
test('文字列のエラーは、そのまま code と message で返る', () => {
  assert.equal(importTeam('').code, 'empty');
  assert.equal(importTeam('abc').code, 'format');
  const s = exportTeam(createOwnTeam());
  assert.equal(importTeam(s.slice(0, -3)).ok, false);
});
test('exportTeam: 不正なチームは例外。凍結したチームは書き出せる', () => {
  const bad = createOwnTeam(); bad.players.pop();
  assert.throws(() => exportTeam(bad));
  assert.equal(typeof exportTeam(deepFreeze(createOwnTeam())), 'string');
});
