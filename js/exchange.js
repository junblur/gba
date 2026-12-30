// 司令本部の交換所。並ぶ品・値段・交換の決まり。画面は ui_exchange.js
// 配給品は、値段ごとに1つずつ。秘伝書は、主人公がまだ覚えていない丙の能力から選ぶ。どちらも、司令本部へ帰るたびに入れ替わる
import { ABILITY_DEFS, addAbility } from './abilities.js';
import { isLearnable, roleOf } from './ability_awards.js';
import { ITEM_DEFS } from './items.js';
import { MAX_HELD, receive } from './ration_find.js';

export const SHELVES = [
  { cost: 8, ids: ['brown_sugar', 'hardtack'] },
  { cost: 10, ids: ['old_map', 'sake', 'home_letter'] },
  { cost: 12, ids: ['bitter_pills', 'bandage', 'headband', 'plum_jar', 'tobacco_bat'] },
  { cost: 16, ids: ['thousand_stitches', 'oil_coat'] },
];
export const BOOK_COST = 80;
const BOOK_COUNT = 3;
const BOOK_RANK = 'hei';

export const isBook = (id) => Object.hasOwn(ABILITY_DEFS, id);
export const wareOf = (id) => (isBook(id) ? ABILITY_DEFS[id] : ITEM_DEFS[id]);
export const costOf = (id) => (isBook(id) ? BOOK_COST : SHELVES.find(({ ids }) => ids.includes(id)).cost);

const heldOf = ({ items = [] }, id) => items.find((item) => item.id === id)?.qty ?? 0;
const isFull = (state, id) => heldOf(state, id) >= MAX_HELD;

function draw(pool, size, random) {
  if (size === 0 || pool.length === 0) return [];
  const id = pool[Math.floor(random() * pool.length)];
  return [id, ...draw(pool.filter((other) => other !== id), size - 1, random)];
}

// 並べる品を決める。まだ持てる物を先に選ぶ
export function rollStock(state, random = Math.random) {
  const [hero] = state.team;
  const books = Object.values(ABILITY_DEFS).filter(({ rank }) => rank === BOOK_RANK).filter(isLearnable(hero, roleOf(hero))).map(({ id }) => id);
  const goods = SHELVES.flatMap(({ ids }) => {
    const open = ids.filter((id) => !isFull(state, id));
    return draw(open.length > 0 ? open : ids, 1, random);
  });
  return { goods, books: draw(books, BOOK_COUNT, random), bought: [], isVisited: false };
}

// 交換できないわけ。sold＝交換ずみ、next＝秘伝書は帰還ごとに1冊、full＝もう持てない、poor＝ピョーが足りない。できるときは null
export function blockOf(state, id) {
  const { bought } = state.exchange;
  if (bought.includes(id)) return 'sold';
  if (isBook(id) && bought.some(isBook)) return 'next';
  if (!isBook(id) && isFull(state, id)) return 'full';
  return costOf(id) > (state.pyo ?? 0) ? 'poor' : null;
}

// 交換する。できたら true
export function buyWare(state, id) {
  const { goods, books, bought } = state.exchange;
  if (![...goods, ...books].includes(id) || blockOf(state, id)) return false;
  const isGiven = isBook(id) ? addAbility(state.team[0], id) : receive(state, id);
  if (!isGiven) return false;
  state.pyo -= costOf(id);
  state.exchange = { ...state.exchange, bought: [...bought, id] };
  return true;
}
