import assert from 'node:assert/strict';
import test from 'node:test';
import { renderControlSwitch, setControl } from '../js/control_switch.js';
import { gaugeZones, skillOdds } from '../js/manual_rules.js';
import { skillWord } from '../js/manual_view.js';
import { fitOfSpot, isSpotRead, rollWait, spotEdge, spotZone, startSpot, WAITS } from '../js/pitch_plan.js';
import { PITCH_TYPES } from '../js/pitch_types.js';

const sides = { isLeftBatter: false, isLeftPitcher: false };
const share = (batter, isIn) => Array.from({ length: 4000 }, () => rollWait(batter)).filter(isIn).length / 4000;

test('打者は、型と構えに合う所を待ちやすい。ひとことは8割当たる', () => {
  assert.ok(share({ tendency: 'pull', stance: 'open' }, ({ wait }) => wait === 'in') > 0.5);
  assert.ok(share({ tendency: 'contact', stance: 'closed' }, ({ wait }) => wait === 'out') > 0.5);
  assert.ok(share({ tendency: 'ground' }, ({ wait }) => wait === 'low') > 0.4);
  assert.ok(Math.abs(share({}, ({ wait, hint }) => hint === WAITS[wait].hint) - 0.8) < 0.04);
});

test('四隅は難しいが打たれにくく、真ん中は易しいが打たれやすい', () => {
  assert.ok(spotZone(0) < spotZone(1) && spotZone(1) < spotZone(4));
  assert.ok(gaugeZones(50, spotZone(0)).perfect < gaugeZones(50).perfect);
  assert.ok(gaugeZones(100, spotZone(4)).good <= 0.75);
  const hitAt = (cell) => spotEdge({ ball: null, cell, wait: 'none', sides }).hit;
  assert.ok(hitAt(6) < hitAt(7) && hitAt(7) < hitAt(4));
});

test('球に合う場所がある。落ちる球は低め、直球は高め。利き手がちがえば、横の球の向きが逆になる', () => {
  assert.deepEqual([fitOfSpot('フォーク', 7, sides), fitOfSpot('フォーク', 1, sides), fitOfSpot(null, 1, sides)], ['good', 'bad', 'good']);
  assert.equal(fitOfSpot('スライダー', 3, sides), 'good'); // 右打者の外角
  assert.equal(fitOfSpot('スライダー', 3, { isLeftBatter: true, isLeftPitcher: false }), 'good'); // 左打者の内角
  for (const type of Object.keys(PITCH_TYPES)) for (let cell = 0; cell < 9; cell += 1) assert.ok(['good', 'bad', 'plain'].includes(fitOfSpot(type, cell, sides)), type);
});

test('待っている所へ投げると打たれやすく、裏をかくと打ち取りやすい', () => {
  const odds = { strikeout: 0.2, hit: 0.3, homer: 0.05, walk: 0.08 };
  const [waited, fooled] = ['out', 'in'].map((wait) => spotEdge({ ball: null, cell: 3, wait, sides }));
  assert.deepEqual([waited.isWaited, fooled.isWaited], [true, false]);
  assert.ok(skillOdds({ quality: 'good', edge: waited }, odds).hit > skillOdds({ quality: 'good', edge: fooled }, odds).hit);
  assert.equal(skillWord({ quality: 'perfect', edge: fooled }), '裏をかいた！');
  assert.equal(skillWord({ quality: 'good', edge: waited }), '待っていた所だ…！');
});

test('同じ場所へ2回続けたあとは読まれる。初めの場所は、上下左右で、直前とはちがう所', () => {
  assert.deepEqual([isSpotRead([6], 6), isSpotRead([6, 6], 6), isSpotRead([6, 7], 6)], [false, true, false]);
  for (let i = 0; i < 100; i += 1) {
    const cell = startSpot([1, 1]);
    assert.ok([3, 5, 7].includes(cell));
  }
});

test('守る番に、配球のボタンが出る', () => {
  setControl({ isManual: true });
  assert.match(renderControlSwitch(false), /match-planmode.*match-divemode/s);
  assert.doesNotMatch(renderControlSwitch(true), /match-planmode/);
  setControl({ isManual: false });
});
