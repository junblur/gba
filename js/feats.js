// 試合の記録（完封・無安打無得点・猛打賞など）。1試合の成績（match.box。player_record.js）から、達成した人を見つける。
// 試合のあとの「感状」（ui_feats.js）で表彰する。試合の計算には影響しない
const REGULATION_OUTS = 27;
const MAX_MORALE = 15; // いくつ達成しても、増える士気はここまで

const singlesOf = ({ hits, doubles = 0, triples = 0, homers }) => hits - doubles - triples - homers;
// 値うちの高い順。same は、上の記録に含まれるので、一緒には出さないもの
const PITCHING_FEATS = [
  { id: 'perfect', name: '完全試合', gloss: '走者を1人も出さない', rank: 5, morale: 15, isMet: ({ hits, walks, errors, lost }) => hits + walks + errors + lost === 0, text: '敵ヲ一人モ塁ニ出サズ、完全ニ抑ヘ切ル' },
  { id: 'noHit', name: '無安打無得点', gloss: '安打も点も許さない', rank: 4, morale: 10, isMet: ({ hits, lost }) => hits + lost === 0, text: '一本ノ安打モ許サズ、敵ノ攻撃ヲ封ズ' },
  { id: 'shutout', name: '完封勝利', gloss: '1人で投げ切って、無失点', rank: 3, morale: 5, isMet: ({ lost }) => lost === 0, text: '一人デ投ゲ抜キ、敵ニ一点モ与ヘズ' },
];
const BATTING_FEATS = [
  { id: 'cycle', name: '全塁打達成', gloss: '単打・二塁打・三塁打・本塁打を全部打つ', rank: 5, morale: 12, isMet: (line) => singlesOf(line) > 0 && line.doubles > 0 && line.triples > 0 && line.homers > 0, text: '単打、二塁打、三塁打、本塁打ヲ悉ク放ツ' },
  { id: 'homers3', name: '三本塁打', gloss: '1試合に3本以上', rank: 5, morale: 12, isMet: ({ homers }) => homers >= 3, text: '一試合ニ三度、柵ノ彼方ヘ撃チ込ム' },
  { id: 'slam', name: '満塁本塁打', gloss: '一振りで4点', rank: 4, morale: 6, isMet: ({ slams = 0 }) => slams > 0, text: '満塁ノ好機ニ、一撃四点ヲ挙グ' },
  { id: 'homers2', name: '二本塁打', gloss: '1試合に2本', rank: 3, morale: 5, isMet: ({ homers }) => homers === 2, text: '一試合ニ二度、本塁打ヲ放ツ' },
  { id: 'hits5', name: '五安打', gloss: '1試合に5本以上', rank: 4, morale: 8, isMet: ({ hits }) => hits >= 5, text: '五度敵陣ヲ破リ、安打ノ山ヲ築ク' },
  { id: 'hits3', name: '猛打賞', gloss: '1試合に安打3本以上', rank: 2, morale: 3, isMet: ({ hits }) => hits >= 3 && hits < 5, text: '三度敵陣ヲ破リ、打線ヲ牽引ス' },
  { id: 'runs5', name: '五打点', gloss: '1試合に5打点以上', rank: 3, morale: 5, isMet: ({ runs }) => runs >= 5, text: '一人デ五点以上ヲ叩キ出ス' },
];
const STRIKEOUTS = { id: 'strikeouts10', name: '二桁奪三振', gloss: '三振を10個以上奪う', rank: 3, morale: 5, text: '十以上ノ敵ヲ三振ニ斬ル' };
const SAYONARA = { id: 'sayonara', name: 'サヨナラ打', gloss: '最後の一打で勝利', rank: 4, morale: 8, text: '最終ノ一撃ヲ以テ、勝敗ヲ決ス' };

export const FEATS = Object.fromEntries([...PITCHING_FEATS, ...BATTING_FEATS, STRIKEOUTS, SAYONARA].map(({ isMet: _isMet, ...feat }) => [feat.id, feat]));

// 達成した記録を、値うちの高い順に返す。[{ id, name（隊員） }]
export function featsOf({ box, score, sayonaraBy = null }) {
  if (!box) return [];
  const found = [];
  const pitchers = Object.entries(box.pitching);
  const [ace, line] = pitchers[0] ?? [];
  if (pitchers.length === 1 && score.team > score.enemy && line.outs >= REGULATION_OUTS) {
    const feat = PITCHING_FEATS.find(({ isMet }) => isMet(line));
    if (feat) found.push({ id: feat.id, name: ace });
  }
  pitchers.filter(([, { strikeouts }]) => strikeouts >= 10).forEach(([name]) => found.push({ id: STRIKEOUTS.id, name }));
  if (sayonaraBy) found.push({ id: SAYONARA.id, name: sayonaraBy });
  Object.entries(box.batting).forEach(([name, batting]) => BATTING_FEATS.filter(({ isMet }) => isMet(batting)).forEach(({ id }) => found.push({ id, name })));
  return found.sort((a, b) => FEATS[b.id].rank - FEATS[a.id].rank);
}

// 記録で増える士気
export const featMorale = (feats = []) => Math.min(MAX_MORALE, feats.reduce((sum, { id }) => sum + FEATS[id].morale, 0));

// 試合の途中で達成した、打者の記録と二桁奪三振を、紙で知らせる。1つの記録は1回だけ
export function announceFeats(m) {
  if (m.done) return;
  const keyOf = ({ id, name }) => `${id}/${name}`;
  const fresh = featsOf({ box: m.box, score: { team: 0, enemy: 0 } }).filter((feat) => !m.announced?.includes(keyOf(feat)));
  if (fresh.length === 0) return;
  m.announced = [...(m.announced ?? []), ...fresh.map(keyOf)];
  m.notices = [...(m.notices ?? []), ...fresh.map(({ id, name }) => ({ title: FEATS[id].name, gloss: FEATS[id].gloss, detail: name, text: `${name}が、${FEATS[id].name}を達成した！`, isShown: false }))];
}

// 隊員ごとの、これまでに達成した回数。試合を片づけるときに1回だけ呼ぶ
export function keepFeats({ team = [] }, feats = []) {
  for (const { id, name } of feats) {
    const member = team.find((one) => one.name === name);
    if (member) member.feats = { ...member.feats, [id]: (member.feats?.[id] ?? 0) + 1 };
  }
}
