import assert from 'node:assert/strict';
import test from 'node:test';
import { AFTER_KINDS, afterOf, afterPose, afterWaitMs, leanFoul } from '../js/after_swing.js';
import { FINISHES, PATHS } from '../js/batting_form.js';
import { playPose, TIMING } from '../js/duel_motion.js';
import { composeDuel } from '../js/duel_view.js';
import { createPlayTimeline } from '../js/match_scene.js';
import { TEAM_NAMES } from '../js/team_colors.js';

const base = { batterName: '前田', inningNum: 3, pitchesBefore: 20, runs: 0, isOwnBatting: true, pitches: [], forms: { batter: { swing: 'power', path: 'level', finish: 'both' }, pitcher: {} } };
const many = (more, plan) => Array.from({ length: 24 }, (_, pitchesBefore) => afterOf({ ...base, ...more, pitchesBefore }, plan)?.kind ?? null);
const kindsOf = (...args) => [...new Set(many(...args))].sort((a, b) => String(a).localeCompare(String(b)));
const ballTo = (more) => ({ type: 'hit', ball: [{ to: [56, 30], t0: 0, t1: 700, arc: 8, ...more }] });

test('打ったあとの動きは、打席の結果に合う', () => {
  assert.deepEqual(kindsOf({ kind: 'homerun' }), ['flip', 'stroll']);
  const calm = { kind: 'homerun', forms: { batter: { swing: 'normal', finish: 'both', path: 'level' } } };
  assert.ok(kindsOf(calm).includes('quiet') && kindsOf(calm).includes('null') === false && many(calm).includes(null), '跳びはねて喜ぶ人もいる');
  const slow = { type: 'カーブ', kmh: 105 }; const fast = { type: null, kmh: 145 };
  assert.deepEqual(kindsOf({ kind: 'out', lastPitch: slow }, { type: 'popup' }), ['skyward']);
  assert.ok(many({ kind: 'out', lastPitch: fast }, { type: 'popup' }).includes('arch'));
  assert.ok(many({ kind: 'out', lastPitch: fast }, { type: 'grounder' }).includes('numb'));
  assert.deepEqual(kindsOf({ kind: 'out', label: '併殺打' }, { type: 'grounder' }), ['grimace']);
  assert.ok(kindsOf({ kind: 'strikeout', lastPitch: slow }).includes('knee') && kindsOf({ kind: 'strikeout', lastPitch: fast }).includes('spin'));
  assert.deepEqual(kindsOf({ kind: 'strikeout', judge: 'strikeout' }), ['freeze', 'glance'], '見逃し');
  assert.deepEqual(kindsOf({ kind: 'single' }, ballTo({ arc: 24, t1: 1000 })), ['pray']);
  assert.ok(many({ kind: 'single' }, ballTo({ t1: 600 })).includes('stun'));
  assert.deepEqual(kindsOf({ kind: 'single', inningNum: 7, leadBefore: -1, runs: 2 }, ballTo({})), ['raise']);
  assert.ok(many({ kind: 'double' }, ballTo({})).includes('pump') && many({ kind: 'walk' }).includes('trot'));
  assert.deepEqual(kindsOf({ kind: 'out', bunt: { ball: 'pop' } }), ['hug']);
  for (const more of [{ bunt: { ball: 'first' } }, { isBatBroken: true }, { grand: {} }, { blunder: {} }, { dropped: {} }, { isHitByPitch: true }]) assert.deepEqual(new Set(many({ kind: 'homerun', ...more })), new Set([null]));
});

test('どの動きも、どの振り方から、左右どちらでも描ける。振り抜きから、とびとびにならない', () => {
  for (const kind of AFTER_KINDS) for (const path of Object.keys(PATHS)) for (const finish of Object.keys(FINISHES)) for (const isLeft of [false, true]) {
    const style = { path, finish, isLeft };
    let before = null;
    for (let ms = 0; ms < 1700; ms += 20) {
      const pose = afterPose({ kind }, ms, style);
      if (!pose) continue;
      if (before) assert.ok(Math.abs(pose.form.headY - before.headY) < 14 && Math.abs(pose.form.hipX - before.hipX) < 12, `${kind} ${ms}`);
      before = pose.form;
    }
    if (path === 'level') for (let ms = 0; ms < 1700; ms += 170) composeDuel(playPose({ ...base, kind: 'out', after: { kind }, forms: { batter: style, pitcher: {} } }, TIMING.contact + ms), 290, TEAM_NAMES[0]);
  }
});

test('一塁のほうへ進む（右打者も左打者も、画面の左へ）。放り投げたバットは、捕手と反対へ飛ぶ', () => {
  for (const isLeft of [false, true]) {
    const at = (kind, ms) => afterPose({ kind }, ms, { isLeft }).form;
    const toFirst = (far) => (isLeft ? far : -far);
    assert.ok(toFirst(at('dash', 600).hipX - at('dash', 200).hipX) > 30);
    assert.ok(toFirst(at('stroll', 1500).hipX - at('stroll', 700).hipX) > 10);
    assert.ok(at('flip', 1480).tossed.x > 40);
  }
});

test('動きを見せるあいだだけ、グラウンドの映像に変わるのを待つ', () => {
  const field = { shift: 'normal', tendency: 'slugger', trajectory: 3, before: [false, false, false], after: [false, false, false], outsBefore: 0, outs: 0, isLeft: false, park: TEAM_NAMES[0], outAt: null, roll: [0.5, 0.5, 0.5], choice: null };
  const line = (more) => createPlayTimeline({ ...base, kind: 'homerun', runs: 1, field, ...more });
  const waits = new Set([0, ...AFTER_KINDS.map((kind) => afterWaitMs({ kind }))]);
  const [shown, plain] = [line({}), line({ isBatBroken: true })];
  assert.ok(waits.has(shown.fieldMs - shown.contactMs - 430) && shown.fieldMs - shown.contactMs > 1000);
  assert.equal(shown.resultMs - shown.fieldMs, plain.resultMs - plain.fieldMs);
});

test('惜しいファウルでは体をかたむけ、次の球までに戻る', () => {
  const form = { lean: 0, headX: 0, hipX: 0 };
  assert.ok(leanFoul(form, { kmh: 141 }, 430).lean > 0.2);
  for (const ms of [0, 660]) assert.equal(leanFoul(form, { kmh: 141 }, ms), form);
  assert.equal(leanFoul(form, { kmh: 140 }, 430), form, 'いつもではない');
});
