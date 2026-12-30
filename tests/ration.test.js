import assert from 'node:assert/strict';
import test from 'node:test';
import { createHeroAndTeam, doMission } from '../js/flow.js';
import { ITEM_DEFS } from '../js/items.js';
import { FIND_CHANCES, findRation, FRONT_FINDS, MAX_HELD } from '../js/ration_find.js';
import { MYSTERIES, useBagItem } from '../js/ration_use.js';
import { LETTERS, RATION_DEFS } from '../js/rations.js';
import { createBlankState } from '../js/save_store.js';
import { bagKindOf, renderBag } from '../js/ui_bag.js';

const start = (patch = {}) => ({
  ...createBlankState(), team: createHeroAndTeam('主人公', '遊'), week: 10, front: 'north', stamina: 50, food: 50, luck: 3, morale: 50, items: [], ...patch,
});
const holding = (id, patch) => start({ items: [{ id, qty: 2 }], ...patch });
const rolls = (...values) => () => values.shift() ?? 0;
const withStatus = (state, statuses) => ({ ...state, team: state.team.map((member) => ({ ...member, status: statuses[member.id] ?? '元気' })) });
const statusOf = ({ team }, id) => team.find((member) => member.id === id).status;
const heroOf = ({ team }) => team.find(({ id }) => id === 'hero');
const SAFE = 0.99; // 悪い目が出ない乱数

test('数字が変わる道具は、説明の最初にある数字のとおりに効き、1つ減る', () => {
  const KEYS = { 体力: 'stamina', 食糧: 'food', 士気: 'morale', ツキ: 'luck' };
  Object.values(RATION_DEFS).filter(({ gains, risk }) => gains && !risk).forEach(({ id, desc, gains }) => {
    const state = holding(id);
    assert.equal(useBagItem(state, id, () => SAFE).ok, true);
    const written = Object.fromEntries([...desc.matchAll(/(体力|食糧|士気|ツキ)([+-]\d+)/g)].map(([, name, amount]) => [KEYS[name], Number(amount)]));
    assert.deepEqual(written, gains, id);
    const before = start();
    Object.entries(gains).forEach(([key, amount]) => assert.equal(state[key], before[key] + amount, `${id} ${key}`));
    assert.deepEqual(state.items, [{ id, qty: 1 }]);
  });
});

test('青いバナナと光る茸は、悪い目だと体力が減る。それでも倒れない', () => {
  const good = holding('green_banana');
  useBagItem(good, 'green_banana', () => 0.2);
  assert.equal(good.stamina, 70);
  const bad = holding('green_banana');
  useBagItem(bad, 'green_banana', () => 0.19);
  assert.equal(bad.stamina, 45);
  const weak = holding('glowing_mushroom', { stamina: 4 });
  useBagItem(weak, 'glowing_mushroom', () => 0);
  assert.equal(weak.stamina, 1);
});

test('上限をこえず、使い切ると道具袋から消える', () => {
  const state = start({ stamina: 90, items: [{ id: 'tonic', qty: 1 }] });
  useBagItem(state, 'tonic');
  assert.deepEqual([state.stamina, state.items], [100, []]);
  assert.equal(useBagItem(state, 'tonic').ok, false);
});

test('丸薬は病気、包帯は負傷を1人だけ治す。主人公が先で、治す人がいなければ減らない', () => {
  const both = withStatus(holding('bitter_pills'), { hero: 'マラリア', hirata: '風邪', kuroda: '負傷' });
  useBagItem(both, 'bitter_pills');
  assert.deepEqual(['hero', 'hirata', 'kuroda'].map((id) => statusOf(both, id)), ['元気', '風邪', '負傷']);
  useBagItem(both, 'bitter_pills');
  assert.deepEqual([statusOf(both, 'hirata'), both.items], ['元気', []]);
  const hurt = withStatus(holding('bandage'), { hirata: '風邪' });
  assert.equal(useBagItem(hurt, 'bandage').ok, false);
  assert.deepEqual([statusOf(hurt, 'hirata'), hurt.items[0].qty], ['風邪', 2]);
});

test('故郷の手紙は、読むたびに文が替わり、最後まで読むと最初に戻る', () => {
  const state = start({ items: [{ id: 'home_letter', qty: 6 }] });
  const read = Array.from({ length: 6 }, () => useBagItem(state, 'home_letter').msg);
  LETTERS.forEach((letter, i) => assert.ok(read[i].includes(letter)));
  assert.ok(read[5].includes(LETTERS[0]));
});

test('極楽草は、決めた割合で良いことが起きる。悪いことは起きない', () => {
  assert.equal(Math.round(MYSTERIES.reduce((sum, { share }) => sum + share, 0) * 100), 100);
  const take = (state, ...values) => { useBagItem(state, 'paradise_herb', rolls(...values)); return state; };
  assert.equal(take(holding('paradise_herb'), 0).stamina, 90);
  assert.equal(heroOf(take(holding('paradise_herb'), 0.31, 0)).meet, heroOf(start()).meet + 3);
  const sick = take(withStatus(holding('paradise_herb'), { hero: '赤痢', hirata: '負傷' }), 0.56);
  assert.ok(sick.team.every(({ status }) => status === '元気'));
  assert.equal(take(holding('paradise_herb'), 0.56).stamina, 90); // みな元気なら、体力が増える
  assert.equal(take(holding('paradise_herb'), 0.76).luck, 6);
  const learnt = heroOf(take(holding('paradise_herb'), 0.95, 0, 0)).abilities.at(-1);
  assert.equal(learnt.rank, 'hei');
});

test('道具は、危険な任務ほど見つかりやすく、いまの戦線の食べ物が出る', () => {
  assert.ok(FIND_CHANCES.safe < FIND_CHANCES.normal && FIND_CHANCES.normal < FIND_CHANCES.danger);
  Object.values(FRONT_FINDS).forEach((finds) => Object.keys(finds).forEach((id) => assert.ok(RATION_DEFS[id] ?? ITEM_DEFS[id]?.isTobacco, id)));
  assert.equal(findRation(start(), 'normal', () => 0.1), null);
  const foods = (front) => new Set(Array.from({ length: 200 }, (_, i) => {
    const state = start({ front });
    findRation(state, 'danger', rolls(0, i / 200));
    return state.items[0].id;
  }));
  assert.ok(foods('north').has('frozen_potato') && !foods('north').has('coconut'));
  assert.ok(foods('south').has('coconut') && !foods('south').has('frozen_potato'));
  assert.ok(foods('curse').has('glowing_mushroom'));
});

test('同じ物は3つまで。全部3つずつ持っていたら、見つからない', () => {
  const full = Object.keys(FRONT_FINDS.north).map((id) => ({ id, qty: MAX_HELD }));
  assert.equal(findRation(start({ items: full }), 'danger', () => 0), null);
});

test('任務に成功したときだけ見つかり、記録に名前が出る', () => {
  const won = start({ luck: 10 });
  doMission(won, 'danger', () => 0);
  const [line] = won.lastMission.logs.filter((log) => log.endsWith('を見つけた！'));
  assert.ok(won.items.some(({ id }) => line === `「${ITEM_DEFS[id].name}」を見つけた！`));
  const lost = start();
  doMission(lost, 'danger', () => 0.999);
  assert.deepEqual(lost.items, []);
});

test('道具袋は、中身のある種類から開き、使うボタンの文字は道具に合う', () => {
  assert.equal(bagKindOf(start({ items: [{ id: 'bandage', qty: 1 }] })), 'care');
  assert.equal(bagKindOf(start({ bagKind: 'rare' })), 'rare');
  assert.match(renderBag(start({ items: [{ id: 'bandage', qty: 1 }] })), />巻く</);
  assert.match(renderBag(start()), /道具袋は空だ/);
});
