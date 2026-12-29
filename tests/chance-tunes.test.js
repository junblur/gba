// 好機の曲（チャンステーマ）の試験
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bgmFor } from '../js/bgm.js';
import { BGM } from '../js/bgm_data.js';

const hero = { id: 'hero', name: '前田', pos: '外' };
const mate = { id: 'hirata', name: '平田', pos: '外' };
const at = ({ team = 2, enemy = 2, batter = mate, ...match } = {}) => ({
  screen: 'royal_match', team: [batter],
  royalMatch: { inningNum: 1, half: 'top', runners: '2塁', batterIndex: 0, done: false, score: { team, enemy }, ...match },
});

test('場面ごとに、決まった曲が流れる', () => {
  assert.equal(bgmFor(at()), 'chanceEarly');
  assert.equal(bgmFor(at({ inningNum: 4 })), 'chanceMiddle');
  assert.equal(bgmFor(at({ inningNum: 7 })), 'chanceLate');
  assert.equal(bgmFor(at({ team: 1 })), 'chanceBehind');
  assert.equal(bgmFor(at({ team: 1, batter: hero })), 'chanceHero');
  assert.equal(bgmFor(at({ inningNum: 9, batter: hero })), 'chanceLast');
  assert.equal(bgmFor(at({ inningNum: 9, team: 3 })), 'chanceLate', '勝っていれば、土壇場ではない');
  assert.equal(bgmFor(at({ inningNum: 9, team: 1, runners: '満塁' })), 'chanceFull');
});

test('好機でなければ、いつもの曲。守備のピンチでも流さない', () => {
  assert.equal(bgmFor(at({ runners: '1塁' })), 'match');
  assert.equal(bgmFor(at({ runners: 'なし', inningNum: 8 })), 'late');
  assert.equal(bgmFor(at({ half: 'bottom', runners: '満塁' })), 'match');
  assert.equal(bgmFor(at({ team: 9 })), 'match', '点差が大きい');
  assert.equal(bgmFor(at(), true), 'match', '得点ボードのあいだ');
  assert.equal(bgmFor(at({ done: true })), null);
});

test('最終戦でも流れ、曲のデータがそろっている', () => {
  assert.equal(bgmFor(at({ enemyTeam: '帝国選抜隊' })), 'chanceEarly');
  const names = ['Early', 'Middle', 'Late', 'Behind', 'Hero', 'Last', 'Full'].map((name) => `chance${name}`);
  assert.deepEqual(Object.keys(BGM).filter((name) => name.startsWith('chance')).sort(), names.sort());
});
