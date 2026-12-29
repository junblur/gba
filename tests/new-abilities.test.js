import assert from 'node:assert/strict';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { abilitiesForCard, ownAbilities } from '../js/ability_show.js';
import { MISSIONS, RETURN_HOME, WEEKLY_MORALE } from '../js/config.js';
import { closeMissionResult, createHeroAndTeam, doMission, doRest, ensureNineMembers, resolveBomb } from '../js/flow.js';
import { passHardWeek } from '../js/hardship.js';
import { passIllWeek } from '../js/illness.js';
import { battingBonus, pitchingBonus } from '../js/match_abilities.js';
import { giveMatchReward } from '../js/match_reward.js';
import { highBallEdge, basesScene, withKind } from '../js/matchup.js';
import { applyMatchTactic, createRoyalMatchState, extraTactics, sceneOf } from '../js/royal_match.js';
import { withAbilities } from '../js/war_abilities.js';

const player = (id, form = {}) => ({ name: '甲', pos: '一', abilities: id ? [ABILITY_DEFS[id]] : [], throws: 'R', bats: 'R', pitchArm: 'three', stance: 'square', method: 'normal', ...form });
const scene = (over) => ({ inning: 5, isScoring: false, hasRunner: false, isOnThird: false, outs: 0, lead: 0, facedCount: 9, conditions: {}, runnerCount: 0, ...over });
const gain = (id, over = {}, foe = {}, own = {}) => {
  const { role } = ABILITY_DEFS[id];
  const me = player(id, own);
  const other = player(null, foe);
  const conditions = { batter: 0, pitcher: 0, ...over.moods };
  if (role === 'pitcher') return pitchingBonus({ team: [me], pitcher: me, scene: scene({ ...over, matchup: { batter: other, pitcher: me, conditions } }) }).bonus;
  return battingBonus({ team: [me], batter: me, pitcher: null, scene: scene({ ...over, matchup: { batter: me, pitcher: other, conditions } }) }).bonus;
};
const works = (...args) => Object.values(gain(...args)).some((value) => value !== 0);

test('利き手とフォームの能力は、合う相手のときだけ効く', () => {
  assert.deepEqual([works('left_hunter', {}, { throws: 'L' }), works('left_hunter')], [true, false]);
  assert.deepEqual(['over', 'three', 'side', 'under'].map((pitchArm) => works('frontal', {}, { pitchArm })), [true, true, false, false]);
  assert.deepEqual(['over', 'three', 'side', 'under'].map((pitchArm) => works('flank', {}, { pitchArm })), [false, false, true, true]);
  assert.deepEqual(['L', 'R', 'S'].map((bats) => works('left_seal', {}, { bats })), [true, false, true]);
  assert.deepEqual(['normal', 'kannushi', 'flamingo', 'pendulum', 'slide'].map((method) => works('form_seal', {}, { method })), [false, true, true, true, true]);
});

test('カードの能力は、書いてあるカードを選んだときだけ効く', () => {
  const cards = {
    envelopment: ['pull'], detour: ['opposite'], breakthrough: ['center'], crawl: ['grounder'], sapper: ['bunt', 'squeeze', 'safety'], joint_charge: ['hit_and_run'],
    minefield: ['low_ball'], melee: ['inside'], indirect_fire: ['outside'], massed_fire: ['strikeout'], diversion: ['changeup'], lie_in_wait: ['pitch_to_contact'],
  };
  const all = Object.values(cards).flat().concat('swing', 'contact', 'steal', 'auto_atk', 'auto_def');
  for (const [id, wanted] of Object.entries(cards)) assert.deepEqual(all.filter((tacticId) => works(id, { tacticId })), wanted, id);
});

test('満塁・前の打者・走者の数・相手の調子で効く能力', () => {
  assert.deepEqual([2, 3].map((runnerCount) => works('all_out_attack', { runnerCount })), [false, true]);
  assert.deepEqual([false, true].map((hasReached) => works('wave_attack', { hasReached })), [false, true]);
  assert.deepEqual([0, 1, 3].map((runnerCount) => (gain('fearless', { runnerCount }).strikeout ?? 0).toFixed(2)), ['0.00', '0.03', '0.09']);
  assert.deepEqual([-1, 0, 0.5, 1].map((pitcher) => gain('providence', { moods: { pitcher } }).meet), [0, 0, 10, 20]);
  const reached = (kind) => basesScene({ half: 'top', runners: 'なし', lastKinds: withKind({ enemy: 'walk' }, true, kind) }).hasReached;
  assert.deepEqual(['walk', 'single', 'out', 'error'].map(reached), [true, true, false, false]);
});

test('竹槍術は、高めに来た球だけに効く', () => {
  const forms = { batter: { isLeft: false }, pitcher: { isLeft: false } };
  assert.ok(highBallEdge(player('bamboo_spear'), {}, forms, 2).hit > 0);
  assert.equal(highBallEdge(player('bamboo_spear'), {}, forms, 3).hit, 0);
  assert.equal(highBallEdge(player(null), {}, forms, 0).hit, 0);
  assert.equal(gain('double_edge').swingMiss, 0.07);
});

const campaign = (id, over = {}) => ({
  week: 104, food: 60, stamina: 80, luck: 4, morale: 50, rating: 0, points: 0, tourWeeksLeft: 3, eventCounts: { island: 3, well: 1, shelf: 1 }, eventFlags: {},
  front: 'curse', screen: 'base', visitedFronts: [], items: [],
  team: ensureNineMembers({ team: createHeroAndTeam('前田', '遊'), week: 104 }).team
    .map((member) => ({ ...member, abilities: id && member.id === 'hirata' ? [ABILITY_DEFS[id]] : [] })),
  ...over,
});
const give = (state, ids) => ({ ...state, team: state.team.map((member) => ({ ...member, abilities: ids.map((id) => ABILITY_DEFS[id]) })) });

test('本物の試合で、機略縦横は灰色の札を1つ強くし、カードの印が付く', () => {
  const state = give(campaign(), ['resourceful', 'envelopment', 'taihou']);
  const m = createRoyalMatchState(state, null);
  const top = { ...m, half: 'top', inning: '5回表', inningNum: 5, needsIntervention: true, tactics: [{ id: 'swing', name: '強振多用', lv: 4 }] };
  const extra = extraTactics(top)[0];
  applyMatchTactic(state, top, extra.id);
  assert.ok(top.logs.includes(`【指示】${extra.name}（Lv.${extra.lv + 1}）`));
  assert.deepEqual(abilitiesForCard(ownAbilities(state, { ...top, half: 'top' }), 'pull').map(({ name }) => name).sort(), ['大砲', '片翼包囲'].sort());
});

test('新しい能力を全員が持っていても、試合は最後まで進む', () => {
  const ids = Object.keys(ABILITY_DEFS).slice(0);
  const state = give(campaign(), ids);
  const m = createRoyalMatchState(state, null);
  for (let turn = 0; turn < 300 && !m.done; turn += 1) applyMatchTactic(state, m, m.tactics?.[turn % 4]?.id ?? 'auto_atk');
  assert.ok(m.done);
  assert.ok(Number.isFinite(m.score.team) && Number.isFinite(m.score.enemy));
  assert.ok(sceneOf(m, null, state).matchup.batter);
});

const FAIL = () => 0.99;
const WIN = () => 0;

test('隊の誰かが持てば、任務・毎週・休養で働き、2人持っても1人分だけ', () => {
  const food = (state) => { const queue = [0]; return doMission(state, 'normal', () => queue.shift() ?? 0.99).food; };
  assert.equal(food(campaign('cook_duty')) - food(campaign()), 2);
  assert.equal(food(give(campaign(), ['cook_duty'])) - food(campaign()), 2);
  assert.equal(passHardWeek(campaign('cheer_lead')).morale, 50 + WEEKLY_MORALE + 2);
  assert.equal(doRest(campaign('war_song'), FAIL).morale - doRest(campaign(), FAIL).morale, 5);
  assert.ok(Math.abs(withAbilities(campaign('victory_prayer'), MISSIONS.normal).luckUp - MISSIONS.normal.luckUp - 0.1) < 1e-9);
});

test('験担ギは、任務の失敗・帰還・爆撃・黄熱でツキが減るのを、3割で防ぐ', () => {
  const failing = (guard) => { const queue = [0.99, 0, guard]; return () => queue.shift() ?? 0.99; };
  assert.deepEqual([0.29, 0.31].map((roll) => doMission(campaign('jinx'), 'normal', failing(roll)).luck), [4, 3]);
  const kept = doMission(campaign('jinx'), 'normal', failing(0));
  assert.match(kept.lastMission.logs.join(''), /「験担ギ」でツキを守った/);
  const home = (id, roll) => closeMissionResult(campaign(id, { week: 17, tourWeeksLeft: 0 }), () => roll);
  assert.deepEqual([home('jinx', 0.2).luck, home('jinx', 0.9).luck, home(null, 0.2).luck], [4, 4 + RETURN_HOME.luck, 4 + RETURN_HOME.luck]);
  assert.match(home('jinx', 0.2).message, /「験担ギ」でツキを守った/);
  const bombed = (id) => resolveBomb(campaign(id, { bomb: { choice: 0, hit: 0 } }), 0, WIN).luck;
  assert.deepEqual([bombed('jinx'), bombed(null)], [4, 3]);
  const sick = (id) => { const state = campaign(id); return passIllWeek({ ...state, team: state.team.map((member) => (member.id === 'hero' ? { ...member, status: '黄熱' } : member)) }, WIN).changes.luck; };
  assert.deepEqual([sick('jinx'), sick(null)], [undefined, 3]);
});

test('凱旋は、最後の試合のほかで勝ったときだけ、士気とツキを増やす', () => {
  const after = (id, enemyTeam, team) => { const { morale, luck } = giveMatchReward(campaign(id), { enemyTeam, score: { team, enemy: 2 }, awards: [] }); return [morale, luck]; };
  assert.deepEqual(after('triumph', '近衛独立隊', 3), [70, 5]);
  assert.deepEqual(after('triumph', '近衛独立隊', 1), [46, 4]);
  assert.deepEqual(after('triumph', '帝国選抜隊', 3), [60, 4]);
  assert.deepEqual(after(null, '近衛独立隊', 3), [60, 4]);
});

test('名前は4文字まででひらがなを使わず、重ならない。説明は26文字まで', () => {
  const defs = Object.values(ABILITY_DEFS);
  assert.deepEqual(defs.filter(({ name }) => [...name].length > 4 || /[ぁ-ん]/.test(name)).map(({ name }) => name), []);
  assert.equal(new Set(defs.map(({ name }) => name)).size, defs.length);
  assert.deepEqual(defs.filter(({ desc }) => [...desc].length > 26).map(({ name }) => name), []);
});
