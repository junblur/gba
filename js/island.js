// 鬼哭島の棚の道具。8種類あり、それぞれに良い物と悪い物（厄）がある。同じ種類は1回しか見つからない
// 見つかる戦線は、道具ごとに決まっている。効くのは持ち出した物だけで、入れ替えは鬼哭島の棚（ui_shelf.js）でだけできる
// state.shelf は { out: 持ち出した道具, bag: 荷の中の道具 }。どちらにもない道具は、島の棚にある
import { addItem, hasItem, ITEM_DEFS } from './items.js';

const ISLAND_FRONT = 'curse';
export const TOOL_FIND_CHANCE = 0.4; // 任務が1回終わるごとの確率
export const TOOL_GOOD_CHANCE = 0.7;
const WHOLE_MATCH = 999; // 試合が終わるまで続く

export const TOOL_GROUPS = { match: { name: '試合用', size: 3 }, war: { name: '任務用', size: 2 } };

// 棚に並ぶ順。place は見つかる戦線
// match: 試合での良い物の効き目（enemyMeet は相手の巧打、enemyPower は相手の長打力）
// war: 任務の成功率、爆弾のよけやすさ、病気にかかる割合、ツキの減りを防ぐ確率。悪い物は、同じ数だけ逆に効く
export const TOOLS = {
  ball: { group: 'match', place: 'south', effect: { enemyMeet: -6 } },
  mask: { group: 'match', place: 'curse', effect: { enemyPower: -10 } },
  glove: { group: 'match', place: 'west', effect: { defense: 10 } },
  bat: { group: 'match', place: 'west', effect: { power: 10 } },
  boots: { group: 'war', place: 'north', effect: { success: 0.05, bombAvoid: 0.05 } },
  canteen: { group: 'war', place: 'south', effect: { luckGuard: 0.15 } },
  cap: { group: 'war', place: 'north', effect: { illness: -0.5 } },
  band: { group: 'match', place: 'curse', effect: { meet: 6, power: 8 } },
};
export const TOOL_KINDS = Object.keys(TOOLS);

export const toolId = (kind, isGood) => `kikoku_${kind}_${isGood ? 'good' : 'bad'}`;
export const isBadTool = (state, kind) => hasItem(state, toolId(kind, false));
export const isGoodTool = (state, kind) => hasItem(state, toolId(kind, true));
export const isFound = (state, kind) => isGoodTool(state, kind) || isBadTool(state, kind);
export const toolDef = (state, kind) => ITEM_DEFS[toolId(kind, !isBadTool(state, kind))];

export const countTools = (state) => TOOL_KINDS.filter((kind) => isFound(state, kind)).length;
export const countGoodTools = (state) => TOOL_KINDS.filter((kind) => isGoodTool(state, kind)).length;
// 「九つの棚」の1回目を見たか。見るまでは、道具は見つからず、棚も出ない
export const isShelfKnown = (state) => (state.eventCounts?.island ?? 0) > 0;
// いま鬼哭島にいるか。帰還したあとも front は残るので、残りの週も見る
export const isAtShelf = (state) => state.front === ISLAND_FRONT && (state.tourWeeksLeft ?? 0) > 0;

const inGroup = (kinds, group) => kinds.filter((kind) => TOOLS[kind].group === group);
const isFull = (out, group) => inGroup(out, group).length >= TOOL_GROUPS[group].size;
const hasStuck = (state, out) => out.some((kind) => isBadTool(state, kind));

// 棚ができる前のセーブ。厄を1つと良い物を、枠に入るだけ持ち出していたことにする
function firstShelf(state) {
  const found = TOOL_KINDS.filter((kind) => isFound(state, kind)).reverse();
  const curse = found.find((kind) => isBadTool(state, kind));
  const wanted = [...(curse ? [curse] : []), ...found.filter((kind) => isGoodTool(state, kind))];
  return { out: wanted.reduce((out, kind) => (isFull(out, TOOLS[kind].group) ? out : [...out, kind]), []), bag: [] };
}

export function shelfOf(state) {
  if (!state.shelf) return firstShelf(state);
  const keepFound = (kinds = []) => kinds.filter((kind) => TOOLS[kind] && isFound(state, kind));
  return { out: keepFound(state.shelf.out), bag: keepFound(state.shelf.bag) };
}
export const outTools = (state, group) => inGroup(shelfOf(state).out, group);
export const isStuck = (state, kind) => isBadTool(state, kind) && shelfOf(state).out.includes(kind);

// いっぱいなら、最後に持ち出した良い道具を棚へ押し戻して入れる。kept は、押し戻さない道具
function forceIn(out, kind, kept = null) {
  const { group } = TOOLS[kind];
  const pushed = isFull(out, group) ? inGroup(out, group).filter((other) => other !== kept).at(-1) : null;
  return [...out.filter((other) => other !== pushed), kind];
}

// 見つけた道具の行き先を決める。新しい shelf と、記録に足す文を返す
function stow(state, { out, bag }, kind, isGood) {
  const { group } = TOOLS[kind];
  const { name } = TOOL_GROUPS[group];
  const isBlocked = !isGood && hasStuck(state, out); // 枠をふさぐ厄は、1つだけ
  if (!isFull(out, group) && !isBlocked) return { shelf: { out: [...out, kind], bag }, note: isGood ? 'さっそく、持っていく。' : `${name}の枠が、1つふさがった。` };
  if (state.front !== ISLAND_FRONT) return { shelf: { out, bag: [...bag, kind] }, note: '荷に入れて、島の棚へ運ぶ。' };
  if (isGood || isBlocked) return { shelf: { out, bag }, note: '小屋の棚に置いた。' };
  return { shelf: { out: forceIn(out, kind), bag }, note: `${name}の道具を1つ、棚へ戻した。` };
}

// 任務のあとに道具を探す。見つけたら道具袋に入れて、記録に出す文を返す。なければ null
export function searchTool(state, rng) {
  const left = isShelfKnown(state) ? TOOL_KINDS.filter((kind) => TOOLS[kind].place === state.front && !isFound(state, kind)) : [];
  if (left.length === 0 || rng() >= TOOL_FIND_CHANCE) return null;
  const isGood = rng() < TOOL_GOOD_CHANCE;
  const kind = left[Math.floor(rng() * left.length)];
  const { shelf, note } = stow(state, shelfOf(state), kind, isGood);
  const id = toolId(kind, isGood);
  addItem(state, id);
  state.shelf = shelf;
  return `「${ITEM_DEFS[id].name}」を${isGood ? '見つけた！ ' : '拾ってしまった……。'}${note}`;
}

// 島に着いた。荷を棚に置く。厄がまだ枠をふさいでいなければ、1つが枠に入り、知らせる文を返す。なければ null。kept は、枠に残す道具
export function landTools(state, kept = null) {
  if (countTools(state) === 0) return null;
  const { out } = shelfOf(state);
  const curse = hasStuck(state, out) ? null : TOOL_KINDS.find((kind) => isBadTool(state, kind));
  state.shelf = { out: curse ? forceIn(out, curse, kept) : out, bag: [] };
  return curse ? `「${toolDef(state, curse).name}」が、${TOOL_GROUPS[TOOLS[curse].group].name}の枠をふさいだ。` : null;
}

// 棚から持ち出す。instead は、代わりに棚へ戻す道具。できなければ false
export function takeTool(state, kind, instead = null) {
  const { out, bag } = shelfOf(state);
  if (!isAtShelf(state) || !isGoodTool(state, kind) || out.includes(kind)) return false;
  const { group } = TOOLS[kind];
  if (instead === null) {
    if (isFull(out, group)) return false;
    state.shelf = { out: [...out, kind], bag };
    return true;
  }
  if (!out.includes(instead) || TOOLS[instead].group !== group || isBadTool(state, instead)) return false;
  state.shelf = { out: out.map((other) => (other === instead ? kind : other)), bag };
  return true;
}

// 棚へ戻す。厄は戻せない
export function storeTool(state, kind) {
  const { out, bag } = shelfOf(state);
  if (!isAtShelf(state) || !out.includes(kind) || isBadTool(state, kind)) return false;
  state.shelf = { out: out.filter((other) => other !== kind), bag };
  return true;
}

// 道具袋に出す、いまの置き場所。棚の道具でなければ null
export function toolPlace(state, id) {
  const kind = TOOL_KINDS.find((name) => [true, false].some((isGood) => toolId(name, isGood) === id));
  if (!kind) return null;
  const { out, bag } = shelfOf(state);
  return out.includes(kind) ? '持ち出し中' : bag.includes(kind) ? '荷の中' : '島の棚';
}

// 悪い物を1つ、良い物に変える。新しい道具の一覧を返す（賭場の浄化。den_cleanse.js）
export const mendTool = (items, kind) => items.map((item) => (item.id === toolId(kind, false) ? { ...item, id: toolId(kind, true) } : item));

// 持ち出している道具の、効き目の一覧。sign は、良い物が 1、悪い物が -1
const heldTools = (state, group) => outTools(state, group)
  .map((kind) => ({ effect: TOOLS[kind].effect, sign: isBadTool(state, kind) ? -1 : 1, name: toolDef(state, kind).name }));

// 試合の始めに付く効き目（royal_match.js の activeBuffs の形）
export const toolBuffs = (state) => heldTools(state, 'match').map(({ effect, sign, name }) => ({
  target: 'team',
  effect: Object.fromEntries(Object.entries(effect).map(([key, amount]) => [key, amount * sign])),
  duration: WHOLE_MATCH,
  label: name,
}));

// 任務用の道具の効き目（success・bombAvoid・illness・luckGuard）を足した数
export const toolWarBonus = (state, key) => heldTools(state, 'war').reduce((sum, { effect, sign }) => sum + (effect[key] ?? 0) * sign, 0);
// その効き目を持つ、持ち出し中の任務用の道具の名前
export const warToolName = (state, key) => outTools(state, 'war').filter((kind) => TOOLS[kind].effect[key]).map((kind) => toolDef(state, kind).name)[0];
