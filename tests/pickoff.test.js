import assert from 'node:assert/strict';
import test from 'node:test';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { canPickoff, PICKOFF, pickoffOdds, rivalPickoff, targetOf, triesLeft, orderPickoff } from '../js/pickoff.js';
import { composePickoff, PICKOFF_MS, pickoffCues, pickoffWords } from '../js/pickoff_view.js';
import { createRoyalMatchState, createStoryPrep, ROYAL_MATCH_SCHEDULE, useConfirmed } from '../js/royal_match.js';
import { createLine } from '../js/scoreboard.js';
import { renderPickoffBar, renderPickoffPanel } from '../js/ui_pickoff.js';

const start = (over) => {
  const state = ensureNineMembers({ week: 40, morale: 50, luck: 4, food: 50, stamina: 80, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
  const m = createRoyalMatchState(state, null, createStoryPrep(state));
  state.royalMatch = m;
  Object.assign(m, { half: 'bottom', inning: '3回表', inningNum: 3, outs: 0, done: false, needsIntervention: true, tactics: [{ id: 'auto_def', lv: 4 }], runners: '1塁', runnerNames: ['敵', null, null], enemyPlan: null, pickTries: null, notices: [], ...over });
  return { state, m };
};
const PITCHER = { id: 'x', name: '投', pos: '投', control: 50, abilities: [] };
const order = (m, ...rolls) => orderPickoff(m, PITCHER, { redraw: () => ['引き直し'], advance: () => { m.isAdvanced = true; } }, () => rolls.shift() ?? 0.99);

test('走者のいる塁だけへ、守りのときだけ、1打席に2回まで投げられる', () => {
  assert.equal(canPickoff(start({ runners: 'なし' }).m), false);
  assert.equal(canPickoff(start({ half: 'top' }).m), false);
  assert.deepEqual(['1塁', '2塁', '3塁', '1・2塁', '1・3塁', '満塁'].map((runners) => targetOf({ runners })), [0, 1, 2, 1, 0, 2]);
  const { m } = start();
  assert.deepEqual([order(m), order(m), order(m)], ['safe', 'safe', null]);
  assert.equal(triesLeft(m), 0);
  m.enemyBatterIndex += 1;
  assert.equal(triesLeft(m), PICKOFF.tries);
});

test('走る気の走者・制球のよい投手・左投手の1塁ほど刺しやすく、2回目は刺しにくい', () => {
  const { m } = start();
  const calm = pickoffOdds(m, PITCHER).out;
  const leaning = { ...m, enemyPlan: { tacticId: 'steal' } };
  assert.ok(pickoffOdds(leaning, PITCHER).out > calm * 5);
  assert.ok(pickoffOdds(leaning, { ...PITCHER, control: 80 }).out > pickoffOdds(leaning, PITCHER).out);
  assert.ok(pickoffOdds(m, { ...PITCHER, id: 'gaspar' }).out > calm, '左投げ');
  assert.ok(pickoffOdds(m, { ...PITCHER, control: 80 }).wild < pickoffOdds(m, PITCHER).wild);
  order(leaning);
  assert.ok(pickoffOdds({ ...leaning, enemyPlan: { tacticId: 'steal' } }, PITCHER).out < 0.25);
});

test('刺すと走者が消えて1死。3死なら攻守が替わり、戻られただけなら札は変わらない', () => {
  const { m } = start({ runners: '1・3塁', runnerNames: ['甲', null, '丙'] });
  assert.equal(order(m, 0), 'out');
  assert.deepEqual([m.runners, m.runnerNames, m.outs, m.tactics, m.isSameBatter], ['3塁', [null, null, '丙'], 1, ['引き直し'], true]);
  const last = start({ outs: 2 }).m;
  order(last, 0);
  assert.deepEqual([last.half, last.outs, last.isAdvanced, last.runners], ['top', 0, true, 'なし']);
  const back = start().m;
  const { tactics } = back;
  assert.equal(order(back), 'safe');
  assert.deepEqual([back.tactics, back.outs, back.runners], [tactics, 0, '1塁']);
});

test('逸れると全員1つ進み、3塁の走者は返る。得点板にも入る', () => {
  const { m } = start({ runners: '3塁', runnerNames: [null, null, '丙'] });
  m.line = createLine(); // 試合の始まりに入った点は、数えない
  const { enemy } = m.score;
  assert.equal(order(m, 0.03), 'wild');
  assert.equal(m.score.enemy, enemy + 1);
  assert.equal(m.line.enemy.runs[2], 1);
  assert.deepEqual([m.pickoff.runs, m.runners], [1, 'なし']);
});

test('確かめる欄から使え、相手の牽制も、刺したときと逸れたときだけ見せる', () => {
  const { state, m } = start({ confirm: 'pickoff' });
  assert.match(renderPickoffBar(m), /あと2回/);
  assert.match(renderPickoffPanel({ ...m, enemyPlan: { hasRunSign: true } }), /大きく離塁/);
  assert.doesNotMatch(renderPickoffPanel({ ...m, runnerNames: ['<b>', null, null] }), /<b><b>/);
  useConfirmed(state, m);
  assert.ok(m.pickoff.isOrdered && m.confirm === null);
  const own = start({ half: 'top', isSameBatter: false }).m;
  assert.equal(rivalPickoff(own, PITCHER, () => 0.5), false);
  own.batterIndex += 1;
  assert.equal(rivalPickoff(own, PITCHER, () => 0), true);
  assert.deepEqual([own.outs, own.pickoff.isOwnBatting], [1, true]);
  const lucky = start({ half: 'top', isSameBatter: false, runners: '3塁', runnerNames: [null, null, '丙'], recap: { plays: [] } }).m;
  rivalPickoff(lucky, PITCHER, () => 0.006);
  assert.deepEqual(lucky.recap.plays.map(({ label, runs }) => [label, runs]), [['悪送球', 1]]);
});

test('場面は、どの塁・投げ手・球場でも最後まで描ける', () => {
  for (const { enemyTeam } of ROYAL_MATCH_SCHEDULE) for (const base of [0, 1, 2]) for (const isLeft of [true, false]) for (const kind of ['out', 'safe', 'wild']) for (let ms = 50; ms < PICKOFF_MS; ms += 610) {
    const { w, h, data } = composePickoff({ kind, base, isLeft, isOwnBatting: isLeft, pitcherLook: isLeft ? null : 'teim', enemyTeam }, ms, 230);
    assert.equal(data.length, w * h * 4);
  }
  for (const kind of ['out', 'safe', 'wild']) for (const isOwnBatting of [true, false]) {
    assert.ok(pickoffCues({ kind, isOwnBatting }).every(([, , ms]) => ms < PICKOFF_MS));
    assert.ok(pickoffWords({ kind, base: 0, runner: '甲', pitcher: '乙', isOwnBatting }).line);
  }
});
