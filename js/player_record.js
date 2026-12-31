// 選手の成績。試合のあいだは match.box に1人ずつ数え、試合が終わったら、隊員の record（これまでの合計）に足す。試合の計算には影響しない
const HIT_KINDS = ['single', 'double', 'triple', 'homerun'];
const NO_AT_BAT = ['犠牲飛球', '塀際の犠飛', '送り軽打成功！', '決死軽打成功！']; // 打数に数えない結果
const NO_RBI = ['併殺打', '振り逃げ']; // 点が入っても、打点にならない結果
const NINE = 9;
const BATTING = { atBats: 0, hits: 0, doubles: 0, triples: 0, homers: 0, runs: 0, walks: 0, slams: 0 }; // slams は満塁本塁打
const PITCHING = { outs: 0, strikeouts: 0, walks: 0, hits: 0, errors: 0, lost: 0, earned: 0 }; // lost は失点、earned は味方の失策で入った点を除いた自責点

const addTo = (base, before = {}, change = {}) => Object.fromEntries(Object.keys(base).map((key) => [key, (before[key] ?? 0) + (change[key] ?? 0)]));
const withLine = (box, side, name, base, change) => ({ ...box, [side]: { ...box[side], [name]: addTo(base, box[side]?.[name], change) } });

// 1打席ごとに数える。keepsBatter は、奪塁などで打席が終わらなかったとき（投手の、とったアウトだけを数える）
export function notePlay(m, { isOwnBatting, keepsBatter = false, kind, label = '', runs = 0, outs = 0, batter, pitcher }) {
  const box = m.box ?? { batting: {}, pitching: {} };
  if (!isOwnBatting) {
    m.box = pitcher ? withLine(box, 'pitching', pitcher, PITCHING, {
      outs, hits: Number(HIT_KINDS.includes(kind)), errors: Number(kind === 'error'), lost: runs, earned: kind === 'error' || label === '捕逸' ? 0 : runs, strikeouts: Number(kind === 'strikeout'), walks: Number(kind === 'walk'),
    }) : box;
  } else if (batter && !keepsBatter) {
    m.box = withLine(box, 'batting', batter, BATTING, {
      atBats: Number(kind !== 'walk' && !NO_AT_BAT.includes(label)), hits: Number(HIT_KINDS.includes(kind)), homers: Number(kind === 'homerun'),
      doubles: Number(kind === 'double'), triples: Number(kind === 'triple'), slams: Number(kind === 'homerun' && runs === 4),
      walks: Number(kind === 'walk'), runs: kind === 'error' || NO_RBI.includes(label) ? 0 : runs,
    });
  }
}

// これまでの合計に、いまの試合の分を足したもの。どちらもなければ、全部0
export function totalOf(member, box = null) {
  const { games = 0, batting, pitching } = member?.record ?? {};
  const [bat, pitch] = [box?.batting?.[member?.name], box?.pitching?.[member?.name]];
  const far = Math.max(member?.record?.far ?? 0, box?.far?.[member?.name] ?? 0); // いちばん遠くへ飛ばした本塁打（homer_far.js）
  return { ...(far ? { far } : {}), games: games + Number(Boolean(bat || pitch)), batting: addTo(BATTING, batting, bat), pitching: addTo(PITCHING, pitching, pitch) };
}

// 試合に出た隊員だけに足す。試合を片づけるときに1回だけ呼ぶ
export function keepRecords({ team = [] }, { box }) {
  for (const member of team) {
    if (box?.batting?.[member.name] || box?.pitching?.[member.name]) member.record = totalOf(member, box);
  }
}

// 打率は「.308」、10割なら「1.000」。まだ打数がなければ「－」
export const averageText = ({ atBats, hits }) => (atBats === 0 ? '－' : (hits / atBats).toFixed(3).replace(/^0/, ''));
export const eraText = ({ outs, earned }) => (outs === 0 ? '－' : ((earned * NINE * 3) / outs).toFixed(2));
