import assert from 'node:assert/strict';
import test from 'node:test';
import { parkOf } from '../js/ballparks.js';
import { idlePose } from '../js/duel_motion.js';
import { composeDuel } from '../js/duel_view.js';
import { decodeAsset } from '../js/pixels.js';
import { SNOW_PARK_ART } from '../js/snow_park_art.js';
import { TEAM_NAMES } from '../js/team_colors.js';

const SNOW_TEAM = '北嶺守備隊';
const WIDTH = 290;
const pixelAt = ({ data, w }, x, y) => [...data.slice((y * w + x) * 4, (y * w + x) * 4 + 3)];
const rowsOf = (image, from, to) => Buffer.from(image.data.slice(from * image.w * 4, to * image.w * 4));

test('雪の球場は北嶺守備隊だけで、知らないチームはヤシの球場になる', () => {
  assert.deepEqual(TEAM_NAMES.filter((name) => parkOf(name).snow), [SNOW_TEAM]);
  [undefined, null, '未登録隊', 'toString'].forEach((name) => assert.equal(parkOf(name).name, 'palm'));
});

test('続けて描いても、球場の絵が入れかわらない', () => {
  const [palmTeam] = TEAM_NAMES;
  const draw = (team) => pixelAt(composeDuel(idlePose(true), WIDTH, team), 2, 110);
  const [palm, snow] = [draw(palmTeam), draw(SNOW_TEAM)];
  assert.notDeepEqual(palm, snow);
  assert.deepEqual([draw(palmTeam), draw(SNOW_TEAM)], [palm, snow]);
});

test('雪の球場でも、風で動くのは柵より上だけで、空に塗り残しがない', () => {
  Object.values(SNOW_PARK_ART).forEach(decodeAsset);
  assert.ok(!SNOW_PARK_ART.sky.pal.includes('#000000') && SNOW_PARK_ART.sky.rows.every((row) => !row.includes('.')));
  const [calm, windy] = [0, 1250].map((ms) => composeDuel(idlePose(true), WIDTH, SNOW_TEAM, ms));
  assert.ok(!rowsOf(calm, 0, 61).equals(rowsOf(windy, 0, 61)));
  assert.ok(rowsOf(calm, 61, 200).equals(rowsOf(windy, 61, 200)));
});
