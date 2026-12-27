import assert from 'node:assert/strict';
import test from 'node:test';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { applyMatchTactic, createRoyalMatchState, DENREI, useDenrei } from '../js/royal_match.js';
import { renderRoyalMatchScreen } from '../js/ui.js';
import { useMove } from '../js/unique_moves.js';

function start(scene = {}) {
  const state = ensureNineMembers({ week: 16, morale: 50, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
  const match = createRoyalMatchState(state);
  state.royalMatch = match;
  Object.assign(match, {
    half: 'top', inning: '8回表', inningNum: 8, outs: 0, runners: 'なし', runnerNames: [null, null, null], done: false, needsIntervention: true,
    isSameBatter: false, enemyShift: 'normal', enemyPlan: null, activeBuffs: [], conditions: {}, tactics: [{ id: 'auto_def', name: 'おまかせ', lv: 4 }], ...scene,
  });
  return { state, match };
}

test('確かめる欄に、効き目・残り回数・「使う／やめる」が出る。まだ減らない', () => {
  const { state, match } = start({ confirm: 'denrei' });
  const html = renderRoyalMatchScreen(state);
  assert.match(html, new RegExp(`巧打\\+${DENREI.effect.meet}・長打力\\+${DENREI.effect.power}`));
  assert.match(html, /残り3回/);
  assert.match(html, /data-action="match-confirm-use"/);
  assert.match(html, /data-action="match-confirm-cancel"/);
  assert.equal(match.denreiAtk, 3);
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
  assert.ok(hitRate((state, match) => { useDenrei(state, match); useMove(match, state.team.find(({ id }) => id === 'unique_pitcher')); }) < plain - 0.02);
});
