// 闇競蜥蜴のせりふ。島崎の実況・平田の叫び・講評。走る前に、時刻つきで全部決める
import { BETS, FIELD, firstTo, isHit, LIZARDS, NUMBERS, standingAt, TUNE } from './lizard_race.js';
import { VIEW } from './lizard_track.js';

export const say = (who, text) => `<b class="lr-who">${who}</b>「${text}」`;
export const BOSS = '島崎曹長';
export const nameIn = (card, i) => LIZARDS[card.entrants[i]].name;
export const RACE_NAMES = ['飯盒杯', '不眠記念', '大本営ハ関知セズ賞'];
export const RACE_TITLES = ['第一競走', '第二競走', '第三競走'];
export const GROUND_WORDS = {
  dry: '走路は、乾いている。……俺の喉と、同じだ。',
  mud: '走路は、泥濘。足跡が残る。……残らぬ者も、いる。',
  dew: '走路は、夜露。踏むたびに、星が割れる。',
};

// 実況。走る前に、時刻つきで全部並べる。at はレースの中の秒
// [第一, 第二, 第三競走] の順。同じ派遣の中で、同じ文を聞かせない
const LIVE = {
  gate: ['六匹、息をそろえた。……俺もだ。', '六匹とも、昨夜は寝ていない。俺もだ。', '俺も、関知していない。'],
  start: [
    ([a, b, c]) => `出た。先頭${a}、続いて${b}、${c}。一匹、まだ考えている。`,
    ([a, b, c]) => `出た。${a}、${b}、${c}の順。残りは、順番を待っている。`,
    ([a, b, c]) => `出た。${a}が行く、${b}が追う、${c}は見送った。`,
  ],
  three: ['焦るな。焦っているのは俺だ。', '缶が、いい音だ。', 'まばたきは、あとにしろ。'],
  rise: [(n) => `${n}が来る。音がしない。`, (n) => `${n}が上がる。誰にも言うな。`, (n) => `${n}が動いた。俺は見ていた。`],
  still: ['順番は変わらず。仲がいい。', '誰も動かない。動いているのに、だ。', '順番は同じ。気持ちは、違う。'],
  one: [
    ([a, b, c]) => `残り一缶。${a}か${b}か${c}か。息をするな。`,
    ([a, b]) => `残り一缶。先頭${a}、それを${b}が見ている。吸うな、吐くな。`,
    ([a, b, c]) => `残り一缶。${a}、${b}、${c}。三匹とも、俺の知り合いだ。`,
  ],
  close: [(a, b) => `並んだ。${a}、${b}。並んだ。`, (a, b) => `${a}、${b}。舌の長いほうだ。`, (a, b) => `${a}、${b}。数えるな、見ろ。`],
  clear: [(a) => `${a}だ。誰の声も聞いていない。`, (a) => `${a}が離す。追うな、足がつる。`, (a) => `${a}だ。振り向きもしない。`],
  steal: [(a) => `来た、${a}。来た。`, (a) => `${a}が差す。差した。`, (a) => `${a}だ。どこにいた。`],
  goal: [(a) => `一着、${a}。以下五匹、全員いい顔だ。`, (a) => `一着、${a}。握手はしない。手が小さい。`, (a) => `一着、${a}。……今夜は、眠れない。`],
};
export const NEN_LINES = {
  hit: { word: '通ジタ', early: (n) => `もう、届いていた。${n}の、あの脚がそうだ。`, late: (n) => `……届いた。${n}の尻尾が、返事をした。` },
  miss: { word: '空振リ', lines: ['念が、林を抜けていった。猿が振り向いた。', '念が、落ちた。拾うな、レース中だ。', '念は、隣の島に着いた頃だ。'] },
  stray: { word: '思ワヌ方ヘ', early: (n) => `違う。${n}だ。もう、使われていた。`, late: (n) => `違う。それは${n}だ。受け取ってしまった。` },
  none: { word: '無心', lines: ['何も聞こえない。いい静けさだ。', '静かだ。蜥蜴も、そう言っている。', '無心。……俺には、できない。'] },
};
const nenLine = ({ card, effect }, race) => { const { lines, early, late } = NEN_LINES[effect.result]; return lines ? lines[race] : (effect.nen === 'early' ? early : late)(nameIn(card, effect.reached)); };
export const PAUSE_AT = 47; // 「間」に入る場所（コースの%）。二缶の少し手前
const CLOSE_GAP = 0.12; // これより着差（秒）が小さければ、接戦
export const gateLine = (race) => `${RACE_TITLES[race]}、${RACE_NAMES[race]}。${LIVE.gate[race]}`;
// 賭けた蜥蜴の順位。「広」は2匹とも言う
function rankLine(standing, card, picks) {
  const [leader, second] = standing;
  if (picks.length === 0) return `先頭${nameIn(card, leader)}、続いて${nameIn(card, second)}。`;
  if (picks.length === 1 && picks[0] === leader) return `先頭${nameIn(card, leader)}。お前のだ。`;
  const others = standing.filter((i) => picks.includes(i) && i !== leader).map((i) => `${nameIn(card, i)}${NUMBERS[standing.indexOf(i)]}番手`);
  return `先頭${nameIn(card, leader)}。${others.join('、')}。`;
}
// 二缶から一缶の間に、いちばん順位を上げる蜥蜴。同じなら、賭けた蜥蜴を先に呼ぶ
function riserOf(race, picks) {
  const [before, after] = [50, 75].map((place) => standingAt(race, firstTo(race, place)));
  const gain = (i) => before.indexOf(i) - after.indexOf(i) + (picks.includes(i) ? 0.5 : 0);
  const [best] = [...before].sort((a, b) => gain(b) - gain(a));
  return gain(best) >= 1 ? best : null;
}
// 観覧席の声。平田は、声を出すなと言われても出す。[第一, 第二, 第三競走] の順
const CHEERS = {
  near: ['いけるッス！', 'いい位置ッス！', 'このままッス！'],
  far: ['遠いッス……', '後ろッス！ 後ろ！', '寝てないッスか！？'],
  nen: ['念、出てるッスか！？', 'もっと念ッス！', '念、届けッス！'],
  noNen: ['無心って何ッスか！？', '念、いいんスか！？', 'ほんとに無心ッスか！？'],
  hold: ['粘れッス！ 粘れッス！', '逃げろッス！', 'そのままッス！'],
  chase: ['差せッス！ 差せッス！', '走れッス！ 走れッス！', 'まだッス！ まだッス！'],
  hit: ['やったッス！', '当たったッス！', '夢じゃないッス！'],
  miss: ['うそッス……', '目、つぶってたッス', '届かなかったッス……'],
  watch: { three: '速いッス！', last: '全員がんばれッス！', goal: '賭けたかったッス……' },
};
const SCOLD = '……平田、声が出ている。'; // 1派遣に1度、第一競走だけ
const HERO_CRY = '……っ！';
export const isInside = (standing, picks, type) => picks.every((i) => standing.indexOf(i) < BETS[type].within);
// 賭けた蜥蜴が、全部ゴールした時刻。見物なら、勝った蜥蜴の時刻
export const settledAt = ({ times, order }, picks) => Math.max(...(picks.length ? picks : [order[0]]).map((i) => times[i]));
export function voicesOf(run, picks, type, race) {
  const at = (place) => firstTo(run, place);
  const isNear = (place) => isInside(standingAt(run, at(place)), picks, type);
  const isWatching = picks.length === 0;
  const { watch } = CHEERS;
  const lines = isWatching ? [watch.three, null, watch.last, watch.goal] : [
    (isNear(27) ? CHEERS.near : CHEERS.far)[race],
    (run.effect.nen === 'none' ? CHEERS.noNen : CHEERS.nen)[race],
    (isNear(79) ? CHEERS.hold : CHEERS.chase)[race],
    (isHit(type, picks, run.order) ? CHEERS.hit : CHEERS.miss)[race]];
  const spans = [[at(27), at(37)], [at(39), at(PAUSE_AT)], [at(79), at(92)], [settledAt(run, picks) + 0.15, Infinity]];
  return [...lines.map((text, n) => ({ who: 'hirata', text, from: spans[n][0], to: spans[n][1] })).filter(({ text }) => text),
    ...(isWatching ? [] : [{ who: 'hero', text: HERO_CRY, from: at(92), to: settledAt(run, picks) }])];
}
export function cuesOf(run, picks, race) {
  const { card, order, times } = run;
  const name = (i) => nameIn(card, i);
  const at = (place) => firstTo(run, place);
  const standing = (t) => standingAt(run, t);
  const [winner, second] = order;
  const riser = riserOf(run, picks);
  const isClose = times[second] - times[winner] < CLOSE_GAP;
  const isAhead = standing(at(91))[0] === winner;
  const last = isClose ? LIVE.close[race](name(winner), name(second)) : (isAhead ? LIVE.clear : LIVE.steal)[race](name(winner));
  return [
    { at: 0, text: LIVE.start[race](standing(1.4).map(name)) },
    { at: at(25), text: `残り三缶。${rankLine(standing(at(25)), card, picks)}${LIVE.three[race]}`, can: 3 },
    { at: at(PAUSE_AT), text: nenLine(run, race) },
    { at: at(50) + 0.35, text: `残り二缶。${riser === null ? LIVE.still[race] : LIVE.rise[race](name(riser))}${race === 0 ? SCOLD : ''}`, can: 2, canAt: at(50) },
    { at: at(75), text: LIVE.one[race](standing(at(75)).map(name)), can: 1 },
    { at: at(91), text: last },
    { at: times[winner], text: LIVE.goal[race](name(winner)) },
  ];
}
// 念じの画面のことば
export const NEN_WORDS = {
  early: '先に行け、と念じる。……言われなくても行く者に、よく届く。',
  late: 'まだだ、と念じる。……待てる者にだけ、よく届く。',
  pray: '神に頼む。……ここの神は、耳が遠い。だが、力は強い。',
  none: '念じない。……蜥蜴の邪魔をしない。それも、賭けだ。',
};
// 結果のことば
const MARGINS = [[0.08, '舌先'], [0.3, '鼻先'], [0.7, '半身'], [1.4, '一身'], [2.4, '二身']];
export const marginOf = (seconds) => { const bodies = (seconds * (VIEW.course / TUNE.runSeconds)) / 30; return MARGINS.find(([limit]) => bodies < limit)?.[1] ?? '大差'; };
export const clock = (seconds) => `${Math.floor(seconds)}秒${Math.floor((seconds * 100) % 100).toString().padStart(2, '0')}`;
function loseLine(race, type, picks) {
  const worst = Math.max(...picks.map((i) => race.order.indexOf(i)));
  const { within } = BETS[type];
  const gap = race.times[race.order[worst]] - race.times[race.order[within - 1]];
  if (['舌先', '鼻先'].includes(marginOf(gap))) return `${marginOf(gap)}だ。……人は、<em>${marginOf(gap)}の分だけ</em>眠れなくなる`;
  if (race.effect.result === 'stray' && race.order.indexOf(race.effect.reached) < within) return `お前の念は、<em>${nameIn(race.card, race.effect.reached)}</em>が使った。……礼は、言っていたぞ`;
  if (worst === FIELD - 1) return '最下位ではない。……<em>いちばん長く</em>走ったのだ';
  return worst === within ? 'あの背中を、覚えておけ。……次は、<em>もっと遠くに</em>見える' : '負けた者だけが、<em>次の発走</em>を待てる';
}
const SULKS = ['次ッス！ 次があるッス！', 'なぐさめになってないッス……', '……自分も、眠れないッス'];
export function reviewOf({ run: race, race: number, picks, type, prize, stake, isWatching }) {
  if (isWatching) return say(BOSS, '見たな。……では、もう<em>他人ではない</em>');
  const call = { win: 'そこの単勝', place: 'そこの複勝', wide: 'そこの二匹持ち' }[type];
  if (prize === 0) return `${say(BOSS, `${call}。${loseLine(race, type, picks)}`)}<br>${say('平田', SULKS[number])}`;
  const name = nameIn(race.card, race.effect.result === 'hit' ? race.effect.reached : race.order.find((i) => picks.includes(i)));
  const praise = race.effect.result === 'hit' ? `${call}。<em>${name}</em>は、お前の声を覚えた。……名前は、覚えていない` : `${call}。……お前はもう、<em>${name}</em>を忘れられない`;
  return `${say(BOSS, praise)}<br>${say('平田', prize > stake ? '増えたッス！ <em>増えた</em>ッス！' : '当たったのに、増えてないッス……')}`;
}
