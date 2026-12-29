import test from 'node:test';
import assert from 'node:assert/strict';
import { AWARD, openEvent, skipToReward } from '../js/events.js';
import { closeCitation, nextEventPage } from '../js/flow.js';
import { LISTS } from '../js/handbook_lists.js';
import { homeStamina, returnHome, successRate } from '../js/hardship.js';
import { AWARD_SCENES } from '../js/medal_scenes.js';
import { AWARDS, GOLD_MEDAL, MEDALS } from '../js/medal_defs.js';
import { countDodge, countMatch, countMission, countsOf, dueMedal, medalBuffs, medalWarBonus, tallyPlay } from '../js/medals.js';
import { giveMatchReward } from '../js/match_reward.js';
import { renderCitationScreen } from '../js/ui_medal.js';

const fresh = (extra = {}) => ({ week: 20, luck: 4, stamina: 50, morale: 50, food: 50, items: [], team: [{ id: 'hero', name: '前田', pos: '遊', abilities: [] }], ...extra });
const holding = (...ids) => fresh({ items: ids.map((id) => ({ id, qty: 1 })) });

test('前の版のセーブには数がないので、0から数える', () => {
  assert.deepEqual(countsOf({}), { strikeouts: 0, homers: 0, wins: 0, missions: 0, dodges: 0 });
  assert.equal(dueMedal(fresh()), null);
});

test('任務は成功だけ、直撃は続けてかわした数を数える', () => {
  assert.equal(countMission(fresh(), true).missions, 1);
  assert.equal(countMission(fresh(), false).missions, 0);
  const dodged = { medalCounts: countDodge({ medalCounts: { dodges: 8 } }, false) };
  assert.equal(dodged.medalCounts.dodges, 9);
  assert.equal(countDodge(dodged, true).dodges, 0);
});

test('打席ごとに、味方の本塁打と、奪った三振だけを数える', () => {
  const plays = [[true, 'homerun'], [false, 'homerun'], [true, 'strikeout'], [false, 'strikeout'], [false, 'strikeout']];
  const tally = plays.reduce((sum, [isOwn, kind]) => tallyPlay(sum, isOwn, kind), undefined);
  assert.deepEqual(tally, { strikeouts: 2, homers: 1 });
  assert.deepEqual(countMatch({ medalCounts: { strikeouts: 5, wins: 1 } }, { score: { team: 3, enemy: 2 }, tally }), { strikeouts: 7, homers: 1, wins: 2, missions: 0, dodges: 0 });
  assert.equal(countMatch({}, { score: { team: 2, enemy: 2 } }).wins, 0);
});

test('回数に届いたときに授かり、1つずつ、持っている物は飛ばす', () => {
  AWARDS.filter((id) => MEDALS[id].goal).forEach((id) => {
    const { count, at } = MEDALS[id].goal;
    assert.equal(dueMedal(fresh({ medalCounts: { [count]: at - 1 } })), null, id);
    assert.equal(dueMedal(fresh({ medalCounts: { [count]: at } })), id);
  });
  assert.equal(dueMedal(fresh({ week: 100 })), null);
  assert.equal(dueMedal(fresh({ week: 101, medalCounts: { wins: 4 } })), 'medal_silver');
  assert.equal(dueMedal({ ...holding('medal_silver'), week: 101, medalCounts: { wins: 4 } }), 'medal_flower');
});

test('絢爛部隊賞は、十三人が全員そろったときだけ', () => {
  const team = MEDALS.medal_unit.members.map((id) => ({ id }));
  assert.equal(team.length, 13);
  assert.equal(dueMedal(fresh({ team })), 'medal_unit');
  assert.equal(dueMedal(fresh({ team: team.slice(1) })), null);
});

test('効き目は、持っている勲章の分を足す', () => {
  const bare = fresh();
  const rich = holding('medal_silver', 'medal_march', 'medal_bandage', 'medal_unit');
  assert.ok(Math.abs(successRate(rich, 'normal') - successRate(bare, 'normal') - 0.04) < 1e-9);
  assert.equal(homeStamina(rich) - homeStamina(bare), 5);
  assert.equal(returnHome(rich).morale - returnHome(bare).morale, 5);
  assert.equal(medalWarBonus(rich, 'bombAvoid'), 0.03);
  assert.deepEqual(medalBuffs(holding('medal_curve', 'medal_flower', 'medal_cannon', 'medal_unit')).map(({ effect }) => effect), [{ control: 3 }, { meet: 3 }, { power: 4 }, { meet: 2, control: 2 }]);
  assert.deepEqual(medalBuffs(bare), []);
});

test('会話は、勲章と同じ並びで、受け取る人が画面にいる', () => {
  assert.deepEqual(AWARD_SCENES.map(({ reward }) => reward.item.id), AWARDS);
  AWARD_SCENES.forEach(({ pages, reward }) => {
    const people = new Set(pages.flatMap(({ put = {} }) => Object.keys(put)));
    reward.cheers.forEach((who) => assert.ok(people.has(who), `${reward.item.id}: ${who}`));
  });
});

test('会話のあとに勲記を見せ、受け取ると地図へ戻る。二度は授からない', () => {
  const state = openEvent(fresh({ medalCounts: { dodges: 10 } }), AWARD);
  nextEventPage(skipToReward(state));
  assert.equal(state.screen, 'medal');
  assert.equal(state.citation, 'medal_bandage');
  assert.equal(dueMedal(state), null);
  closeCitation(state);
  assert.equal(state.screen, 'command');
  assert.equal(state.citation, null);
});

test('最終戦のあとは、金糸勲章と生還勲章をもらい、勲記のあとに終幕へ進む', () => {
  const team = ['hero', 'hirata', 'kuroda'].map((id) => ({ id, name: id, pos: '遊', abilities: [] }));
  const state = openEvent(fresh({ week: 201, team, eventFlags: { finalMatch: 'win' } }), 'rollcall');
  nextEventPage(skipToReward(state));
  assert.equal(state.citation, GOLD_MEDAL);
  assert.ok(state.items.some(({ id }) => id === GOLD_MEDAL));
  assert.ok(state.team[0].abilities.some(({ id }) => id === 'kunshou'));
  assert.equal(closeCitation(state).screen, 'ending');
});

test('勲記の主人公の名前は、文字として出す', () => {
  const html = renderCitationScreen({ citation: GOLD_MEDAL, team: [{ name: '<b>' }] });
  assert.match(html, /&lt;b&gt; 二等兵/);
  assert.doesNotMatch(html, /\{hero\}/);
});

test('手引書は、持っていない勲章の名前を隠し、手がかりを出す', () => {
  const rows = LISTS.items.find(({ label }) => label === '勲章').rows(holding('medal_curve'));
  assert.equal(rows.length, Object.keys(MEDALS).length);
  assert.match(rows.join(''), /曲日章/);
  assert.doesNotMatch(rows.join(''), /球花章/);
  assert.match(rows.join(''), /御前試合で、何度も勝つ/);
});

test('物語の試合のあとに、三振・本塁打・勝ちが足される', () => {
  const state = fresh({ week: 16, points: 0 });
  giveMatchReward(state, { week: 16, enemyTeam: '第二遊撃隊', score: { team: 5, enemy: 1 }, tally: { strikeouts: 6, homers: 2 }, team: [], lineup: [] });
  assert.deepEqual([state.medalCounts.strikeouts, state.medalCounts.homers, state.medalCounts.wins], [6, 2, 1]);
});
