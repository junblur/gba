import assert from 'node:assert/strict';
import test from 'node:test';
import { ensureBench } from '../js/bench.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { applyMatchTactic, createRoyalMatchState, createStoryPrep } from '../js/royal_match.js';
import { sendMessenger } from '../js/messengers.js';
import { renderRoyalMatchScreen } from '../js/ui.js';
import { useMove } from '../js/unique_moves.js';

function start(scene = {}) {
  const state = ensureBench(ensureNineMembers({ week: 16, morale: 50, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') }));
  const match = createRoyalMatchState(state, null, createStoryPrep(state));
  state.royalMatch = match;
  Object.assign(match, {
    half: 'top', inning: '8回表', inningNum: 8, outs: 0, runners: 'なし', runnerNames: [null, null, null], done: false, needsIntervention: true,
    isSameBatter: false, enemyShift: 'normal', enemyPlan: null, activeBuffs: [], conditions: {}, tactics: [{ id: 'auto_def', name: 'おまかせ', lv: 4 }], ...scene,
  });
  return { state, match };
}

test('確かめる欄に、効き目と「使う／やめる」が出る。まだ減らない', () => {
  const { state, match } = start({ confirm: 'unique', batterIndex: 0 });
  const html = renderRoyalMatchScreen(state);
  assert.match(html, /1試合に1回だけ/);
  assert.match(html, /data-action="match-confirm-use"/);
  assert.match(html, /data-action="match-confirm-cancel"/);
  assert.deepEqual(match.uniqueTacticUsed ?? {}, {});
  Object.assign(match, { half: 'bottom', confirm: 'unique' });
  assert.match(renderRoyalMatchScreen(state), /空気読ミ[\s\S]*続けて3人[\s\S]*制球\+10/);
});

test('ふだんは、確かめる欄が出ない', () => {
  assert.doesNotMatch(renderRoyalMatchScreen(start().state), /match-confirm/);
});

test('守備の伝令と固有の技で、相手に打たれにくくなる', () => {
  const hitRate = (prepare) => {
    let hits = 0;
    for (let i = 0; i < 9000; i += 1) {
      const { state, match } = base();
      Object.assign(match, { enemyBatterIndex: i % 9, pitchRoll: [Math.random(), Math.random()] }); // 打者と球種のかたよりをなくす
      prepare(state, match);
      applyMatchTactic(state, match, 'auto_def');
      hits += ['single', 'double', 'homerun'].includes(match.instructedPlay.kind);
    }
    return hits / 9000;
  };
  const origin = start({ half: 'bottom', inning: '8回裏' }).state;
  const base = () => {
    const state = { ...origin, royalMatch: structuredClone(origin.royalMatch) };
    return { state, match: state.royalMatch };
  };
  const plain = hitRate(() => {});
  assert.ok(hitRate((state, match) => { sendMessenger(match, state.team, state.team.find(({ id }) => !match.lineup.order.includes(id)).id); useMove(match, state.team.find(({ id }) => id === 'unique_pitcher')); }) < plain - 0.02);
});
