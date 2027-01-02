// 部隊名に添える小さい部隊章と、試合の画面に出す3文字の略称
import { OWN_TEAM_NAME, ownTeamName, TEAM_NAMES } from './team_colors.js';

const BADGE_ORDER = [OWN_TEAM_NAME, ...TEAM_NAMES]; // tools/art/faceoff_parts.py と faceoff_small.py の BADGES と同じ順
const GUEST_BADGE = BADGE_ORDER.length; // 他部隊との対戦の相手は、だれでも同じ部隊章
const SHORT_NAMES = {
  [OWN_TEAM_NAME]: '補給隊', 第二遊撃隊: '遊撃隊', 北嶺守備隊: '北嶺隊', 鉄甲連隊: '鉄甲隊', 近衛独立隊: '近衛隊', 黒鉄大隊: '黒鉄隊', 帝国選抜隊: '帝国隊', 海王団: '海王団', 灰燼特攻飛行隊: '灰燼隊', 密林義勇団: '義勇団', // 自軍の「選抜隊」（gauntlet.js）と分ける
};
const SHORT_LENGTH = 3;

// 対戦の相手は、物語の部隊と同じ名前でも共通の部隊章にする
export function badgeIndex(name, isGuest = false) {
  const index = isGuest ? -1 : BADGE_ORDER.indexOf(name === ownTeamName() ? OWN_TEAM_NAME : name);
  return index < 0 ? GUEST_BADGE : index;
}

export function shortTeamName(name, isGuest = false) {
  if (!isGuest && Object.hasOwn(SHORT_NAMES, name)) return SHORT_NAMES[name];
  const letters = [...name];
  return letters.length <= SHORT_LENGTH ? name : `${letters.slice(0, SHORT_LENGTH - 1).join('')}隊`;
}

export const renderTeamBadge = (name, { isGuest = false, isLarge = false } = {}) => (
  `<i class="tm-badge${isLarge ? ' is-large' : ''}" style="--i:${badgeIndex(name, isGuest)}" aria-hidden="true"></i>`
);
