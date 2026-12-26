import assert from 'node:assert/strict';
import test from 'node:test';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { autoLineup, createMatchPrep } from '../js/lineup.js';
import { ROYAL_MATCH_SCHEDULE } from '../js/royal_match.js';
import { lineupPower, teamPower, teamRankOf } from '../js/team_power.js';
import { renderRosterScreen } from '../js/ui.js';
import { renderLineupScreen } from '../js/ui_lineup.js';

const makeState = (pos = '遊') => ensureNineMembers({ week: 16, morale: 50, items: [], eventFlags: {}, team: createHeroAndTeam('前田', pos) });
const raise = (team, keys, amount) => team.map((member) => ({
  ...member, ...Object.fromEntries(keys.filter((key) => key in member).map((key) => [key, member[key] + amount])),
}));
const ranksIn = (html) => [...html.matchAll(/tp-rank rank-(\w)/g)].map(([, rank]) => rank);

test('相手の6部隊は、第1戦から順に F・E・D・C・B・A になる', () => {
  assert.deepEqual(ROYAL_MATCH_SCHEDULE.map(({ enemyPower }) => teamRankOf(enemyPower)), ['F', 'E', 'D', 'C', 'B', 'A']);
  assert.deepEqual([39, 64].map(teamRankOf), ['G', 'S']);
});

test('始めたばかりの部隊は、どの守備位置の主人公でも E か F で、育てると上がる', () => {
  for (const pos of ['投', '捕', '一', '二', '三', '遊', '外']) {
    const { team } = makeState(pos);
    assert.ok(['E', 'F'].includes(teamRankOf(teamPower(team))), `${pos} ${teamPower(team)}`);
    for (const key of ['meet', 'power', 'speed', 'defense', 'control', 'staminaStat']) {
      assert.ok(teamPower(raise(team, [key], 10)) > teamPower(team), `${pos} ${key}`);
    }
  }
});

test('オーダーの戦力は、好調なら上がり、苦手な守備に就けると下がる', () => {
  const { team } = makeState();
  const lineup = autoLineup(team);
  const base = lineupPower(team, lineup);
  assert.ok(lineupPower(team, lineup, Object.fromEntries(team.map(({ name }) => [name, 1]))) > base);
  const idAt = (position) => lineup.order.find((id) => lineup.positions[id] === position);
  const [catcher, first] = ['捕', '一'].map(idAt);
  const swapped = { ...lineup, positions: { ...lineup.positions, [catcher]: '一', [first]: '捕' } };
  assert.ok(lineupPower(team, swapped) < base);
});

test('名簿には総合力を1つ、オーダー画面には両チームの戦力を出す', () => {
  const state = makeState();
  assert.deepEqual(ranksIn(renderRosterScreen(state)), [teamRankOf(teamPower(state.team))]);
  assert.deepEqual(ranksIn(renderRosterScreen({ ...state, viewTab: 'items' })), []);
  const matchPrep = createMatchPrep(state);
  const html = renderLineupScreen({ ...state, matchPrep });
  assert.deepEqual(ranksIn(html), [teamRankOf(lineupPower(state.team, matchPrep.lineup, matchPrep.conditions)), 'F']);
  assert.ok(!html.includes('戦力42'));
});

test('最初の試合の前で9人に足りなくても、総合力を出す。隊員は増やさない', () => {
  const team = createHeroAndTeam('前田', '遊');
  assert.ok(team.length < 9);
  const { length } = team;
  assert.equal(ranksIn(renderRosterScreen({ ...makeState(), team })).length, 1);
  assert.equal(team.length, length);
});
