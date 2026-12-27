// 戦闘機が墜落する音の場所と音量（自動生成。手で直さない。tools/sound/crash.py で作り直す）
export const EMBERS_LOOP = { startSec: 1, endSec: 7 }; // 残り火の音をくり返す範囲
export const CRASH_SOUNDS = {
  dive: { src: 'sound/crash_dive.m4a?v=b39c7a03', volume: 0.667 },
  away: { src: 'sound/crash_away.m4a?v=3b80320f', volume: 0.333 },
  creak: { src: 'sound/crash_creak.m4a?v=39969094', volume: 0.178 },
  embers: { src: 'sound/crash_embers.m4a?v=3dd2e2f2', volume: 0.244 },
};
