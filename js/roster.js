// 途中のセーブに残っている仮の隊員を、キャラクター設定の6人に入れ替える
import { createUniqueMembers } from './characters.js';
import { ensureNineMembers } from './flow.js';

const PLACEHOLDERS = { u1: '森下 剛', u2: '高峰 勇', u3: '佐伯 誠', u4: '黒田 健' };
const FULL_TEAM = 9;

const isPlaceholder = ({ id, name }) => PLACEHOLDERS[id] === name;
const isReinforcement = ({ id }) => String(id).startsWith('mob_');

// 試合の途中は打順や投手が変わってしまうので、そのまま返す（試合が終わってから入れ替える）
export function replacePlaceholders(state) {
  const team = Array.isArray(state.team) ? state.team : [];
  if (state.royalMatch || !team.some(isPlaceholder)) return state;

  const [hero, ...mates] = team;
  const others = mates.filter((member) => !isPlaceholder(member) && !isReinforcement(member));
  const replaced = { ...state, team: [hero, ...createUniqueMembers(), ...others] };
  // 9人そろっていた部隊は、空いた守備位置に補充兵を入れ直す
  return team.length >= FULL_TEAM ? ensureNineMembers(replaced) : replaced;
}
