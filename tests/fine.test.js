import assert from 'node:assert/strict';
import test from 'node:test';
import { fieldPose, planField } from '../js/fielding.js';
import { composeField } from '../js/fielding_view.js';
import { composeBlunder } from '../js/comic_view.js';
import { createFineCounts, createSaveCounts, FINE, FINE_WORDS, fineOf, pickFine, pickSave, SAVE, saveOf } from '../js/fine.js';
import { composeFine, fineCues, fineMs } from '../js/fine_view.js';
import { createPlayTimeline } from '../js/match_scene.js';

const NONE = [null, null, null];
const play = (roll, more = {}, field = {}) => ({
  kind: 'out', runs: 0, inningNum: 3, isOwnBatting: false, pitches: [], lefties: [], ...more,
  field: { shift: 'normal', tendency: 'normal', trajectory: 2, before: [false, false, false], after: NONE, outsBefore: 0, outs: 1, outAt: null, isLeft: false, park: '第二遊撃隊', roll, ...field },
});
const rolls = Array.from({ length: 900 }, (_, i) => [(i * 0.618) % 1, (i * 0.377) % 1, (i * 0.241) % 1]);
const double = (roll) => play(roll, { label: '併殺打' }, { before: [true, false, false], outs: 2, outAt: 0, forced: '走者' });
const all = [...rolls.map((roll) => play(roll)), ...rolls.map(double)];
const shown = (one) => { const fine = fineOf(one); return fine && { ...one, fine, field: { ...one.field, fine } }; };

test('打球に合う好守備が選ばれる。5種類とも、どれかの打球で出る', () => {
  const spots = { bare: ['三', '投'], jump: ['遊'], flip: ['遊'], back: ['二'], slide: ['左', '中', '右'] };
  const seen = new Set();
  for (const one of all) {
    const fine = fineOf(one);
    if (!fine) continue;
    seen.add(fine.kind);
    assert.ok(spots[fine.kind].includes(fine.by), `${fine.kind} ${fine.by}`);
  }
  assert.deepEqual([...seen].sort(), Object.keys(FINE_WORDS).sort());
});

test('安打・バント・失策・5人内野と、左投げの遊撃手には出さない', () => {
  for (const roll of rolls.slice(0, 200)) {
    for (const other of [play(roll, { kind: 'single' }), play(roll, { bunt: { ball: 'first' } }), play(roll, { kind: 'error' }, { errorAt: '遊', errorKind: 'tunnel' }), play(roll, {}, { shift: 'five' })]) assert.equal(fineOf(other), null);
    assert.notEqual(fineOf(play(roll, { lefties: ['遊'] }))?.kind, 'jump');
  }
});

test('大写しにしても、アウトになる人は変わらない。上からの映像も、最後まで描ける', () => {
  for (const one of all.filter((_, i) => i % 3 === 0)) {
    const fine = shown(one);
    if (!fine) continue;
    const outs = (plan) => plan.marks.filter(({ isOut }) => isOut).map(({ at }) => at.length && plan.type !== 'fly' ? at.join() : 'fly');
    assert.deepEqual(outs(planField(fine)), outs(planField(one)));
    const timeline = createPlayTimeline(fine);
    assert.equal(timeline.clashEndMs - timeline.clashAtMs, fineMs(fine.fine.kind));
    assert.ok(timeline.resultMs >= timeline.clashEndMs - 20, fine.fine.kind);
    assert.ok(timeline.poseAt(timeline.clashAtMs + 20).fine);
    for (let ms = 0; ms < timeline.durationMs; ms += 90) {
      const { field } = timeline.poseAt(ms);
      if (field) assert.ok(fieldPose(field.plan, field.ms).ball.at.every(Number.isFinite));
    }
  }
});

test('1試合に見せる数には限りがあり、同じものは続かない。守備がうまいほど、よく出る', () => {
  let counts = createFineCounts();
  const kinds = [];
  for (const one of all) { const got = pickFine(one, counts, () => 90); counts = got.counts; if (got.fine) kinds.push(got.fine.kind); }
  assert.equal(kinds.length, FINE.max);
  assert.ok(kinds.every((kind, i) => kind !== kinds[i - 1]));
  assert.equal(pickFine({ ...all[0], inningNum: 1 }, counts).counts.shown <= 1, true); // 次の試合では、数え直す
  const times = (defense) => all.filter((one) => pickFine(one, createFineCounts(), () => defense).fine).length;
  assert.ok(times(85) > times(40) * 1.5 && times(40) > times(10), `${times(85)} ${times(40)} ${times(10)}`);
});

test('5つの絵は、右投げも左投げも、始めから終わりまで描ける', () => {
  for (const kind of Object.keys(FINE_WORDS)) for (const isLeft of [false, true]) for (const look of [null, 'hirata']) for (let ms = 0; ms < fineMs(kind); ms += 170) {
    const who = { look, isLeft, rivalFace: 'round' };
    assert.equal(composeFine({ kind, by: '遊', who, mate: who, runner: who, enemyTeam: '海王団' }, ms, 236).w, 236);
  }
  for (const kind of Object.keys(FINE_WORDS)) assert.ok(fineCues(kind, true).every(([, volume, ms]) => volume > 0 && ms >= 0 && ms <= fineMs(kind)));
});

const QUIRKS = { sway: '海王団', hop: '黒鉄大隊', slip: '北嶺守備隊', lost: '北嶺守備隊', stuck: '鉄甲連隊' };
test('球場のくせに負けない好守備は、その球場の、ふつうの凡退だけで起きる', () => {
  const seen = new Set();
  for (const roll of rolls) for (const park of new Set(Object.values(QUIRKS))) {
    const save = saveOf(play(roll, {}, { park }));
    if (!save) continue;
    seen.add(save.kind);
    assert.equal(QUIRKS[save.kind], park);
    assert.equal(saveOf(play(roll, { kind: 'single' }, { park })), null);
  }
  assert.deepEqual([...seen].sort(), Object.keys(QUIRKS).sort());
  assert.ok(rolls.every((roll) => saveOf(play(roll, {}, { park: '近衛独立隊' })) === null)); // くせのない球場
  assert.ok(rolls.some((roll) => saveOf(play(roll), true)?.isDusty)); // 砂ぼこりの日は、どこでも見失う
});

test('くせに負けない好守備でも、アウトになる人は変わらない。守備がうまいほど多く、1試合に見せる数には限りがある', () => {
  const games = rolls.filter((_, i) => i % 4 === 0).flatMap((roll) => Object.values(QUIRKS).map((park) => play(roll, {}, { park })));
  const drawn = {};
  for (const one of games) {
    const fine = saveOf(one);
    if (!fine) continue;
    const timeline = createPlayTimeline({ ...one, fine, field: { ...one.field, fine } });
    assert.equal(timeline.plan.marks.filter(({ isOut }) => isOut).length, 1);
    assert.equal(timeline.plan.quirk.kind, fine.kind); // 上からの画面でも、安打のときと同じ、船の傾きや球の跡が出る
    assert.ok(timeline.resultMs >= timeline.clashEndMs - 20 && timeline.plan.show.skipMs > 0, fine.kind);
    for (let ms = 0; ms < timeline.durationMs; ms += 120) { const { field } = timeline.poseAt(ms); if (field) assert.ok(fieldPose(field.plan, field.ms).ball.at.every(Number.isFinite)); }
    if (drawn[fine.kind]) continue; // 上からの画面は、種類ごとに1つ描いてみる
    drawn[fine.kind] = true;
    for (let ms = 0; ms < timeline.durationMs; ms += 200) { const { field } = timeline.poseAt(ms); if (field) assert.equal(composeField(field, 220, one.field.park).w, 220); }
  }
  const many = Array.from({ length: 6000 }, (_, i) => play([(i * 0.618) % 1, (i * 0.377) % 1, (i * 0.24137) % 1], {}, { park: '海王団' }));
  const times = (defense) => many.filter((one) => pickSave(one, createSaveCounts(), () => defense).fine).length;
  assert.ok(times(85) > times(45) && times(45) > times(10), `${times(85)} ${times(45)} ${times(10)}`);
  let counts = createSaveCounts();
  let shownTimes = 0;
  for (const one of many) { const got = pickSave(one, counts, () => 90); counts = got.counts; shownTimes += Number(Boolean(got.fine)); }
  assert.equal(shownTimes, SAVE.max);
});

test('捕れる場面と、安打になる場面は、始まりの絵が同じ（結果が先に分からない）', () => {
  for (const [kind, enemyTeam] of Object.entries(QUIRKS)) for (const side of [-1, 1]) for (const isLeft of [false, true]) {
    const scene = { kind, at: '遊', by: '遊', side, isFront: true, who: { look: 'hirata', isLeft }, enemyTeam };
    for (const ms of [0, 300, 640]) assert.deepEqual(composeFine(scene, ms, 220).data, composeBlunder(scene, ms, 220).data, `${kind} ${ms}`);
    for (let ms = 700; ms < fineMs(kind); ms += 190) assert.equal(composeFine(scene, ms, 220).w, 220);
  }
});
