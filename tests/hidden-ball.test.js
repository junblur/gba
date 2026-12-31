import assert from 'node:assert/strict';
import test from 'node:test';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { canHide, HIDDEN, hiddenRate, hiddenTarget, orderHidden } from '../js/hidden_ball.js';
import { composeHidden, hiddenCues, hiddenMs, hiddenWords } from '../js/hidden_view.js';
import { orderPickoff } from '../js/pickoff.js';
import { createRoyalMatchState, createStoryPrep, ROYAL_MATCH_SCHEDULE, useConfirmed } from '../js/royal_match.js';
import { createLine } from '../js/scoreboard.js';
import { renderHiddenBar, renderHiddenPanel } from '../js/ui_hidden.js';
import { moveEffects, spendMoves } from '../js/unique_moves.js';

const PITCHER = { id: 'x', name: '投', pos: '投', control: 50, abilities: [] };
const start = (over) => {
  const state = ensureNineMembers({ week: 40, morale: 50, luck: 4, food: 50, stamina: 80, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
  const m = createRoyalMatchState(state, null, createStoryPrep(state));
  state.royalMatch = m;
  Object.assign(m, { half: 'bottom', inning: '3回表', inningNum: 3, outs: 0, done: false, needsIntervention: true, tactics: [{ id: 'auto_def', lv: 4 }], runners: '1塁', runnerNames: ['甲', null, null], enemyPlan: null, pickTries: null, notices: [], moves: [], line: createLine(), lastKinds: { enemy: 'single' }, hasHidden: false, ...over });
  return { state, m };
};
const hands = (m) => ({ redraw: () => ['引き直し'], advance: () => { m.isAdvanced = true; } });
const order = (m, roll) => orderHidden(m, PITCHER, hands(m), () => roll);

test('すきがあるときだけ、1試合に1回だけ使える', () => {
  assert.equal(canHide(start().m), true);
  assert.equal(canHide(start({ lastKinds: { enemy: 'out' } }).m), false, '出たばかりではない');
  assert.equal(canHide(start({ runners: 'なし', runnerNames: [null, null, null] }).m), false);
  assert.equal(canHide(start({ half: 'top' }).m), false);
  const { m } = start();
  order(m, 0.99);
  assert.equal(canHide(m), false);
});

test('牽制で戻った走者は、もっとだましやすい', () => {
  const { m } = start({ lastKinds: { enemy: 'out' }, runners: '1・3塁', runnerNames: ['甲', null, '丙'] });
  orderPickoff(m, PITCHER, hands(m), () => 0.99);
  assert.deepEqual([canHide(m), hiddenTarget(m)], [true, 0]);
  assert.ok(hiddenRate(m) > hiddenRate(start().m));
  const wild = start({ lastKinds: { enemy: 'out' } }).m;
  orderPickoff(wild, PITCHER, hands(wild), () => 0.03);
  assert.equal(canHide(wild), false, '悪送球のあとは使えない');
});

test('刺せば1死、投手が投手板を踏めば全員進み、見破られれば敵が3人だけ勢いづく', () => {
  const out = start().m;
  assert.equal(order(out, 0), 'out');
  assert.deepEqual([out.outs, out.runners, out.isSameBatter, out.tactics], [1, 'なし', true, ['引き直し']]);
  const last = start({ outs: 2 }).m;
  order(last, 0);
  assert.deepEqual([last.half, last.isAdvanced], ['top', true]);
  const balk = start({ runners: '3塁', runnerNames: [null, null, '丙'] }).m;
  const { enemy } = balk.score;
  assert.equal(order(balk, HIDDEN.out + HIDDEN.arrived + 0.01), 'balk');
  assert.deepEqual([balk.score.enemy - enemy, balk.hidden.runs, balk.line.enemy.runs[2]], [1, 1, 1]);
  const seen = start().m;
  assert.equal(order(seen, 0.99), 'seen');
  assert.deepEqual([seen.outs, seen.runners, moveEffects(seen, '投').enemyMeet], [0, '1塁', HIDDEN.cheer]);
  for (let i = 0; i < HIDDEN.batters; i++) spendMoves(seen, 'bottom');
  assert.equal(moveEffects(seen, '投').enemyMeet, 0);
});

test('ボタンと確かめる欄から使える', () => {
  const { state, m } = start({ confirm: 'hidden' });
  assert.match(renderHiddenBar(m), /隠し球/);
  assert.match(renderHiddenPanel(m), /約38%/);
  assert.equal(renderHiddenBar(start({ hasHidden: true }).m), '');
  useConfirmed(state, m);
  assert.ok(m.hasHidden && m.hidden && m.confirm === null);
});

test('場面は、どの球場・結果・利き手でも描ける', () => {
  for (const { enemyTeam } of ROYAL_MATCH_SCHEDULE) for (const kind of ['out', 'seen', 'balk']) for (const isCoverLeft of [true, false]) for (let ms = 0; ms < hiddenMs({ kind }); ms += 430) {
    assert.equal(composeHidden({ kind, base: 0, runnerFace: 0, coverLook: 'saeki', pitcherLook: 'teim', isCoverLeft, enemyTeam }, ms, 230).data.length, 230 * 200 * 4);
  }
  for (const kind of ['out', 'seen', 'balk']) assert.ok(hiddenWords({ kind, base: 1, runner: '甲' }).line && hiddenCues({ kind }).every(([, , ms]) => ms < hiddenMs({ kind })));
});
