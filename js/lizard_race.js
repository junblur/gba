// 闇競蜥蜴の計算。12匹の蜥蜴、出走表、掛け率、念じ、レースの進み方。画面には触らない（決まりは9章）
// 種（seed）と念じが同じなら、いつも同じ結果になる。だから、途中で閉じても、とばしても、着順は変わらない
// 調整したいときは、まずこの TUNE の数字を変える
export const TUNE = {
  runSeconds: 15.5,            // 走る長さ（秒）
  apt: 0.55, mood: 0.4,         // 走路の適性・調子の効き目（速さの%）
  form: 1.8, wobble: 2.8,      // 当日の見えない力・区間ごとのむら（速さの%）
  publicSense: 0.7,           // 掛け率が、適性と調子をどこまで織りこむか（小さいほど、見抜いた人が得）
  back: { win: 0.82, place: 0.76, wide: 0.82 }, // 掛け率に戻す割合
  odds: { win: [2, 20], place: [1.5, 6], wide: [2, 15] },
  trials: 800,                 // 掛け率を出すために走らせる回数
  nen: { push: 1.5, pray: 3.6 }, // 念じが通じたとき、半分の区間で伸びる速さ（%）
  tipNoise: 1.4,               // 平田の印の、外れやすさ
};
export const mulberry = (seed) => { let a = seed | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const swing = (random) => random() + random() + random() - 1.5; // 0を中心にした、なだらかなばらつき
const shuffled = (list, random) => list.map((item) => ({ item, key: random() })).sort((a, b) => a.key - b.key).map(({ item }) => item);

export const STYLES = { // bias は、4つの区間の速さの偏り（%）。合計はほぼ0
  lead: { name: '先駆ケ', bias: [6.4, 2.4, -2.2, -6.3] },
  chase: { name: '追随', bias: [2.4, 1.0, -0.8, -2.5] },
  lurk: { name: '伏兵', bias: [-2.6, -1.4, 1.5, 2.7] },
  tail: { name: '殿', bias: [-6.0, -2.6, 2.4, 6.6] },
};
export const GROUNDS = { dry: '乾き', mud: '泥濘', dew: '夜露' };
export const APTS = { 1: '合', 0: '並', '-1': '否' };
export const MOODS = [{ text: '気炎', power: 2 }, { text: '快調', power: 1 }, { text: '尋常', power: 0 }, { text: '沈滞', power: -1 }, { text: '仮眠中', power: -2 }];
const MOOD_STEPS = [0.12, 0.35, 0.65, 0.88, 1];
// apt は [乾き, 泥濘, 夜露]。base は地力
export const LIZARDS = [
  { id: 'hofuku', name: '匍匐丸', shape: 'slim', style: 'lurk', apt: [0, 1, -1], base: 0.4, word: 'あいつは、地面を信じている。信じすぎて、ときどき止まる。' },
  { id: 'deinei', name: '泥濘号', shape: 'stout', style: 'tail', apt: [-1, 1, 0], base: 0.4, word: 'あいつは雨の夜に生まれた。晴れの日は、走る理由がない。' },
  { id: 'tama', name: '弾除ケ', shape: 'frill', style: 'lead', apt: [1, 0, -1], base: 0.4, word: 'あいつは、自分の影から逃げている。だから速い。' },
  { id: 'zanpan', name: '残飯王', shape: 'stout', style: 'chase', apt: [0, 0, 1], base: -0.4, word: 'あいつは腹で走る。満ちたら、終わりだ。' },
  { id: 'haya', name: '早合点', shape: 'horn', style: 'lead', apt: [1, -1, 0], base: 0.4, word: 'あいつは、まだ鳴っていない合図を聞いている。' },
  { id: 'yonaki', name: '夜鳴キ', shape: 'frill', style: 'lurk', apt: [-1, 0, 1], base: 0.4, word: 'あいつは、夜にしか名前を呼ばせない。昼は、よその蜥蜴だ。' },
  { id: 'karagenki', name: '空元気', shape: 'slim', style: 'lead', apt: [0, 1, 0], base: -0.4, word: 'あいつは最初だけ速い。……最初だけでも、速いのだ。' },
  { id: 'tomawari', name: '遠回リ', shape: 'horn', style: 'tail', apt: [1, 0, 0], base: 0, word: 'あいつは近道を知っている。知っていて、行かない。' },
  { id: 'nurenezumi', name: '濡レ鼠', shape: 'slim', style: 'chase', apt: [-1, 1, 1], base: 0, word: '名は鼠だが、蜥蜴だ。本人には、まだ言っていない。' },
  { id: 'nabezoko', name: '鍋ノ底', shape: 'stout', style: 'lurk', apt: [1, -1, 0], base: 0, word: 'あいつは焦げている。だが、火が消えたことは一度もない。' },
  { id: 'okitegami', name: '置手紙', shape: 'slim', style: 'chase', apt: [0, -1, 1], base: 0.6, word: 'あいつは、いつも黙っていなくなる。だいたい、先頭にいる。' },
  { id: 'inokori', name: '居残リ', shape: 'horn', style: 'tail', apt: [0, 0, 1], base: -0.4, word: 'あいつは、全員が帰ったあとに本気を出す。' },
];
export const NUMBERS = '一二三四五六';
export const GROUND_IDS = Object.keys(GROUNDS);
export const aptOf = (id, ground) => LIZARDS[id].apt[GROUND_IDS.indexOf(ground)];
export const BETS = {
  win: { label: '単', rule: '1着', full: '1着を当てる', picks: 1, within: 1 },
  place: { label: '複', rule: '2着まで', full: '2着までに入れば当たり', picks: 1, within: 2 },
  wide: { label: '広', rule: '2匹とも3着まで', full: '選んだ2匹が、どちらも3着まで', picks: 2, within: 3 },
};
export const NENS = {
  early: { name: '先ンジヨ', note: '前半に伸びる', segments: [0, 1], push: 'push', suits: ['lead', 'chase'], rates: [0.5, 0.3, 0.2] },
  late: { name: '溜メヨ', note: '後半に伸びる', segments: [2, 3], push: 'push', suits: ['lurk', 'tail'], rates: [0.5, 0.3, 0.2] },
  pray: { name: '神頼ミ', note: '後半に大きく伸びる', segments: [2, 3], push: 'pray', suits: [], rates: [0.25, 0.5, 0.25] },
  none: { name: '無心', note: '何も起きない', segments: [], push: null, suits: [], rates: null },
};
const SUITED_RATES = [0.65, 0.21, 0.14];
export const SEGMENTS = 4;
const PLAIN = 100 / SEGMENTS;

// ---- 1レースの出走表。entrants は LIZARDS の番号を枠順に並べたもの ----
const rollMood = (random) => { const r = random(); return MOOD_STEPS.findIndex((limit) => r < limit); };
const powerOf = ({ entrants, moods, ground }, i, sense = 1) => LIZARDS[entrants[i]].base + sense * (aptOf(entrants[i], ground) * TUNE.apt + MOODS[moods[i]].power * TUNE.mood);
// 区間ごとの速さ（1秒に進む%）
function speedsOf(card, seed, sense = 1) {
  const random = mulberry(seed);
  return card.entrants.map((id, i) => {
    const day = powerOf(card, i, sense) + swing(random) * TUNE.form;
    return STYLES[LIZARDS[id].style].bias.map((bias) => (100 / TUNE.runSeconds) * (1 + (day + bias + swing(random) * TUNE.wobble) / 100));
  });
}
const timeOf = (speeds) => speeds.reduce((sum, v) => sum + PLAIN / v, 0);
const orderOf = (times) => times.map((_, i) => i).sort((a, b) => times[a] - times[b]);
export const isHit = (type, picks, order) => picks.every((i) => order.indexOf(i) < BETS[type].within);

// 掛け率。念じなしで何百回も走らせた割合から出す
function oddsOf(card, seed) {
  const orders = Array.from({ length: TUNE.trials }, (_, n) => orderOf(speedsOf(card, seed + n * 7919, TUNE.publicSense).map(timeOf)));
  const rate = (type, picks) => {
    const chance = (orders.filter((order) => isHit(type, picks, order)).length + 2) / (TUNE.trials + 8);
    const [low, high] = TUNE.odds[type];
    const fine = type === 'place' ? 2 : 1; // 複だけ0.5刻み。受け取るときに端数を切り捨てる
    return Math.max(low, Math.min(high, Math.round((TUNE.back[type] / chance) * fine) / fine));
  };
  const all = card.entrants.map((_, i) => i);
  return { win: all.map((i) => rate('win', [i])), place: all.map((i) => rate('place', [i])), wide: all.map((i) => all.map((j) => (i === j ? null : rate('wide', [i, j])))) };
}
// 平田の印。大きなあてずっぽうが混じるので、よく外れる
const TIP_MARKS = ['◎', '○', '▲', '△'];
function tipsOf(card, seed) {
  const random = mulberry(seed);
  const guess = card.entrants.map((_, i) => powerOf(card, i) + swing(random) * 2 * TUNE.tipNoise);
  const order = card.entrants.map((_, i) => i).sort((a, b) => guess[b] - guess[a]);
  return card.entrants.map((_, i) => TIP_MARKS[order.indexOf(i)] ?? '');
}
function cardOf(entrants, ground, seed) {
  const random = mulberry(seed + 11);
  const base = { entrants, ground, seed, moods: entrants.map(() => rollMood(random)) };
  return { ...base, odds: oddsOf(base, seed + 5), tips: tipsOf(base, seed + 23) };
}
// 1派遣の番組。1・2レースで12匹が1回ずつ、3レースは全体から6匹
export const FIELD = 6;
export function programOf(seed, ground = GROUND_IDS[Math.floor(mulberry(seed + 3)() * GROUND_IDS.length)]) {
  const random = mulberry(seed);
  const all = LIZARDS.map((_, i) => i);
  const first = shuffled(all, random);
  return { ground, cards: [first.slice(0, FIELD), first.slice(FIELD), shuffled(all, random).slice(0, FIELD)].map((entrants, n) => cardOf(entrants, ground, seed + (n + 1) * 100003)) };
}

// ---- 念じ ----
export const nenRates = (card, nen, target) => (NENS[nen].suits.includes(LIZARDS[card.entrants[target]].style) ? SUITED_RATES : NENS[nen].rates);
function resolveNen(card, nen, picks) {
  if (nen === 'none' || picks.length === 0) return { nen: 'none', result: 'none', target: null, reached: null };
  const random = mulberry(card.seed ^ 0x5bd1e995);
  const target = picks[Math.floor(random() * picks.length)]; // 「広」は、どちらに届くかわからない
  const [hit, miss] = nenRates(card, nen, target);
  const roll = random();
  if (roll < hit) return { nen, result: 'hit', target, reached: target };
  if (roll < hit + miss) return { nen, result: 'miss', target, reached: null };
  const others = card.entrants.map((_, i) => i).filter((i) => !picks.includes(i));
  return { nen, result: 'stray', target, reached: others[Math.floor(random() * others.length)] };
}
// 走る前に、レースのすべてが決まる。とばしても結果は同じ
export function runRace(card, nen, picks) {
  const effect = resolveNen(card, nen, picks);
  const { segments, push } = NENS[effect.nen];
  const speeds = speedsOf(card, card.seed).map((list, i) => (i === effect.reached ? list.map((v, n) => (segments.includes(n) ? v * (1 + TUNE.nen[push] / 100) : v)) : list));
  const times = speeds.map(timeOf);
  return { card, effect, speeds, times, order: orderOf(times) };
}
// t 秒のときの位置（0〜100。ゴールのあとも少し流れる）
export function placeAt(speeds, t) {
  const goal = timeOf(speeds);
  if (t >= goal) return 100 + 5 * (1 - Math.exp(-(t - goal) * speeds[SEGMENTS - 1] / 5));
  const walk = speeds.reduce(({ left, at }, v) => { const used = Math.min(left, PLAIN / v); return { left: left - used, at: at + used * v }; }, { left: Math.max(0, t), at: 0 });
  return walk.at;
}
// ある位置を、だれかが最初に通る時刻
const timeTo = (speeds, place) => speeds.reduce(({ left, t }, v) => { const part = Math.min(left, PLAIN); return { left: left - part, t: t + part / v }; }, { left: place, t: 0 }).t;
export const firstTo = (race, place) => Math.min(...race.speeds.map((speeds) => timeTo(speeds, place)));
export const standingAt = (race, t) => race.speeds.map((speeds, i) => ({ i, at: t >= race.times[i] ? 1000 - race.times[i] : placeAt(speeds, t) })).sort((a, b) => b.at - a.at).map(({ i }) => i);
