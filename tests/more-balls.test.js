import assert from 'node:assert/strict';
import test from 'node:test';
import { ALL_BREAKING_BALLS, createHeroAndTeam, ensureNineMembers, getUpgradeCost } from '../js/flow.js';
import { growthOf } from '../js/form_growth.js';
import { ballEffect, BASIC_BALLS, PITCH_TYPES, WAYS } from '../js/pitch_types.js';
import { BALLS } from '../js/strengths.js';
import { rollTalent } from '../js/talent.js';
import { BALL_NAMES, decodeTeam, encodeTeam } from '../js/team_code.js';
import { upgradeGroupsOf } from '../js/upgrade_menu.js';

const all = Object.keys(PITCH_TYPES).filter((id) => !PITCH_TYPES[id].isSpecial);
const hero = (breakingBalls = [], pitchArm = 'three') => ({ id: 'hero', pos: '投', pitchArm, speedKmh: 130, control: 40, staminaStat: 40, breakingBalls, abilities: [] });

// 球が6種類だったころの版で作った合言葉
const OLD_CODE = 'HK1.BuWJjeeUsAAAAAAACQYtQgB_AjIsPDY6OAACP0cDJEAAfwI2MjA0NzcAAQECCQQAfwM0PiZBPDoAAh0MBBJAAH8DMEIsMi4oAAIZRAE2CAB_AiotNzAyLQABAAUGAAOAhDotAQIDRUBCEQEbAAB_ARweIB4eGgAAEQI2AAB_ARweIB4eGgAAAAAAA4CGKioDEy8BAI0wMnI';

test('普通の変化球は14種類。どれも、向き・名前・持ち味の説明があり、もとの球は基本の6球のどれか', () => {
  assert.deepEqual([all.length, BASIC_BALLS.length], [14, 6]);
  assert.equal(new Set(all.map((id) => PITCH_TYPES[id].name)).size, 14);
  for (const id of all) {
    const { way, kin, note, effect } = PITCH_TYPES[id];
    assert.ok(WAYS[way] && note && effect, id);
    if (kin) assert.ok(BASIC_BALLS.includes(kin), id);
  }
});

test('初めから持つ球と、得手で選ぶ球は、基本の6球だけ', () => {
  assert.deepEqual(BALLS, BASIC_BALLS);
  for (let i = 0; i < 300; i += 1) rollTalent('投').breakingBalls.forEach(({ name }) => assert.ok(BASIC_BALLS.includes(name)));
});

test('持ち味はレベルが高いほど強く、直球には無い', () => {
  assert.deepEqual(ballEffect({ type: null, lv: 0 }), { k: 0, hit: 0, homer: 1, dp: 1 });
  assert.ok(ballEffect({ type: 'フォーク', lv: 7 }).k > ballEffect({ type: 'フォーク', lv: 1 }).k);
  assert.ok(ballEffect({ type: 'シンキングファスト', lv: 5 }).dp > ballEffect({ type: 'シュート', lv: 5 }).dp);
});

test('新しい球は6球まで同じ経験点で、7球目から重くなり、レベル2に上げるより高い', () => {
  const costs = Array.from({ length: 14 }, (_, count) => getUpgradeCost(hero(all.slice(0, count).map((name) => ({ name, lv: 1 }))), `break:${all[count]}`));
  assert.ok(costs[13] > costs[6] * 1.5);
  const plain = getUpgradeCost({ ...hero([]), pitchArm: 'under' }, 'break:シュート');
  assert.equal(plain, 35);
  const six = BASIC_BALLS.map((name) => ({ name, lv: 1 }));
  assert.ok(getUpgradeCost(hero(six, 'under'), 'break:ツーシーム') > getUpgradeCost(hero(six, 'under'), 'break:シュート'));
});

test('フォームの得意と苦手は、もとの球と同じ', () => {
  for (const pitchArm of ['over', 'three', 'side', 'under']) {
    for (const id of all.filter((name) => PITCH_TYPES[name].kin)) assert.equal(growthOf(hero([], pitchArm), `break:${id}`), growthOf(hero([], pitchArm), `break:${PITCH_TYPES[id].kin}`));
  }
});

test('育成の画面では、曲がる向きごとにまとまって並ぶ', () => {
  const heads = upgradeGroupsOf(hero())[0].items.map(({ head }) => head).filter(Boolean);
  assert.deepEqual(heads, Object.values(WAYS));
  assert.equal(ALL_BREAKING_BALLS.length, 14);
});

test('合言葉: 前の版のものも読め、14球すべてを覚えた投手も、書いて読むと元に戻る', () => {
  const old = decodeTeam(OLD_CODE);
  assert.ok(old.ok, old.message);
  assert.deepEqual(old.team[0].breakingBalls, [{ name: 'フォーク', lv: 3 }, { name: 'チェンジアップ', lv: 7 }, { name: 'スライダー', lv: 1 }]);
  assert.deepEqual(BALL_NAMES.slice(0, 6), ['スライダー', 'カーブ', 'フォーク', 'シュート', 'シンカー', 'チェンジアップ']);
  const breakingBalls = all.map((name, i) => ({ name, lv: 1 + (i % 7) }));
  const state = { team: createHeroAndTeam('前田', '投', { breakingBalls }) };
  ensureNineMembers(state);
  assert.deepEqual(decodeTeam(encodeTeam(state)).team[0].breakingBalls, breakingBalls);
});
