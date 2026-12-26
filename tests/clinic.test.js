import assert from 'node:assert/strict';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { CLINIC, CLINIC_CHANCE, CLINIC_GAP_WEEKS, FAN_CHANCE, isClinicOpen, leaveClinic, operate, rollClinic, TREATMENTS } from '../js/clinic.js';
import { castOf, eventPage } from '../js/events.js';
import { renderClinicScreen } from '../js/ui_clinic.js';
import { createHeroAndTeam, ensureNineMembers, getUpgradeCost, nextEventPage, selectFront, skipTalk, upgradeHero } from '../js/flow.js';
import { applyMatchTactic, advanceUntilInterventionOrEnd, createRoyalMatchState } from '../js/royal_match.js';
import { upgradeGroupsOf } from '../js/upgrade_menu.js';
import { autoLineup, canPitch, isTwoWay, createMatchPrep, pickMember, pitcherIdOf } from '../js/lineup.js';
import { battingBonus, pitchingBonus } from '../js/match_abilities.js';

const ALL = ['north', 'west', 'south', 'curse'];
const WIN = () => 0;
const LOSE = () => 0.99;
const start = (scene = {}, pos = '遊') => ({
  week: 60, stamina: 80, luck: 4, points: 50, front: 'west', screen: 'command', tourWeeksLeft: 0,
  visitedFronts: ALL, eventFlags: {}, team: createHeroAndTeam('前田', pos), ...scene,
});
const onIsland = (scene, pos) => selectFront(start({ eventFlags: { isClinicOpen: true }, eventCounts: { dolls: 3 }, ...scene }, pos), CLINIC); // 話を見終わっているので、すぐ手術になる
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

test('危険な手術は、打つ力と投げる力の両方が上がって能力も1つ覚えるか、本職の力が下がって体力とツキも失う', () => {
  const keys = { 遊: ['power', 'meet'], 投: ['speedKmh', 'control'] };
  for (const [pos, other, gains, losses, otherAfter] of [['遊', '投', [12, 8], [10, 6], [124, 30]], ['投', '遊', [6, 8], [4, 6], [47, 43]]]) {
    const base = pick(onIsland({}, pos).team[0], keys[pos]);
    const won = operate(onIsland({}, pos), 'danger', WIN);
    const lost = operate(onIsland({}, pos), 'danger', LOSE);
    assert.deepEqual(pick(won.team[0], keys[pos]), base.map((value, i) => value + gains[i]));
    assert.deepEqual(pick(lost.team[0], keys[pos]), base.map((value, i) => value - losses[i]));
    assert.deepEqual(pick(won.team[0], keys[other]), otherAfter); // 持っていない能力は、慣れないことをするときの値から上がる
    assert.deepEqual(pick(lost.team[0], keys[other]), [undefined, undefined]);
    assert.deepEqual([won.stamina, lost.stamina, lost.luck, lost.team[0].abilities.length], [70, 50, 1, 0]);
    const ids = ({ team }) => team[0].abilities.map(({ id }) => id);
    assert.deepEqual(ids(won), ['gunsen']);
    const second = operate({ ...won, clinic: {} }, 'danger', WIN);
    assert.deepEqual(ids(second), ['gunsen', 'karakuri_arm']);
    assert.deepEqual(ids(operate({ ...second, clinic: {} }, 'danger', WIN)), ['gunsen', 'karakuri_arm']);
  }
});

test('「軍扇ノ才」は、手術に成功したうえで、さらに確率で覚える。外れても、次の成功でまた機会がある', () => {
  const again = (state, fan) => { const rolls = [0, fan]; return operate({ ...state, clinic: {} }, 'danger', () => rolls.shift()); };
  const ids = ({ team }) => team[0].abilities.map(({ id }) => id);
  const missed = again(onIsland(), FAN_CHANCE);
  assert.deepEqual([missed.clinic.isSuccess, ids(missed)], [true, []]);
  assert.ok(!missed.clinic.logs.some((log) => log.includes('覚えた')));
  assert.deepEqual(ids(again(onIsland(), FAN_CHANCE - 0.01)), ['gunsen']);
  const both = again(missed, 0);
  assert.deepEqual(ids(both), ['gunsen', 'karakuri_arm']);
  assert.ok(both.clinic.logs.includes('「軍扇ノ才」「絡繰ノ腕」を覚えた！'));
  const twice = again(missed, FAN_CHANCE);
  assert.deepEqual(ids(twice), ['karakuri_arm']);
  assert.deepEqual(ids(again(twice, 0)), ['karakuri_arm', 'gunsen']);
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

const visit = (eventCounts = {}) => selectFront(ensureNineMembers(start({ eventFlags: { isClinicOpen: true }, eventCounts, food: 50, morale: 50 })), CLINIC);
// 会話を最後まで進め、見た文をまとめて返す
function readAll(state) {
  const lines = [];
  while (state.screen === 'event') {
    lines.push(eventPage(state).text.replace(/<[^>]+>/g, ''));
    nextEventPage(state, LOSE);
  }
  return lines.join('');
}

test('訪れるたびに「人形の名前」が1回ずつ進み、そのまま手術を選ぶ画面になる。3回見終わると、すぐ手術になる', () => {
  [0, 1, 2].forEach((dolls) => {
    const state = visit({ dolls });
    assert.deepEqual([state.screen, state.event.id, state.event.step], ['event', 'dolls', dolls]);
    const { morale, luck, stamina } = state;
    readAll(state);
    assert.deepEqual([state.screen, state.week, state.front, state.clinic, state.eventCounts.dolls], ['clinic', 60, 'west', {}, dolls + 1]);
    assert.deepEqual([state.morale - morale, state.luck - luck, state.stamina - stamina], [[5, 0, 0], [0, 1, 0], [0, 0, 10]][dolls]);
    assert.equal(operate(state, 'safe', WIN).clinic.isSuccess, true);
  });
  assert.equal(visit({ dolls: 3 }).screen, 'clinic');
});

test('3回目は、鬼哭島の日誌を読んだ人だけ、舟の男のことに気づく。獅子堂の名前は出さない', () => {
  const [plain, diary] = [1, 2].map((island) => readAll(visit({ dolls: 2, island })));
  assert.deepEqual([plain, diary].map((text) => [text.includes('隊長の日誌'), text.includes('いまどこに')]), [[false, true], [true, false]]);
  [plain, diary].forEach((text) => assert.ok(text.endsWith('体力 +10') && !text.includes('獅子堂')));
});

test('会話を飛ばしても、もらえるものを見てから手術になる。出るのは、主人公・平田・博士・人形だけ', () => {
  const state = skipTalk(visit());
  assert.match(eventPage(state).text, /士気/);
  assert.equal(nextEventPage(state, LOSE).screen, 'clinic');
  [0, 1, 2].forEach((dolls) => castOf(visit({ dolls })).forEach((id) => assert.match(id, /^(hero|hirata|karakuri|doll)/)));
});

test('手術を選ぶ間は、髪の広い博士を専用の幅で出し、受けたあとは主人公を出す', () => {
  const state = onIsland();
  assert.match(renderClinicScreen(state), /class="stage-hero is-karakuri"/);
  assert.match(renderClinicScreen(operate(state, 'safe', WIN)), /class="stage-hero"/);
});

test('危険な手術に成功した野手の主人公は、登板できるようになる。失敗やほかの手術では変わらない', () => {
  const heroAfter = (id, rng, pos) => operate(onIsland({}, pos), id, rng).team[0];
  assert.deepEqual([heroAfter('danger', WIN), heroAfter('danger', LOSE), heroAfter('safe', WIN)].map(canPitch), [true, false, false]);
  const won = operate(onIsland(), 'danger', WIN);
  assert.match(won.clinic.logs.at(-1), /登板できるようになった/);
  const again = operate({ ...won, clinic: {} }, 'danger', WIN);
  assert.deepEqual([again.team[0].subPos, again.clinic.logs.some((log) => log.includes('登板'))], [['投'], false]);
  assert.deepEqual([heroAfter('danger', WIN, '投').subPos, heroAfter('danger', LOSE, '投').subPos], [['外', '一'], undefined]);
});

test('登板できるようになった主人公は、おまかせでは先発しないが、選べば最後まで投げられる', () => {
  const state = ensureNineMembers(onIsland({ morale: 50, items: [] }));
  operate(state, 'danger', WIN);
  assert.notEqual(pitcherIdOf(autoLineup(state.team)), 'hero');
  const prep = { ...createMatchPrep(state), tab: 'field' };
  const chosen = [pitcherIdOf(prep.lineup), 'hero'].reduce((next, id) => pickMember(next, id, state.team), prep);
  assert.equal(pitcherIdOf(chosen.lineup), 'hero');
  const match = createRoyalMatchState(state, null, chosen);
  state.royalMatch = match;
  advanceUntilInterventionOrEnd(state, match);
  for (let i = 0; i < 400 && !match.done; i += 1) applyMatchTactic(state, match, match.tactics[0]?.id ?? 'auto');
  assert.equal(match.done, true);
  assert.ok([match.score.team, match.score.enemy, match.stamina.team].every(Number.isFinite));
});

test('二刀流になると、打つ力と投げる力の両方を経験点で伸ばせる', () => {
  const stats = (hero) => upgradeGroupsOf(hero).map(({ items }) => items.map(({ key }) => key));
  for (const [pos, key] of [['遊', 'control'], ['投', 'speed']]) {
    const before = onIsland({}, pos).team[0];
    assert.deepEqual([stats(before).length, stats(before).flat().includes(key), isTwoWay(before)], [1, false, false]);
    const state = { ...operate(onIsland({}, pos), 'danger', WIN), points: 200 };
    const [hero] = state.team;
    assert.deepEqual([stats(hero).length, stats(hero).flat().includes(key), isTwoWay(hero)], [2, true, true]);
    const value = hero[key];
    upgradeHero(state, key);
    assert.equal(state.team[0][key], value + 2);
  }
  const fielder = { ...operate(onIsland(), 'danger', WIN), points: 200 };
  upgradeHero(upgradeHero(fielder, 'speedKmh'), 'break:フォーク');
  assert.deepEqual([fielder.team[0].speedKmh, fielder.team[0].breakingBalls], [125, [{ name: 'フォーク', lv: 1 }]]);
});

test('二刀流の人が危険な手術に失敗すると、打つ力と投げる力の両方が下がる', () => {
  const keys = ['power', 'meet', 'speedKmh', 'control'];
  for (const pos of ['遊', '投']) {
    const won = operate(onIsland({}, pos), 'danger', WIN);
    const lost = operate({ ...won, clinic: {} }, 'danger', LOSE);
    assert.deepEqual(pick(lost.team[0], keys), pick(won.team[0], keys).map((value, i) => value - [10, 6, 4, 6][i]));
  }
});
