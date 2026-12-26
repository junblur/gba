// 鬼哭島の道具。任務のたびに見つかることがあり、持っているだけで、試合か任務に効く
// 道具は5種類で、それぞれに良い物と悪い物がある。同じ種類は1回しか見つからない。5種類そろえて磨くと、悪い物も良い物になる（island_scenes.js）
import { addItem, hasItem, ITEM_DEFS } from './items.js';

export const TOOL_KINDS = ['ball', 'glove', 'boots', 'band', 'bat'];
export const TOOL_FIND_CHANCE = 0.4; // 任務が1回終わるごとの確率
export const TOOL_GOOD_CHANCE = 0.6;
const WHOLE_MATCH = 999; // 試合が終わるまで続く

// 良い物の効き目。悪い物は、同じ数だけ逆に効く
// match: 試合での効き目（enemyMeet は相手の巧打）／war: 任務の成功率と、爆弾のよけやすさ
const EFFECTS = {
  ball: { match: { enemyMeet: -6 } },
  glove: { match: { defense: 10 } },
  boots: { war: { success: 0.05, bombAvoid: 0.05 } },
  band: { match: { meet: 6, power: 8 } },
  bat: { match: { power: 10 } },
};

const toolId = (kind, isGood) => `kikoku_${kind}_${isGood ? 'good' : 'bad'}`;
const isFound = (state, kind) => [true, false].some((isGood) => hasItem(state, toolId(kind, isGood)));

export const countTools = (state) => TOOL_KINDS.filter((kind) => isFound(state, kind)).length;
export const hasBadTool = (state) => TOOL_KINDS.some((kind) => hasItem(state, toolId(kind, false)));

// 任務のあとに道具を探す。見つけたら道具袋に入れて、記録に出す文を返す。なければ null
export function searchTool(state, rng) {
  const left = TOOL_KINDS.filter((kind) => !isFound(state, kind));
  if (left.length === 0 || rng() >= TOOL_FIND_CHANCE) return null;
  const isGood = rng() < TOOL_GOOD_CHANCE;
  const id = toolId(left[Math.floor(rng() * left.length)], isGood);
  addItem(state, id);
  return `「${ITEM_DEFS[id].name}」を${isGood ? '見つけた！' : '拾ってしまった……。'}`;
}

// 磨いて、悪い物を良い物にする。新しい道具の一覧を返す
export const mendTools = (items = []) => items.map((item) => {
  const kind = TOOL_KINDS.find((name) => item.id === toolId(name, false));
  return kind ? { ...item, id: toolId(kind, true) } : item;
});

// いま持っている道具の、効き目の一覧。sign は、良い物が 1、悪い物が -1
const heldTools = (state) => TOOL_KINDS.flatMap((kind) => [true, false]
  .filter((isGood) => hasItem(state, toolId(kind, isGood)))
  .map((isGood) => ({ ...EFFECTS[kind], sign: isGood ? 1 : -1, name: ITEM_DEFS[toolId(kind, isGood)].name })));

// 試合の始めに付く効き目（royal_match.js の activeBuffs の形）
export const toolBuffs = (state) => heldTools(state)
  .filter(({ match }) => match)
  .map(({ match, sign, name }) => ({
    target: 'team',
    effect: Object.fromEntries(Object.entries(match).map(([key, amount]) => [key, amount * sign])),
    duration: WHOLE_MATCH,
    label: name,
  }));

// 任務の成功率（success）か、爆弾のよけやすさ（bombAvoid）に足す数
export const toolWarBonus = (state, key) => heldTools(state)
  .reduce((sum, { war, sign }) => sum + (war?.[key] ?? 0) * sign, 0);
