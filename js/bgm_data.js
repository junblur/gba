// 曲の場所・音量・くり返す範囲。前後に1秒ずつ余分があり、その内側をくり返す。
// isResumed は、止めたあとにまた流すとき、続きから鳴らす曲
// 曲は自作。管楽器の音は FluidR3 GM（Frank Wen、CC BY 3.0）を使った。くわしくは sound/README.md
export const BGM = {
  match: { src: 'sound/bgm_match.m4a?v=e399b534', volume: 0.34, startSec: 1, endSec: 58.3134 },
  late: { src: 'sound/bgm_late.m4a?v=cc911e4a', volume: 0.34, startSec: 1, endSec: 52.2000 },
  final: { src: 'sound/bgm_final.m4a?v=530083f0', volume: 0.34, startSec: 1, endSec: 54.3333 },
  finalLate: { src: 'sound/bgm_final_late.m4a?v=45c3d434', volume: 0.34, startSec: 1, endSec: 49.6076 },
  homeward: { src: 'sound/bgm_homeward.m4a?v=e2bd842e', volume: 0.34, startSec: 1, endSec: 82.9200 },
  camp: { src: 'sound/bgm_camp.m4a?v=a0f68644', volume: 0.21, startSec: 1, endSec: 58.6000, isResumed: true },
  enlist: { src: 'sound/bgm_enlist.m4a?v=43073177', volume: 0.27, startSec: 1, endSec: 65.0000 },
  order: { src: 'sound/bgm_order.m4a?v=d67a8388', volume: 0.23, startSec: 1, endSec: 52.4286 },
  // 好機の曲（チャンステーマ）。どの場面で流すかは chance_tunes.js。fadeSec は、流し始めをはっきりさせるための、短い立ち上がり
  chanceEarly: { src: 'sound/chance_jungle.m4a?v=7128cdde', volume: 0.35, startSec: 1, endSec: 28.4286, fadeSec: 0.15 }, // 密林ノ太鼓
  chanceMiddle: { src: 'sound/chance_call.m4a?v=bbfcfe88', volume: 0.37, startSec: 1, endSec: 26.2632, fadeSec: 0.15 }, // 応答セヨ
  chanceLate: { src: 'sound/chance_waves.m4a?v=ba090f41', volume: 0.33, startSec: 1, endSec: 25.6154, fadeSec: 0.15 }, // 波状攻撃
  chanceBehind: { src: 'sound/chance_reversal.m4a?v=1792c82b', volume: 0.33, startSec: 1, endSec: 26.6000, fadeSec: 0.15 }, // 一打逆転
  chanceHero: { src: 'sound/chance_night.m4a?v=c4fce2d5', volume: 0.36, startSec: 1, endSec: 23.8571, fadeSec: 0.15 }, // 夜襲
  chanceLast: { src: 'sound/chance_charge.m4a?v=092152eb', volume: 0.34, startSec: 1, endSec: 25.3038, fadeSec: 0.15 }, // 突撃ノ譜
  chanceFull: { src: 'sound/chance_galop.m4a?v=1ffc92c6', volume: 0.35, startSec: 1, endSec: 24.7037, fadeSec: 0.15 }, // 天国と地獄
  // 窮地の曲。太鼓だけ。どの場面で流すかは、好機の曲と同じ chance_tunes.js
  pinch: { src: 'sound/pinch_breath.m4a?v=25cd6e6c', volume: 0.66, startSec: 1, endSec: 41.0000, fadeSec: 0.4 }, // 息ヲ殺ス
  pinchLast: { src: 'sound/pinch_steps.m4a?v=619de69f', volume: 0.58, startSec: 1, endSec: 34.1034, fadeSec: 0.4 }, // 迫ル足音
};
// 試合終了の短い曲。頭の0.45秒は、太鼓の音とかさならないための間
export const JINGLES = {
  win: { src: 'sound/jingle_win.m4a?v=527511ae', volume: 0.41 },
  lose: { src: 'sound/jingle_lose.m4a?v=7b5c6331', volume: 0.33 },
};
