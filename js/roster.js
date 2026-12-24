// 途中のセーブの隊員を、いまのキャラクター設定に合わせる
import { createUniqueMembers, INITIAL_UNIQUE_MEMBERS } from './characters.js';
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

// セーブには隊員の写しが入っているので、人物の説明だけを最新の設定にする（能力や状態はそのまま）
function refreshProfile(member) {
  const profile = member.id !== 'hero' && INITIAL_UNIQUE_MEMBERS.find(({ name }) => name === member.name);
  if (!profile) return member;
  const { id, rank, role, personality, lines } = profile;
  return { ...member, id, rank, role, personality, lines };
}

export function syncRoster(state) {
  const replaced = replacePlaceholders(state);
  return Array.isArray(replaced.team) ? { ...replaced, team: replaced.team.map(refreshProfile) } : replaced;
}
