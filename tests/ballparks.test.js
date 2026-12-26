import assert from 'node:assert/strict';
import test from 'node:test';
import { parkOf, stageClassOf } from '../js/ballparks.js';
import { idlePose } from '../js/duel_motion.js';
import { composeDuel } from '../js/duel_view.js';
import { decodeAsset } from '../js/pixels.js';
import { SNOW_PARK_ART } from '../js/snow_park_art.js';
import { TEAM_NAMES } from '../js/team_colors.js';
import { WEST_PARK_ART } from '../js/west_park_art.js';

const SNOW_TEAM = '北嶺守備隊';
const WEST_TEAM = '鉄甲連隊';
const WIDTH = 290;
const pixelAt = ({ data, w }, x, y) => [...data.slice((y * w + x) * 4, (y * w + x) * 4 + 3)];
const rowsOf = (image, from, to) => Buffer.from(image.data.slice(from * image.w * 4, to * image.w * 4));

test('雪の球場は北嶺守備隊、西方の球場は鉄甲連隊だけで、知らないチームはヤシの球場になる', () => {
  assert.deepEqual(TEAM_NAMES.filter((name) => parkOf(name).name === 'snow'), [SNOW_TEAM]);
  assert.deepEqual(TEAM_NAMES.filter((name) => parkOf(name).name === 'west'), [WEST_TEAM]);
  assert.deepEqual([SNOW_TEAM, WEST_TEAM, TEAM_NAMES[0], undefined].map(stageClassOf), [' is-snow', ' is-west', '', '']);
  [undefined, null, '未登録隊', 'toString'].forEach((name) => assert.equal(parkOf(name).name, 'palm'));
});

test('続けて描いても、球場の絵が入れかわらない', () => {
  const [palmTeam] = TEAM_NAMES;
  const draw = (team) => pixelAt(composeDuel(idlePose(true), WIDTH, team), 2, 110);
  const teams = [palmTeam, SNOW_TEAM, WEST_TEAM];
  const first = teams.map(draw);
  assert.equal(new Set(first.map(String)).size, teams.length);
  assert.deepEqual(teams.map(draw), first);
});

for (const [label, team, art, still] of [['雪', SNOW_TEAM, SNOW_PARK_ART, 61], ['西方', WEST_TEAM, WEST_PARK_ART, 63]]) {
  test(`${label}の球場でも、風で動くのは柵より上だけで、空に塗り残しがない`, () => {
    Object.values(art).forEach(decodeAsset);
    assert.ok(!art.sky.pal.includes('#000000') && art.sky.rows.every((row) => !row.includes('.')));
    const [calm, windy] = [0, 1250].map((ms) => composeDuel(idlePose(true), WIDTH, team, ms));
    assert.ok(!rowsOf(calm, 0, still).equals(rowsOf(windy, 0, still)));
    assert.ok(rowsOf(calm, still, 200).equals(rowsOf(windy, still, 200)));
  });
}
