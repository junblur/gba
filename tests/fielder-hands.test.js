import assert from 'node:assert/strict';
import test from 'node:test';
import { composeField } from '../js/fielding_view.js';
import { throwsLeft, withHands } from '../js/fielder_hands.js';
import { composePickoff } from '../js/pickoff_view.js';

const NINE = [{ id: 'gaspar', name: 'ガスパル', pos: '一' }, { id: 'hirata', name: '平田', pos: '外' }, { id: 'a', name: '甲', pos: '遊', throws: 'L' }, { id: 'b', name: '乙', pos: '捕' }];

test('左投げの人が守る位置と、返球する人の利き手が、記録に付く', () => {
  assert.equal(throwsLeft(NINE[0]), true);
  const play = withHands({ kind: 'out', cutter: { id: 'hirata', name: '平田' } }, NINE);
  assert.deepEqual([play.lefties, play.cutter.isLeft], [['一', '遊'], false]);
  assert.equal(withHands(null, NINE), null);
});

test('グラブは、右投げなら左手、左投げなら右手にはめる', () => {
  // 牽制を待つ野手。画面では、本人の左手が右側に見える
  const brownAt = (isCoverLeft) => {
    const { w, data } = composePickoff({ kind: 'safe', base: 0, isLeft: false, isOwnBatting: false, coverLook: 'saeki', isCoverLeft, enemyTeam: '近衛独立隊' }, 1250, 230);
    const xs = [];
    for (let y = 130; y < 175; y++) for (let x = 135; x < 200; x++) if (data[(y * w + x) * 4] === 136 && data[(y * w + x) * 4 + 1] === 64) xs.push(x);
    return xs.reduce((sum, x) => sum + x, 0) / xs.length;
  };
  assert.ok(brownAt(false) > brownAt(true) + 15, `${brownAt(false)} ${brownAt(true)}`);
});

test('上から見た映像でも、利き手で絵が変わる', () => {
  const plan = { fielders: { 一: [{ t: 0, at: [70, 60] }] }, ball: [{ t0: 0, t1: 9000, from: [56, 87], to: [30, 20] }], runners: [], marks: [], catches: [{ name: '一', atMs: 1000, isHigh: true }], dives: [], resultMs: 5000 };
  const draw = (lefties) => composeField({ plan, ms: 950, isOwnBatting: false, lefties }, 230, '近衛独立隊').data;
  assert.notDeepEqual(draw([]), draw(['一']));
});
