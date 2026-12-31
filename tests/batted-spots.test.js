import assert from 'node:assert/strict';
import test from 'node:test';
import { aimOf, fenceFar } from '../js/batted_spots.js';
import { fieldPose, planField } from '../js/fielding.js';
import { createRng } from '../js/rng.js';
import { SHIFTS } from '../js/shift.js';

const { next } = createRng(20);
const planOf = (kind, over = {}) => planField({
  kind, runs: kind === 'homerun' ? 1 : 0, label: '',
  field: { shift: 'normal', tendency: 'normal', trajectory: 2, before: [false, false, false], after: [kind === 'single', kind === 'double', false], outsBefore: 0, outs: Number(kind === 'out'), outAt: null, roll: [next(), next(), next()], ...over },
});
const HOME = [56, 87];

test('同じ結果でも、いろいろな所へ、いろいろな高さで飛ぶ', () => {
  for (const [kind, least] of [['single', 150], ['double', 120], ['homerun', 120], ['out', 120]]) {
    const balls = Array.from({ length: 300 }, () => planOf(kind).ball[0]);
    assert.ok(new Set(balls.map(({ to }) => to.map(Math.round).join())).size > least, kind);
    assert.ok(new Set(balls.map(({ t1, arc }) => `${Math.round(t1)}/${arc}`)).size >= 3, kind);
    for (const side of [-1, 1]) assert.ok(balls.filter(({ to }) => (to[0] - HOME[0]) * side > 8).length > 60, `${kind} 左右`);
  }
});

test('本塁打は柵の向こう、ほかは柵の手前。どれもファウルにならない', () => {
  for (const kind of ['single', 'double', 'homerun']) for (let i = 0; i < 300; i++) {
    const { to: [x, y] } = planOf(kind).ball[0];
    const angle = (Math.atan2(x - HOME[0], HOME[1] - y) * 180) / Math.PI;
    assert.ok(Math.abs(angle) < 45, `${kind} ${angle}`);
    assert.equal(Math.hypot(x - HOME[0], y - HOME[1]) > fenceFar(angle) + 1, kind === 'homerun', `${kind} ${x} ${y}`);
  }
});

test('安打は、どの布陣でも、守る人のいない所へ落ちる。引っぱる打者は、引っぱった側が多い', () => {
  for (const shift of Object.keys(SHIFTS)) for (let i = 0; i < 80; i++) {
    const plan = planOf('single', { shift });
    const near = Math.min(...fieldPose(plan, 0).people.map(({ at }) => Math.hypot(at[0] - plan.ball[0].to[0], at[1] - plan.ball[0].to[1])));
    assert.ok(near > 5, `${shift} ${near}`);
  }
  const leftShare = (over) => Array.from({ length: 300 }, () => planOf('homerun', over)).filter((plan) => aimOf(plan) > 0).length / 300;
  assert.ok(leftShare({ tendency: 'pull' }) > 0.65 && leftShare({ tendency: 'pull', isLeft: true }) < 0.35);
});
