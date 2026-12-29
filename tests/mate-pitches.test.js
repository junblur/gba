import assert from 'node:assert/strict';
import test from 'node:test';
import { giveMatchReward, rollMateGrowth } from '../js/match_reward.js';
import { giveMatePitches, rollMatePitches } from '../js/mate_pitches.js';
import { PITCH_TYPES } from '../js/pitch_types.js';
import { renderRewardScreen } from '../js/ui_reward.js';

const makeState = (balls = [{ name: 'スライダー', lv: 2 }]) => ({
  week: 16, morale: 50, points: 0, items: [],
  team: [
    { id: 'hero', name: '前田', pos: '投', breakingBalls: [{ name: 'カーブ', lv: 1 }] },
    { id: 'ace', name: '泉水', pos: '投', control: 40, staminaStat: 40, breakingBalls: balls },
    { id: 'relief', name: '控え', pos: '投', breakingBalls: [{ name: 'フォーク', lv: 3 }] },
    { id: 'short', name: '佐伯', pos: '遊', meet: 40 },
  ],
});
const makeMatch = (more = {}) => ({ title: '', enemyTeam: '第二遊撃隊', score: { team: 3, enemy: 1 }, bench: ['relief'], ...more });

test('試合に出た仲間の投手は、必ず球のレベルが上がるか、新しい球を覚える。主人公は伸びない', () => {
  const seen = new Set();
  for (let i = 0; i < 200; i += 1) {
    const state = makeState();
    const growth = rollMatePitches(state, makeMatch()).find(({ id }) => id === 'ace');
    seen.add(growth.isNew);
    giveMatePitches(state, [growth]);
    const { breakingBalls } = state.team[1];
    assert.deepEqual(breakingBalls.find(({ name }) => name === growth.ball), { name: growth.ball, lv: growth.lv });
    assert.equal(breakingBalls.length, growth.isNew ? 2 : 1);
    assert.ok(!PITCH_TYPES[growth.ball].isSpecial);
    assert.deepEqual([state.team[0].breakingBalls[0].lv, state.team[2].breakingBalls[0].lv], [1, 3]);
  }
  assert.equal(seen.size, 2);
});

test('球は4つまで、レベルは7まで。全部極めたら、もう伸びない', () => {
  const four = ['カーブ', 'フォーク', 'シュート', 'シンカー'].map((name) => ({ name, lv: 7 }));
  assert.ok(rollMatePitches(makeState(four), makeMatch()).every(({ id }) => id !== 'ace'));
  assert.equal(rollMatePitches(makeState([{ name: 'カーブ', lv: 7 }]), makeMatch())[0].isNew, true);
  assert.equal(rollMatePitches(makeState([]), makeMatch())[0].isNew, true);
});

test('最後までベンチの投手は、半分の確率で伸びる。途中から出れば、必ず伸びる', () => {
  const share = (bench) => Array.from({ length: 2000 }, () => rollMatePitches(makeState(), makeMatch({ bench }))).filter((list) => list.some(({ id }) => id === 'relief')).length / 2000;
  assert.ok(Math.abs(share(['relief']) - 0.5) < 0.05);
  assert.equal(share([]), 1);
});

test('ごほうびの紙に出た成長が、そのまま身に付く。最後の試合と、前の版のセーブでは何も起きない', () => {
  const state = makeState();
  const match = makeMatch();
  match.matePitches = rollMateGrowth(state, match);
  state.royalMatch = match;
  const html = renderRewardScreen(state);
  const [{ ball, lv }] = match.matePitches;
  assert.ok(html.includes(PITCH_TYPES[ball].name) && html.includes(`Lv${lv}`) && html.includes('泉水が、'));
  giveMatchReward(state, match);
  assert.equal(state.team[1].breakingBalls.find(({ name }) => name === ball).lv, lv);
  assert.deepEqual(rollMateGrowth(makeState(), makeMatch({ enemyTeam: '帝国選抜隊' })), []);
  assert.doesNotThrow(() => giveMatchReward(makeState(), makeMatch()));
});
