// 自軍の隊員のうち、専用の絵を持つ人を決める。相手チームの人物には使わない（相手は duel_view.js がいつも「rival」で描く）。

export const OWN_LOOK = 'own'; // 夏帽の軍服（みんな共通の絵）
const LOOK_BY_ID = { gaspar: 'gaspar', hirata: 'hirata', kuroda: 'kuroda', unique_shortstop: 'unique_shortstop', unique_pitcher: 'unique_pitcher' };

// 名前ではなく id で見分ける。主人公に同じ名前を付けても、専用の絵にはならない
export function lookOf(memberId) {
  return Object.hasOwn(LOOK_BY_ID, memberId ?? '') ? LOOK_BY_ID[memberId] : OWN_LOOK;
}
