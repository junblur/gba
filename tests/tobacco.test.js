import assert from 'node:assert/strict';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { ITEM_DEFS } from '../js/items.js';
import { createMatchPrep } from '../js/lineup.js';
import { FRONT_FINDS } from '../js/ration_find.js';
import { liftedConditions } from '../js/gear.js';
import { useBagItem } from '../js/ration_use.js';
import { createStoryPrep } from '../js/royal_match.js';
import { createBlankState } from '../js/save_store.js';
import { BLACK_INSIDES, BLACK_TOBACCO } from '../js/tobacco.js';

const NAMES = { morale: '士気', stamina: '体力', luck: 'ツキ' };
const tobaccos = Object.values(ITEM_DEFS).filter(({ isTobacco }) => isTobacco);
const branded = tobaccos.filter(({ id }) => id !== BLACK_TOBACCO);

const smoke = (id, extra = {}, roll = 0) => {
  const state = { stamina: 50, morale: 50, luck: 3, items: [{ id, qty: 2 }], ...extra };
  return { state, result: useBagItem(state, id, () => roll) };
};
const gainsOf = ({ state }) => [state.morale - 50, state.stamina - 50, state.luck - 3];
const effectText = (effect) => Object.entries(effect).map(([key, amount]) => `${NAMES[key]}${amount < 0 ? '' : '+'}${amount}`).join('・');

// 士気が真ん中なら、0.5 の目で全員がふつうの調子になる
const atMatch = (patch = {}) => ensureNineMembers({ ...createBlankState(), team: createHeroAndTeam('主人公', '遊'), week: 16, morale: 50, ...patch });
const lifted = (state, roll = 0.5) => {
  const { conditions } = createStoryPrep(state, () => roll);
  return state.team.filter(({ name }) => conditions[name] > 0).map(({ id }) => id);
};

test('銘柄ごとに、士気・体力・ツキの上がり方がちがう', () => {
  assert.deepEqual(Object.fromEntries(branded.map(({ id, name }) => [name.replace('配給煙草・', ''), gainsOf(smoke(id))])), {
    蝙蝠: [10, 0, 1], 凱歌: [15, 5, 1], 黎明: [20, 0, 2], 一番星: [5, 0, 4], 風見: [10, 5, 0], 夜桜: [15, 0, 0], 砂丘: [30, -30, 0], 香莢蘭: [10, 0, 1],
  });
});

test('説明の数字は、本当の効き目と同じ。結果の文にも出る', () => {
  branded.forEach(({ id, desc, effect }) => {
    assert.equal(desc.split('。')[0], effectText(effect));
    assert.ok(smoke(id).result.msg.endsWith(desc));
  });
});

test('ツキの星は10を超えない', () => {
  assert.equal(smoke('tobacco_star', { luck: 9 }).state.luck, 10);
});

test('砂丘は体力が減るが、倒れない', () => {
  assert.equal(smoke('tobacco_dune', { stamina: 20 }).state.stamina, 1);
});

test('闇煙草は、決めた割合で中身が変わる。むせても倒れない', () => {
  assert.deepEqual(BLACK_INSIDES.map(({ share }) => Math.round(share * 100)), [30, 20, 15, 10, 15, 10]);
  const results = [0, 0.31, 0.51, 0.66, 0.76, 0.91].map((roll) => smoke(BLACK_TOBACCO, {}, roll));
  assert.deepEqual(results.map(gainsOf), [[10, 0, 1], [20, 0, 2], [0, 0, 4], [10, 0, 0], [-5, 0, 0], [0, -10, 0]]);
  results.forEach(({ state, result }, i) => {
    assert.deepEqual([state.activeSmoke.line, state.items[0].qty], [BLACK_INSIDES[i].smokeLine, 1]);
    assert.ok(result.msg.includes(BLACK_INSIDES[i].name));
  });
  assert.equal(smoke(BLACK_TOBACCO, { stamina: 4 }, 0.95).state.stamina, 1);
});

test('次の試合で、銘柄ごとに決まった1人の調子が上がる。大当たりなら4人', () => {
  const moods = (id, roll) => smoke(id, {}, roll).state.smokeMoods;
  assert.deepEqual(['tobacco_star', 'tobacco_vane', 'tobacco_sakura', 'tobacco_vanilla', 'tobacco_dune'].map((id) => moods(id)), [['teim'], ['unique_pitcher'], ['kuroda'], ['unique_shortstop'], undefined]);
  assert.deepEqual([...moods(BLACK_TOBACCO, 0.7)].sort(), ['kuroda', 'teim', 'unique_pitcher', 'unique_shortstop']);
  assert.deepEqual(lifted(atMatch({ smokeMoods: ['kuroda'] })), ['kuroda']);
  assert.deepEqual(lifted(atMatch()), []);
});

test('何本吸っても1段階まで。絶好調より上はなく、隊にいない人・ケガ人・対戦には効かない', () => {
  const state = atMatch({ items: [{ id: 'tobacco_sakura', qty: 2 }] });
  useBagItem(state, 'tobacco_sakura');
  useBagItem(state, 'tobacco_sakura');
  const { name } = state.team.find(({ id }) => id === 'kuroda');
  assert.equal(createStoryPrep(state, () => 0.5).conditions[name], 0.5);
  assert.equal(createStoryPrep(state, () => 0).conditions[name], 1);
  assert.equal(createMatchPrep(state, () => 0.5).conditions[name], 0); // 対戦は、こちらを使う
  const hurt = { ...state, team: state.team.map((member) => (member.id === 'kuroda' ? { ...member, status: '負傷' } : member)) };
  assert.equal(createStoryPrep(hurt, () => 0.5).conditions[name], -1);
  assert.deepEqual(lifted({ ...state, team: state.team.map((member) => (member.id === 'kuroda' ? { ...member, id: 'recruit' } : member)) }), []);
});

test('任務で見つかる道具の約1割が新しい煙草で、闇煙草がいちばん出やすく、一番星がいちばん出にくい', () => {
  Object.values(FRONT_FINDS).forEach((finds) => {
    const smokes = Object.entries(finds).filter(([id]) => ITEM_DEFS[id].isTobacco).sort(([, a], [, b]) => b - a);
    const sum = (entries) => entries.reduce((total, [, weight]) => total + weight, 0);
    const share = sum(smokes) / sum(Object.entries(finds));
    assert.ok(share > 0.09 && share < 0.13, `${share}`);
    assert.deepEqual([smokes.length, smokes[0][0], smokes.at(-1)[0]], [6, BLACK_TOBACCO, 'tobacco_star']);
  });
});

test('主人公が「九棚遺志」を覚えていると、試合前に、隊員ごとに15%で調子が1段階上がる。煙草と重ねても1段階まで', () => {
  const base = atMatch();
  const team = base.team.map((member) => (member.id === 'hero' ? { ...member, abilities: [...(member.abilities ?? []), ABILITY_DEFS.kyuuhou] } : member));
  const flat = Object.fromEntries(team.map(({ name }) => [name, 0]));
  const upped = (scene, roll) => Object.values(liftedConditions({ ...base, team, ...scene }, flat, () => roll)).filter((value) => value !== 0);
  assert.equal(upped({}, 0.14).length, team.length);
  assert.equal(upped({}, 0.15).length, 0);
  assert.deepEqual(new Set(upped({ smokeMoods: ['kuroda'] }, 0)).size, 1);
  assert.equal(upped({ team: team.map((member) => (member.id === 'kuroda' ? { ...member, status: '負傷' } : member)) }, 0).length, team.length - 1);
  liftedConditions(base, flat, () => assert.fail('能力がなければ、乱数を使わない'));
});
