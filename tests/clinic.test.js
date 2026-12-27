import assert from 'node:assert/strict';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { CLINIC, CLINIC_CHANCE, CLINIC_GAP_WEEKS, FAN_CHANCE, isClinicOpen, leaveClinic, operate, rollClinic, SURGERY_RANKS, TREATMENTS, statChangesOf } from '../js/clinic.js';
import { castOf, eventPage } from '../js/events.js';
import { kanjiNumber } from '../js/clinic_consent.js';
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

const KEYS = ['power', 'meet', 'speedKmh', 'control'];
const idsOf = ({ team }) => team[0].abilities.map(({ id }) => id);
// 乱数は、成否 → 打つ力と投げる力の選び方（本職が先）→ 軍扇ノ才 → レア度 → 能力 の順に使う
const risky = (state, rolls) => { const rest = [...rolls]; return operate({ ...state, clinic: {} }, 'danger', () => rest.shift() ?? 0); };
const diff = (after, before) => KEYS.map((key) => (after.team[0][key] ?? 0) - (before.team[0][key] ?? 0));

test('危険な手術に成功すると、打つ力と投げる力が、運で1つずつ上がる', () => {
  const base = onIsland();
  base.team[0] = { ...base.team[0], speedKmh: 124, control: 30 };
  assert.deepEqual(diff(risky(base, [0, 0, 0]), base), [30, 0, 12, 0]);
  assert.deepEqual(diff(risky(base, [0, 0.5, 0.5]), base), [0, 24, 0, 24]);
  assert.equal(risky(onIsland(), [0, 0, 0]).team[0].speedKmh, 130); // 持っていない能力は、慣れないことをするときの値から上がる
  const full = { ...base, team: [{ ...base.team[0], power: 100 }, ...base.team.slice(1)] };
  assert.deepEqual(diff(risky(full, [0, 0, 0]), full), [0, 24, 12, 0]); // もう上がらない能力は選ばない
});

test('危険な手術に失敗すると、本職の力が1つ下がり、体力とツキも失う', () => {
  for (const [pos, first, second] of [['遊', [-10, 0, 0, 0], [0, -8, 0, 0]], ['投', [0, 0, -4, 0], [0, 0, 0, -8]]]) {
    const base = onIsland({}, pos);
    const lost = risky(base, [0.99, 0]);
    assert.deepEqual([diff(lost, base), diff(risky(base, [0.99, 0.5]), base)], [first, second]);
    assert.deepEqual([lost.stamina, lost.luck, idsOf(lost)], [50, 1, []]);
  }
});

test('「軍扇ノ才」は確率で、「絡繰ノ腕」は2回目の成功で必ず覚える', () => {
  const first = risky(onIsland(), [0, 0, 0, FAN_CHANCE - 0.01]);
  assert.deepEqual(idsOf(first), ['gunsen']);
  const second = risky(first, [0, 0, 0]);
  assert.deepEqual(idsOf(second), ['gunsen', 'karakuri_arm']);
  const missed = risky(onIsland(), [0, 0, 0, FAN_CHANCE]);
  const both = risky(missed, [0, 0, 0, 0]);
  assert.deepEqual(idsOf(both).slice(1), ['gunsen', 'karakuri_arm']);
  assert.ok(both.clinic.logs.includes('「軍扇ノ才」「絡繰ノ腕」を覚えた！'));
  assert.deepEqual(idsOf(risky(missed, [0, 0, 0, FAN_CHANCE])).slice(1), ['karakuri_arm']);
});

test('固有の能力が出なかったときだけ、丙・乙・甲から、本職で使える新しい能力を1つ覚える', () => {
  assert.equal(Object.values(SURGERY_RANKS).reduce((sum, rate) => sum + rate, 0), 1);
  for (const [pos, role] of [['遊', 'batter'], ['投', 'pitcher']]) {
    for (const [roll, rank] of [[0.49, 'hei'], [0.84, 'otsu'], [0.86, 'kou']]) {
      const state = risky(onIsland({}, pos), [0, 0, 0, FAN_CHANCE, roll, 0.5]);
      const [ability, ...others] = state.team[0].abilities;
      assert.deepEqual([ability.rank, others.length, state.clinic.learnt], [rank, 0, [ability.id]]);
      assert.ok([role, 'both'].includes(ability.role));
      assert.equal(renderClinicScreen(state).includes('is-kou'), rank === 'kou');
    }
  }
  const later = risky(risky(risky(onIsland(), [0]), [0]), [0]);
  assert.deepEqual([idsOf(later).length, new Set(idsOf(later)).size, later.team[0].abilities[2].rank], [3, 3, 'hei']);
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
  assert.match(won.clinic.logs.at(-1), /守備位置「投」を習得した/);
  const again = operate({ ...won, clinic: {} }, 'danger', WIN);
  assert.deepEqual([again.team[0].subPos, again.clinic.logs.some((log) => log.includes('守備位置'))], [['投'], false]);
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
  assert.deepEqual([fielder.team[0].speedKmh, fielder.team[0].breakingBalls], [131, [{ name: 'フォーク', lv: 1 }]]);
});

test('二刀流の人が危険な手術に失敗すると、打つ力と投げる力が1つずつ下がる', () => {
  for (const pos of ['遊', '投']) {
    const won = risky(onIsland({}, pos), [0]);
    assert.deepEqual(diff(risky(won, [0.99, 0, 0]), won), [-10, 0, -4, 0]);
  }
});

test('手術承諾書は、危険な手術の中身を書かず、成功率と博士の走り書きだけを出す。名前の記号は無害にする', () => {
  const state = onIsland();
  state.team[0] = { ...state.team[0], name: '<b>' };
  const html = renderClinicScreen(state);
  assert.ok(html.includes('細カイコトハ気ニスルナ！') && html.includes('危険<b>35%</b>'));
  assert.doesNotMatch(html, /長打力|巧打|球速|制球|特殊能力/);
  assert.ok(html.includes('第六十週') && html.includes('&lt;b&gt;') && !html.includes('　<b>'));
  assert.deepEqual([7, 10, 21, 100, 128, 200].map(kanjiNumber), ['七', '十', '二十一', '百', '百二十八', '二百']);
});

test('危険な手術は、どの能力でも、平均すると上がる', () => {
  const { chance } = TREATMENTS.danger;
  for (const pos of ['遊', '投']) {
    const [own] = statChangesOf({ pos }, 'success');
    own.forEach(({ label, success, fail }) => assert.ok(success * chance + fail * (1 - chance) > 1, label));
  }
});
