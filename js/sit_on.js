// 山張り。打つ前に、直球か変化球のどちらかを待つ。当たれば強い打球が出やすく、外れると打てない。敵も、同じ球ばかり見ると待ってくる。
// 手がかりは、いまの投手が投げた球の数（m.seen）。相手の投手には、その試合だけの球の好みがある。数字はすべてここで調整する
export const SIT_KINDS = { fast: '直球', bend: '変化球' };
const RIGHT = { strikeout: 0.6, hit: 1.25, homer: 1.5 }; // 当たり。もとの割合への倍率
const WRONG = { strikeout: 0.08, hit: 0.76, homer: 0.5 }; // 外れ。strikeout だけは足し分
const LIMIT = { strikeout: 0.55, hit: 0.66, homer: 0.3 };
const FOE = { recent: 8, least: 4, lean: 0.625, often: 0.5, rare: 0.1 }; // 直近の球のうち、かたよりが lean 以上なら often、でなければ rare の割合で待つ
const MIX = 2; // 相手の投手の、直球の好みの幅（1/2倍〜2倍）

export const kindOf = ({ type } = {}) => (type ? 'bend' : 'fast');
export const SIDES = { top: 'enemy', bottom: 'team' }; // 投げている側

// その試合での、相手の投手の直球の好み。試合ごとに違い、試合のあいだは変わらない
export function straightMix(m, name = '') {
  if (m.half !== 'top') return 1;
  const seed = [...`${name}${JSON.stringify(m.enemyFaces ?? '')}`].reduce((sum, letter) => (sum * 31 + letter.codePointAt(0)) % 100003, 7);
  return MIX ** ((seed % 1000) / 500 - 1);
}

// 投げた球を数える。投手が代わったら、数え直す
export function noteBalls(m, name, balls) {
  const side = SIDES[m.half];
  const before = m.seen?.[side];
  const { fast, bend, last } = before?.name === name ? before : { fast: 0, bend: 0, last: [] };
  const kinds = balls.map(kindOf);
  const count = (kind) => kinds.filter((one) => one === kind).length;
  m.seen = { ...m.seen, [side]: { name, fast: fast + count('fast'), bend: bend + count('bend'), last: [...last, ...kinds].slice(-FOE.recent) } };
}
export const seenBalls = (m, name) => (m.seen?.[SIDES[m.half]]?.name === name ? m.seen[SIDES[m.half]] : { fast: 0, bend: 0, last: [] });

// 敵の打者の山張り。最近の球がかたよっているほど、その球を待つ
export function pickFoeSit(m, pitcherName, random = Math.random) {
  const { last } = seenBalls(m, pitcherName);
  const share = last.filter((kind) => kind === 'fast').length / (last.length || 1);
  const isLeaning = last.length >= FOE.least && Math.max(share, 1 - share) >= FOE.lean;
  return random() < (isLeaning ? FOE.often : FOE.rare) ? (share >= 0.5 ? 'fast' : 'bend') : null;
}

// いまの打席の山張り。ねらいがなければ null
export const sitOf = (m) => (m.half === 'top' ? m.sit : m.foeSit) ?? null;

export function bendSit(isRight, { strikeout, hit, homer, walk }) {
  const bent = isRight
    ? { strikeout: strikeout * RIGHT.strikeout, hit: hit * RIGHT.hit, homer: homer * RIGHT.homer }
    : { strikeout: strikeout + WRONG.strikeout, hit: hit * WRONG.hit, homer: homer * WRONG.homer };
  return { ...Object.fromEntries(Object.entries(bent).map(([key, value]) => [key, Math.min(Math.max(LIMIT[key], { strikeout, hit, homer }[key]), value)])), walk };
}

// 打席に効かせる。{ sit（映像用の記録）, rates }
export function useSit(m, pitch, rates, labels) {
  const kind = sitOf(m);
  if (!kind) return { sit: null, rates };
  const isRight = kindOf(pitch) === kind;
  const isOwn = m.half === 'top';
  labels.push(`山張り・${SIT_KINDS[kind]}：${isRight ? '当たり' : '外れ'}`);
  return { sit: { kind, isRight, isOwn }, rates: bendSit(isRight, rates) };
}

// 球が来たときに出す言葉
export const sitWord = ({ kind, isRight, isOwn }) => [
  isOwn ? (isRight ? '読ミ通リ！' : '裏ヲカカレタ…') : isRight ? '読マレタ…' : '裏ヲカイタ！',
  `${isOwn ? '' : '敵は、'}${SIT_KINDS[kind]}を待っていた`,
];
export const isSitGood = ({ isRight, isOwn }) => isRight === isOwn;
