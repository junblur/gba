import assert from 'node:assert/strict';
import test from 'node:test';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { orderPickoff } from '../js/pickoff.js';
import { ROYAL_MATCH_SCHEDULE, applyMatchTactic, createRoyalMatchState, createStoryPrep, endRundown } from '../js/royal_match.js';
import { autoRundown, catchRunner, CHOICES, finishRundown, playTurn, readTurn, RUNDOWN, startRundown } from '../js/rundown.js';
import { composeRundown, rundownWords } from '../js/rundown_view.js';
import { createLine } from '../js/scoreboard.js';

const start = (over) => {
  const state = ensureNineMembers({ week: 40, morale: 50, luck: 4, food: 50, stamina: 80, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
  const m = createRoyalMatchState(state, null, createStoryPrep(state));
  state.royalMatch = m;
  Object.assign(m, { half: 'bottom', inning: '3回表', inningNum: 3, outs: 0, done: false, needsIntervention: true, tactics: [], runners: '1塁', runnerNames: ['甲', null, null], enemyPlan: null, pickTries: null, notices: [], line: createLine(), ...over });
  return { state, m };
};
const hands = (m) => ({ redraw: () => ['引き直し'], advance: () => { m.isAdvanced = true; } });

// 気配のとおりに選ぶか、逆を選ぶかで、最後まで進める
function rateOf(isOwnBatting, isWise) {
  let outs = 0;
  for (let seed = 1; seed <= 4000; seed++) {
    let rundown = { from: 0, seed: seed * 7, turn: 0, isOwnBatting, scored: false };
    for (let result = 'on'; result === 'on'; rundown = { ...rundown, turn: rundown.turn + 1 }) {
      const { hint } = readTurn(rundown);
      const list = CHOICES[isOwnBatting ? 'offense' : 'defense'];
      ({ result } = playTurn(rundown, list.find(({ name }) => hint.includes(name) === isWise).id));
      outs += Number(result === 'out');
    }
  }
  return outs / 4000;
}

test('気配を読んで選ぶほうが、守りなら刺しやすく、走者なら逃げやすい', () => {
  assert.ok(rateOf(false, true) > 0.75 && rateOf(false, false) < 0.62);
  assert.ok(rateOf(true, true) < 0.62 && rateOf(true, false) > 0.75);
});

test('同じ手番なら、開き直しても気配と結果が変わらず、決めた手数で終わる', () => {
  const rundown = { from: 0, seed: 77, turn: 0, isOwnBatting: true, scored: false };
  assert.deepEqual(readTurn(rundown), readTurn({ ...rundown }));
  assert.deepEqual(playTurn(rundown, 'hold'), playTurn(rundown, 'hold'));
  for (let seed = 0; seed < 200; seed++) assert.notEqual(playTurn({ ...rundown, seed, turn: RUNDOWN.turns - 1 }, 'cut').result, 'on');
});

test('刺せば1死、戻れば元どおり、逸れれば次の塁へ。3死なら攻守が替わる', () => {
  const end = (result, over = {}, scored = false) => {
    const { m } = start(over);
    startRundown(m, { from: 0, runner: '甲' }, () => 0.5);
    finishRundown(m, { result, scored }, hands(m), '投');
    assert.equal(m.rundown, null);
    return m;
  };
  assert.deepEqual((({ outs, runners, isSameBatter }) => [outs, runners, isSameBatter])(end('out')), [1, 'なし', true]);
  assert.deepEqual((({ outs, runners }) => [outs, runners])(end('back')), [0, '1塁']);
  assert.deepEqual((({ runners, runnerNames }) => [runners, runnerNames])(end('wild')), ['2塁', [null, '甲', null]]);
  assert.deepEqual((({ half, isAdvanced }) => [half, isAdvanced])(end('out', { outs: 2 })), ['top', true]);
  const m = end('out', { runners: '1・3塁', runnerNames: ['甲', null, '丙'] }, true);
  assert.deepEqual([m.runners, m.outs, m.line.enemy.runs[2]], ['なし', 1, 1]);
});

test('走る気の走者への牽制と、しくじった奪塁から起きる', () => {
  const { m } = start({ enemyPlan: { tacticId: 'steal' } });
  const rolls = [0, 0];
  assert.equal(orderPickoff(m, { id: 'x', name: '投', pos: '投', control: 50, abilities: [] }, hands(m), () => rolls.shift() ?? 0.5), 'caught');
  assert.deepEqual([m.rundown.runner, m.rundown.isOwnBatting, m.outs, m.runners], ['甲', false, 0, '1塁']);
  const failed = { isGood: false, outs: 1, bases: [null, null, null], label: '奪塁失敗…' };
  assert.deepEqual((({ outs, bases, isCaught }) => [outs, bases, isCaught])(catchRunner({}, failed, 'steal', ['甲', null, null], () => 0)), [0, ['甲', null, null], true]);
  assert.equal(catchRunner({}, failed, 'hit_and_run', ['甲'], () => 0), failed);
  assert.equal(catchRunner({ isRushing: true }, failed, 'steal', ['甲'], () => 0), failed);
});

test('本当の試合: 奪塁から挟殺になり、決着すると同じ打者で続く。放っておいて次の指示を出しても、先に決着する', () => {
  let seen = 0;
  for (let i = 0; i < 400 && seen < 6; i++) {
    const { state, m } = start({ half: 'top', inningNum: 8, inning: '8回裏', runnerNames: ['平田', null, null] });
    applyMatchTactic(state, m, 'steal');
    if (!m.rundown) continue;
    seen += 1;
    assert.ok(m.steal.isCaught && !m.done && m.runners === '1塁' && m.outs === 0);
    const { batterIndex } = m;
    if (seen % 2) endRundown(state, m, { result: 'back', scored: false });
    else applyMatchTactic(state, m, 'auto_atk');
    assert.deepEqual([m.rundown, m.batterIndex, m.half], [null, batterIndex, 'top']);
    assert.ok(m.tactics.length > 0);
  }
  assert.ok(seen >= 6);
  const { m } = start();
  startRundown(m, { from: 0, runner: '甲' });
  assert.ok(['out', 'back', 'wild'].includes(autoRundown(m).result));
});

test('場面は、どの球場・手・結果でも描ける', () => {
  const cast = { chaser: { look: 'saeki' }, receiver: { look: 'gaspar', isLeft: true }, runner: { rivalFace: 0 } };
  for (const { enemyTeam } of ROYAL_MATCH_SCHEDULE) for (const side of [-1, 1]) for (const defense of ['chase', 'throw']) for (const runner of ['hold', 'cut']) for (const result of ['out', 'on', 'wild', 'back']) for (let ms = 0; ms < 1500; ms += 480) {
    assert.equal(composeRundown({ from: 0, isOwnBatting: false, cast, enemyTeam }, { phase: 'turn', side, turn: 1, play: { defense, runner, result } }, ms).data.length, 230 * 154 * 4);
  }
  for (const phase of ['intro', 'ask', 'back']) assert.ok(composeRundown({ from: 2, isOwnBatting: true, cast, enemyTeam: '黒鉄大隊' }, { phase, side: -1, turn: 0, seen: 'cut' }, 700));
  for (const result of ['out', 'back', 'wild']) assert.ok(rundownWords({ from: 1, runner: '甲', isOwnBatting: true }, result).line);
});
