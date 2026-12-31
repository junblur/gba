import test from 'node:test';
import assert from 'node:assert/strict';
import { PITCH_TIMING, pitchPose, playPose } from '../js/duel_motion.js';
import { drawUmpire, umpireSide } from '../js/plate_gear.js';

const FORMS = { batter: { stance: 'square', method: 'normal', swing: 'normal' }, pitcher: { arm: 'over' } };
const RAISED_MS = 300;

// 描く代わりに、部品の名前と場所を書きとめる
function recordUmpire(isLeftBatter, umpire) {
  const parts = {};
  const blit = (name, x, y) => { parts[name] = { x, y }; };
  drawUmpire({ dyed: (style, draw) => draw(blit), shadow() {}, rect() {} }, 100, umpireSide(isLeftBatter), umpire);
  return parts;
}

test('球審は、打者と捕手の間に立つ', () => {
  assert.ok(recordUmpire(false, null).core_front_rival.x > 100);
  assert.ok(recordUmpire(true, null).core_front_rival.x < 100);
});

test('ストライクは右手だけ、ファウルは両手を上げ、ボールでは動かない', () => {
  const rest = recordUmpire(false, null);
  const signOf = (call) => recordUmpire(false, { call, sinceMs: RAISED_MS });
  assert.ok(signOf('looking').hand_left_rival.y < rest.hand_left_rival.y);
  assert.equal(signOf('looking').hand_right_rival.y, rest.hand_right_rival.y);
  assert.ok(signOf('foul').hand_right_rival.y < rest.hand_right_rival.y);
  assert.deepEqual(signOf('ball'), rest);
});

test('三振では、叫ぶ顔になる', () => {
  assert.ok(recordUmpire(false, { call: 'out', sinceMs: RAISED_MS }).head_kiai_rival);
});

test('球審は、球がミットに入ってから判定する', () => {
  const pitch = { call: 'looking', spot: 0 };
  assert.equal(pitchPose(pitch, true, PITCH_TIMING.call - 1, null, FORMS).umpire, null);
  assert.equal(pitchPose(pitch, true, PITCH_TIMING.call, null, FORMS).umpire.call, 'looking');
  assert.equal(playPose({ kind: 'strikeout', isOwnBatting: true, runs: 0, forms: FORMS }, PITCH_TIMING.call).umpire.call, 'out');
});

test('左打者が歩いてくる間、球審は右側で待ち、通りすぎてから左側へ移る', () => {
  assert.deepEqual([0, 0.5, 0.88].map((share) => umpireSide(true, share)), [1, 1, 1]);
  assert.equal(umpireSide(true, 1), -1);
  assert.equal(umpireSide(false, 0.3), 1);
});
