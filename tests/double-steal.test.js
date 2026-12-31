import assert from 'node:assert/strict';
import test from 'node:test';
import { canDouble, DOUBLE, doubleOdds, orderDouble } from '../js/double_steal.js';
import { composeDouble, doubleCues, doubleMs, doubleWords } from '../js/double_view.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { createRoyalMatchState, createStoryPrep, ROYAL_MATCH_SCHEDULE, useConfirmed } from '../js/royal_match.js';
import { createLine } from '../js/scoreboard.js';
import { playSmallBall } from '../js/small_ball.js';
import { noteSteal } from '../js/steal_play.js';
import { composeSteal, stealWords } from '../js/steal_view.js';
import { renderDoubleBar, renderDoublePanel } from '../js/ui_double.js';

const start = (over) => {
  const state = ensureNineMembers({ week: 40, morale: 50, luck: 4, food: 50, stamina: 80, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
  const m = createRoyalMatchState(state, null, createStoryPrep(state));
  state.royalMatch = m;
  Object.assign(m, { half: 'top', inning: '3回表', inningNum: 3, outs: 0, done: false, needsIntervention: true, tactics: [{ id: 'center', lv: 4 }], runners: '1・3塁', runnerNames: [state.team[1].name, null, state.team[2].name], notices: [], moves: [], line: createLine(), score: { team: 0, enemy: 0 }, ...over });
  return { state, m, team: state.team };
};
const hands = (m) => ({ redraw: () => ['引き直し'], advance: () => { m.isAdvanced = true; } });
const rolls = (...list) => () => list.shift();
const RACE = DOUBLE.hold + DOUBLE.cut + 0.01;
const order = (over, ...list) => {
  const one = start(over);
  orderDouble(one.m, { team: one.team }, hands(one.m), rolls(...list));
  return one.m;
};

test('攻撃で、走者が一・三塁のときだけ使える', () => {
  assert.equal(canDouble(start().m), true);
  for (const over of [{ half: 'bottom' }, { runners: '満塁' }, { runners: '1・2塁' }, { runners: '1塁' }, { done: true }]) assert.equal(canDouble(start(over).m), false);
});

test('捕手が投げなければ二・三塁。決まれば1点。刺されれば走者を失う', () => {
  const held = order({}, 0);
  assert.deepEqual([held.runners, held.outs, held.score.team, held.tactics], ['2・3塁', 0, 0, ['引き直し']]);
  const both = order({}, RACE, 0);
  assert.deepEqual([both.runners, both.outs, both.score.team, both.line.team.runs[2]], ['2塁', 0, 1, 1]);
  const traded = order({}, RACE, 0.99, 0.99);
  assert.deepEqual([traded.runners, traded.outs, traded.score.team], ['なし', 1, 1]);
  const twin = order({}, RACE, 0.99, 0);
  assert.deepEqual([twin.runners, twin.outs, twin.score.team], ['なし', 2, 0]);
  const cut = order({}, DOUBLE.hold + 0.01, 0.99);
  assert.deepEqual([cut.runners, cut.outs, cut.score.team], ['2塁', 1, 0]);
});

test('2死で二塁で刺されたら、点は入らずに攻守が替わる', () => {
  const m = order({ outs: 2 }, RACE, 0.99, 0.99);
  assert.deepEqual([m.half, m.score.team, m.isAdvanced], ['bottom', 0, true]);
});

test('見こみは、実際の結果と合う', () => {
  for (const outs of [0, 2]) {
    const { m, team } = start({ outs });
    const want = doubleOdds(m, team);
    let [runs, lost] = [0, 0];
    for (let i = 0; i < 4000; i++) {
      const copy = structuredClone(m);
      const end = orderDouble(copy, { team }, hands(copy));
      runs += end.isHomeSafe === true;
      lost += !end.isSecondSafe || end.isHomeSafe === false;
    }
    assert.ok(Math.abs(runs / 4000 - want.run) < 0.04 && Math.abs(lost / 4000 - want.out) < 0.04, `${outs}死 ${runs / 4000} ${want.run} ${lost / 4000} ${want.out}`);
  }
});

test('ボタンと確かめる欄から使える', () => {
  const { state, m } = start({ confirm: 'double' });
  assert.match(renderDoubleBar(m), /重盗/);
  assert.match(renderDoublePanel(m, state.team), /1点入る見こみ/);
  useConfirmed(state, m);
  assert.ok(m.double && m.confirm === null);
});

test('一・二塁の奪塁は、2人が同時に走る重盗として見せる', () => {
  const special = playSmallBall('steal', { bases: ['甲', '乙', null], outs: 0, batterName: '丙', stats: { meet: 50, speed: 50, lv: 4 }, speedOf: () => 50 }, () => 0);
  assert.deepEqual([special.label, special.bases], ['重盗成功！', [null, '甲', '乙']]);
  const { m } = start();
  noteSteal(m, special, { runnerNames: ['甲', '乙', null] });
  assert.equal(m.steal.partner, '甲');
  assert.deepEqual([stealWords(m.steal).paper.title, stealWords(m.steal).line], ['重盗', '乙と甲、三塁と二塁を奪った！']);
  assert.equal(composeSteal({ ...m.steal, runnerLook: 'saeki', partnerLook: 'teim', enemyTeam: ROYAL_MATCH_SCHEDULE[0].enemyTeam }, 300).data.length, 230 * 200 * 4);
});

test('場面は、どの球場・結果・利き手でも描ける', () => {
  const ends = [['hold', true, null], ['cut', true, true], ['cut', true, false], ['race', true, true], ['race', false, true], ['race', false, false], ['race', false, null]];
  for (const { enemyTeam } of ROYAL_MATCH_SCHEDULE) for (const [kind, isSecondSafe, isHomeSafe] of ends) {
    const scene = { kind, isSecondSafe, isHomeSafe, first: '甲', third: '乙', firstLook: 'saeki', thirdLook: 'teim', isCoverLeft: kind === 'cut', enemyTeam };
    for (let ms = 0; ms < doubleMs(scene); ms += 510) {
      const { w, h, data } = composeDouble(scene, ms);
      assert.equal(data.length, w * h * 4);
    }
    assert.ok(doubleWords(scene).line && doubleCues(scene).every(([, , ms]) => ms < doubleMs(scene)));
  }
});
