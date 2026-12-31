// 助っ人部隊。物語を進めていなくても、すぐ対戦できるように貸し出す。強さは、相手に合わせる
import { ensureBench } from './bench.js';
import { createHeroAndTeam, ensureNineMembers } from './flow.js';
import { encodeTeam } from './team_code.js';

export const HELPER_NAME = '助っ人部隊';
const RAISED = ['meet', 'power', 'speed', 'arm', 'defense', 'errorAvoid', 'control', 'staminaStat'];
const SPEED_SHARE = 0.25; // 球速は、能力1つぶんの上がり方を小さくする
// 物語の6試合の相手（週）と、ほかの人の部隊に合わせた、能力の上げ方。勝ったり負けたりになる強さ（最後の相手だけは、手ごわい）
export const HELPER_LEVELS = { 16: -3, 40: 9, 76: 17, 104: 42, 156: 49, 200: 72 };
const GUEST_LEVEL = 34;

export function helperCode(week = null) {
  const level = HELPER_LEVELS[week] ?? GUEST_LEVEL;
  const { team } = ensureBench(ensureNineMembers({ team: createHeroAndTeam('前田', '遊') }));
  const raise = (member) => ({
    ...member, ...Object.fromEntries(RAISED.filter((key) => typeof member[key] === 'number').map((key) => [key, Math.min(95, member[key] + level)])),
    ...(member.speedKmh ? { speedKmh: Math.min(155, Math.round(member.speedKmh + level * SPEED_SHARE)) } : {}),
  });
  return encodeTeam({ team: team.map(raise) });
}
