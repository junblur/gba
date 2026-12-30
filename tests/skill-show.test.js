import assert from 'node:assert/strict';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { cuesOf } from '../js/match_cues.js';
import { describeEffect } from '../js/match_effects.js';
import { createPlayTimeline } from '../js/match_scene.js';
import { composeThrow, entranceSkill, THROW_MS } from '../js/skill_show.js';

const own = (id) => ({ id: '甲', abilities: id ? [ABILITY_DEFS[id]] : [] });
const forms = { batter: { stance: 'square', method: 'normal', swing: 'normal', routine: 'none' }, pitcher: { arm: 'over', routine: 'none' } };
const field = { shift: 'normal', tendency: 'normal', trajectory: 2, before: [false, true, false], after: [true, false, false], outsBefore: 1, outs: 1, outAt: 1, isCutHome: true, roll: [0.5, 0.5, 0.5] };
const cutPlay = (over = {}) => ({ kind: 'single', runs: 0, label: '本塁憤死', isGood: false, batterName: '敵', pitches: [], forms, isOwnBatting: false, lastPitch: { type: null, kmh: 130 }, field, cutter: { id: 'hayase', name: '早瀬' }, inningNum: 5, leadBefore: 0, ...over });

test('切リ札は代打の打席、火消シは投手を代えたときだけ見せる', () => {
  const top = { half: 'top', pinch: { 甲: '代打' } };
  assert.deepEqual([entranceSkill(top, own('trump'), null), entranceSkill(top, own('reserve_unit'), null), entranceSkill({ half: 'top', pinch: {} }, own('trump'), null)], ['trump', null, null]);
  const bottom = { half: 'bottom' };
  assert.deepEqual(['relief', 'start', null].map((walk) => entranceSkill(bottom, own('fire_brigade'), walk)), ['fire_brigade', null, null]);
  assert.equal(entranceSkill(bottom, own(), 'relief'), null);
});

test('曳光弾は、投げる瞬間に大写しをはさみ、光が消えるまで、時刻が前に戻らない', () => {
  const line = createPlayTimeline(cutPlay());
  assert.equal(line.throwEndMs - line.throwAtMs, THROW_MS);
  assert.ok(line.poseAt(line.throwAtMs + 10).thrown);
  assert.ok(line.poseAt(line.throwEndMs + 50).field.beam.q < 1);
  let last = -1;
  for (let ms = line.fieldMs; ms < line.durationMs; ms += 16) {
    const at = line.poseAt(ms).field?.ms;
    if (at === undefined) continue;
    assert.ok(at >= last - 0.001, `${ms}`);
    last = at;
  }
  assert.ok(line.resultMs > line.throwEndMs && line.durationMs > line.resultMs);
  assert.ok(cuesOf(cutPlay(), line).some(({ name, atMs }) => name === 'dash' && atMs > line.throwAtMs));
});

test('相手が投げるときと、ふつうの安打では、大写しを出さない', () => {
  assert.equal(createPlayTimeline(cutPlay({ isOwnBatting: true })).throwAtMs, null);
  const plain = createPlayTimeline(cutPlay({ cutter: undefined, field: { ...field, outs: 0, outAt: null, isCutHome: undefined, after: [true, false, true] } }));
  assert.equal(plain.throwAtMs, null);
  assert.equal(plain.resultMs, plain.fieldMs + plain.plan.resultMs);
});

test('曳光弾の結果の札は、味方の手柄として、投げた人の名前で出す', () => {
  const { tone, title, detail } = describeEffect(cutPlay());
  assert.deepEqual([tone, title, detail], ['good', '本塁憤死', '早瀬']);
});

test('大写しの絵は、どの時刻でも描ける', () => {
  for (const ms of [0, 400, 710, 900, 1490]) assert.equal(composeThrow({ look: 'own', ms }, 120, '黒鉄大隊').w, 120);
});
