import assert from 'node:assert/strict';
import test from 'node:test';
import { createTeim } from '../js/characters.js';
import { createHeroAndTeam } from '../js/flow.js';
import { TALK_VERSIONS } from '../js/talk_versions.js';
import { renderMemberDetailScreen, renderRosterScreen, renderUpgradeScreen } from '../js/ui.js';
import { renderPortrait } from '../js/ui_portrait.js';

const portraitsIn = (html) => [...html.matchAll(/--face:(\d);background-image:url\('img\/talk\/(\w+)\.png\?v=(\w+)'\)/g)]
  .map(([, face, image, version]) => ({ face: Number(face), image, version }));
const imageOf = (member) => portraitsIn(renderPortrait(member))[0].image;

test('名簿の全員と、詳しい画面に、その人の顔が出る', () => {
  const state = { week: 1, stamina: 80, luck: 3, morale: 50, food: 50, points: 0 };
  const team = [...createHeroAndTeam('前田', '遊'), createTeim('前田')];
  const shown = portraitsIn(renderRosterScreen({ ...state, team }));
  assert.equal(shown.length, team.length);
  assert.equal(shown[0].image, 'hero');
  assert.equal(shown.at(-1).image, 'teim');
  const detail = portraitsIn(renderMemberDetailScreen({ ...state, team, selectedMemberIndex: team.length - 1 }));
  assert.deepEqual(detail.map(({ image }) => image), ['teim']);
});

test('能力を上げる画面に、主人公の顔が出る', () => {
  const state = { week: 1, stamina: 80, luck: 3, morale: 50, food: 50, points: 0, team: createHeroAndTeam('前田', '遊') };
  assert.deepEqual(portraitsIn(renderUpgradeScreen(state)).map(({ image }) => image), ['hero']);
});

test('自軍に入る人の全員に絵があり、専用の絵は本人だけに出る', () => {
  const owners = ['unique_pitcher', 'unique_shortstop', 'hirata', 'kuroda', 'saeki', 'gaspar', 'washio', 'teim', 'touji', 'akai_1', 'akai_2', 'akai_3'];
  owners.forEach((id) => assert.equal(imageOf({ id }), id));
  assert.equal(imageOf({ id: 'hayase' }), 'hayase_own');
  assert.equal(imageOf({ id: 'mob_1_0', isUnique: false }), 'recruit');
  assert.equal(imageOf({ id: 'bench_pitcher', isUnique: false }), 'recruit');
  assert.equal(imageOf({ id: 'hero', name: 'ガスパル' }), 'hero');
  [...owners, 'hayase_own', 'recruit', 'hero'].forEach((image) => assert.ok(TALK_VERSIONS[image], image));
});

test('負傷や病気のときだけ、泣き顔になる', () => {
  const faceOf = (status) => portraitsIn(renderPortrait({ id: 'hirata', status }))[0].face;
  assert.deepEqual([faceOf('元気'), faceOf(undefined), faceOf('負傷')], [0, 0, 4]);
});
