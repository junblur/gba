// 好機の曲（チャンステーマ）と、窮地の曲の試験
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

test('好機でも窮地でもなければ、いつもの曲', () => {
  assert.equal(bgmFor(at({ runners: '1塁' })), 'match');
  assert.equal(bgmFor(at({ runners: 'なし', inningNum: 8 })), 'late');
  assert.equal(bgmFor(at({ half: 'bottom', runners: '1塁' })), 'match');
  assert.equal(bgmFor(at({ team: 9 })), 'match', '点差が大きい');
  assert.equal(bgmFor(at(), true), 'match', '得点ボードのあいだ');
  assert.equal(bgmFor(at({ done: true })), null);
});

test('窮地では、太鼓だけの曲。満塁と土壇場は、速い曲になる', () => {
  const pinch = (over) => bgmFor(at({ half: 'bottom', ...over }));
  assert.equal(pinch(), 'pinch');
  assert.equal(pinch({ inningNum: 8, runners: '1・3塁' }), 'pinch');
  assert.equal(pinch({ runners: '満塁' }), 'pinchLast');
  assert.equal(pinch({ inningNum: 9 }), 'pinchLast');
  assert.equal(pinch({ enemy: 9 }), 'match', '点差が大きい');
  assert.ok(BGM.pinch && BGM.pinchLast);
});

test('最終戦でも流れ、曲のデータがそろっている', () => {
  assert.equal(bgmFor(at({ enemyTeam: '帝国選抜隊' })), 'chanceEarly');
  const names = ['Early', 'Middle', 'Late', 'Behind', 'Hero', 'Last', 'Full'].map((name) => `chance${name}`);
  assert.deepEqual(Object.keys(BGM).filter((name) => name.startsWith('chance')).sort(), names.sort());
});
