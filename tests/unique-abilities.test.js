import assert from 'node:assert/strict';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { createHayase, createTeim, createUniqueMembers, createWashio } from '../js/characters.js';
import { SPECIAL_ABILITIES } from '../js/config.js';
import { TRAININGS } from '../js/events.js';
import { DASH_SCENES } from '../js/hayase_scenes.js';
import { rivalTeam } from '../js/rivals.js';
import { syncRoster } from '../js/roster.js';
import { ROYAL_MATCH_SCHEDULE } from '../js/royal_match.js';

const SERIES = [DASH_SCENES, ...Object.values(TRAININGS).map(({ scenes }) => scenes)];
test('特殊能力の名前は、どれも4文字までで、ひらがなを使わない。同じ名前はない', () => {
  const names = [ABILITY_DEFS, ...Object.values(SPECIAL_ABILITIES)].flatMap(Object.values).map(({ name }) => name);
  assert.deepEqual(names.filter((name) => [...name].length > 4), []);
  assert.deepEqual(names.filter((name) => /\p{Script=Hiragana}/u.test(name)), []);
  assert.equal(new Set(names).size, names.length);
});

test('途中のセーブに残った古い能力名も、読み込むと新しい名前になる', () => {
  const [hero, ...mates] = createUniqueMembers('前田');
  const old = { ...ABILITY_DEFS.shihei, name: '古い名前' };
  const { team } = syncRoster({ team: [{ ...hero, abilities: [old, { id: 'walkoff', name: '古い名前' }] }, ...mates] });
  assert.deepEqual(team[0].abilities, [ABILITY_DEFS.shihei, SPECIAL_ABILITIES.positive.find(({ id }) => id === 'walkoff')]);
});

const learnt = SERIES.flatMap((scenes) => [scenes.at(-1).reward.grows].flat());

test('隊員が強くなる話の3回目で覚えるのは、その人だけの異名。ほかの誰も持っていない', () => {
  const ids = learnt.map(({ ability }) => ability);
  assert.equal(ids.length, 9);
  assert.equal(new Set(ids).size, ids.length);
  ids.forEach((id) => assert.equal(ABILITY_DEFS[id].type, 'gold'));
  const rivals = ROYAL_MATCH_SCHEDULE.flatMap(({ enemyTeam }) => rivalTeam(enemyTeam).players);
  assert.equal(rivals.length, 54);
  const held = [...rivals, ...createUniqueMembers('前田'), createWashio('前田'), createHayase('前田'), createTeim('前田')]
    .flatMap(({ abilities = [] }) => abilities.map((ability) => ability.id ?? ability));
  assert.deepEqual(ids.filter((id) => held.includes(id)), []);
});
