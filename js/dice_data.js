// 賭場のサイコロと、当たり・総取りの音の場所と音量（自動生成。手で直さない。tools/sound/dice.py で作り直す）
export const DICE_SOUNDS = {
  roll: { src: 'sound/dice.m4a?v=d271a7bf', volume: 0.378 },
  settle: { src: 'sound/dice_settle.m4a?v=eea08c7b', volume: 0.300 },
  hit: { src: 'sound/den_hit.m4a?v=973c142c', volume: 0.333 },
  grand: { src: 'sound/den_grand.m4a?v=84e13cd9', volume: 0.467 },
  weak: { src: 'sound/den_weak.m4a?v=27acd6fb', volume: 0.400 },
  seize: { src: 'sound/den_seize.m4a?v=1bd5960d', volume: 0.511 },
};
