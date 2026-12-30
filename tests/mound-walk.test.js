import test from 'node:test';
import assert from 'node:assert/strict';
import { MATCH_SOUNDS } from '../js/match_sound_data.js';
import { composeWalkIn, takeWalkIn, WALK_IN_CUES, WALK_IN_MS } from '../js/mound_walk.js';
import { ROYAL_MATCH_SCHEDULE } from '../js/royal_match.js';

const half = (over = {}) => ({ half: 'bottom', inningNum: 1, outs: 0, runners: 'なし', ...over });

test('先発、救援、最終回の登板だけを見せる', () => {
  const match = half();
  assert.equal(takeWalkIn(match, 'hero'), 'start');
  assert.equal(takeWalkIn(match, 'hero'), null, '次の打者では出ない');
  Object.assign(match, { inningNum: 2 });
  assert.equal(takeWalkIn(match, 'hero'), null, '続けて投げる回では出ない');
  Object.assign(match, { inningNum: 5, outs: 1, runners: '1塁' });
  assert.equal(takeWalkIn(match, 'mob_1'), 'relief');
  Object.assign(match, { inningNum: 9, outs: 0, runners: 'なし' });
  assert.equal(takeWalkIn(match, 'mob_1'), 'last');
  Object.assign(match, { inningNum: 10 });
  assert.equal(takeWalkIn(match, 'mob_1'), null, '延長では、もう出ない');
});

test('攻撃のときと、途中から始めた試合の1人目では、出ない', () => {
  assert.equal(takeWalkIn(half({ half: 'top' }), 'hero'), null);
  assert.equal(takeWalkIn(half({ inningNum: 4 }), 'hero'), null);
  assert.equal(takeWalkIn(half({ outs: 1 }), 'hero'), null);
});

test('どの球場でも、始めから終わりまで描けて、音もそろっている', () => {
  WALK_IN_CUES.forEach(([name, volume, ms]) => assert.ok(MATCH_SOUNDS[name] && volume > 0 && ms < WALK_IN_MS));
  for (const { enemyTeam } of ROYAL_MATCH_SCHEDULE) for (const look of ['own', 'recruit', 'gaspar']) for (let ms = 0; ms <= WALK_IN_MS; ms += 650) {
    const image = composeWalkIn({ look, enemyTeam }, ms);
    assert.equal(image.data.length, image.w * image.h * 4);
  }
});
