import assert from 'node:assert/strict';
import test from 'node:test';
import { composeGrand, GRAND_MS, grandCues } from '../js/grand_view.js';
import { PERFECT_SHARE, playHit } from '../js/hit_play.js';
import { cuesOf } from '../js/match_cues.js';
import { createPlayTimeline } from '../js/match_scene.js';
import { ROYAL_MATCH_SCHEDULE } from '../js/royal_match.js';
import { SKILL_WORDS } from '../js/skill_words.js';

const hitOf = (half, touch, random = Math.random, homerRate = 1) => playHit({ half, outs: 0, inningNum: 5, score: { team: 0, enemy: 0 } }, { bases: [false, false, false], names: [null, null, null], odds: { double: 0, score: 0.5 }, homerRate, fielders: [], speed: 50, runSpeed: 50, batterName: '甲', ids: [], shift: 'normal', touch }, random);
const playOf = (over = {}) => ({
  kind: 'homerun', runs: 1, isOwnBatting: true, ownMemberId: 'hero', rivalFace: 0, pitches: [], forms: { batter: { stance: 'square' }, pitcher: {} }, grand: { pitcherFace: 1, isPitcherLeft: false },
  field: { shift: 'normal', tendency: 'normal', trajectory: 3, before: [false, false, false], after: [false, false, false], outsBefore: 0, outs: 0, outAt: null, roll: [0.1, 0.4, 0.6] }, ...over,
});

test('芯に当てた本塁打は必ず、作戦式の本塁打はたまに、会心になる。敵と、ずれた当たりは、ならない', () => {
  const share = (half, touch) => Array.from({ length: 2000 }, () => hitOf(half, touch)).filter(({ kind, isPerfect }) => kind === 'homerun' && isPerfect).length / 2000;
  assert.equal(share('top', 'core'), 1);
  assert.ok(Math.abs(share('top') - PERFECT_SHARE) < 0.05);
  for (const [half, touch] of [['top', 'good'], ['top', 'graze'], ['bottom', undefined], ['bottom', 'core']]) assert.equal(share(half, touch), 0, `${half} ${touch}`);
  assert.equal(hitOf('top', 'core', () => 0.99, 0).isPerfect, false, '本塁打でなければ、ならない');
});

test('打った瞬間から特別な場面になり、終わってから結果が出る', () => {
  const play = playOf();
  const timeline = createPlayTimeline(play, 130);
  assert.ok(timeline.poseAt(timeline.contactMs + 10).grand);
  assert.ok(timeline.poseAt(timeline.contactMs + GRAND_MS + 10).field);
  assert.ok(timeline.resultMs > timeline.contactMs + GRAND_MS && timeline.resultMs < timeline.contactMs + GRAND_MS + 600);
  const cues = cuesOf(play, timeline).map(({ name }) => name);
  assert.ok(grandCues.every(([name]) => cues.includes(name)));
  const usual = createPlayTimeline(playOf({ grand: undefined }), 130);
  assert.equal(usual.clashAtMs, null);
});

test('どの球場・利き手・向きでも描ける。筆文字がある', () => {
  assert.equal(SKILL_WORDS.perfect.text, '会心ノ一撃');
  for (const { enemyTeam } of ROYAL_MATCH_SCHEDULE) for (const isLeft of [true, false]) {
    const play = playOf({ forms: { batter: { stance: 'square', isLeft }, pitcher: { isLeft } }, grand: { pitcherFace: 0, isPitcherLeft: isLeft } });
    const timeline = createPlayTimeline(play);
    for (let ms = 1; ms < GRAND_MS; ms += 390) {
      const { grand } = timeline.poseAt(timeline.contactMs + ms);
      assert.equal(composeGrand({ ...grand, enemyTeam }, ms, 290).data.length, 290 * 200 * 4);
    }
  }
});
