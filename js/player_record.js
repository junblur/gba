// 選手の成績。試合のあいだは match.box に1人ずつ数え、試合が終わったら、隊員の record（これまでの合計）に足す。試合の計算には影響しない
const HIT_KINDS = ['single', 'double', 'triple', 'homerun'];
const NO_AT_BAT = ['犠牲飛球', '塀際の犠飛', '送り軽打成功！', '決死軽打成功！']; // 打数に数えない結果
const SAC_FLIES = ['犠牲飛球', '塀際の犠飛'];
const NO_RBI = ['併殺打', '振り逃げ']; // 点が入っても、打点にならない結果
const NINE = 9;
const BATTING = { atBats: 0, hits: 0, doubles: 0, triples: 0, homers: 0, runs: 0, walks: 0, slams: 0, sacs: 0, steals: 0 }; // slams は満塁本塁打、sacs は犠飛、steals は奪塁
const PITCHING = { outs: 0, strikeouts: 0, walks: 0, hits: 0, errors: 0, lost: 0, earned: 0, wins: 0, losses: 0, saves: 0 }; // lost は失点、earned は味方の失策で入った点を除いた自責点

const addTo = (base, before = {}, change = {}) => Object.fromEntries(Object.keys(base).map((key) => [key, (before[key] ?? 0) + (change[key] ?? 0)]));
const withLine = (box, side, name, base, change) => ({ ...box, [side]: { ...box[side], [name]: addTo(base, box[side]?.[name], change) } });

// 1打席ごとに数える。keepsBatter は、奪塁などで打席が終わらなかったとき（投手の、とったアウトだけを数える）
// 勝ち投手と負け投手の候補。リードを奪った時（奪われた時）に投げていた投手。同点になれば、消える。entry は、いまの投手が出てきた時の点差
function followLead(m, flow = { sign: 0, gap: 0, pitcher: null, entry: 0, win: null, lose: null }) {
  if (!m.score || !m.activePitcherName) return flow;
  const gap = m.score.team - m.score.enemy;
  const sign = Math.sign(gap);
  const who = m.activePitcherName;
  return {
    sign, gap, pitcher: who, entry: who === flow.pitcher ? flow.entry : flow.gap,
    win: sign === flow.sign ? flow.win : sign > 0 ? who : null, lose: sign === flow.sign ? flow.lose : sign < 0 ? who : null,
  };
}
const STARTER_OUTS = 15; // 先発が勝ち投手になるのに要るアウト（5回）
const SAVE = { gap: 3, outs: 9 }; // セーブがつく点差。それより大きくても、3回投げきればつく
// 試合が終わったときの、勝ち・負け・セーブのついた投手。{ win, lose, save }
export function decisionsOf({ box, score, starter }) {
  const { flow, pitching = {} } = box ?? {};
  if (!flow || score.team === score.enemy) return { win: null, lose: null, save: null };
  if (score.team < score.enemy) return { win: null, lose: flow.lose, save: null };
  const outsOf = (name) => pitching[name]?.outs ?? 0;
  const others = Object.keys(pitching).filter((name) => name !== starter);
  const win = flow.win === starter && outsOf(starter) < STARTER_OUTS && others.length ? others.reduce((best, name) => (outsOf(name) > outsOf(best) ? name : best)) : flow.win;
  const isSave = flow.pitcher !== win && flow.pitcher !== starter && flow.entry > 0 && (flow.entry <= SAVE.gap || outsOf(flow.pitcher) >= SAVE.outs);
  return { win, lose: null, save: isSave ? flow.pitcher : null };
}

// 奪塁を決めた隊員。打席が終わらないので、notePlay とは別に数える
export function noteSteals(m, names) {
  for (const name of names.filter(Boolean)) m.box = withLine(m.box ?? { batting: {}, pitching: {} }, 'batting', name, BATTING, { steals: 1 });
}

// この試合の、打者と投手の組ごとの対戦（fated.js）
const DUEL = { atBats: 0, hits: 0, homers: 0, strikeouts: 0 };
const duelKey = (batter, pitcher) => `${batter}/${pitcher}`;
export const duelLineOf = (box, batter, pitcher) => addTo(DUEL, box?.duels?.[duelKey(batter, pitcher)]);

// foe は、相手の投手（味方の攻撃）か、相手の打者（味方の守り）の名前
export function notePlay(m, { isOwnBatting, keepsBatter = false, kind, label = '', runs = 0, outs = 0, batter, pitcher, foe }) {
  let box = m.box ?? { batting: {}, pitching: {} };
  const pair = isOwnBatting ? [batter, foe] : [foe, pitcher];
  if (pair.every(Boolean) && !keepsBatter) {
    box = withLine(box, 'duels', duelKey(...pair), DUEL, { atBats: Number(kind !== 'walk' && !NO_AT_BAT.includes(label)), hits: Number(HIT_KINDS.includes(kind)), homers: Number(kind === 'homerun'), strikeouts: Number(kind === 'strikeout') });
  }
  if (m.score) box.flow = followLead(m, box.flow);
  if (!isOwnBatting) {
    m.box = pitcher ? withLine(box, 'pitching', pitcher, PITCHING, {
      outs, hits: Number(HIT_KINDS.includes(kind)), errors: Number(kind === 'error'), lost: runs, earned: kind === 'error' || label === '捕逸' ? 0 : runs, strikeouts: Number(kind === 'strikeout'), walks: Number(kind === 'walk'),
    }) : box;
  } else if (batter && !keepsBatter) {
    m.box = withLine(box, 'batting', batter, BATTING, {
      atBats: Number(kind !== 'walk' && !NO_AT_BAT.includes(label)), hits: Number(HIT_KINDS.includes(kind)), homers: Number(kind === 'homerun'),
      doubles: Number(kind === 'double'), triples: Number(kind === 'triple'), slams: Number(kind === 'homerun' && runs === 4),
      sacs: Number(SAC_FLIES.includes(label)), walks: Number(kind === 'walk'), runs: kind === 'error' || NO_RBI.includes(label) ? 0 : runs,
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
export function keepRecords({ team = [] }, match) {
  const { box } = match;
  const { win, lose, save } = decisionsOf(match);
  for (const member of team) {
    if (box?.batting?.[member.name] || box?.pitching?.[member.name]) member.record = totalOf(member, box);
    for (const [key, name] of [['wins', win], ['losses', lose], ['saves', save]]) if (name === member.name && member.record) member.record.pitching[key] += 1;
  }
}

// 打率は「.308」、10割なら「1.000」。まだ打数がなければ「－」
export const averageText = ({ atBats, hits }) => (atBats === 0 ? '－' : (hits / atBats).toFixed(3).replace(/^0/, ''));
const rate = (value) => value.toFixed(3).replace(/^0/, '');
const basesOf = ({ hits, doubles, triples, homers }) => hits + doubles + triples * 2 + homers * 3;
export const platesOf = ({ atBats, walks, sacs = 0 }) => atBats + walks + sacs;
export const onBaseOf = (line) => (line.hits + line.walks) / platesOf(line); // 出塁率（OBP）。死球は、四球に入っている
export const sluggingOf = (line) => basesOf(line) / line.atBats; // 長打率（SLG）
export const rateText = (value) => (Number.isFinite(value) ? rate(value) : '－');
export const whipOf = ({ hits, walks, outs }) => (hits + walks) / (outs / 3); // 1回に出した走者の数（WHIP）

// 勝利貢献。部隊の勝ちを、どれだけ増やしたか。WAR の考え方を、このゲームの記録だけで計算できるように、簡単にしたもの（守りは入らない）
const WORTH = { single: 0.47, double: 0.77, triple: 1.05, homer: 1.4, walk: 0.31, steal: 0.2, out: -0.25, plate: 0.03 }; // 打席の結果ごとの、点の増え方。plate は、控えの人との差
const BENCH_LOST = 5.2; // 控えの投手が、9回で取られる点
const RUNS_PER_WIN = 10;
export function winsAdded({ batting: b, pitching: p }) {
  const singles = b.hits - b.doubles - b.triples - b.homers;
  const bat = singles * WORTH.single + b.doubles * WORTH.double + b.triples * WORTH.triple + b.homers * WORTH.homer + b.walks * WORTH.walk + b.steals * WORTH.steal + (b.atBats - b.hits) * WORTH.out + platesOf(b) * WORTH.plate;
  return (bat + (p.outs / (NINE * 3)) * BENCH_LOST - p.lost) / RUNS_PER_WIN;
}
export const eraText = ({ outs, earned }) => (outs === 0 ? '－' : ((earned * NINE * 3) / outs).toFixed(2));
