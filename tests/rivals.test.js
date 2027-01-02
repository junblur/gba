import assert from 'node:assert/strict';
import test from 'node:test';
import { matchRankOf } from '../js/characters.js';
import { EXTRA_MATCHES } from '../js/extra_matches.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { createMatchPrep } from '../js/lineup.js';
import { applyMatchTactic, createRoyalMatchState, createStoryPrep, ROYAL_MATCH_SCHEDULE } from '../js/royal_match.js';
import { enemyBatterOf, enemyBatting, enemyPitcherOf, enemyPitching, rivalTeam } from '../js/rivals.js';
import { pickEnemyPlan } from '../js/shift.js';
import { TEAM_NAMES } from '../js/team_colors.js';
import { renderRoyalMatchScreen } from '../js/ui.js';
import { renderLineupScreen } from '../js/ui_lineup.js';

const SCENE = { inning: 5, isScoring: false, lead: 0, conditions: {}, suppressRed: false };
const newState = (week = 16) => ensureNineMembers({ week, morale: 50, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });

test('番外試合の2部隊も入れた8部隊とも、守備位置のそろった9人と宿敵がいて、名前は重ならない', () => {
  const names = TEAM_NAMES.flatMap((team) => rivalTeam(team).players.map(({ name }) => name));
  assert.equal(names.length, 72);
  assert.equal(new Set([...names, ...newState().team.map(({ name }) => name)]).size, 72 + newState().team.length);
  for (const { enemyTeam } of [...ROYAL_MATCH_SCHEDULE, ...EXTRA_MATCHES]) {
    const { name, players } = rivalTeam(enemyTeam);
    assert.equal(name, enemyTeam);
    assert.equal(players.map(({ pos }) => pos).sort().join(''), [...'投捕一二三遊外外外'].sort().join(''));
    assert.ok(players.some(({ rival }) => rival?.line && rival.epithet && rival.profile));
    assert.ok(players.every(({ abilities }) => abilities.every(Boolean)), `${enemyTeam}の能力`);
  }
});

test('後の2部隊には弱点がない', () => {
  const hasWeakness = (team) => rivalTeam(team).players.some(({ abilities }) => abilities.some(({ type }) => type === 'red'));
  assert.deepEqual(ROYAL_MATCH_SCHEDULE.map(({ enemyTeam }) => hasWeakness(enemyTeam)), [true, true, true, true, false, false]);
});

test('相手の能力は、場面に合わせて効く。負けている点差は、相手から見て数える', () => {
  const tank = { enemyTeam: '鉄甲連隊', enemyPower: 55, enemyBatterIndex: 3 };
  assert.deepEqual(enemyBatting(tank, SCENE).labels, ['大砲']);
  const iron = { enemyTeam: '黒鉄大隊', enemyPower: 70, enemyBatterIndex: 1 };
  assert.deepEqual(enemyBatting(iron, { ...SCENE, inning: 8, lead: 1 }).labels, ['背水']);
  assert.deepEqual(enemyBatting(iron, { ...SCENE, inning: 8, lead: -1 }).labels, []);
  const guard = { enemyTeam: '近衛独立隊', enemyPower: 62 };
  assert.ok(enemyPitching(guard, { ...SCENE, isScoring: true }).control < enemyPitching(guard, SCENE).control);
  assert.ok(enemyPitching(iron, SCENE).ownPower < 0);
});

test('小技の好きな部隊ほど、バントが多い', () => {
  const rate = (enemyTeam) => {
    const batter = enemyBatterOf({ enemyTeam, enemyBatterIndex: 1 });
    const plans = Array.from({ length: 6000 }, () => pickEnemyPlan({ bases: ['甲', null, null], outs: 0, batter }));
    return plans.filter(({ tacticId }) => tacticId === 'bunt').length / plans.length;
  };
  assert.ok(rate('第二遊撃隊') > rate('鉄甲連隊') * 3);
});

test('打席の表示と結果の文章に、相手の名前が出る', () => {
  const state = newState();
  const match = createRoyalMatchState(state);
  state.royalMatch = match;
  Object.assign(match, { half: 'bottom', inningNum: 7, enemyBatterIndex: 0, runners: 'なし', runnerNames: [null, null, null], enemyPlan: null, done: false, needsIntervention: true, tactics: [{ id: 'auto_def', name: 'おまかせ', lv: 4 }] });
  const plates = () => [...renderRoyalMatchScreen(state).matchAll(/rm-p-rank">([^<]*)<\/span>\s*<span class="rm-p-name">([^<]*)</g)].map(([, rank, name]) => `${name} ${rank}`);
  assert.deepEqual(plates(), ['早瀬 伍長', `${match.activePitcherName} 一等`]);
  match.half = 'top';
  assert.deepEqual(plates(), ['前田 二等', '風間 兵長']);
  match.half = 'bottom';
  applyMatchTactic(state, match, 'auto_def');
  assert.equal(match.instructedPlay.batterName, '早瀬');
});

test('試合の画面の階級は、両軍とも2文字', () => {
  const players = [...newState().team, ...TEAM_NAMES.flatMap((team) => rivalTeam(team).players)];
  assert.ok(players.every((player) => matchRankOf(player).length === 2));
  assert.deepEqual(['一等兵', '補給兵', '軍曹', undefined].map((rank) => matchRankOf({ rank })), ['一等', '補給', '軍曹', '二等']);
});

test('打者の名札に、弾道の数字と、計算に使う力のアルファベットが出る', () => {
  const state = newState();
  state.team[0] = { ...state.team[0], trajectory: 3, meet: 92, power: 61, speed: 33 };
  const match = createRoyalMatchState(state);
  state.royalMatch = match;
  const grades = () => [...renderRoyalMatchScreen(state).matchAll(/aria-label="(?:弾道|巧打|長打力|走力)([SA-G]|\d)"/g)].map(([, grade]) => grade).join('');
  Object.assign(match, { half: 'top', batterIndex: 0 });
  assert.equal(grades(), '3SCF');
  Object.assign(match, { half: 'bottom', enemyTeam: '帝国選抜隊', enemyPower: 78, enemyBatterIndex: 3 });
  assert.equal(grades(), '4CAB'); // 獅子堂: 弾道4・巧打72・長打力83・走力78
});

test('投手の名札に、持久力と制球のアルファベットが出る', () => {
  const state = newState();
  const match = createRoyalMatchState(state);
  state.royalMatch = match;
  const grades = () => [...renderRoyalMatchScreen(state).matchAll(/aria-label="(持久力|制球)([SA-G])"/g)].map(([, name, grade]) => name + grade).join('');
  state.team = state.team.map((member) => (member.name === match.activePitcherName ? { ...member, staminaStat: 71, control: 58 } : member));
  match.half = 'bottom';
  assert.equal(grades(), '持久力B制球D');
  Object.assign(match, { half: 'top', enemyTeam: '帝国選抜隊', enemyPower: 78 });
  assert.equal(grades(), '持久力A制球C');
  assert.ok(TEAM_NAMES.every((enemyTeam) => enemyPitcherOf({ enemyTeam }).staminaStat > 0));
});

test('投手の名札に、投げている側の残りの持久力が棒で出て、疲れると色が変わる', () => {
  const state = newState();
  const match = createRoyalMatchState(state);
  state.royalMatch = match;
  const gauge = (half, stamina) => {
    Object.assign(match, { half, stamina });
    return renderRoyalMatchScreen(state).match(/rm-p-gauge ([\w-]*)" role="img" aria-label="残りの持久力(\d+)%"><i style="width:(\d+)%/).slice(1).join(' ');
  };
  assert.equal(gauge('bottom', { team: 100, enemy: 10 }), ' 100 100');
  assert.equal(gauge('bottom', { team: 74.6, enemy: 10 }), 'is-warn 75 75');
  assert.equal(gauge('top', { team: 100, enemy: 50 }), 'is-tired 50 50');
});

test('名簿にないチーム名の試合や、相手の戦力がない前のセーブも続けられる', () => {
  const state = newState();
  const match = createRoyalMatchState(state, { week: 16, title: '練習', enemyTeam: '名もなき隊' });
  assert.equal(enemyPitcherOf(match).name, '風間');
  applyMatchTactic(state, match, 'auto_def');
  assert.ok(Number.isFinite(match.score.enemy) && match.instructedPlay);
});

test('オーダー画面の敵情に、9人と宿敵の口上が出る', () => {
  const state = newState(200);
  state.matchPrep = { ...createMatchPrep(state), tab: 'scout' };
  const html = renderLineupScreen(state);
  for (const { title } of rivalTeam('帝国選抜隊').players) assert.ok(html.includes(title), title);
  assert.equal(html.match(/class="sc-line"/g).length, 2);
});

test('物語の6試合の相手にも、9人の調子が付く。敵情に印が出て、打撃と制球に効く', () => {
  for (const { week, enemyTeam } of ROYAL_MATCH_SCHEDULE) {
    const state = newState(week);
    const prep = createStoryPrep(state);
    assert.deepEqual(Object.keys(prep.enemyConditions).sort(), rivalTeam(enemyTeam).players.map(({ name }) => name).sort());
    assert.equal(renderLineupScreen({ ...state, matchPrep: { ...prep, tab: 'scout' } }).match(/has-mood/g).length, 9);

    const match = createRoyalMatchState(state, null, prep);
    assert.deepEqual(match.enemyConditions, prep.enemyConditions);
    const withMood = (value) => ({ ...match, enemyBatterIndex: 0, enemyConditions: Object.fromEntries(Object.keys(prep.enemyConditions).map((name) => [name, value])) });
    const scene = { inning: 5, isScoring: false, lead: 0 };
    const [good, bad] = [1, -1].map(withMood);
    assert.equal(enemyBatting(good, scene).meet - enemyBatting(bad, scene).meet, 20);
    assert.equal(enemyPitching(good, scene).control - enemyPitching(bad, scene).control, 20);
  }
});
