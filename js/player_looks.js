// 自軍の隊員が使う絵を決める。専用の絵を持つ人、補充兵、そのほか（主人公など）に分かれる。相手チームの人物には使わない（相手は duel_view.js がいつも「rival」で描く）。

import { mixedLookOf } from './mixed_looks.js';

export const OWN_LOOK = 'own'; // 夏帽の軍服（主人公の絵。専用の絵がない人も使う）
export const RECRUIT_LOOK = 'recruit'; // 補充兵の全員が使う絵
const LOOK_BY_ID = { gaspar: 'gaspar', hirata: 'hirata', kuroda: 'kuroda', saeki: 'saeki', washio: 'washio', hayase: 'hayase', teim: 'teim', touji: 'touji', akai_1: 'akai_1', akai_2: 'akai_2', akai_3: 'akai_3', unique_shortstop: 'unique_shortstop', unique_pitcher: 'unique_pitcher' };
const RECRUIT_ID = /^(mob|bench)_/; // 足りない分の補充兵（flow.js）と、ベンチの控え（bench.js）

// 名前ではなく id で見分ける。主人公に同じ名前を付けても、専用の絵にはならない
export function lookOf(memberId) {
  if (Object.hasOwn(LOOK_BY_ID, memberId ?? '')) return LOOK_BY_ID[memberId];
  const mixed = mixedLookOf(memberId); // 選抜隊に入った、ほかの部隊の選手
  if (mixed) return mixed;
  return RECRUIT_ID.test(memberId ?? '') ? RECRUIT_LOOK : OWN_LOOK;
}
