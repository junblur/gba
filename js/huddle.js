// 円陣。終盤の攻撃で負けているとき、1試合に1回だけ組める。その回の攻撃が終わるまで、全員の打力が上がる。見た目は huddle_view.js。数字はすべてここで調整する
const FROM_INNING = 7;
export const HUDDLE_GAIN = 15; // 巧打と長打力に足す

const isBehind = ({ score }) => score.team < score.enemy;
export const canHuddle = (m) => !m.done && !m.huddleInning && m.half === 'top' && m.inningNum >= FROM_INNING && isBehind(m);
export const isHuddling = (m) => !m.done && m.half === 'top' && m.huddleInning === m.inningNum;

// 円陣での先頭のせりふ。上から順に見て、負けている点差が gap 以下のもの
const LINES = [{ gap: 1, text: 'あと一点だ！ 追いつくぞ！' }, { gap: 3, text: '逆転するぞ！' }, { gap: Infinity, text: '一点ずつ返すぞ！' }];
export const huddleLine = ({ score }) => LINES.find(({ gap }) => score.enemy - score.team <= gap).text;

// 効き目は、固有の技（unique_moves.js）と同じ仕組みで、inning の回だけ続く
export function startHuddle(m) {
  if (!canHuddle(m)) return m;
  m.huddleInning = m.inningNum;
  m.isHuddleNew = true; // 場面を見せたら消す
  m.moves = [...(m.moves ?? []), { id: 'huddle', name: '円陣', who: '', half: 'top', left: 99, isShared: true, inning: m.inningNum, effect: { meet: HUDDLE_GAIN, power: HUDDLE_GAIN } }];
  return m;
}
