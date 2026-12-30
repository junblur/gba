import assert from 'node:assert/strict';
import test from 'node:test';
import { ensureBench } from '../js/bench.js';
import { createHayase, INITIAL_UNIQUE_MEMBERS } from '../js/characters.js';
import { createHeroAndTeam } from '../js/flow.js';
import { autoLineup } from '../js/lineup.js';
import { syncRoster } from '../js/roster.js';

const teamWith = (hayase, heroPos = '外') => ensureBench({ team: [createHeroAndTeam('前田', heroPos)[0], ...structuredClone(INITIAL_UNIQUE_MEMBERS), hayase] });
const placeOf = ({ team }) => { const { pos, subPos } = team.find(({ id }) => id === 'hayase'); return [pos, subPos]; };

test('自軍の早瀬は二塁手で、おまかせの打順では、堰口が遊撃、早瀬が二塁を守る', () => {
  const state = teamWith(createHayase('前田'));
  assert.deepEqual(placeOf(state), ['二', ['遊', '外']]);
  const { positions } = autoLineup(state.team);
  assert.deepEqual([positions.hayase, positions.unique_shortstop], ['二', '遊']);
});

test('前のセーブの早瀬も、試合の途中でなければ二塁手に直り、育った分は残る', () => {
  const old = teamWith({ ...createHayase('前田'), pos: '遊', subPos: ['二', '外'], speed: 91 });
  const fixed = syncRoster(structuredClone(old));
  assert.deepEqual(placeOf(fixed), ['二', ['遊', '外']]);
  assert.equal(fixed.team.find(({ id }) => id === 'hayase').speed, 91);
  assert.deepEqual(placeOf(syncRoster({ ...structuredClone(old), royalMatch: { inning: '1回表' } })), ['遊', ['二', '外']]);
});
