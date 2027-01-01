import assert from 'node:assert/strict';
import test from 'node:test';
import { BENCH_MS, composeBench } from '../js/bench_view.js';
import { composeDuel } from '../js/duel_view.js';
import { idlePose } from '../js/duel_motion.js';
import { heatOf, isBenchJoy } from '../js/heat.js';

const match = (more = {}) => ({ done: false, inningNum: 8, score: { team: 2, enemy: 3 }, runners: '2塁', outs: 1, ...more });

test('汗と炎は、7回からの接戦だけ。得点圏なら打者に炎、二死なら投手にも炎が出る', () => {
  for (const calm of [{ inningNum: 6 }, { score: { team: 0, enemy: 5 } }, { done: true }]) assert.equal(heatOf(match(calm)), null);
  assert.deepEqual(heatOf(match({ runners: 'なし' })), { batter: { sweat: 1, flame: 0 }, pitcher: { sweat: 1, flame: 0 } });
  assert.deepEqual(heatOf(match({ runners: '1塁' })).batter.flame, 0);
  assert.deepEqual(heatOf(match()), { batter: { sweat: 1, flame: 1 }, pitcher: { sweat: 2, flame: 0 } });
  assert.deepEqual(heatOf(match({ runners: '満塁', outs: 2, inningNum: 9 })), { batter: { sweat: 1, flame: 2 }, pitcher: { sweat: 2, flame: 2 } });
});

test('ベンチの万歳は、7回からの味方の同点打と勝ち越し打だけ。サヨナラでは出さない', () => {
  const play = (more = {}) => ({ isOwnBatting: true, inningNum: 7, runs: 1, leadBefore: -1, ...more });
  assert.ok(isBenchJoy(play()) && isBenchJoy(play({ leadBefore: 0 })));
  for (const more of [{ inningNum: 6 }, { isOwnBatting: false }, { runs: 0 }, { leadBefore: -3 }, { leadBefore: 1 }]) assert.equal(isBenchJoy(play(more)), false);
  assert.equal(isBenchJoy(play(), { id: 'sayonara' }), false);
});

test('汗と炎を足すと、打席の絵が変わる。ベンチは、何人でも描ける', () => {
  const draw = (heat) => composeDuel({ ...idlePose(true, 20000), heat, ownLook: 'hirata', rivalFace: 'round' }, 210, '鉄甲連隊', 1200).data;
  assert.deepEqual(draw(null), draw(undefined));
  const changed = (heat) => { const [a, b] = [draw(null), draw(heat)]; return a.reduce((sum, value, i) => sum + (value !== b[i]), 0); };
  const [sweat, flame] = [changed(heatOf(match({ runners: 'なし' }))), changed(heatOf(match({ outs: 2 })))];
  assert.ok(sweat > 20 && flame > sweat * 10, `${sweat} ${flame}`);
  for (const mates of [[], ['own'], Array(14).fill('recruit')]) for (let ms = 0; ms < BENCH_MS; ms += 300) assert.equal(composeBench({ mates }, ms).w, 210);
});
