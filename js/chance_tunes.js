// 好機の曲（チャンステーマ）。自軍の好機のあいだだけ、場面に合う1曲を流す。打席の結果が出たら、いつもの曲に戻る
import { clutchOf } from './clutch_routines.js';
import { getOwnMemberOnField } from './royal_match.js';

const LAST_INNING = 9;
const LATE_INNING = 7;
const MIDDLE_INNING = 4;

// 上から順に見て、最初に当てはまった場面の曲を流す
const SCENES = [
  { tune: 'chanceFull', isIn: ({ runners }) => runners === '満塁' }, // 天国と地獄
  { tune: 'chanceLast', isIn: ({ inningNum, score }) => inningNum >= LAST_INNING && score.team <= score.enemy }, // 突撃ノ譜
  { tune: 'chanceHero', isIn: (match, batter) => batter?.id === 'hero' }, // 夜襲
  { tune: 'chanceBehind', isIn: ({ score }) => score.team < score.enemy }, // 一打逆転
  { tune: 'chanceLate', isIn: ({ inningNum }) => inningNum >= LATE_INNING }, // 波状攻撃
  { tune: 'chanceMiddle', isIn: ({ inningNum }) => inningNum >= MIDDLE_INNING }, // 応答セヨ
  { tune: 'chanceEarly', isIn: () => true }, // 密林ノ太鼓
];

// 流す曲の名前。好機でなければ null
export function chanceTuneOf(state) {
  const match = state.royalMatch;
  if (match.done || clutchOf(match)?.tone !== 'good') return null;
  const batter = getOwnMemberOnField(state, match);
  return SCENES.find(({ isIn }) => isIn(match, batter)).tune;
}
