// 笑いの場面をいつ見せるか。折れたバット・失策のズッコケ・死球のあやまり。見た目だけで、試合の計算には影響しない。
// 出すぎないように、1試合に見せる回数を決めてある。数字はすべてここで調整する。絵は comic_view.js
import { planField } from './fielding.js';

export const COMIC = {
  bat: { rate: 0.16, max: 2 }, // つまった凡退のうち、バットが折れる割合と、1試合に見せる回数
  blunder: { max: 1 }, // 同じ種類の失策を、1試合に見せる回数
  quirk: { max: 2 }, // 球場の地面のくせで変わったゴロ（甲板の揺れ・穴・氷・見失う球・ぬかるみ・土嚢の柵。くじは park_traits.js）を、大写しで見せる回数
  bump: 0.33, gap: 0.33, // 外野の落球のうち、2人がぶつかる割合と、ゆずり合って間に落ちる割合
};
export const BLUNDER_WORDS = {
  sway: ['グラッ！', 'の前で、球が曲がった！'], hop: ['ボコッ！', 'の頭上へ、球がはねた！'], slip: ['ツルッ！', 'が、氷ですべった！'],
  lost: ['どこだ！？', 'が、球を見失った！'], stuck: ['ベチャッ！', 'の前で、球が泥にうまった！'], crash: ['ボフッ！', 'が、土嚢に突っこんだ！'],
  drop: ['ポカッ！', 'の頭に当たった！'], bump: ['ゴツン！', 'がぶつかった！'], gap: ['ポトッ……', 'が、ゆずり合い！'], tunnel: ['スポーン！', 'の股を抜けた！'], wild: ['アレ〜！', 'の球は、はるか上！'],
};
export const BAT_WORDS = ['バキッ！', '貴重な木材が！'];
const NEXT_TO = { 左: '中', 中: '右', 右: '中' }; // ぶつかる相手
const WEAK_LABELS = ['', 'ゴロの間に進塁'];

// 試合ごとの、見せた回数。試合が替わったら（回が戻ったら）数え直す
export const createComicCounts = () => ({ inning: 0, bat: 0, hit: { true: 0, false: 0 } });
export function countFor(counts, { inningNum }) {
  if (inningNum < counts.inning) return { ...createComicCounts(), inning: inningNum };
  return { ...counts, hit: { ...counts.hit }, inning: inningNum };
}

const canBreak = ({ kind, label = '', bunt, field, wall, home }) => kind === 'out' && !bunt && field && !wall && !home && !field.foul && !field.dive && WEAK_LABELS.includes(label);

// 1度目の死球への、打者の反応。許して一塁へ・投手をにらむ・ひざをついて悶絶する・頭に当たって乱闘寸前になる。同じくらいの割合で出て、同じ打席なら、いつも同じ
const REACTIONS = ['sorry', 'glare', 'agony', 'brawl'];
const reactionOf = ({ batterName = '', inningNum, pitchesBefore = 0 }) => REACTIONS[([...batterName].reduce((sum, letter) => sum + letter.codePointAt(0), 0) + inningNum + pitchesBefore) % REACTIONS.length];

// 打席の記録から、足す場面を決める。{ counts, bat（折れる）, blunder: { kind, at, mate }, sorry: 死球のあと } を返す。sorry は 'sorry'（許して一塁へ）・'glare'（投手をにらむ）・'agony'（悶絶する）・'brawl'（頭に当たって、乱闘寸前。2度目はいつもこれ。絵は brawl_view.js）
export function pickComic(play, before) {
  const counts = countFor(before, play);
  const [, r2 = 0.5, r3 = 0.5] = play.field?.roll ?? [];
  if (play.isHitByPitch) { // 同じ側の打者に2度目を当てると、あやまるだけでは済まない
    counts.hit[play.isOwnBatting] += 1;
    return { counts, sorry: counts.hit[play.isOwnBatting] > 1 ? 'brawl' : reactionOf(play) };
  }
  const quirk = play.field && !play.field.dive && ['single', 'double', 'triple'].includes(play.kind) ? planField(play).quirk : null; // 球場の地面のくせ
  if (quirk && (counts.quirk ?? 0) < COMIC.quirk.max) {
    counts.quirk = (counts.quirk ?? 0) + 1;
    return { counts, blunder: { ...quirk, at: quirk.by } };
  }
  if (quirk) return { counts };
  const { errorAt: at, errorKind } = play.field ?? {};
  if (play.kind === 'error' && at) {
    const mate = NEXT_TO[at];
    const roll = (r2 * 31) % 1;
    const isPair = errorKind === 'drop' && mate && !(play.field.shift === 'five' && [at, mate].includes('中'));
    const kind = isPair && roll < COMIC.bump ? 'bump' : isPair && roll < COMIC.bump + COMIC.gap ? 'gap' : errorKind;
    if ((counts[kind] ?? 0) >= COMIC.blunder.max || !BLUNDER_WORDS[kind]) return { counts };
    counts[kind] = (counts[kind] ?? 0) + 1;
    return { counts, blunder: { kind, at, mate: ['bump', 'gap'].includes(kind) ? mate : null } };
  }
  if (canBreak(play) && counts.bat < COMIC.bat.max && (r3 * 57) % 1 < COMIC.bat.rate) {
    counts.bat += 1;
    return { counts, bat: true };
  }
  return { counts };
}
