import assert from 'node:assert/strict';
import test from 'node:test';
import { BRIDGE_PARK_ART } from '../js/bridge_park_art.js';
import { parkOf, stageClassOf } from '../js/ballparks.js';
import { idlePose } from '../js/duel_motion.js';
import { composeDuel } from '../js/duel_view.js';
import { DECK_PARK_ART } from '../js/deck_park_art.js';
import { HQ_PARK_ART } from '../js/hq_park_art.js';
import { decodeAsset } from '../js/pixels.js';
import { SNOW_PARK_ART } from '../js/snow_park_art.js';
import { TEAM_NAMES } from '../js/team_colors.js';
import { WEST_PARK_ART } from '../js/west_park_art.js';

const SNOW_TEAM = '北嶺守備隊';
const WEST_TEAM = '鉄甲連隊';
const HQ_TEAM = '近衛独立隊';
const FINAL_TEAM = '帝国選抜隊';
const BRIDGE_TEAM = '黒鉄大隊';
const DECK_TEAM = '海王団';
const WIDTH = 290;
const pixelAt = ({ data, w }, x, y) => [...data.slice((y * w + x) * 4, (y * w + x) * 4 + 3)];
const rowsOf = (image, from, to) => Buffer.from(image.data.slice(from * image.w * 4, to * image.w * 4));

test('雪の球場は北嶺守備隊、西方の球場は鉄甲連隊、司令本部の球場は近衛独立隊と最終戦の帝国選抜隊、橋の球場は黒鉄大隊だけで、知らないチームはヤシの球場になる', () => {
  assert.deepEqual(TEAM_NAMES.filter((name) => parkOf(name).name === 'snow'), [SNOW_TEAM]);
  assert.deepEqual(TEAM_NAMES.filter((name) => parkOf(name).name === 'west'), [WEST_TEAM]);
  assert.deepEqual(TEAM_NAMES.filter((name) => parkOf(name).name === 'hq').sort(), [HQ_TEAM, FINAL_TEAM].sort());
  assert.deepEqual(TEAM_NAMES.filter((name) => parkOf(name).name === 'bridge'), [BRIDGE_TEAM]);
  assert.deepEqual([TEAM_NAMES.filter((name) => parkOf(name).name === 'deck'), stageClassOf(DECK_TEAM)], [[DECK_TEAM], ' is-deck']);
  assert.deepEqual([SNOW_TEAM, WEST_TEAM, HQ_TEAM, BRIDGE_TEAM, TEAM_NAMES[0], undefined].map(stageClassOf), [' is-snow', ' is-west', ' is-hq', ' is-bridge', '', '']);
  [undefined, null, '未登録隊', 'toString'].forEach((name) => assert.equal(parkOf(name).name, 'palm'));
});

test('続けて描いても、球場の絵が入れかわらない', () => {
  const [palmTeam] = TEAM_NAMES;
  const draw = (team) => pixelAt(composeDuel(idlePose(true), WIDTH, team), 2, 110);
  const teams = [palmTeam, SNOW_TEAM, WEST_TEAM, HQ_TEAM, BRIDGE_TEAM, DECK_TEAM];
  const first = teams.map(draw);
  assert.equal(new Set(first.map(String)).size, teams.length);
  assert.deepEqual(teams.map(draw), first);
});

for (const [label, team, art, still] of [['雪', SNOW_TEAM, SNOW_PARK_ART, 61], ['西方', WEST_TEAM, WEST_PARK_ART, 63], ['司令本部', HQ_TEAM, HQ_PARK_ART, 63], ['橋', BRIDGE_TEAM, BRIDGE_PARK_ART, 63], ['甲板', DECK_TEAM, DECK_PARK_ART, 64]]) {
  test(`${label}の球場でも、風で動くのは柵より上だけで、空に塗り残しがない`, () => {
    Object.values(art).forEach(decodeAsset);
    assert.ok(!art.sky.pal.includes('#000000') && art.sky.rows.every((row) => !row.includes('.')));
    const [calm, windy] = [0, 1250].map((ms) => composeDuel(idlePose(true), WIDTH, team, ms));
    assert.ok(!rowsOf(calm, 0, still).equals(rowsOf(windy, 0, still)));
    assert.ok(rowsOf(calm, still, 200).equals(rowsOf(windy, still, 200)));
  });
}
