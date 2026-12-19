import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState, createOpponentTeam, createOwnTeam, teamAverages, clampStat, parseTeam } from '../js/data.js';
import { applyTraining } from '../js/training.js';
import { STAT_KEYS } from '../js/config.js';
import { deepFreeze } from './helpers.js';

test('初期状態の形', () => {
  const s = createInitialState(1);
  assert.equal(s.version, 1);
  assert.equal(s.team.players.length, 9);
  assert.deepEqual(s.record, { win: 0, lose: 0, draw: 0 });
  assert.ok(Number.isInteger(s.rngState));
});
test('選手のidは重複せず、能力は1〜99の整数', () => {
  for (const team of [createInitialState(1).team, createOpponentTeam()]) {
    assert.equal(new Set(team.players.map(p => p.id)).size, 9);
    for (const p of team.players) for (const k of STAT_KEYS) {
      assert.ok(Number.isInteger(p.stats[k]) && p.stats[k] >= 1 && p.stats[k] <= 99);
    }
  }
});
test('守備位置は9つで重複なし、打順の先頭は投手', () => {
  const pos = createInitialState(1).team.players.map(p => p.pos);
  assert.deepEqual(pos, ['投', '捕', '一', '二', '三', '遊', '左', '中', '右']);
});
test('初期能力（自チーム）', () => {
  const [pit, ...rest] = createInitialState(1).team.players;
  assert.deepEqual(pit.stats, { contact: 45, power: 45, speed: 45, fielding: 45, stuff: 45, control: 50 });
  assert.deepEqual(rest[0].stats, { contact: 45, power: 45, speed: 45, fielding: 45, stuff: 20, control: 20 });
});
test('初期能力（相手）', () => {
  const [pit, ...rest] = createOpponentTeam().players;
  assert.deepEqual(pit.stats, { contact: 50, power: 50, speed: 50, fielding: 50, stuff: 50, control: 50 });
  assert.deepEqual(rest[0].stats, { contact: 50, power: 50, speed: 50, fielding: 50, stuff: 20, control: 20 });
});
test('同じシードなら同じ初期状態、違うシードなら乱数の状態が違う', () => {
  assert.deepEqual(createInitialState(5), createInitialState(5));
  assert.notEqual(createInitialState(5).rngState, createInitialState(6).rngState);
});
test('teamAverages: 打撃系は9人の平均、球威と制球は投手の値', () => {
  const t = createInitialState(1).team;
  t.players[1].stats.contact = 55; // 45が8人、55が1人 → 平均は46.11…
  const a = teamAverages(t);
  assert.ok(Math.abs(a.contact - (45 * 8 + 55) / 9) < 1e-9);
  assert.equal(a.stuff, 45);
  assert.equal(a.control, 50);
});
test('clampStat: 範囲外を収め、小数は四捨五入する', () => {
  assert.equal(clampStat(100), 99);
  assert.equal(clampStat(0), 1);
  assert.equal(clampStat(-5), 1);
  assert.equal(clampStat(45.6), 46);
});

// ---- parseTeam（読み込むチームの検証と作り直し） ----
const clone = o => JSON.parse(JSON.stringify(o));
const withTeam = fn => { const t = clone(createOwnTeam()); fn(t); return parseTeam(t); };

test('parseTeam: 自チームの初期値が通り、元と同じ内容になる', () => {
  const r = parseTeam(createOwnTeam());
  assert.equal(r.ok, true);
  assert.deepEqual(r.team, createOwnTeam());
});
test('parseTeam: 練習後のチームも通る', () => {
  const trained = applyTraining(createOwnTeam(), 'batting', 3);
  const r = parseTeam(trained);
  assert.equal(r.ok, true);
  assert.deepEqual(r.team, trained);
});
test('parseTeam: 不正なチームは、すべて code が team で、日本語の message 付きで断る', () => {
  const cases = {
    'null': () => parseTeam(null),
    '配列': () => parseTeam([]),
    '文字列': () => parseTeam('x'),
    '未定義': () => parseTeam(undefined),
    '選手が8人': () => withTeam(t => t.players.pop()),
    '選手が10人': () => withTeam(t => t.players.push(clone(t.players[0]))),
    '選手が配列でない': () => withTeam(t => { t.players = {}; }),
    '選手がnull': () => withTeam(t => { t.players[2] = null; }),
    '位置の重複': () => withTeam(t => { t.players[1].pos = '投'; }),
    '未知の位置': () => withTeam(t => { t.players[1].pos = '指'; }),
    '位置が文字列でない': () => withTeam(t => { t.players[1].pos = ['捕']; }),
    'statsがnull': () => withTeam(t => { t.players[0].stats = null; }),
    '能力の欠け': () => withTeam(t => { delete t.players[0].stats.speed; }),
    '能力が0': () => withTeam(t => { t.players[0].stats.contact = 0; }),
    '能力が100': () => withTeam(t => { t.players[0].stats.power = 100; }),
    '能力が小数': () => withTeam(t => { t.players[0].stats.contact = 45.5; }),
    '能力が文字列': () => withTeam(t => { t.players[0].stats.contact = '45'; }),
    '能力がNaN': () => withTeam(t => { t.players[0].stats.contact = NaN; }),
    '能力が無限大': () => withTeam(t => { t.players[0].stats.contact = Infinity; }),
    'チーム名が空': () => withTeam(t => { t.name = '   '; }),
    'チーム名が13文字': () => withTeam(t => { t.name = '一二三四五六七八九十一二三'; }),
    'チーム名が文字列でない': () => withTeam(t => { t.name = 5; }),
    '選手名が空': () => withTeam(t => { t.players[0].name = ''; }),
    '選手名が11文字': () => withTeam(t => { t.players[0].name = '一二三四五六七八九十一'; }),
    '選手名に制御文字': () => withTeam(t => { t.players[0].name = '選\u0000手'; }),
    '選手名に向きを変える文字': () => withTeam(t => { t.players[0].name = '選\u202e手'; }),
    '選手名が文字列でない': () => withTeam(t => { t.players[0].name = 5; }),
  };
  for (const [label, run] of Object.entries(cases)) {
    const r = run();
    assert.equal(r.ok, false, label);
    assert.equal(r.code, 'team', label);
    assert.match(r.message, /[\u3040-\u30ff\u4e00-\u9fff]/, label);
  }
});
test('parseTeam: 余計な項目は捨て、idは振り直し、名前の前後の空白は除く', () => {
  const r = withTeam(t => {
    t.evil = 1; t.players[0].id = '<x>'; t.players[0].evil = 2; t.players[0].stats.luck = 5;
    t.name = '  灰ヶ丘中  ';
  });
  assert.equal(r.ok, true);
  assert.deepEqual(r.team, createOwnTeam());
});
test('parseTeam: JSON.parse で作った __proto__ 入りの入力でも、汚染されない', () => {
  const text = JSON.stringify(createOwnTeam())
    .replace(/^\{/, '{"__proto__":{"polluted":1},')
    .replace('"stats":{', '"stats":{"__proto__":{"polluted":2},');
  const r = parseTeam(JSON.parse(text));
  assert.equal(r.ok, true);
  assert.deepEqual(r.team, createOwnTeam());
  assert.equal({}.polluted, undefined);
  assert.equal(r.team.polluted, undefined);
});
test('parseTeam: 入力を書き換えない（凍結した入力でも通る）', () => {
  const r = parseTeam(deepFreeze(clone(createOwnTeam())));
  assert.equal(r.ok, true);
});
