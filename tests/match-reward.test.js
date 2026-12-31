import assert from 'node:assert/strict';
import test from 'node:test';
import { EXTRA_MATCHES } from '../js/extra_matches.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { ITEM_DEFS } from '../js/items.js';
import { ACE_GROWTH, giveMatchReward, MATCH_REWARDS, MATE_GROWTH, rewardOf } from '../js/match_reward.js';
import { applyMatchTactic, createRoyalMatchState, ROYAL_MATCH_SCHEDULE } from '../js/royal_match.js';
import { renderRewardScreen } from '../js/ui_reward.js';

const match = (team, enemy, change = {}) => ({ title: '親善試合', enemyTeam: '第二遊撃隊', score: { team, enemy }, ...change });

test('全部の相手にごほうびがあり、先へ進むほど経験点が増える。最後の試合は、経験点も道具もない', () => {
  const teams = ROYAL_MATCH_SCHEDULE.map(({ enemyTeam }) => enemyTeam);
  assert.deepEqual(new Set(Object.keys(MATCH_REWARDS)), new Set([...teams, ...EXTRA_MATCHES.map(({ enemyTeam }) => enemyTeam)]));
  const last = rewardOf(match(5, 0, { enemyTeam: teams.at(-1), heroHomers: 2 }));
  assert.deepEqual([last.points, last.lines, last.items, last.isFinal], [0, [], [], true]);
  assert.equal(rewardOf(match(5, 1, { enemyTeam: '知らない隊' })), null);
  const points = Object.values(MATCH_REWARDS).slice(0, -1).map((reward) => reward.points);
  assert.deepEqual(points, [...points].sort((a, b) => a - b));
  for (const { items } of Object.values(MATCH_REWARDS)) for (const { id } of items) assert.equal(ITEM_DEFS[id].category, 'consumable');
});

test('勝てば経験点と道具。負けと引き分けは、経験点だけ3分の1', () => {
  assert.deepEqual([rewardOf(match(3, 2)).points, rewardOf(match(3, 2)).items.length], [20, 1]);
  assert.deepEqual([rewardOf(match(1, 2)).points, rewardOf(match(1, 2)).items], [7, []]);
  assert.deepEqual([rewardOf(match(2, 2)).points, rewardOf(match(2, 2)).result], [7, 'draw']);
});

test('無失点の勝利は+10、主人公の本塁打は1本+5で2本まで', () => {
  assert.equal(rewardOf(match(3, 0)).points, 30);
  assert.equal(rewardOf(match(0, 0)).points, 7);
  assert.equal(rewardOf(match(3, 1, { heroHomers: 1 })).points, 25);
  assert.equal(rewardOf(match(3, 1, { heroHomers: 4 })).points, 30);
  assert.equal(rewardOf(match(1, 3, { heroHomers: 1 })).points, 12);
});

test('受け取ると、経験点・道具・士気・ピョーが増える', () => {
  const state = { points: 5, morale: 95, items: [{ id: 'fruit', qty: 1 }] };
  giveMatchReward(state, match(3, 2));
  const { medalCounts, ...rest } = state;
  assert.deepEqual(rest, { points: 25, morale: 100, items: [{ id: 'fruit', qty: 3 }], pyo: 10, pyoTotal: 10 });
  assert.equal(medalCounts.wins, 1); // 勲章のために、勝ちを数える
  giveMatchReward(state, match(1, 2, { enemyTeam: '帝国選抜隊' })); // 最後の試合でも、士気は動く
  assert.deepEqual([state.points, state.morale], [25, 96]);
});

test('試合に出た仲間だけが育つ。主人公、ベンチの隊員、最後の試合は変わらない', () => {
  const member = (id, stats) => ({ id, ...stats });
  const newTeam = () => [member('hero', { meet: 50 }), member('a', { meet: 50, power: 98, arm: 40, errorAvoid: 30, trajectory: 2 }), member('p', { control: 60, staminaStat: 40, speedKmh: 140 }), member('b', { meet: 50 })];
  const state = { items: [], team: newTeam() };
  giveMatchReward(state, match(1, 2, { bench: ['b'] }));
  assert.deepEqual(state.team, [
    member('hero', { meet: 50 }),
    member('a', { meet: 50 + MATE_GROWTH, power: 100, arm: 40 + MATE_GROWTH, errorAvoid: 30 + MATE_GROWTH, trajectory: 2 }),
    member('p', { control: 60 + MATE_GROWTH, staminaStat: 40 + MATE_GROWTH, speedKmh: 140 }),
    member('b', { meet: 50 }),
  ]);
  const last = { items: [], team: newTeam() };
  giveMatchReward(last, match(3, 2, { enemyTeam: '帝国選抜隊' }));
  assert.deepEqual(last.team, newTeam());
});

test('主人公が野手のときだけ、投手の仲間の制球と持久力が多く育つ', () => {
  const play = (pos) => {
    const state = { items: [], team: [{ id: 'hero', pos }, { id: 'p', pos: '投', control: 40, staminaStat: 96, arm: 30 }, { id: 'a', pos: '外', control: 40, meet: 50 }] };
    giveMatchReward(state, match(1, 2));
    return { state, team: state.team.slice(1) };
  };
  const fielder = play('遊');
  assert.deepEqual(fielder.team[0], { id: 'p', pos: '投', control: 40 + ACE_GROWTH, staminaStat: 100, arm: 30 + MATE_GROWTH });
  assert.deepEqual(fielder.team[1], { id: 'a', pos: '外', control: 40 + MATE_GROWTH, meet: 50 + MATE_GROWTH }, '投手でない仲間は、いつもの伸び');
  assert.deepEqual(play('投').team[0], { id: 'p', pos: '投', control: 40 + MATE_GROWTH, staminaStat: 100, arm: 30 + MATE_GROWTH });
  const note = new RegExp(`投手の制球と持久力は \\+${ACE_GROWTH}`);
  assert.match(renderRewardScreen({ ...fielder.state, royalMatch: match(1, 2) }), note);
  assert.doesNotMatch(renderRewardScreen({ ...play('投').state, royalMatch: match(1, 2) }), note);
});

test('相手は、先へ進むほど強くなる', () => {
  const powers = ROYAL_MATCH_SCHEDULE.map(({ enemyPower }) => enemyPower);
  powers.slice(1).forEach((power, i) => assert.ok(power > powers[i]));
});

test('試合で数えた主人公の本塁打は、記録と同じ。ほかの隊員の分は数えない', () => {
  let total = 0;
  for (let i = 0; i < 25; i++) {
    const state = ensureNineMembers({ week: 16, morale: 50, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
    Object.assign(state.team[0], { power: 100, meet: 100, trajectory: 4 }); // 必ず何本か打つように
    const played = createRoyalMatchState(state);
    state.royalMatch = played;
    for (let turn = 0; turn < 300 && !played.done; turn++) applyMatchTactic(state, played, played.tactics[0]?.id ?? 'auto_atk');
    const logged = played.logs.filter((log) => /：前田 .*本塁打/.test(log)).length;
    assert.equal(played.heroHomers ?? 0, logged);
    total += logged;
  }
  assert.ok(total > 0);
});

test('画面に、もらえるものと、受け取ったあとの経験点が出る', () => {
  const win = renderRewardScreen({ points: 12, royalMatch: match(4, 0, { heroHomers: 1 }) });
  assert.match(win, /戦功賞[\s\S]*4 - 0[\s\S]*無失点で勝利[\s\S]*主人公の本塁打1本[\s\S]*くだもの[\s\S]*×2[\s\S]*仲間たちも成長[\s\S]*12 → <b>47/);
  const lose = renderRewardScreen({ royalMatch: match(1, 4) });
  assert.match(lose, /敢闘賞[\s\S]*健闘[\s\S]*経験点 \+7/);
  assert.doesNotMatch(lose, /くだもの/);
});
