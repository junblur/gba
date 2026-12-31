import assert from 'node:assert/strict';
import test from 'node:test';
import { composeField } from '../js/fielding_view.js';
import { planField } from '../js/fielding.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { takeNotices } from '../js/rival_staff.js';
import { applyMatchTactic, createRoyalMatchState, createStoryPrep, ROYAL_MATCH_SCHEDULE } from '../js/royal_match.js';
import { coverOf } from '../js/steal_play.js';
import { START_MS } from '../js/steal_start.js';
import { composeSteal, STEAL_MS, stealCues, stealWords } from '../js/steal_view.js';

const start = (over) => {
  const state = ensureNineMembers({ week: 40, morale: 50, luck: 4, food: 50, stamina: 80, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
  const m = createRoyalMatchState(state, null, createStoryPrep(state));
  state.royalMatch = m;
  return { state, m: Object.assign(m, { done: false, needsIntervention: true, tactics: [], ...over }) };
};

test('塁に入る人は、三塁なら三塁手、二塁なら打者の左右で変わる', () => {
  assert.deepEqual([coverOf(1, false), coverOf(0, false), coverOf(0, true)], ['三', '二', '遊']);
});

test('自軍の奪塁は、成功も失敗も記録に残る', () => {
  const seen = new Set();
  for (let i = 0; i < 60; i++) {
    const { state, m } = start({ half: 'top', inningNum: 3, outs: 0, runners: '1塁', runnerNames: ['平田', null, null] });
    applyMatchTactic(state, m, 'steal');
    const { steal } = m;
    assert.deepEqual([steal.runner, steal.from, steal.isOwnBatting], ['平田', 0, true]);
    assert.ok(steal.catcher);
    seen.add(steal.isSafe);
  }
  assert.equal(seen.size, 2);
});

test('相手の奪塁も記録に残り、紙は場面の中だけで出す', () => {
  const { state, m } = start({ half: 'bottom', inningNum: 3, outs: 0, runners: '2塁', runnerNames: [null, '敵', null], enemyPlan: { tacticId: 'steal', side: null } });
  applyMatchTactic(state, m, 'auto_def');
  assert.deepEqual([m.steal.runner, m.steal.from, m.steal.isOwnBatting, m.steal.cover], ['敵', 1, false, '三']);
  assert.ok(!takeNotices(m).some(({ title }) => title?.startsWith('奪塁')));
});

test('場面は、どの球場でも最後まで描ける', () => {
  for (const { enemyTeam } of ROYAL_MATCH_SCHEDULE) for (const isSafe of [true, false]) for (let ms = 0; ms < STEAL_MS; ms += 700) {
    const { w, h, data } = composeSteal({ isSafe, isOwnBatting: isSafe, runnerLook: isSafe ? 'hirata' : null, enemyTeam }, ms, 230);
    assert.equal(data.length, w * h * 4);
  }
  assert.ok(stealCues({ isSafe: true, isOwnBatting: true }).every(([, , ms]) => ms < STEAL_MS));
  const words = (isSafe, isOwnBatting) => stealWords({ isSafe, isOwnBatting, runner: '甲', catcher: '乙', from: 0 });
  assert.equal(words(true, true).line, '甲、二塁を奪った！');
  assert.equal(words(false, false).line, '甲を、二塁で刺した！');
  assert.equal(words(true, false).line, '甲に、二塁を奪われた！');
  assert.equal(words(false, true).line, '甲、二塁で刺された！');
  assert.equal(words(false, false).paper.detail, '乙');
});

test('打球を追う映像では、先攻の応援席は左、後攻は右', () => {
  const plan = planField({ kind: 'out', runs: 0, label: null, field: { shift: 'normal', tendency: 'normal', trajectory: 2, before: [null, null, null], after: [null, null, null], outsBefore: 0, outs: 1, outAt: null, isLeft: false, roll: [0.3, 0.4, 0.5] } });
  const own = '190,169,114'; // 自軍の帽子
  const hasOwn = (isHome, from, to) => {
    const img = composeField({ plan, ms: 0, isOwnBatting: true, isHome }, 230, '近衛独立隊');
    for (let y = 20; y < 90; y++) for (let x = from; x < to; x++) if (img.data.slice((y * img.w + x) * 4, (y * img.w + x) * 4 + 3).join() === own) return true;
    return false;
  };
  assert.deepEqual([hasOwn(false, 0, 60), hasOwn(false, 170, 230)], [true, false]);
  assert.deepEqual([hasOwn(true, 0, 60), hasOwn(true, 170, 230)], [false, true]);
});

test('捕手は送球のあいだ、頭の高さを変えない', () => {
  const topOf = (ms) => { // 帽子の赤が見える、いちばん上
    const { w, h, data } = composeSteal({ isSafe: true, isOwnBatting: true, enemyTeam: '鉄甲連隊' }, ms, 230);
    for (let y = 0; y < h; y++) for (let x = 40; x < 90; x++) if (data[(y * w + x) * 4] > 200 && data[(y * w + x) * 4 + 1] < 70) return y;
    return null;
  };
  const tops = [100, 430, 600, 800, 930, 1100].map((ms) => topOf(START_MS + ms));
  assert.ok(Math.max(...tops) - Math.min(...tops) <= 4, tops.join());
});

test('走者は、頭の高さを変えずに、だんだん速く飛び出す', () => {
  const capOf = (ms) => { // 帽子の赤の、上の端と左の端
    const { w, h, data } = composeSteal({ isSafe: true, isOwnBatting: false, enemyTeam: '鉄甲連隊' }, ms, 230);
    let [top, left] = [h, w];
    for (let y = 0; y < 70; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4] > 200 && data[(y * w + x) * 4 + 1] < 70) [top, left] = [Math.min(top, y), Math.min(left, x)];
    return { top, left };
  };
  const caps = [300, 560, 700, 840, 980].map(capOf);
  const tops = caps.map(({ top }) => top);
  assert.ok(Math.max(...tops) - Math.min(...tops) <= 2, tops.join());
  const steps = caps.slice(2).map(({ left }, i) => caps[i + 1].left - left);
  assert.ok(steps.every((step, i) => step > 0 && (i === 0 || step >= steps[i - 1])), steps.join());
});
