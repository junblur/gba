import assert from 'node:assert/strict';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { hasMedal, honorsOf, MATCH_RANKS, MEDAL, giveAwards, rollMatchAwards, rollMissionAbility, withMedal } from '../js/ability_awards.js';
import { createHeroAndTeam } from '../js/flow.js';
import { successRate } from '../js/hardship.js';
import { battingBonus, pitchingBonus, stealSpeedOf } from '../js/match_abilities.js';
import { countDeed, rankDeeds } from '../js/match_deeds.js';
import { staminaSupport } from '../js/pitcher_stamina.js';
import { errorRate } from '../js/fielding_skill.js';
import { ROYAL_MATCH_SCHEDULE } from '../js/royal_match.js';
import { renderHomeward } from '../js/ui_homeward.js';
import { homewardLines } from '../js/homeward.js';
import { renderRewardScreen } from '../js/ui_reward.js';

const DEFS = Object.values(ABILITY_DEFS);
const FINAL = '帝国選抜隊';
const newTeam = () => [
  { id: 'hero', name: '前田', pos: '遊', abilities: [] },
  { id: 'a', name: '泉', pos: '投', abilities: [] },
  { id: 'b', name: '佐', pos: '外', abilities: [] },
];
const deeds = { 前田: { bat: 1, pitch: 0 }, 泉: { bat: 0, pitch: 3 }, 佐: { bat: 2, pitch: 0 } };
const match = (enemyTeam, team = 3, enemy = 1) => ({ enemyTeam, title: '試合', score: { team, enemy }, deeds });

test('どの能力にも、レア度か弱点の区分と、1行に収まる具体的な説明がある', () => {
  for (const { id, rank, type, desc } of DEFS) {
    assert.ok(type === 'red' ? !rank : ['hei', 'otsu', 'kou', 'toku', 'unique'].includes(rank), id);
    assert.ok(desc.length > 0 && desc.length <= 26, `${id}: ${desc.length}`);
  }
});

test('どの能力にも、試合か戦場で働く効果がある', () => {
  const WORKING = ['injuryRateMul', 'bombAvoidAdd', 'surviveInstantDeathOnce', 'upgradeCostMul', 'successRateAdd', 'denEntryAdd'];
  const TEAM = ['successFood', 'luckGuard', 'luckUpAdd', 'weeklyMorale', 'restMorale', 'winMorale', 'weeklyFood', 'forageFood']; // 隊の誰かが持てば働く（new-abilities.test.js）
  const ELSEWHERE = ['choushi_kyokutan', 'disobedient', 'narrow_view', 'maverick', 'one_six', 'code_leak', 'false_report']; // 調子や手札に働く（weak-abilities.test.js）
  const idle = DEFS.filter(({ id, bonus, warEffect, teamEffect }) => !ELSEWHERE.includes(id) && Object.keys(bonus).length === 0 && !Object.keys(warEffect).some((key) => WORKING.includes(key)) && !Object.keys(teamEffect).some((key) => TEAM.includes(key)));
  assert.deepEqual(idle.map(({ id }) => id), []);
});

test('任務で付くのは、丙・乙と弱点だけ。野手に投手の能力は付かず、持っている能力も出ない', () => {
  const [hero, pitcher] = newTeam();
  for (const [member, other] of [[hero, 'pitcher'], [pitcher, 'batter']]) {
    const got = Array.from({ length: 2000 }, () => rollMissionAbility(member));
    assert.ok(got.every(({ rank, type, role }) => (type === 'red' || ['hei', 'otsu'].includes(rank)) && role !== other));
    const share = (key) => got.filter(({ rank, type }) => key === rank || key === type).length / got.length;
    assert.ok(Math.abs(share('red') - 0.3) < 0.05);
    assert.ok(share('hei') > share('otsu') * 2);
  }
  const all = { ...hero, abilities: DEFS };
  assert.equal(rollMissionAbility(all), null);
});

test('後の試合ほど、レア度の高い能力が出やすい。割合の合計は1で、全部の相手にある', () => {
  const ranks = ROYAL_MATCH_SCHEDULE.map(({ enemyTeam }) => MATCH_RANKS[enemyTeam]);
  ranks.forEach((rank) => assert.ok(Math.abs(Object.values(rank).reduce((a, b) => a + b) - 1) < 1e-9));
  const kou = ranks.slice(0, -1).map((rank) => rank.kou);
  assert.deepEqual(kou, [...kou].sort((a, b) => a - b));
  assert.deepEqual([kou[0], ranks.at(-1)], [0, { toku: 1 }]);
});

test('勝てば殊勲は必ず、敢闘はときどき。負けたら殊勲だけが半分の確率', () => {
  const state = { team: newTeam() };
  const win = rollMatchAwards(state, match('第二遊撃隊'), () => 0.2);
  assert.deepEqual(win.map(({ title, name }) => [title, name]), [['殊勲', '泉'], ['敢闘', '佐']]);
  assert.equal(ABILITY_DEFS[win[0].abilityId].role !== 'batter', true); // 投げて活躍した人には、投手の能力
  assert.equal(rollMatchAwards(state, match('第二遊撃隊'), () => 0.9).length, 1);
  assert.equal(rollMatchAwards(state, match('第二遊撃隊', 1, 3), () => 0.2).length, 1);
  assert.equal(rollMatchAwards(state, match('第二遊撃隊', 1, 3), () => 0.9).length, 0);
  assert.deepEqual(rollMatchAwards(state, { ...match('第二遊撃隊'), deeds: undefined }), []); // 前のセーブの試合
});

test('最終戦では、勝ち負けに関係なく主人公に生還勲章、いちばん活躍した人に特の能力', () => {
  const state = { team: newTeam() };
  const [medal, best] = rollMatchAwards(state, match(FINAL), () => 0.2);
  assert.deepEqual([medal.memberId, medal.abilityId, ABILITY_DEFS[best.abilityId].rank], ['hero', MEDAL, 'toku']);
  assert.deepEqual(rollMatchAwards(state, match(FINAL, 0, 5), () => 0.9).map(({ abilityId }) => abilityId), [MEDAL]);
  assert.equal(rollMatchAwards({ team: withMedal(newTeam()) }, match(FINAL), () => 0.2).length, 1); // 2周目は、もう持っている
});

test('生還勲章だけが、次の主人公に引き継がれる', () => {
  const state = { team: newTeam() };
  giveAwards(state, rollMatchAwards(state, match(FINAL), () => 0.2));
  assert.ok(hasMedal(state));
  assert.ok(hasMedal({ team: [], hasMedal: true })); // 入隊届の画面
  assert.equal(hasMedal({ team: newTeam() }), false);
  const next = withMedal(createHeroAndTeam('次', '投'));
  assert.deepEqual(next[0].abilities.map(({ id }) => id), [MEDAL]);
  assert.ok(next.slice(1).every(({ abilities = [] }) => !abilities.some(({ id }) => id === MEDAL)));
  assert.ok(successRate({ luck: 4, team: next }, 'normal') > successRate({ luck: 4, team: newTeam() }, 'normal'));
});

test('結末の名簿に、勲章と特の能力が出る。賞状には、最終戦の経験点を出さない', () => {
  const state = { team: newTeam(), week: 201, rating: 1, morale: 1, screen: 'ending' };
  const played = match(FINAL);
  played.awards = rollMatchAwards(state, played, () => 0.2);
  const paper = renderRewardScreen({ ...state, royalMatch: played });
  assert.match(paper, /二百週の証[\s\S]*生還勲章[\s\S]*殊勲/);
  assert.doesNotMatch(paper, /経験点|能力 \+/);
  giveAwards(state, played.awards);
  assert.equal(honorsOf(state.team[0]).length, 1);
  assert.match(renderHomeward({ ...state, homePage: homewardLines(state).length }), /前田[\s\S]*生還勲章[\s\S]*帰還/);
});

test('活躍の点数は、打席と投球で分けて数え、点の高い順に並ぶ', () => {
  const plays = [
    { isOwnBatting: true, kind: 'homerun', runs: 2, outs: 0, batter: '甲', pitcher: '乙' },
    { isOwnBatting: false, kind: 'strikeout', runs: 0, outs: 1, batter: undefined, pitcher: '乙' },
    { isOwnBatting: false, kind: 'single', runs: 3, outs: 0, batter: undefined, pitcher: '丙' },
  ];
  const ranked = rankDeeds({ deeds: plays.reduce(countDeed, {}) });
  assert.deepEqual(ranked.map(({ name, role }) => [name, role]), [['甲', 'batter'], ['乙', 'pitcher']]);
});

const withAbility = (id, pos = '外') => ({ name: id, pos, speed: 50, errorAvoid: 50, abilities: [ABILITY_DEFS[id]] });
const calm = { inning: 5, isScoring: false, hasRunner: false, outs: 0, lead: 0, facedCount: 9 };
const bat = (id, over) => { const m = withAbility(id); return battingBonus({ team: [m], batter: m, pitcher: null, scene: { ...calm, ...over } }); };
const pitch = (id, over) => { const m = withAbility(id, '投'); return pitchingBonus({ team: [m], pitcher: m, scene: { ...calm, ...over } }); };

test('場面で働く新しい能力は、その場面だけで効く', () => {
  const cases = [
    [bat, 'sekkou', 'meet', {}, { hasRunner: true }], [bat, 'clutch', 'meet', { lead: -1 }, {}], [bat, 'yashuu', 'meet', { inning: 7 }, {}],
    [bat, 'engo', 'meet', { hasRunner: true }, {}], [bat, 'fukuhei', 'meet', { outs: 2 }, {}], [bat, 'walkoff', 'meet', { inning: 9 }, { inning: 9, lead: 1 }],
    [bat, 'dengeki', 'meet', { inning: 1 }, {}], [bat, 'moody', 'meet', { inning: 4 }, {}], [bat, 'juukenjutsu', 'meet', { tacticId: 'contact' }, {}],
    [pitch, 'kishou', 'control', { inning: 1 }, {}], [pitch, 'zangou', 'enemyPower', { isScoring: true }, {}], [pitch, 'sogekishu', 'control', { outs: 2 }, {}],
    [pitch, 'danmaku', 'enemyMeet', {}, { hasRunner: true }], [pitch, 'futoufukutsu', 'control', { hasRunner: true }, {}],
    [pitch, 'nankou', 'enemyMeet', { inning: 7 }, {}], [pitch, 'gopher', 'enemyPower', { hasRunner: true }, {}],
  ];
  for (const [play, id, key, on, off] of cases) {
    assert.deepEqual([play(id, on).bonus[key], play(id, on).labels], [ABILITY_DEFS[id].bonus[key], [ABILITY_DEFS[id].name]], id);
    assert.deepEqual([play(id, off).bonus[key] ?? 0, play(id, off).labels], [0, []], id);
  }
});

test('奪塁・疲れ・失策の能力も効く。一服している間は、弱点が消える', () => {
  assert.equal(stealSpeedOf(withAbility('shinsoku')), 75);
  assert.equal(stealSpeedOf(undefined), 40);
  assert.deepEqual(['iron_arm', 'kaifuku_slow_e'].map((id) => staminaSupport([], withAbility(id, '投'))), [20, -6]);
  assert.equal(staminaSupport([], withAbility('kaifuku_slow_e', '投'), { suppressRed: true }), 0);
  const clumsy = withAbility('error_prone');
  assert.ok(errorRate(clumsy) > errorRate({ errorAvoid: 50 }));
  assert.equal(errorRate(clumsy, { suppressRed: true }), errorRate({ errorAvoid: 50 }));
});

test('投げているときに、打席用の能力の札は出ない', () => {
  assert.deepEqual(pitch('kouki_up', { isScoring: true }).labels, []);
});
