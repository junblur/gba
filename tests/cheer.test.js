import test from 'node:test';
import assert from 'node:assert/strict';
import { castOf, CHEER_CUES, CHEER_WORDS, cheerOf, composeCheer } from '../js/cheer.js';
import { MATCH_SOUNDS } from '../js/match_sound_data.js';

const play = (over = {}) => ({ kind: 'single', runs: 1, isOwnBatting: true, inningNum: 8, leadBefore: 0, outsAfter: 1, isPinch: true, ...over });
const foe = (over) => play({ isOwnBatting: false, runs: 0, kind: 'out', outsAfter: 3, ...over });

test('決めた打者は、進んだ塁の上で喜ぶ', () => {
  const placeOf = (kind) => cheerOf(play({ kind }), null)?.place;
  assert.deepEqual(['single', 'walk', 'double', 'homerun'].map(placeOf), ['first', 'first', 'second', 'home']);
  assert.equal(cheerOf(play({ inningNum: 2 }), null), null); // 早い回の先制では、まだ喜ばない
  assert.equal(cheerOf(play({ leadBefore: 2 }), null), null);
});

test('危機を脱した投手は、マウンドで喜ぶ', () => {
  assert.deepEqual(cheerOf(foe(), null), { kind: 'escape', place: 'mound' });
  for (const over of [{ outsAfter: 2 }, { isPinch: false }, { runs: 1 }, { leadBefore: 5 }]) assert.equal(cheerOf(foe(over), null), null);
});

test('逆転されたときと、終盤の好機に倒れたときは、悔しがる', () => {
  assert.deepEqual(cheerOf(foe({ kind: 'homerun', runs: 2 }), { tone: 'bad' }), { kind: 'regret', place: 'mound', isOver: false });
  assert.deepEqual(cheerOf(play({ kind: 'strikeout', runs: 0, outsAfter: 3, leadBefore: -1 }), null), { kind: 'regret', place: 'home' });
  assert.equal(cheerOf(play({ kind: 'out', runs: 0, outsAfter: 3, leadBefore: 1 }), null), null);
});

test('仲間が寄ってくるのは、試合が終わったときだけ', () => {
  assert.equal(cheerOf(foe({ inningNum: 9, leadBefore: -1, isPinch: false }), null).kind, 'victory');
  assert.equal(cheerOf(foe({ inningNum: 9 }), null).kind, 'escape'); // 同点なら、延長が続く
  assert.equal(cheerOf(foe({ inningNum: 9, kind: 'single', runs: 1, outsAfter: 1 }), { id: 'sayonara', tone: 'bad' }).isOver, true);
  const scene = { enemyTeam: '北嶺守備隊', main: 'saeki', catcher: 'hirata' };
  const isSame = (over) => [600, 1500, 2200].every((ms) => Buffer.compare(Buffer.from(composeCheer({ ...scene, ...over, mates: ['kuroda'] }, ms).data), Buffer.from(composeCheer({ ...scene, ...over, catcher: null, mates: [] }, ms).data)) === 0);
  assert.ok([{ kind: 'hero', place: 'first' }, { kind: 'escape', place: 'mound' }, { kind: 'regret', place: 'mound' }].every(isSame));
});

test('どの場面も、誰が出ても描けて、音もそろっている', () => {
  const team = ['hero', 'gaspar', 'hirata', 'mob_1', 'saeki', 'unique_pitcher'].map((id) => ({ id }));
  for (const [kind, places] of Object.entries({ hero: ['first', 'second', 'home'], escape: ['mound'], victory: ['mound'], regret: ['mound', 'home', 'first'] })) {
    assert.ok(CHEER_WORDS[kind]);
    CHEER_CUES[kind].forEach(([name]) => assert.ok(MATCH_SOUNDS[name], name));
    for (const place of places) for (const { id } of team) for (const ms of [0, 1200, 2250]) {
      const image = composeCheer({ kind, place, enemyTeam: '北嶺守備隊', ...castOf({ ownMemberId: id, ownCatcherId: 'hirata', isOwnBatting: place !== 'mound' }, team) }, ms);
      assert.equal(image.data.length, image.w * image.h * 4);
    }
  }
});
