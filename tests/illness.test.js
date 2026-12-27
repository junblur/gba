import assert from 'node:assert/strict';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { STATUS_DEFAULT, STATUS_INJURED } from '../js/config.js';
import { closeMissionResult, createHeroAndTeam, doMission, doRest } from '../js/flow.js';
import { canRest } from '../js/hardship.js';
import { FRONT_ILLNESSES, heroIllness, illnessExtra, illnessHarm, illnessName, ILLNESSES, isIll, passIllWeek, rollHeroIllness } from '../js/illness.js';
import { rollTeamConditions } from '../js/lineup.js';
import { renderBaseScreen } from '../js/ui.js';

const NEVER = () => 0.99;
const start = (illness = STATUS_DEFAULT, scene = {}) => {
  const [hero, ...mates] = createHeroAndTeam('前田', '遊');
  return {
    week: 20, food: 50, stamina: 80, luck: 5, morale: 60, rating: 0, points: 0, tourWeeksLeft: 4, items: [], eventFlags: {}, eventCounts: {},
    front: 'south', screen: 'base', visitedFronts: [], team: [{ ...hero, status: illness }, ...mates], ...scene,
  };
};

test('戦線ごとに決まった病気だけにかかる。鬼哭島では、主人公はかからない', () => {
  for (const [front, shares] of Object.entries(FRONT_ILLNESSES)) {
    const names = Object.keys(shares);
    const total = names.reduce((sum, name) => sum + shares[name], 0);
    assert.ok(names.every((name) => Object.hasOwn(ILLNESSES, name)));
    assert.equal(rollHeroIllness(start(undefined, { front }), () => 0), names[0]);
    assert.equal(rollHeroIllness(start(undefined, { front }), () => total + 0.001), null);
    assert.ok(names.includes(illnessName(front, NEVER)));
  }
  assert.equal(rollHeroIllness(start(undefined, { front: 'curse' }), () => 0), null);
  assert.equal(rollHeroIllness(start('風邪'), () => 0), null); // 2つは重ならない
  assert.equal(rollHeroIllness(start(STATUS_INJURED), () => 0), null);
});

test('毎週の害は病気ごとに違い、病気だけでは体力が1より下がらない', () => {
  assert.deepEqual(passIllWeek(start(), NEVER), { changes: {}, note: null });
  assert.deepEqual(passIllWeek(start('マラリア'), NEVER).changes, { stamina: 75 });
  assert.deepEqual(passIllWeek(start('赤痢'), NEVER).changes, { stamina: 77, food: 48 });
  assert.deepEqual([NEVER, () => 0].map((rng) => passIllWeek(start('黄熱'), rng).changes.luck), [undefined, 4]);
  assert.deepEqual([3, 0].map((stamina) => passIllWeek(start('マラリア', { stamina }), NEVER).changes.stamina), [1, 0]);
  assert.deepEqual(passIllWeek(start('戦病'), NEVER).changes, {}); // 前のセーブの病名
});

test('主人公が「不死身」を持っていれば、害は半分になる', () => {
  const state = start('ペスト');
  state.team[0].abilities = [ABILITY_DEFS.fujimi];
  assert.deepEqual(passIllWeek(state, NEVER).changes, { stamina: 78, morale: 58 });
  assert.deepEqual([illnessHarm(state), illnessExtra(state)], ['体力-2', 'ペストで士気も毎週-2。']);
});

test('任務でかかると結果に出て、害は次の週から続く。休養すると、その週の害もなく治る', () => {
  const healthy = doMission(start(), 'safe', NEVER);
  const caught = Array.from({ length: 40 }, (_, lucky) => {
    let calls = 0;
    return doMission(start(), 'safe', () => (calls++ === lucky ? 0 : 0.99));
  }).find((state) => heroIllness(state));
  assert.equal(caught.lastMission.troubleMember.name, '前田');
  assert.ok(caught.lastMission.logs.some((line) => line.includes('マラリアにかかった')));
  assert.equal(caught.stamina, healthy.stamina);

  const ill = doMission(start('マラリア'), 'safe', NEVER);
  assert.equal(ill.stamina, healthy.stamina - 5);
  assert.ok(ill.lastMission.logs.includes(ILLNESSES.マラリア.note));

  const rested = doRest(start('マラリア', { stamina: 50 }), () => 0.5);
  assert.deepEqual([rested.team[0].status, rested.stamina], [STATUS_DEFAULT, 80]);
});

test('病人がいれば、体力が満タンでも休める。ただし1回の派遣で1度だけ', () => {
  assert.equal(canRest(start(undefined, { stamina: 100 })), false);
  assert.equal(canRest(start('風邪', { stamina: 100 })), true);
  assert.equal(canRest(start('風邪', { stamina: 100, hasRested: true })), false);
});

test('病気の隊員は試合で絶不調になり、拠点には病名の札が出る', () => {
  const state = start('赤痢');
  assert.ok(isIll(state.team[0]));
  assert.equal(rollTeamConditions(state.team, 50, () => 0.5).前田, -1);
  assert.match(renderBaseScreen(state), /is-ill" role="img" aria-label="赤痢 体力-3">\s*<i class="status-icon"/);
  assert.match(renderBaseScreen(state), /病気全快/);
  assert.match(renderBaseScreen({ ...state, hasRested: true }), /休養済み/);
  assert.doesNotMatch(renderBaseScreen(start()), /is-ill|病気全快/);
});

test('体力のほかの害は、拠点へ戻ったときの文で伝える', () => {
  const messageOf = (illness) => closeMissionResult(start(illness, { week: 21, tourWeeksLeft: 3, front: 'curse', eventCounts: { island: 3, shelf: 1, well: 1 } }), NEVER).message;
  assert.deepEqual(['ペスト', '赤痢', '黄熱', 'マラリア', undefined].map(messageOf), [
    '派遣、残3週。ペストで士気も毎週-4。', '派遣、残3週。赤痢で食糧も毎週-2。', '派遣、残3週。黄熱でツキも減る。',
    '派遣、残3週。次の任務を選べ。', '派遣、残3週。次の任務を選べ。',
  ]);
});
