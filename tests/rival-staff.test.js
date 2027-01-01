import test from 'node:test';
import assert from 'node:assert/strict';

import { rivalDefense } from '../js/rival_defense.js';
import { createRivalStaff, manageRival, noticeText, pickRunPlan, runSpeedOf, stealGuard, takeNotices } from '../js/rival_staff.js';
import { enemyBatterOf, enemyPitcherOf, rivalTeam } from '../js/rivals.js';
import { formOf } from '../js/player_forms.js';
import { PITCH_TYPES, rivalPitches } from '../js/pitch_types.js';
import { ROYAL_MATCH_SCHEDULE } from '../js/royal_match.js';

const TEAMS = ROYAL_MATCH_SCHEDULE.map(({ enemyTeam }) => enemyTeam);
const always = () => 0;
const never = () => 0.999;
const matchOf = (change = {}) => ({
  enemyTeam: '第二遊撃隊', enemyPower: 42, half: 'top', inningNum: 7, outs: 0, runners: 'なし', batterIndex: 3, enemyBatterIndex: 20,
  score: { team: 1, enemy: 1 }, stamina: { team: 50, enemy: 60 }, pitchCount: { team: 80, enemy: 90 }, activeBuffs: [], ...createRivalStaff(), ...change,
});

test('相手の投手は、疲れるほど打ちやすくなる', () => {
  const pitcher = { speedKmh: 141, breakingBalls: [{ name: 'シュート', lv: 3 }] };
  const at = (fatigue) => rivalDefense(pitcher, { control: 50, fatigue, power: 53, balance: 0 });
  assert.ok(at(1).control > at(0.5).control && at(1).strikeout > at(0.5).strikeout && at(1).hit < at(0.5).hit && at(1).power > at(0.5).power);
});

test('疲れた投手は控え投手に代わり、打順と球も入れ替わる', () => {
  const match = matchOf({ stamina: { team: 50, enemy: 10 }, enemyBatterIndex: 8 });
  assert.equal(enemyPitcherOf(match).name, '風間');
  manageRival(match, false, never);
  assert.equal(enemyPitcherOf(match).name, '速水');
  assert.equal(enemyBatterOf(match).name, '速水');
  assert.deepEqual([match.stamina.enemy, match.pitchCount.enemy, match.stamina.team], [100, 0, 50]);
  assert.match(noticeText(match), /風間を下げ、速水/);
  assert.notDeepEqual(rivalPitches('第二遊撃隊', true), rivalPitches('第二遊撃隊'));
  match.stamina = { team: 50, enemy: 5 };
  match.batterIndex += 1;
  manageRival(match, false, never);
  assert.equal(match.notices.length, 1, '継投は1試合に1回だけ');
});

test('元気なうちや早い回は代えず、ピンチなら早めに代える', () => {
  const isChanged = (change) => { const match = matchOf(change); manageRival(match, false, never); return match.enemyRelief; };
  assert.equal(isChanged({ inningNum: 5, stamina: { team: 50, enemy: 0 } }), false);
  assert.equal(isChanged({ stamina: { team: 50, enemy: 40 } }), false);
  assert.equal(isChanged({ stamina: { team: 50, enemy: 40 }, runners: '2塁', foeWarm: { name: '速水', count: 2 } }), true);
  assert.equal(isChanged({ stamina: { team: 50, enemy: 40 }, runners: '2塁' }), false, '控えが温まるまでは、代えられない（bullpen.js）');
  assert.equal(isChanged({ half: 'bottom', stamina: { team: 50, enemy: 0 } }), false);
  assert.equal(isChanged({ isGuest: true, stamina: { team: 50, enemy: 0 } }), false);
});

test('氷室と天城は、最後まで投げる。ほかの控え投手には、球とフォームがある', () => {
  assert.deepEqual(TEAMS.filter((name) => !rivalTeam(name).reliever), ['黒鉄大隊', '帝国選抜隊']);
  for (const name of TEAMS.filter((team) => rivalTeam(team).reliever)) {
    assert.ok(formOf(rivalTeam(name).reliever).pitchArm);
    assert.ok(rivalPitches(name, true).breakingBalls.every((ball) => PITCH_TYPES[ball.name]));
  }
});

test('伝令は、7回からの接戦の得点圏で、指示を出せる打席だけに走る', () => {
  const buffsOf = (change, isWatched = true) => { const match = matchOf({ runners: '2塁', ...change }); manageRival(match, isWatched, always); return match.activeBuffs; };
  assert.deepEqual(buffsOf({}).map(({ target, label }) => [target, label]), [['enemy', '敵の伝令']]);
  assert.equal(buffsOf({}, false).length, 0);
  assert.equal(buffsOf({ inningNum: 6 }).length, 0);
  assert.equal(buffsOf({ runners: '1塁' }).length, 0);
  assert.equal(buffsOf({ score: { team: 6, enemy: 1 } }).length, 0);
  assert.equal(buffsOf({ enemyDenrei: 0 }).length, 0);
});

test('宿敵の固有戦術は、1人につき1試合に1回。同じ打席で2度は動かない', () => {
  const match = matchOf({ half: 'bottom', enemyBatterIndex: 18 });
  manageRival(match, true, always);
  assert.deepEqual(match.enemyUnique, ['早瀬']);
  manageRival(match, true, always);
  match.enemyBatterIndex += 9;
  manageRival(match, true, always);
  assert.equal(match.activeBuffs.length, 1);
  const moves = TEAMS.flatMap((name) => rivalTeam(name).players.filter(({ rival }) => rival));
  assert.equal(moves.length, 7);
  assert.ok(moves.every(({ rival }) => rival.move.name.length <= 4 && rival.move.line));
});

test('相手は次の塁が空いているときだけ走り、俊足のほうが速い', () => {
  assert.equal(pickRunPlan(matchOf(), [null, null, null], always), null);
  assert.equal(pickRunPlan(matchOf(), ['早瀬', null, null], always).tacticId, 'hit_and_run');
  assert.equal(pickRunPlan(matchOf(), ['早瀬', null, null], never), null);
  assert.equal(pickRunPlan(matchOf({ isGuest: true }), ['早瀬', null, null], always), null);
  assert.ok(runSpeedOf(matchOf(), '早瀬') > runSpeedOf(matchOf(), '熊谷'));
});

test('捕手の肩力が高いほど刺しやすく、外角攻めならさらに刺しやすい', () => {
  assert.ok(stealGuard({ arm: 80 }) > stealGuard({ arm: 40 }));
  assert.ok(stealGuard({ arm: 60 }, 'outside') > stealGuard({ arm: 60 }, 'inside'));
});

test('知らせの紙は、1回だけ出る。前のセーブの試合でも止まらない', () => {
  const match = matchOf({ stamina: { team: 50, enemy: 0 } });
  manageRival(match, true, never);
  assert.equal(takeNotices(match).length, 1);
  assert.equal(takeNotices(match).length, 0);
  assert.deepEqual(takeNotices(null), []);
  const old = matchOf();
  for (const key of Object.keys(createRivalStaff())) delete old[key];
  assert.doesNotThrow(() => manageRival(old, true, always));
  assert.equal(enemyPitcherOf(old).name, '風間');
});
