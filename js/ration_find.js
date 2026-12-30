// 任務に成功したとき、道具（rations.js と、煙草の一部）が1つ見つかることがある。確率と、戦線ごとの出やすさは、すべてここで決める
import { addItem, ITEM_DEFS } from './items.js';

export const FIND_CHANCES = { safe: 0.05, normal: 0.1, danger: 0.2 };
export const MAX_HELD = 3; // 同じ物は、これ以上は見つからない

// 数が大きいほど出やすい
const COMMON = {
  brown_sugar: 3, hardtack: 3, sake: 2, home_letter: 2, bitter_pills: 2, bandage: 2, tonic: 0.5, paradise_herb: 0.5,
  old_map: 2, oil_coat: 1.5, thousand_stitches: 1.5, headband: 1, rosin_bag: 1, plum_jar: 1, spirit_charm: 0.7,
  smelly_sock: 1, fried_tofu: 1, nameless_can: 2, sergeant_yokan: 1, bent_bugle: 1.5, comedy_script: 1,
  tobacco_patch: 1.5, tobacco_vane: 0.75, tobacco_sakura: 0.75, tobacco_dune: 0.75, tobacco_vanilla: 0.75, tobacco_star: 0.5,
};
export const FRONT_FINDS = {
  north: { ...COMMON, frozen_potato: 4, dried_cod: 4 },
  west: { ...COMMON, millet_dango: 4, dried_apricot: 4 },
  south: { ...COMMON, coconut: 4, green_banana: 4, bitter_pills: 5 },
  curse: { ...COMMON, dried_fish: 4, glowing_mushroom: 4, smelly_sock: 2.5, fried_tofu: 2.5 },
};
// 撃球奥義書。1回のプレイで1冊まで。この確率だと、40週からの任務を最後まで続けて、約1割の人が見つける
export const BOOK = { id: 'secret_book', fromWeek: 40, chance: 0.001 };
export const COMFORT_CHANCE = 0.15; // 司令本部へ帰ったとき、慰問袋が届く確率

const heldOf = ({ items = [] }, id) => items.find((item) => item.id === id)?.qty ?? 0;

// いまの戦線で見つかる道具を1つ選ぶ。どれも3つずつ持っていたら null
export function rollRation(state, rng) {
  const pool = Object.entries(FRONT_FINDS[state.front] ?? COMMON).filter(([id]) => heldOf(state, id) < MAX_HELD);
  if (pool.length === 0) return null;
  let rest = rng() * pool.reduce((sum, [, weight]) => sum + weight, 0);
  return (pool.find(([, weight]) => (rest -= weight) < 0) ?? pool.at(-1))[0];
}

// 3つ持っていなければ、道具袋に入れて true
export function receive(state, id) {
  return heldOf(state, id) < MAX_HELD && addItem(state, id);
}

function findBook(state, rng) {
  if ((state.week ?? 0) < BOOK.fromWeek || state.eventFlags?.hasFoundBook || rng() >= BOOK.chance) return null;
  state.eventFlags = { ...state.eventFlags, hasFoundBook: true };
  return BOOK.id;
}

// 見つけた物を道具袋に入れて、記録に出す文を返す。なければ null
export function findRation(state, riskId, rng) {
  const id = (rng() < (FIND_CHANCES[riskId] ?? 0) ? rollRation(state, rng) : null) ?? findBook(state, rng);
  if (!id) return null;
  addItem(state, id);
  return `「${ITEM_DEFS[id].name}」を見つけた！`;
}
