import assert from 'node:assert/strict';
import test from 'node:test';
import { watchOf } from '../js/record_watch.js';
import { ensureBench } from '../js/bench.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { advanceUntilInterventionOrEnd, applyMatchTactic, createRoyalMatchState } from '../js/royal_match.js';

// 1試合を最後まで進め、指示を出した場面を全部集める
function playMatch() {
  const state = { week: 16, morale: 50, items: [], eventFlags: {}, eventCounts: {}, team: createHeroAndTeam('前田', '遊') };
  ensureBench(ensureNineMembers(state) ?? state);
  const match = createRoyalMatchState(state);
  state.royalMatch = match;
  advanceUntilInterventionOrEnd(state, match);
  const stops = [];
  while (!match.done && stops.length < 400) {
    stops.push({ inning: match.inningNum, half: match.half, runners: match.runners, isSameBatter: match.isSameBatter, isWatched: watchOf(match) !== null });
    applyMatchTactic(state, match, match.tactics[0]?.id ?? 'auto_atk');
  }
  assert.ok(match.done);
  return stops;
}

test('7回と8回の守りは、走者がいるときだけ指示する。9回からと大記録が近いときは、走者がいなくても指示する', () => {
  const stops = Array.from({ length: 40 }, playMatch).flat();
  const isQuiet = ({ half, runners, isSameBatter, isWatched }) => !isWatched && half === 'bottom' && runners === 'なし' && !isSameBatter;
  const quiet = stops.filter(isQuiet);
  assert.equal(quiet.filter(({ inning }) => inning < 9).length, 0);
  assert.ok(quiet.some(({ inning }) => inning >= 9));
  assert.ok(stops.some(({ inning, runners }) => inning === 7 && runners !== 'なし'));
});
