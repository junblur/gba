import { getRunnerList } from './runners.js';

// 勝負を分けた一打。1打席ごとに「勝てる見こみ」の動きをはかり、勝った側へいちばん大きく動いた打席を、戦況報告（match_report.js）で見せる
const LAST_INNING = 9;
const RUN_VALUES = [0, 0.25, 0.45, 0.6]; // 塁にいる走者（1塁・2塁・3塁）が、点になる見こみ
const OUT_SHARES = [1, 0.7, 0.4, 0]; // 死の数ごとに、走者の見こみへ掛ける

const threat = ({ bases, outs }) => bases.reduce((sum, isOn, i) => sum + (isOn ? RUN_VALUES[i + 1] : 0), 0) * OUT_SHARES[Math.min(outs, 3)];

// 自軍が勝てる見こみ（0〜1）。残りの回が少ないほど、1点が重い。isHome なら自軍が後攻
export function winChance({ inningNum, isOwnBatting, isHome = false, lead, bases, outs }) {
  const halvesLeft = Math.max(0, LAST_INNING - inningNum) * 2 + (isOwnBatting !== isHome ? 1 : 0) + (3 - Math.min(outs, 3)) / 3;
  const edge = lead + threat({ bases, outs }) * (isOwnBatting ? 1 : -1);
  return 1 / (1 + Math.exp((-edge * 1.9) / Math.sqrt(halvesLeft + 0.6)));
}

// 1打席が終わるたびに呼び、play（royal_match.js の打席の記録）をそのまま返す。いちばん動いた打席を、自軍に良い向きと悪い向きで1つずつ、試合に残す
export function keepKeyPlay(m, play, before, outsAfter) {
  const { inningNum, isOwnBatting, isHome, runs } = play;
  const side = isOwnBatting ? 'team' : 'enemy';
  const score = { ...m.score, [side]: m.score[side] - runs }; // 打席の前の点数
  const after = { bases: outsAfter >= 3 ? [false, false, false] : getRunnerList(m.runners).map(Boolean), outs: outsAfter };
  const was = winChance({ inningNum, isOwnBatting, isHome, lead: score.team - score.enemy, ...before });
  const now = winChance({ inningNum, isOwnBatting, isHome, lead: m.score.team - m.score.enemy, ...after });
  const key = now > was ? 'team' : 'enemy';
  const swing = Math.abs(now - was);
  if (swing > (m.keyPlays?.[key]?.swing ?? 0)) m.keyPlays = { ...m.keyPlays, [key]: { swing, before, score, play: { ...play, pitches: [] } } };
  return play;
}

// 勝った側の一打。引き分けなら、大きく動いた方
export function keyPlayOf({ keyPlays = {}, score }) {
  const { team = null, enemy = null } = keyPlays;
  if (score.team === score.enemy) return (team?.swing ?? 0) >= (enemy?.swing ?? 0) ? team : enemy;
  return score.team > score.enemy ? team : enemy;
}
