import assert from 'node:assert/strict';
import test from 'node:test';
import { composeCheer } from '../js/cheer.js';
import { BLUNDER_WORDS, COMIC, createComicCounts, pickComic } from '../js/comic.js';
import { blunderMs, BREAK_MS, composeBlunder, SORRY_TITLES } from '../js/comic_view.js';
import { createPlayTimeline } from '../js/match_scene.js';

const field = (more = {}) => ({ shift: 'normal', tendency: 'normal', trajectory: 2, before: [false, false, false], after: [false, false, false], outsBefore: 0, outs: 1, outAt: null, isLeft: false, park: '第二遊撃隊', roll: [0.1, 0.5, 0], ...more });
const out = (more = {}) => ({ kind: 'out', runs: 0, isOwnBatting: true, inningNum: 3, pitches: [], forms: { batter: {}, pitcher: {} }, field: field(), ...more });
const error = (at, errorKind, roll = [0.1, 0.5, 0.5]) => out({ kind: 'error', field: field({ outs: 0, after: [true, false, false], errorAt: at, errorKind, roll }) });
const who = { look: 'hirata', isLeft: false };

test('バットが折れるのは、ふつうの凡退だけで、1試合に決めた回数まで', () => {
  let counts = createComicCounts();
  let shown = 0;
  for (let i = 0; i < 9; i += 1) {
    const comic = pickComic(out(), counts);
    counts = comic.counts;
    shown += Number(Boolean(comic.bat));
  }
  assert.equal(shown, COMIC.bat.max);
  for (const more of [{ label: '併殺打' }, { bunt: { style: 'bunt' } }, { home: {} }, { kind: 'strikeout', field: null }]) assert.equal(pickComic(out(more), createComicCounts()).bat, undefined);
});

test('同じ種類の失策は、1試合に1回だけ見せる。次の試合では、また見せる', () => {
  const first = pickComic(error('三', 'tunnel'), createComicCounts());
  assert.deepEqual(first.blunder, { kind: 'tunnel', at: '三', mate: null });
  assert.equal(pickComic(error('三', 'tunnel'), first.counts).blunder, undefined);
  assert.equal(pickComic(error('遊', 'wild'), first.counts).blunder.kind, 'wild');
  assert.ok(pickComic({ ...error('三', 'tunnel'), inningNum: 1 }, first.counts).blunder);
});

test('外野の落球は、となりの人とぶつかることも、ゆずり合うこともある', () => {
  const kinds = new Set(Array.from({ length: 20 }, (_, i) => pickComic(error('左', 'drop', [0.1, i / 20 + 0.01, 0.5]), createComicCounts()).blunder.kind));
  assert.deepEqual([...kinds].sort(), ['bump', 'drop', 'gap']);
});

test('同じ側の打者に2度当てると、いつも乱闘寸前になる', () => {
  const hit = (isOwnBatting) => out({ kind: 'walk', isHitByPitch: true, isOwnBatting, field: null });
  const first = pickComic(hit(true), createComicCounts());
  assert.ok(['sorry', 'glare', 'agony', 'brawl'].includes(first.sorry));
  assert.equal(pickComic(hit(false), first.counts).sorry, pickComic(hit(false), createComicCounts()).sorry); // 相手の側は、別に数える
  assert.equal(new Set([0, 1, 2, 3].map((pitchesBefore) => pickComic({ ...hit(true), pitchesBefore }, createComicCounts()).sorry)).size, 4);
  assert.equal(pickComic(hit(true), first.counts).sorry, 'brawl');
});

test('場面をはさむと、その長さだけ、結果が後ろへずれる', () => {
  const plain = createPlayTimeline(error('三', 'tunnel'));
  const shown = createPlayTimeline({ ...error('三', 'tunnel'), blunder: { kind: 'tunnel', who } });
  assert.equal(Math.round(shown.resultMs - plain.resultMs), blunderMs('tunnel'));
  assert.ok(shown.poseAt(shown.clashAtMs + 10).blunder);
  const broken = createPlayTimeline(out({ isBatBroken: true }));
  assert.ok(broken.poseAt(broken.contactMs + 100).broken);
  assert.ok(broken.fieldMs - broken.contactMs >= BREAK_MS);
});

test('どの場面も、左投げでも右投げでも、敵でも味方でも描ける', () => {
  for (const kind of Object.keys(BLUNDER_WORDS)) for (const person of [who, { look: null, rivalFace: 'round', isLeft: true }]) {
    for (let ms = 0; ms < blunderMs(kind); ms += 190) assert.ok(composeBlunder({ kind, who: person, mate: person, enemyTeam: '第二遊撃隊' }, ms).data.length > 0);
  }
  for (const kind of Object.keys(SORRY_TITLES)) for (const isLeft of [true, false]) for (let ms = 0; ms < 3200; ms += 190) {
    composeCheer({ kind, place: 'mound', enemyTeam: '北嶺守備隊', main: { ...who, isLeft }, foe: { look: null, rivalFace: 'sleepy' } }, ms);
  }
});

test('甲板の球場で、船の揺れで曲がったゴロは、1試合に決まった回数だけ大写しにする', () => {
  const play = { kind: 'single', inningNum: 3, isOwnBatting: true, runs: 0, field: { park: '海王団', shift: 'normal', tendency: 'normal', trajectory: 2, before: [false, false, false], after: [true, false, false], outsBefore: 0, outs: 0, outAt: null, roll: [0.2, 0.4, 0.5], ground: 'sway' } };
  let counts = createComicCounts();
  for (let i = 0; i <= COMIC.quirk.max; i++) {
    const picked = pickComic(play, counts);
    assert.equal(picked.blunder?.kind, i < COMIC.quirk.max ? 'sway' : undefined);
    if (picked.blunder) assert.ok(picked.blunder.at && [1, -1].includes(picked.blunder.side));
    counts = picked.counts;
  }
  for (const [kind, enemyTeam] of [['sway', '海王団'], ['hop', '黒鉄大隊'], ['slip', '北嶺守備隊'], ['lost', '北嶺守備隊'], ['stuck', '鉄甲連隊'], ['crash', '第二遊撃隊']]) {
    assert.ok(BLUNDER_WORDS[kind]);
    for (const side of [1, -1]) for (let ms = 0; ms < blunderMs(kind); ms += 230) assert.equal(composeBlunder({ kind, at: '遊', side, isFront: side > 0, isDusty: side < 0, who: { look: null, rivalFace: 'round' }, enemyTeam }, ms).w, 210);
  }
});
