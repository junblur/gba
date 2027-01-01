import assert from 'node:assert/strict';
import test from 'node:test';
import { watchOf } from '../js/record_watch.js';
import { ensureBench } from '../js/bench.js';
import { renderControlSwitch } from '../js/control_switch.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { createMatchPrep } from '../js/lineup.js';
import { hasBoard } from '../js/recap.js';
import { applyMatchTactic, createRoyalMatchState, useConfirmed } from '../js/royal_match.js';

function start(pos, pace) {
  const state = ensureNineMembers({ week: 40, morale: 50, items: [], eventFlags: {}, team: createHeroAndTeam('前田', pos) });
  ensureBench(state);
  const match = createRoyalMatchState(state, null, createMatchPrep(state), pace);
  state.royalMatch = match;
  return { state, match };
}

function playOut(pos, pace, onStop = () => {}) {
  const { state, match } = start(pos, pace);
  let count = 0;
  while (!match.done && count < 300) {
    onStop(match, count, state);
    applyMatchTactic(state, match, match.tactics.find(({ id }) => id.startsWith('auto_'))?.id ?? match.tactics[0].id);
    count += 1;
  }
  assert.ok(match.done);
  return count;
}
const average = (list) => list.reduce((sum, value) => sum + value, 0) / list.length;

test('山場だけにすると、指示の回数が半分ほどに減る', () => {
  for (const [pos, share] of [['遊', 0.5], ['投', 0.7]]) {
    const [all, peak] = [{}, { isPeakOnly: true }].map((pace) => average(Array.from({ length: 60 }, () => playOut(pos, pace))));
    assert.ok(peak < all * share && peak >= 3, `${pos} ${all} ${peak}`);
  }
});

test('山場で止まるのは、主人公の打席か、走者が得点圏にいるとき。大記録が近い打席も', () => {
  for (let i = 0; i < 30; i += 1) {
    playOut('遊', { isPeakOnly: true }, (match, count, state) => {
      const isHero = match.half === 'top' && state.team.find(({ id }) => id === match.lineup.order[match.batterIndex % 9])?.id === 'hero';
      assert.ok(isHero || match.isSameBatter || watchOf(match, state.team.find(({ id }) => id === match.lineup.order[match.batterIndex % 9])?.name) || /2|3|満/.test(match.runners), `${match.inning} ${match.runners}`);
    });
  }
});

test('一気は、「使う」を押すまで進まない。押すと決着まで進み、得点ボードに全部の打席が残る', () => {
  for (const pos of ['遊', '投']) {
    for (let i = 0; i < 20; i += 1) {
      const { state, match } = start(pos);
      if (match.done) continue;
      const before = match.logs.length;
      match.confirm = 'rush';
      useConfirmed(state, match, false);
      assert.deepEqual([match.confirm, match.isRushing, match.logs.length], [null, false, before]);
      match.confirm = 'rush';
      useConfirmed(state, match, true);
      assert.ok(match.done && match.resultText && hasBoard(match));
      const { view, plays } = match.recap;
      const runs = (half) => plays.filter((play) => play.half === half).reduce((sum, play) => sum + play.runs, 0);
      assert.deepEqual([view.score.team + runs('top'), view.score.enemy + runs('bottom')], [match.score.team, match.score.enemy]);
    }
  }
});

test('進め方のボタンが並び、初めは全打席', () => {
  const html = renderControlSwitch();
  assert.match(html, /data-peak="false" aria-pressed="true">全打席/);
  assert.match(html, /data-peak="true" aria-pressed="false">山場/);
  assert.match(html, /data-action="match-rush"/);
});
