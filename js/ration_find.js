// 任務に成功したとき、道具（rations.js）が1つ見つかることがある。確率と、戦線ごとの出やすさは、すべてここで決める
import { addItem, ITEM_DEFS } from './items.js';

export const FIND_CHANCES = { safe: 0.05, normal: 0.1, danger: 0.2 };
export const MAX_HELD = 3; // 同じ物は、これ以上は見つからない

// 数が大きいほど出やすい
const COMMON = { brown_sugar: 3, hardtack: 3, sake: 2, home_letter: 2, bitter_pills: 2, bandage: 2, tonic: 0.5, paradise_herb: 0.5 };
export const FRONT_FINDS = {
  north: { ...COMMON, frozen_potato: 4, dried_cod: 4 },
  west: { ...COMMON, millet_dango: 4, dried_apricot: 4 },
  south: { ...COMMON, coconut: 4, green_banana: 4, bitter_pills: 5 },
  curse: { ...COMMON, dried_fish: 4, glowing_mushroom: 4 },
};

const heldOf = ({ items = [] }, id) => items.find((item) => item.id === id)?.qty ?? 0;

// 見つけた物を道具袋に入れて、記録に出す文を返す。なければ null
export function findRation(state, riskId, rng) {
  if (rng() >= (FIND_CHANCES[riskId] ?? 0)) return null;
  const pool = Object.entries(FRONT_FINDS[state.front] ?? COMMON).filter(([id]) => heldOf(state, id) < MAX_HELD);
  if (pool.length === 0) return null;
  let rest = rng() * pool.reduce((sum, [, weight]) => sum + weight, 0);
  const [id] = pool.find(([, weight]) => (rest -= weight) < 0) ?? pool.at(-1);
  addItem(state, id);
  return `「${ITEM_DEFS[id].name}」を見つけた！`;
}
