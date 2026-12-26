import assert from 'node:assert/strict';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { CLINIC, CLINIC_CHANCE, CLINIC_GAP_WEEKS, DANGER_ABILITIES, isClinicOpen, leaveClinic, operate, rollClinic, TREATMENTS } from '../js/clinic.js';
import { createHeroAndTeam, getUpgradeCost, selectFront, upgradeHero } from '../js/flow.js';
import { battingBonus, pitchingBonus } from '../js/match_abilities.js';

const ALL = ['north', 'west', 'south', 'curse'];
const WIN = () => 0;
const LOSE = () => 0.99;
const start = (scene = {}, pos = '遊') => ({
  week: 60, stamina: 80, luck: 4, points: 50, front: 'west', screen: 'command', tourWeeksLeft: 0,
  visitedFronts: ALL, eventFlags: {}, team: createHeroAndTeam('前田', pos), ...scene,
});
const onIsland = (scene, pos) => selectFront(start({ eventFlags: { isClinicOpen: true }, ...scene }, pos), CLINIC);
const pick = (hero, keys) => keys.map((key) => hero[key]);

test('島は、4か所すべてを訪れたあと、25%で現れる。絵ができるまでは現れない', () => {
  assert.equal(rollClinic(start(), () => CLINIC_CHANCE - 0.01, true), true);
  assert.equal(rollClinic(start(), () => CLINIC_CHANCE, true), false);
  assert.equal(rollClinic(start({ visitedFronts: ALL.slice(0, 3) }), WIN, true), false);
  assert.equal(rollClinic(start(), WIN, false), false);
});

test('ほかの戦線へ出発すると、島は消える。現れていない島には行けない', () => {
  const state = selectFront(start({ eventFlags: { isClinicOpen: true } }), 'north');
  assert.deepEqual([isClinicOpen(state), state.screen], [false, 'base']);
  assert.equal(selectFront(start(), CLINIC).screen, 'command');
});

test('訪れても週と戦線は変わらず、20週は現れない', () => {
  const state = leaveClinic(onIsland());
  assert.deepEqual([state.week, state.front, state.screen, state.clinic, state.visitedFronts], [60, 'west', 'command', null, ALL]);
  assert.equal(rollClinic({ ...state, week: 60 + CLINIC_GAP_WEEKS - 1 }, WIN, true), false);
  assert.equal(rollClinic({ ...state, week: 60 + CLINIC_GAP_WEEKS }, WIN, true), true);
});

test('安全と普通の手術は、経験点が増えるか減る', () => {
  const after = (id, rng) => { const { points, luck, stamina } = operate(onIsland(), id, rng); return [points, luck, stamina]; };
  assert.deepEqual(after('safe', WIN), [65, 4, 70]);
  assert.deepEqual(after('safe', LOSE), [40, 4, 70]);
  assert.deepEqual(after('normal', WIN), [85, 4, 70]);
  assert.deepEqual(after('normal', LOSE), [30, 3, 70]);
  assert.equal(operate(onIsland(), 'safe', () => TREATMENTS.safe.chance).clinic.isSuccess, false);
});

test('危険な手術は、大きく上がって能力も1つ覚えるか、大きく下がって体力とツキも失う', () => {
  const keys = { 遊: ['power', 'meet'], 投: ['speedKmh', 'control'] };
  for (const [pos, gains, losses] of [['遊', [12, 8], [10, 6]], ['投', [6, 8], [4, 6]]]) {
    const base = pick(onIsland({}, pos).team[0], keys[pos]);
    const won = operate(onIsland({}, pos), 'danger', WIN);
    const lost = operate(onIsland({}, pos), 'danger', LOSE);
    assert.deepEqual(pick(won.team[0], keys[pos]), base.map((value, i) => value + gains[i]));
    assert.deepEqual(pick(lost.team[0], keys[pos]), base.map((value, i) => value - losses[i]));
    assert.deepEqual([won.stamina, lost.stamina, lost.luck, lost.team[0].abilities.length], [70, 50, 1, 0]);
    const ids = ({ team }) => team[0].abilities.map(({ id }) => id);
    assert.deepEqual(ids(won), DANGER_ABILITIES.slice(0, 1));
    const second = operate({ ...won, clinic: {} }, 'danger', WIN);
    assert.deepEqual(ids(second), DANGER_ABILITIES);
    assert.deepEqual(ids(operate({ ...second, clinic: {} }, 'danger', WIN)), DANGER_ABILITIES);
  }
});

test('手術は1回の訪問で1つだけ。力尽きることはなく、経験点とツキは0より下がらない', () => {
  const state = operate(onIsland({ stamina: 4, points: 5, luck: 0 }), 'normal', LOSE);
  assert.deepEqual([state.stamina, state.points, state.luck], [1, 0, 0]);
  assert.match(state.clinic.logs[1], /^経験点 -5／体力 -3$/);
  const first = state.clinic;
  assert.equal(operate(state, 'safe', WIN).clinic, first);
});

test('「絡繰ノ腕」は、奇数回の打席と投球だけで効く', () => {
  const hero = { ...createHeroAndTeam('前田', '遊')[0], abilities: [ABILITY_DEFS.karakuri_arm] };
  const bat = (inning) => battingBonus({ team: [hero], batter: hero, pitcher: null, scene: { inning, lead: 0 } });
  const pitch = (inning) => pitchingBonus({ team: [hero], pitcher: hero, scene: { inning, facedCount: 9 } });
  assert.deepEqual([bat(3).bonus.power, bat(3).labels, bat(4).labels], [8, ['絡繰ノ腕'], []]);
  assert.deepEqual([pitch(5).bonus.enemyMeet, pitch(6).bonus.enemyMeet ?? 0, pitch(6).labels], [-8, 0, []]);
});

test('「軍扇ノ才」があると、能力を上げるのに必要な経験点が2割引きになる', () => {
  const [plain] = createHeroAndTeam('前田', '遊');
  const gifted = { ...plain, abilities: [ABILITY_DEFS.gunsen] };
  for (const key of ['meet', 'power', 'trajectory']) assert.equal(getUpgradeCost(gifted, key), Math.ceil(getUpgradeCost(plain, key) * 0.8));
  const cost = getUpgradeCost(gifted, 'meet');
  assert.equal(upgradeHero({ points: cost, team: [gifted] }, 'meet').points, 0);
});
