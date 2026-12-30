// 試合での活躍の点数。いちばん活躍した人（殊勲）と2番目（敢闘）を決めるために、1打席ごとに足す
const BAT = { homerun: 4, triple: 3, double: 2, single: 1, walk: 0.5 };
const RUN_BATTED_IN = 1.5;
const PITCH = { out: 0.15, strikeout: 0.3, run: -1 }; // 投手は打者の何倍も出番があるので、1つずつは小さくする

const add = (deeds, name, key, points) => {
  const deed = deeds[name] ?? { bat: 0, pitch: 0 };
  return { ...deeds, [name]: { ...deed, [key]: deed[key] + points } };
};

// play は { isOwnBatting, kind, runs, outs, batter, pitcher }。batter と pitcher は自軍の隊員の名前
export function countDeed(deeds = {}, { isOwnBatting, kind, runs, outs, batter, pitcher }) {
  if (isOwnBatting) return batter ? add(deeds, batter, 'bat', (BAT[kind] ?? 0) + runs * RUN_BATTED_IN) : deeds;
  if (!pitcher) return deeds;
  return add(deeds, pitcher, 'pitch', outs * PITCH.out + (kind === 'strikeout' ? PITCH.strikeout : 0) + runs * PITCH.run);
}

// 活躍した順。role は、打つほうと投げるほうの、点の高いほう。点が0以下の人は選ばない
export function rankDeeds({ deeds = {} }) {
  return Object.entries(deeds)
    .map(([name, { bat, pitch }]) => ({ name, points: bat + pitch, role: pitch > bat ? 'pitcher' : 'batter' }))
    .filter(({ points }) => points > 0)
    .sort((a, b) => b.points - a.points);
}
