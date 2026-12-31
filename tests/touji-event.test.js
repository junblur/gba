import assert from 'node:assert/strict';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { createTouji } from '../js/characters.js';
import { STATUS_DEFAULT } from '../js/config.js';
import { BLOOD_ABILITY_CHANCE, BLOOD_CHANCE, canMeetTouji, canShareBlood, dueEvent, eventPage, openEvent, TOUJI_CHANCE } from '../js/events.js';
import { createHeroAndTeam, doMission, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';
import { rollHeroIllness } from '../js/illness.js';
import { canPitch } from '../js/lineup.js';
import { battingBonus, pitchingBonus } from '../js/match_abilities.js';
import { BLOOD_SCENES, TOUJI_SCENES } from '../js/touji_scenes.js';

const NEVER = () => 0.99;
const DONE = { washio: 3, trade: 1, dash: 3, bonfire: 1 };
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const start = (scene = {}) => ({
  week: 50, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 4, items: [], eventFlags: {},
  front: 'north', screen: 'base', visitedFronts: [], team: structuredClone(TEAM), eventCounts: DONE, ...scene,
});
const joined = (scene = {}) => start({ team: [...structuredClone(TEAM), createTouji('前田')], eventCounts: { ...DONE, touji: 3 }, ...scene });
const finish = (state) => {
  while (state.screen === 'event') nextEventPage(state, NEVER);
  return state;
};
const find = (state, id) => state.team.find((member) => member.id === id);

test('凍司には、37週目から北方でだけ会う。3回目は、焚き火の話を見た人だけ', () => {
  assert.deepEqual([36, 37].map((week) => canMeetTouji(start({ week }))), [false, true]);
  assert.deepEqual(['north', 'west', 'south', 'curse'].map((front) => canMeetTouji(start({ front }))), [true, false, false, false]);
  assert.deepEqual([{ touji: 1 }, { touji: 2 }, { touji: 2, bonfire: 1 }].map((eventCounts) => canMeetTouji(start({ eventCounts }))), [true, false, true]);
});

test('出会いと狼の血は、決めた確率どおりに選ばれる', () => {
  // ほかの話がじゃましないように、期限のある話は済ませておく
  const others = ['washio', 'kuroda', 'gaspar', 'saeki', 'bond', 'trade', 'march', 'pair', 'mud', 'snowman', 'smoke', 'taicho_meet', 'manzai', 'dash'];
  const done = { ...Object.fromEntries(others.map((id) => [id, 9])), bonfire: 3 };
  const pick = (state, roll) => dueEvent({ ...state, eventCounts: { ...done, ...state.eventCounts } }, () => roll);
  assert.deepEqual([TOUJI_CHANCE - 0.001, TOUJI_CHANCE].map((roll) => pick(start({ eventCounts: {} }), roll) === 'touji'), [true, false]);
  const later = joined({ eventCounts: { touji: 3 } });
  assert.deepEqual([BLOOD_CHANCE - 0.001, BLOOD_CHANCE].map((roll) => pick(later, roll) === 'blood'), [true, false]);
});

test('4週以上あけて3回会うと部隊に入り、もう起きない', () => {
  const state = start();
  [50, 54, 58].forEach((week, met) => {
    state.week = week;
    assert.equal(Boolean(find(state, 'touji')), false);
    finish(openEvent(state, 'touji', NEVER));
    assert.equal(canMeetTouji({ ...state, week: week + 3 }), false);
    assert.equal(canMeetTouji({ ...state, week: week + 4 }), met < 2);
  });
  assert.deepEqual([state.luck, state.points], [6, 10]);
  assert.ok(canPitch(find(state, 'touji')));
  assert.deepEqual([61, 62].map((week) => canShareBlood({ ...state, week })), [false, true]);
});

test('名前は、樺山が呼ぶまで出ない。話す人がいつも画面にいて、文は2行に収まり、飛ばしても同じ結果になる', () => {
  const plays = [...TOUJI_SCENES.map((_, step) => () => openEvent(start({ eventCounts: { ...DONE, touji: step } }), 'touji', NEVER)),
    () => openEvent(joined(), 'blood', NEVER), () => openEvent(joined(), 'blood', () => 0)];
  plays.forEach((open, index) => {
    const state = open();
    while (state.screen === 'event') {
      const { who, text, put } = eventPage(state);
      assert.ok(!who || (put[who] && put[who] !== 'off'), text);
      assert.ok(text.split('<br>').every((line) => [...line.replace(/<[^>]+>/g, '')].length <= 34), text);
      if (index < 2) assert.ok(who !== 'touji' && !text.includes('凍司'), text);
      nextEventPage(state, NEVER);
    }
    const skipped = open();
    skipTalk(skipped);
    assert.deepEqual(finish(skipped), state);
  });
});

test('狼の血で主人公のケガと病気が治り、凍司も強くなる。球速は100で止まらない', () => {
  const hurt = joined({ stamina: 10 });
  hurt.team = hurt.team.map((member) => (member.id === 'hero' ? { ...member, status: 'マラリア' } : member));
  const state = finish(openEvent(hurt, 'blood', () => BLOOD_ABILITY_CHANCE));
  assert.deepEqual([state.stamina, state.points, find(state, 'hero').status], [1, 15, STATUS_DEFAULT]);
  assert.deepEqual([find(state, 'touji').speedKmh, find(state, 'touji').control], [142, 53]);
  assert.equal(find(state, 'hero').abilities?.some(({ id }) => id === 'rouketsu') ?? false, false);
  assert.equal(canShareBlood({ ...state, week: 99 }), false);
  const lucky = finish(openEvent(joined(), 'blood', () => BLOOD_ABILITY_CHANCE - 0.001));
  assert.ok(find(lucky, 'hero').abilities.some(({ id }) => id === 'rouketsu'));
  assert.equal(BLOOD_SCENES[0].bonus.length, 3);
});

// 同じ目で400回ずつ任務に出て、具合が悪くなった回数を数える
const countUnwell = (member) => Array.from({ length: 400 }, (_, seed) => {
  let n = seed;
  const state = start({ front: 'south', team: [structuredClone(member)] });
  doMission(state, 'danger', () => (n = (n * 73 + 41) % 997) / 997);
  return find(state, member.id).status ?? STATUS_DEFAULT;
}).filter((status) => status !== STATUS_DEFAULT).length;

test('凍司は「凍土ノ狼」と「人造狼兵」を持って入り、任務でケガも病気もしない', () => {
  const touji = createTouji('前田');
  assert.deepEqual(touji.abilities.map(({ name }) => name), ['凍土ノ狼', '人造狼兵']);
  assert.equal(countUnwell(touji), 0);
});

test('「狼ノ血脈」の主人公は、ケガと病気の確率が半分になるだけで、試合の力は変わらない', () => {
  const hero = structuredClone(TEAM[0]);
  const blooded = { ...hero, abilities: [ABILITY_DEFS.rouketsu] };
  const [plain, half] = [hero, blooded].map(countUnwell);
  assert.ok(half > 0 && half < plain * 0.7, `${plain} → ${half}`);
  const sick = (member, roll) => Boolean(rollHeroIllness({ front: 'north', team: [member] }, () => roll)); // 北方の風邪は3%
  assert.deepEqual([sick(hero, 0.029), sick(blooded, 0.029), sick(blooded, 0.014), sick(blooded, 0.016)], [true, false, true, false]);
  const bat = battingBonus({ team: [blooded], batter: blooded, pitcher: null, scene: { inning: 5, lead: 0, outs: 0 } });
  assert.deepEqual([bat.bonus.meet ?? 0, bat.bonus.power ?? 0], [0, 0]);
});

test('凍土ノ狼は走者がいるときだけ、人造狼兵はいつでも効く', () => {
  const touji = createTouji('前田');
  const pitch = (hasRunner) => pitchingBonus({ team: [touji], pitcher: touji, scene: { inning: 5, facedCount: 9, hasRunner } });
  assert.deepEqual([true, false].map((hasRunner) => pitch(hasRunner).bonus.enemyMeet), [-16, -6]);
  assert.deepEqual([pitch(true).labels, pitch(false).bonus.enemyPower], [['凍土ノ狼'], -8]);
  const { bonus } = battingBonus({ team: [touji], batter: touji, pitcher: null, scene: { inning: 5, lead: 0, outs: 0 } });
  assert.deepEqual([bonus.meet, bonus.power], [6, 8]);
});
