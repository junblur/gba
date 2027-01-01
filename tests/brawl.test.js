import assert from 'node:assert/strict';
import test from 'node:test';
import { BRAWL_CUES, BRAWL_MS, composeBrawl } from '../js/brawl_view.js';
import { composeDuel } from '../js/duel_view.js';
import { MATCH_SOUNDS } from '../js/match_sound_data.js';
import { createPlayTimeline } from '../js/match_scene.js';

test('乱闘寸前の絵は、攻めでも守りでも、始めから終わりまで描ける', () => {
  for (const enemyTeam of ['海王団', '鉄甲連隊', '北嶺守備隊', '知らない部隊']) for (const isOwnBatting of [true, false]) for (let ms = 0; ms < BRAWL_MS; ms += 390) {
    const [own, rival] = [{ look: 'hirata' }, { look: null, rivalFace: 'round' }];
    const cast = isOwnBatting ? { main: rival, foe: own } : { main: own, foe: rival };
    assert.equal(composeBrawl({ ...cast, isOwnBatting, mates: ['hayase', 'own', 'kuroda'], faces: ['sleepy', 'round'], enemyTeam }, ms).w, 210);
  }
  assert.equal(composeBrawl({ main: { look: 'own' }, foe: { look: null }, isOwnBatting: false, enemyTeam: '鉄甲連隊' }, 3000).w, 210); // 仲間がいなくても
});

test('音は、どれもあるものだけを使い、場面の中で鳴る', () => {
  for (const [name, volume, ms] of BRAWL_CUES) assert.ok(MATCH_SOUNDS[name] && volume > 0 && ms < BRAWL_MS, name);
});

test('頭に当たる死球では、球が頭へ行く。ほかの死球は、体に当たる', () => {
  const play = { kind: 'walk', label: '死球', isHitByPitch: true, isOwnBatting: true, runs: 0, pitches: [] };
  const spotOf = (more) => { const line = createPlayTimeline({ ...play, ...more }); return line.poseAt(line.contactMs - 30); };
  assert.equal(spotOf({}).ball.to, 'body');
  assert.equal(spotOf({ isHeadHit: true }).ball.to, 'head');
  for (const isLeft of [false, true]) { const pose = spotOf({ isHeadHit: true }); assert.equal(composeDuel({ ...pose, batter: { ...pose.batter, isLeft } }, 290, '鉄甲連隊').w, 290); }
});
