// 途中のセーブの隊員を、いまのキャラクター設定に合わせる
import { ABILITY_DEFS } from './abilities.js';
import { benchNameOf } from './bench.js';
import { createUniqueMembers, INITIAL_UNIQUE_MEMBERS, memberName, UNIQUE_MEMBERS } from './characters.js';
import { ensureNineMembers } from './flow.js';

const PLACEHOLDERS = { u1: '森下 剛', u2: '高峰 勇', u3: '佐伯 誠', u4: '黒田 健' };
const FULL_TEAM = 9;
// 前は姓名で登録していた隊員
const FORMER_NAMES = { hirata: '平田 圭介', kuroda: '黒田 源一郎', saeki: '佐伯 誠一', unique_pitcher: '泉水 純夫', unique_shortstop: '堰口 俊弥' };

const heroNameOf = ({ team }) => (Array.isArray(team) ? team[0]?.name : undefined);
const isPlaceholder = ({ id, name }) => PLACEHOLDERS[id] === name;
const isReinforcement = ({ id }) => String(id).startsWith('mob_');

// 試合の途中は打順や投手が変わってしまうので、そのまま返す（試合が終わってから入れ替える）
export function replacePlaceholders(state) {
  const team = Array.isArray(state.team) ? state.team : [];
  if (state.royalMatch || !team.some(isPlaceholder)) return state;

  const [hero, ...mates] = team;
  const others = mates.filter((member) => !isPlaceholder(member) && !isReinforcement(member));
  const replaced = { ...state, team: [hero, ...createUniqueMembers(hero.name), ...others] };
  // 9人そろっていた部隊は、空いた守備位置に補充兵を入れ直す
  return team.length >= FULL_TEAM ? ensureNineMembers(replaced) : replaced;
}

// 途中の試合では、調子・投手・走者・記録も名前で隊員を指しているので、セーブ全体をまとめて直す
function shortenNames(state) {
  const heroName = heroNameOf(state);
  const before = JSON.stringify(state);
  const after = INITIAL_UNIQUE_MEMBERS
    .filter(({ id }) => FORMER_NAMES[id])
    .reduce((text, member) => text.replaceAll(FORMER_NAMES[member.id], memberName(member, heroName)), before);
  return after === before ? state : JSON.parse(after);
}

// セーブには隊員の写しが入っているので、人物の説明だけを最新の設定にする（能力や状態はそのまま）
function refreshProfile(member, heroName) {
  const profile = member.id !== 'hero' && UNIQUE_MEMBERS.find((setting) => memberName(setting, heroName) === member.name);
  if (!profile) return member;
  const { id, rank, matchRank, role, personality, lines } = profile;
  return { ...member, id, rank, ...(matchRank ? { matchRank } : {}), role, personality, lines };
}

const abilityOf = (ability) => ABILITY_DEFS[ability?.id] ?? ability;

// 能力もセーブに写しが入っているので、名前や説明を最新にする（持っている能力は変えない）
const refreshAbilities = (member) => (Array.isArray(member.abilities)
  ? { ...member, abilities: member.abilities.map(abilityOf) } : member);

// 早瀬は、前は自軍でも遊撃手だった。試合の途中では守備を変えない
const refreshPlace = (member, isPlaying) => {
  if (isPlaying || member.id !== 'hayase' || member.pos !== '遊') return member;
  const { pos, subPos } = UNIQUE_MEMBERS.find(({ id }) => id === 'hayase');
  return { ...member, pos, subPos: [...new Set([...subPos, ...(member.subPos ?? [])])].filter((place) => place !== pos) };
};

// 前は「補充兵N」だった控えを、いまの呼び名にする。試合の前と途中は、調子を名前で覚えているので、そのままにする
const refreshBenchName = (member, isBusy) => {
  const name = benchNameOf(member.id);
  return name && !isBusy ? { ...member, name } : member;
};

export function syncRoster(state) {
  const replaced = replacePlaceholders(shortenNames(state));
  if (!Array.isArray(replaced.team)) return replaced;
  const heroName = heroNameOf(replaced);
  const isPlaying = Boolean(replaced.royalMatch);
  const isBusy = isPlaying || Boolean(replaced.matchPrep);
  const refresh = (member) => refreshBenchName(refreshPlace(refreshAbilities(refreshProfile(member, heroName)), isPlaying), isBusy);
  return { ...replaced, team: replaced.team.map(refresh) };
}
