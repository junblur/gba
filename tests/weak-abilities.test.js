import assert from 'node:assert/strict';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { OVERCOME_CHANCE, rollMissionAbility, rollOvercome } from '../js/ability_awards.js';
import { obeyOrder } from '../js/tactic_quirks.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { passHardWeek } from '../js/hardship.js';
import { battingBonus, pitchingBonus } from '../js/match_abilities.js';
import { giveMatchReward } from '../js/match_reward.js';
import { basesScene, extraLevelOf } from '../js/matchup.js';
import { extraTactics } from '../js/tactic_draw.js';
import { renderCardMark } from '../js/ui_ability_show.js';
import { renderRewardScreen } from '../js/ui_reward.js';

const player = (name, ...ids) => ({ name, pos: '一', abilities: ids.map((id) => ABILITY_DEFS[id]) });
const scene = (over) => ({ inning: 5, isScoring: false, hasRunner: false, isOnThird: false, outs: 0, lead: 0, facedCount: 9, conditions: {}, runnerCount: 0, ...over });
const bat = (batter, over = {}, team = [batter]) => battingBonus({ team, batter, pitcher: null, scene: scene(over) }).bonus;
const pitch = (pitcher, over = {}) => pitchingBonus({ team: [pitcher], pitcher, scene: scene(over) }).bonus;
const SMOKE = [{ target: 'team', effect: { suppressRed: true }, duration: 3 }];

test('カードの弱点は、書いてあるカードを選んだときだけ害が出る', () => {
  const cards = ['swing', 'pull', 'center', 'bunt', 'squeeze', 'safety'];
  assert.deepEqual(cards.map((tacticId) => (bat(player('甲', 'big_swing'), { tacticId }).swingMiss ?? 0) > 0), [true, true, false, false, false, false]);
  assert.deepEqual(cards.map((tacticId) => bat(player('甲', 'clumsy'), { tacticId }).meet < 0), [false, false, false, true, true, true]);
  assert.deepEqual(['inside', 'outside'].map((tacticId) => pitch(player('乙', 'timid_pitch'), { tacticId }).control < 0), [true, false]);
  assert.deepEqual(['strikeout', 'inside'].map((tacticId) => pitch(player('乙', 'flat_ball'), { tacticId }).enemyPower > 0), [true, false]);
});

test('満塁・点差・直前の打席で、弱点の害が出る', () => {
  assert.deepEqual([2, 3].map((runnerCount) => bat(player('甲', 'petrified'), { runnerCount }).meet < 0), [false, true]);
  assert.deepEqual([2, 3].map((lead) => bat(player('甲', 'conceit'), { lead }).power < 0), [false, true]);
  assert.deepEqual([2, 3].map((lead) => pitch(player('乙', 'conceit'), { lead }).control < 0), [false, true]);
  assert.deepEqual([false, true].map((isJolted) => pitch(player('乙', 'shaken'), { isJolted }).control < 0), [false, true]);
  const jolted = (kind) => basesScene({ half: 'bottom', runners: 'なし', lastKinds: { enemy: kind } }).isJolted;
  assert.deepEqual(['homerun', 'error', 'single', undefined].map(jolted), [true, true, false, false]);
  assert.equal(pitch(player('乙', 'wild_fire')).walkGiven, 0.04);
});

test('両刃の能力は、良い面と悪い面の両方が働く', () => {
  const wolf = player('狼', 'lone_wolf');
  const mate = player('友');
  assert.deepEqual([bat(wolf, {}, [wolf, mate]).meet, bat(mate, {}, [wolf, mate]).meet], [13, -3]);
  assert.deepEqual([4, 5].map((inning) => pitch(player('乙', 'short_battle'), { inning }).control > 0), [true, false]);
  assert.ok(pitch(player('乙', 'short_battle'), { inning: 5 }).control < 0);
  const brave = player('甲', 'desperate');
  assert.ok(bat(brave).meet > 0 && pitch(brave).defense < 0);
});

const HAND = ['swing', 'contact', 'steal', 'center'].map((id) => ({ id, name: id, lv: 4 }));
const order = (roll, tacticId = 'center', over = {}) => obeyOrder({ half: 'top', tactics: HAND, pitchRoll: [0.5, roll], ...over }, player('甲', 'disobedient'), tacticId);

test('命令違反は、15%で手札の別の作戦になり、足や軽打の作戦には変わらない', () => {
  assert.equal(order(0.15).notice, null);
  assert.deepEqual([order(0).tacticId, order(0.149).tacticId], ['swing', 'contact']);
  assert.match(order(0).notice.text, /「命令違反」甲/);
  assert.deepEqual(['steal', 'bunt'].map((id) => order(0, id).tacticId), ['steal', 'bunt']);
  assert.equal(order(0, 'center', { activeBuffs: SMOKE }).tacticId, 'center');
  assert.equal(order(0, 'center', { half: 'bottom' }).tacticId, 'center');
  assert.equal(obeyOrder({ half: 'top', tactics: HAND, pitchRoll: [0, 0] }, player('乙'), 'center').tacticId, 'center');
});

test('視野狭窄は全作戦を選べなくし、一服の間は選べる', () => {
  const m = { half: 'top', runners: 'なし', outs: 0, tactics: HAND };
  assert.deepEqual(extraTactics(m, extraLevelOf(m, player('甲', 'narrow_view', 'resourceful'))), []);
  assert.ok(extraTactics(m, extraLevelOf({ ...m, activeBuffs: SMOKE }, player('甲', 'narrow_view'))).length > 0);
});

test('カードの絵は2つまでで、弱点が効くなら必ず見せる', () => {
  const entries = ['taihou', 'envelopment', 'big_swing'].map((id) => ({ state: 'card', ability: ABILITY_DEFS[id] }));
  const html = renderCardMark(entries, 'pull');
  assert.equal(html.match(/ability-icon/g).length, 2);
  assert.ok(html.includes(`--ability:${Object.keys(ABILITY_DEFS).indexOf('big_swing')}"`));
});

const campaign = (abilities, owner = 'hero') => ({
  week: 76, food: 60, stamina: 80, luck: 4, morale: 50, points: 0, items: [], eventCounts: {}, eventFlags: {},
  team: ensureNineMembers({ team: createHeroAndTeam('前田', '遊'), week: 76 }).team.map((member) => (member.id === owner ? { ...member, abilities: abilities.map((id) => ABILITY_DEFS[id]) } : { ...member, abilities: [] })),
});
const matchOf = (name, enemyTeam = '鉄甲連隊') => ({ title: '試合', enemyTeam, score: { team: 3, enemy: 1 }, deeds: { [name]: { bat: 9, pitch: 0 } }, awards: [] });

test('大食漢は、隊に何人いても、毎週の食糧を1だけ多く減らす', () => {
  assert.equal(passHardWeek(campaign(['big_eater'], 'hirata')).food, 59);
  assert.equal(passHardWeek(campaign([])).food, 60);
});

test('殊勲の隊員は、3割で弱点を1つ克服し、賞状に出て、受け取ると消える', () => {
  const state = campaign(['petrified', 'taihou']);
  assert.equal(rollOvercome(state, matchOf('前田'), () => OVERCOME_CHANCE), null);
  const overcome = rollOvercome(state, matchOf('前田'), () => 0);
  assert.equal(overcome.abilityId, 'petrified');
  const match = { ...matchOf('前田'), overcome };
  assert.match(renderRewardScreen({ ...state, royalMatch: match }), /克服[\s\S]*金縛リ[\s\S]*ヲ克服ス/);
  assert.deepEqual(giveMatchReward(state, match).team[0].abilities.map(({ id }) => id), ['taihou']);
  assert.equal(rollOvercome(campaign(['petrified']), matchOf('前田', '帝国選抜隊'), () => 0), null);
  assert.equal(rollOvercome(campaign(['taihou']), matchOf('前田'), () => 0), null);
});

test('固有の隊員が初めから持つ弱点は、克服で消えない', () => {
  const roll = (ids) => rollOvercome(campaign(ids, 'unique_pitcher'), matchOf('泉水'), () => 0)?.abilityId;
  assert.deepEqual([roll(['neoki']), roll(['neoki', 'wild_fire'])], [undefined, 'wild_fire']);
});

test('新しい弱点は、任務で付くことがある', () => {
  const got = new Set(['遊', '投'].flatMap((pos) => Array.from({ length: 6000 }, () => rollMissionAbility({ id: 'hero', pos, abilities: [] })?.id)));
  const missing = Object.values(ABILITY_DEFS).filter(({ isEarned }) => isEarned).filter(({ id }) => !got.has(id));
  assert.equal(Object.values(ABILITY_DEFS).filter(({ isEarned }) => isEarned).length, 27);
  assert.deepEqual(missing.map(({ id }) => id), []);
});
