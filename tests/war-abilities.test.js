import assert from 'node:assert/strict';
import test from 'node:test';
import { ABILITY_DEFS, calcWarEffect } from '../js/abilities.js';
import { rollMissionAbility } from '../js/ability_awards.js';
import { MISSIONS, RETURN_HOME, WEEKLY_MORALE } from '../js/config.js';
import { closeMissionResult, createHeroAndTeam, doMission, resolveBomb } from '../js/flow.js';
import { missionToll, successRate } from '../js/hardship.js';
import { withAbilities } from '../js/war_abilities.js';

// 主人公に ids の能力を持たせた場面。owner を変えると、ほかの隊員に持たせる
const start = (ids = [], scene = {}, owner = 'hero') => ({
  week: 17, food: 60, stamina: 80, luck: 4, morale: 50, rating: 0, points: 0, tourWeeksLeft: 3, eventCounts: { island: 3 }, eventFlags: {},
  front: 'curse', screen: 'base', visitedFronts: [],
  team: createHeroAndTeam('前田', '遊').map((member) => ({ ...member, abilities: member.id === owner ? ids.map((id) => ABILITY_DEFS[id]) : [] })),
  ...scene,
});
const FAIL = () => 0.99;
const WIN = () => { const queue = [0]; return () => queue.shift() ?? 0.99; };
const rate = (ids, risk, scene, owner) => Math.round(successRate(start(ids, scene, owner), risk) * 100);

test('能力の表に、任務で使われない数字が残っていない', () => {
  const known = Object.keys(calcWarEffect(null));
  const unused = Object.values(ABILITY_DEFS).flatMap(({ id, warEffect }) => Object.keys(warEffect).filter((key) => !known.includes(key)).map((key) => `${id}.${key}`));
  assert.deepEqual(unused, []);
});

test('決戦屋と好機弱シは危険な任務だけ、背水は体力が30以下の危険な任務だけに効く', () => {
  assert.deepEqual(['safe', 'normal', 'danger'].map((risk) => rate(['kessenya'], risk)), [85, 75, 70]);
  assert.equal(rate(['kouki_weak_e'], 'danger'), 55);
  assert.deepEqual([31, 30].map((stamina) => rate(['haisui'], 'danger', { stamina })), [60, 68]);
  assert.equal(rate(['haisui'], 'normal', { stamina: 30 }), 75);
});

test('起床難は、派遣の1週目だけ成功率を下げる', () => {
  assert.deepEqual([4, 3, 1].map((tourWeeksLeft) => rate(['neoki'], 'normal', { tourWeeksLeft })), [65, 75, 75]);
});

test('主人公でない隊員が持っていても、任務には効かない', () => {
  assert.equal(rate(['kessenya'], 'danger', {}, 'hirata'), 60);
  const morale = (owner) => doMission(start(['shiki_up'], {}, owner), 'normal', WIN()).morale;
  assert.equal(morale('hero') - morale('hirata'), 2);
});

test('粘リ腰は失敗したときの体力の減りを、士気高揚と厭戦気質は士気の増減を変え、記録に出る', () => {
  const failed = doMission(start(['nebarigoshi', 'ensen']), 'normal', FAIL);
  assert.equal(failed.stamina, 80 + MISSIONS.normal.failStamina + 5);
  assert.equal(failed.morale, 50 + MISSIONS.normal.failMorale - 3 + WEEKLY_MORALE);
  const logs = failed.lastMission.logs.join('\n');
  assert.match(logs, /「粘リ腰」/);
  assert.match(logs, /「厭戦気質」/);
  assert.match(doMission(start(['shiki_up']), 'normal', WIN()).lastMission.logs.join('\n'), /「士気高揚」/);
});

test('武運長久は成功でツキが上がる確率を、凶運は失敗でツキが減る確率を上げる', () => {
  const luck = (ids, isSuccess, roll) => missionToll(withAbilities(start(ids), MISSIONS.normal), isSuccess, () => roll).luck;
  assert.deepEqual([luck([], true, 0.15), luck(['buun'], true, 0.15), luck(['buun'], true, 0.18)], [0, 1, 0]);
  assert.deepEqual([luck([], false, 0.55), luck(['kyouun'], false, 0.55), luck(['kyouun'], false, 0.61)], [0, -1, 0]);
});

test('不撓不屈は、直撃を受けてもツキが減らない', () => {
  const hit = (ids, scene) => resolveBomb(start(ids, { bomb: { choice: 0, hit: 0 }, ...scene }), 0, () => 0);
  assert.equal(hit([]).luck, 3);
  const kept = hit(['futoufukutsu']);
  assert.equal(kept.luck, 4);
  assert.match(kept.lastMission.logs[0], /「不撓不屈」でツキを守った/);
  assert.doesNotMatch(hit(['futoufukutsu'], { luck: 0 }).lastMission.logs[0], /守った/);
});

test('早癒・無尽蔵・恢復遅シは、帰還のときに戻る体力を変え、知らせの数字も合う', () => {
  const back = (ids) => closeMissionResult(start(ids, { stamina: 20, tourWeeksLeft: 0, eventCounts: { island: 3, well: 1, shelf: 1 } }), FAIL);
  for (const [ids, add] of [[[], 0], [['hayaie'], 4], [['mujinzo'], 10], [['kaifuku_slow_e'], -5]]) {
    const state = back(ids);
    assert.equal(state.stamina, 20 + RETURN_HOME.stamina + add);
    assert.match(state.message, new RegExp(`体力 \\+${RETURN_HOME.stamina + add}`));
  }
});

test('任務の害がある弱点は、主人公にも付くことがある', () => {
  const got = (pos) => new Set(Array.from({ length: 4000 }, () => rollMissionAbility({ id: 'hero', pos, abilities: [] })?.id));
  for (const id of ['kouki_weak_e', 'ensen']) assert.ok(got('遊').has(id), id);
  for (const id of ['kaifuku_slow_e', 'neoki', 'kyouun']) assert.ok(got('投').has(id), id);
});
