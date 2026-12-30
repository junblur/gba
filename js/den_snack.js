// 狐のつまみ食い。雑嚢が空のときに7が出ると、狐が食べ物を1つ食べる（1回の派遣で1度だけ）。勝負の流れは den.js、せりふは den_lines.js
import { hasItem } from './items.js';

export const FOX_FOODS = ['onigiri', 'field_crop']; // 狐が食べる物。先に書いたほうから。ほかの道具は取らない
const REFUSED = ['lizard', 'rat', 'slug']; // 狐が断る物
export const SNACK_FOOD = 3; // 食べる物がないときに減る、隊の食糧

// 何を食べるか。{ kind: 道具の id・'food'（隊の食糧）・'full'（もう満腹）, food: 減る食糧, isRefusing: 先にほかの物を断るか }。何もなければ null
export function pickSnack(state) {
  if (state.den?.hasSnacked) return { kind: 'full' };
  const itemId = FOX_FOODS.find((id) => hasItem(state, id));
  if (itemId) return { kind: itemId };
  const food = Math.min(SNACK_FOOD, state.food ?? 0);
  return food > 0 ? { kind: 'food', food, isRefusing: REFUSED.some((id) => hasItem(state, id)) } : null;
}

export const isEaten = (snack) => Boolean(snack) && snack.kind !== 'full';
