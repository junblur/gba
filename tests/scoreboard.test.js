import assert from 'node:assert/strict';
import test from 'node:test';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { applyMatchTactic, createRoyalMatchState } from '../js/royal_match.js';
import { cellOf, describeChange, visibleInnings } from '../js/scoreboard.js';
import { renderRoyalMatchScreen } from '../js/ui.js';

const sum = (list) => [...list].reduce((total, runs) => total + (runs ?? 0), 0);

test('試合が終わるまで、回ごとの得点の合計が、いつも総得点と合う', () => {
  for (let i = 0; i < 60; i += 1) {
    const state = ensureNineMembers({ week: 16, morale: 50, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
    const match = createRoyalMatchState(state);
    state.royalMatch = match;
    for (let turn = 0; !match.done && turn < 300; turn += 1) {
      applyMatchTactic(state, match, match.tactics[0]?.id ?? 'auto_atk');
      for (const side of ['team', 'enemy']) assert.equal(sum(match.line[side].runs), match.score[side]);
    }
    assert.ok(match.done);
    const played = match.line.team.runs;
    assert.ok(played.length >= 9 && [...played].every(Number.isInteger));
    assert.match(renderRoyalMatchScreen(state), /class="sb-board"/);
  }
});

test('得点板: 延長では回がずれ、裏をせずに終わると × になる', () => {
  assert.deepEqual(visibleInnings({ inningNum: 3 }), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.deepEqual(visibleInnings({ inningNum: 11 }), [3, 4, 5, 6, 7, 8, 9, 10, 11]);
  const match = { done: true, inningNum: 9, line: { team: { runs: Array(9).fill(0), hits: 0 }, enemy: { runs: Array(8).fill(1), hits: 9 } } };
  assert.deepEqual([cellOf(match, 'enemy', 9), cellOf(match, 'enemy', 8), cellOf(match, 'team', 9)], ['×', '1', '0']);
  assert.equal(cellOf({ inningNum: 2 }, 'team', 1), ''); // 前のセーブには記録がない
});

test('回や攻守が変わったときだけ知らせる', () => {
  const play = { inningNum: 7, isOwnBatting: true };
  assert.equal(describeChange(play, { inningNum: 7, half: 'top' }), null);
  assert.deepEqual(describeChange(play, { inningNum: 7, half: 'bottom' }), { title: '七回裏', detail: '攻守交代　守備' });
  assert.deepEqual(describeChange(play, { inningNum: 8, half: 'top' }), { title: '八回表', detail: '攻撃' });
  assert.equal(describeChange(play, { inningNum: 12, half: 'top' }).title, '十二回表');
  assert.equal(describeChange(play, { inningNum: 9, half: 'bottom', done: true }), null);
});
