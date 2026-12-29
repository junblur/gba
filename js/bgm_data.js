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
};
// 試合終了の短い曲。頭の0.45秒は、太鼓の音とかさならないための間
export const JINGLES = {
  win: { src: 'sound/jingle_win.m4a?v=527511ae', volume: 0.41 },
  lose: { src: 'sound/jingle_lose.m4a?v=7b5c6331', volume: 0.33 },
};
