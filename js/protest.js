// 判定への抗議。きわどい判定が味方に不利に出たとき、1試合に1回、「抗議スル」か「コラエル」を選ぶ。判定は変わらず、続く打者の力だけが変わる。
// 絵は protest_view.js。数字はすべてここで調整する
export const PROTEST = { stirred: 0.6, warned: 0.1, gain: 10, calm: 5, batters: 3 }; // 熱意が伝わる・怒られる割合（残りは聞き流される）・抗議とこらえたときの効き目・続く打者の数

// 抗議できる判定か。{ kind, name: 判定を受けた人 }。play は打席、steal は奪塁の記録
export function protestOf(m, { play = null, steal = null }) {
  if (m.done || m.hasProtest) return null;
  if (steal) return steal.isOwnBatting && !steal.isSafe && !steal.isCaught ? { kind: 'steal', name: steal.runner } : null;
  if (!play) return null;
  const { isOwnBatting, judge, home } = play;
  if (judge) return (judge === 'strikeout') === Boolean(isOwnBatting) ? { kind: judge, name: play.batterName } : null; // 見逃し三振・きわどい四球
  return home?.isShown && home.isSafe !== Boolean(isOwnBatting) ? { kind: isOwnBatting ? 'out' : 'safe', name: home.name ?? '走者', ...(home.place ? { place: home.place } : {}) } : null;
}
export const PROTEST_LINES = { strikeout: 'が、見逃し三振', walk: 'に、きわどい四球', out: 'が、本塁でアウト', safe: 'が、本塁でセーフ', steal: 'が、奪塁でアウト' };
export const protestLine = ({ kind, name, place = '本塁' }) => `${name}${PROTEST_LINES[kind].replace('本塁', place)}！`;

const RESULTS = {
  stirred: { title: '熱意、伝ワル！', news: '士気高揚', text: '隊長の熱意に、みんなが燃えた！', isOwn: true },
  ignored: { title: '聞キ流サレタ…' },
  warned: { title: '「退場サセルゾ！」', news: '敵 奮起', text: '球審に怒られた。敵が勢いづいた。', isOwn: false },
  calm: { title: 'グッと、コラエタ', news: '平常心', text: 'いさぎよい態度に、みんなが落ち着いた。', isOwn: true },
};
export const resultTitle = (id) => RESULTS[id].title;
const gainOf = (id) => (id === 'calm' ? PROTEST.calm : PROTEST.gain);

// 選んだ結果を決めて、効き目を入れる。仕組みは固有の技（unique_moves.js）と同じ。回をまたいでも、同じ攻守の続く3人に効く
export function answerProtest(m, isProtesting, random = Math.random) {
  m.hasProtest = true;
  const roll = random();
  const id = !isProtesting ? 'calm' : roll < PROTEST.stirred ? 'stirred' : roll < PROTEST.stirred + PROTEST.warned ? 'warned' : 'ignored';
  const { news, text, isOwn } = RESULTS[id];
  if (!news) return id;
  const gain = gainOf(id);
  const signed = isOwn ? gain : -gain;
  const effect = m.half === 'top' ? { meet: signed, power: signed } : { enemyMeet: -signed, enemyPower: -signed };
  const force = m.half === 'top' === isOwn ? '打力' : '守り';
  m.moves = [...(m.moves ?? []), { id: 'protest', name: news, who: '', half: m.half, left: PROTEST.batters, isShared: true, isMessage: true, effect }];
  m.notices = [...(m.notices ?? []), { title: news, gloss: `${isOwn ? '味方' : '敵'}の力が上がる・${PROTEST.batters}人`, detail: `${force}+${gain}`, text: `${text} 続く${PROTEST.batters}人の打者まで、${isOwn ? '味方' : '敵'}の${force}+${gain}。` }];
  return id;
}
