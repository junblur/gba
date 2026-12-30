import test from 'node:test';
import assert from 'node:assert/strict';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { keepKeyPlay, keyPlayOf, winChance } from '../js/key_play.js';
import { kanji, newsOf, runnersText } from '../js/match_report.js';
import { applyMatchTactic, createRoyalMatchState } from '../js/royal_match.js';
import { renderReportScreen } from '../js/ui_report.js';

const EMPTY = [false, false, false];
const play = (over = {}) => ({ kind: 'homerun', runs: 1, isOwnBatting: true, inningNum: 9, batterName: '前田', pitches: [{}], ...over });

test('勝てる見こみは、リードするほど、残りが少ないほど大きくなる', () => {
  const chance = (over) => winChance({ inningNum: 5, isOwnBatting: true, lead: 1, bases: EMPTY, outs: 0, ...over });
  assert.ok(chance({ lead: 2 }) > chance({}));
  assert.ok(chance({ inningNum: 9 }) > chance({}));
  assert.ok(chance({ bases: [true, true, true] }) > chance({}));
  assert.equal(winChance({ inningNum: 9, isOwnBatting: true, lead: 0, bases: EMPTY, outs: 3 }), 0.5);
});

test('いちばん勝ちに近づいた打席を選び、負けたら相手の一打を選ぶ', () => {
  const m = { score: { team: 1, enemy: 0 }, runners: 'なし' };
  keepKeyPlay(m, play({ inningNum: 2 }), { bases: EMPTY, outs: 0 }, 0);
  m.score.enemy = 2;
  keepKeyPlay(m, play({ isOwnBatting: false, inningNum: 8, runs: 2, batterName: '相手' }), { bases: [true, false, false], outs: 1 }, 1);
  assert.equal(keyPlayOf(m).play.batterName, '相手');
  m.score.team = 3;
  keepKeyPlay(m, play({ runs: 2, batterName: '黒田' }), { bases: [true, false, false], outs: 2 }, 2);
  assert.equal(keyPlayOf(m).play.batterName, '黒田');
  assert.deepEqual(keyPlayOf(m).play.pitches, []); // セーブを大きくしない
  const news = newsOf(m);
  assert.equal(news.headline, '黒田、逆転弾！');
  assert.match(news.article, /一点を追う九回表、二死走者一塁/);
});

test('前のセーブで記録がなければ、新聞は出さない', () => {
  assert.equal(newsOf({ score: { team: 1, enemy: 0 } }), null);
  assert.equal(newsOf(null), null);
});

test('漢数字と、走者の書き方', () => {
  assert.deepEqual([0, 7, 10, 16, 76, 104, 156, 200].map(kanji), ['零', '七', '十', '十六', '七十六', '百四', '百五十六', '二百']);
  assert.deepEqual([EMPTY, [true, false, true], [true, true, true]].map(runnersText), ['走者なし', '走者一・三塁', '満塁']);
});

test('本当の試合を何度しても、記事に抜けた言葉がなく、見出しは1列に収まる', () => {
  for (let i = 0; i < 60; i++) {
    const state = ensureNineMembers({ week: 16, morale: 50, items: [], eventFlags: {}, team: createHeroAndTeam('<b>', '遊') });
    const match = createRoyalMatchState(state);
    state.royalMatch = match;
    for (let turn = 0; turn < 400 && !match.done; turn++) applyMatchTactic(state, match, match.tactics[turn % match.tactics.length]?.id ?? 'auto_atk');
    const news = newsOf(match, state.team);
    for (const text of [news.headline, news.subline, news.article]) assert.doesNotMatch(text, /undefined|null|NaN/);
    assert.ok([...news.headline].length <= 13, news.headline);
    assert.doesNotMatch(renderReportScreen(state), /<b>、/); // 名前は、そのまま文字として出す
  }
});
