// 球種と球速。球の曲がり方、1球ごとの球種と速さの決め方、三振・安打への効き目を持つ。
// bend は、いちばん大きいところでの曲がりの量（ドット。x は右が正、y は下が正）。late が大きいほど、打者の近くで急に曲がる。
// sway があると、途中で左右にゆれる。向きは、投手の後ろから見た右投げ
import { UNTRAINED } from './member_stats.js';

const STRAIGHT = { name: '直球', gloss: '', speed: 1, bend: null };
// way は曲がる向き（WAYS）。kin は、もとになった基本の球（フォームの得意・苦手は、もとの球と同じ）。kin のない6球が基本の球で、初めの素質や得手で持つのは、この6球だけ。
// effect は、打席の決め球になったときの効き目。k（三振）・hit（安打）は確率への足し引き、homer（本塁打）・dp（併殺）は倍率。レベルが高いほど強く効く。note は、育成の画面に出す持ち味
export const WAYS = { side: '横に曲がる球', curve: '曲がり落ちる球', drop: '真下に落ちる球', sink: '沈む球', jam: '食い込む球' };
export const PITCH_TYPES = {
  カーブ: { name: '曲球', gloss: 'カーブ', way: 'curve', speed: 0.8, bend: { x: -9, y: 30, late: 2 }, effect: { k: 0.01, hit: -0.004 }, note: '三振と凡打をほどよく取る' },
  スライダー: { name: '滑球', gloss: 'スライダー', way: 'side', speed: 0.89, bend: { x: -30, y: 4, late: 4 }, effect: { k: 0.02, hit: -0.004 }, note: '三振が増える' },
  フォーク: { name: '落球', gloss: 'フォーク', way: 'drop', speed: 0.9, bend: { x: 0, y: 28, late: 8 }, effect: { k: 0.04, hit: -0.004, homer: 1.12 }, note: '三振が最も増える。長打に注意' },
  シュート: { name: '逃球', gloss: 'シュート', way: 'jam', speed: 0.95, bend: { x: 28, y: 4, late: 4 }, effect: { homer: 0.85, dp: 1.15 }, note: '詰まらせて、長打を防ぐ' },
  シンカー: { name: '沈球', gloss: 'シンカー', way: 'sink', speed: 0.88, bend: { x: 14, y: 27, late: 4 }, effect: { hit: -0.004, homer: 0.9, dp: 1.2 }, note: 'ゴロを打たせる' },
  チェンジアップ: { name: '緩球', gloss: 'チェンジアップ', way: 'drop', speed: 0.77, bend: { x: 0, y: 14, late: 2 }, effect: { hit: -0.012, homer: 1.05 }, note: '緩急で、安打を減らす' },
  カットボール: { name: '切球', gloss: 'カットボール', kin: 'スライダー', way: 'side', speed: 0.95, bend: { x: -14, y: 3, late: 8 }, effect: { k: -0.008, hit: -0.012, homer: 0.92 }, note: '芯を外して、凡打にする' },
  スローカーブ: { name: '遅曲球', gloss: 'スローカーブ', kin: 'カーブ', way: 'curve', speed: 0.68, bend: { x: -12, y: 42, late: 2 }, effect: { k: 0.012, hit: -0.012, homer: 1.12 }, note: '大きな緩急。長打に注意' },
  ドロップ: { name: '垂球', gloss: 'ドロップ', kin: 'カーブ', way: 'curve', speed: 0.82, bend: { x: -1, y: 38, late: 3 }, effect: { k: 0.028, homer: 1.05 }, note: '縦に割れて、三振が増える' },
  SFF: { name: '速落球', gloss: 'SFF', kin: 'フォーク', way: 'drop', speed: 0.94, bend: { x: 0, y: 17, late: 10 }, effect: { k: 0.018, hit: -0.006, dp: 1.12 }, note: '三振もゴロも取れる' },
  スローシンカー: { name: '遅沈球', gloss: 'スローシンカー', kin: 'シンカー', way: 'sink', speed: 0.72, bend: { x: 18, y: 34, late: 2 }, effect: { k: 0.01, hit: -0.012, homer: 1.08 }, note: '泳がせて、安打を減らす' },
  サークルチェンジ: { name: '輪緩球', gloss: 'サークルチェンジ', kin: 'チェンジアップ', way: 'sink', speed: 0.78, bend: { x: 15, y: 17, late: 3 }, effect: { hit: -0.008, dp: 1.15 }, note: '間を外して、ゴロを打たせる' },
  ツーシーム: { name: '微逃球', gloss: 'ツーシーム', kin: 'シュート', way: 'jam', speed: 0.97, bend: { x: 13, y: 4, late: 8 }, effect: { k: -0.01, hit: -0.006, homer: 0.85, dp: 1.2 }, note: '速いまま動き、打ち損じを誘う' },
  シンキングファスト: { name: '沈速球', gloss: 'シンキングファスト', kin: 'シュート', way: 'jam', speed: 0.96, bend: { x: 9, y: 15, late: 8 }, effect: { k: -0.015, homer: 0.8, dp: 1.4 }, note: '併殺を取りやすい。三振は減る' },
  // 特別な球（isSpecial）。経験点では覚えられず、教わって覚える（special_balls.js）。覚えたあとは、ほかの球と同じように経験点で伸ばせる
  高速スライダー: { name: '速滑球', gloss: '高速スライダー', isSpecial: true, kin: 'スライダー', speed: 0.95, bend: { x: -34, y: 4, late: 7 }, effect: { k: 0.045, hit: -0.018 }, note: '速いまま鋭く滑り、三振を取る' },
  ナックルカーブ: { name: '爪曲球', gloss: 'ナックルカーブ', isSpecial: true, kin: 'カーブ', speed: 0.86, bend: { x: -7, y: 38, late: 7 }, effect: { k: 0.05, hit: -0.016 }, note: '打者の手元で、急に落ちる' },
  ナックル: { name: '揺球', gloss: 'ナックル', isSpecial: true, kin: 'チェンジアップ', speed: 0.7, bend: { x: 0, y: 16, late: 2, sway: 14 }, effect: { k: 0.02, hit: -0.024, homer: 1.1 }, note: 'ゆらゆら揺れて、芯に当たらない' },
  高速シンカー: { name: '速沈球', gloss: '高速シンカー', isSpecial: true, kin: 'シンカー', speed: 0.95, bend: { x: 19, y: 30, late: 7 }, effect: { k: 0.01, hit: -0.016, homer: 0.8, dp: 1.4 }, note: '速いまま沈み、ゴロの山を築く' },
  高速シュート: { name: '速逃球', gloss: '高速シュート', isSpecial: true, kin: 'シュート', speed: 0.98, bend: { x: 32, y: 4, late: 7 }, effect: { k: 0.01, hit: -0.018, homer: 0.65, dp: 1.2 }, note: '懐をえぐり、長打を許さない' },
  昇球: { name: '昇球', gloss: '浮き上がる直球', isSpecial: true, kin: '直球', speed: 1, bend: { x: 0, y: -24, late: 5 }, effect: { k: 0.07, hit: -0.018, homer: 1.12 }, note: '浮き上がり、空振りを取る。長打に注意' },
};
export const BASIC_BALLS = Object.keys(PITCH_TYPES).filter((id) => !PITCH_TYPES[id].kin);
export const SPECIAL_BALLS = Object.keys(PITCH_TYPES).filter((id) => PITCH_TYPES[id].isSpecial);
export const kinOf = (id) => PITCH_TYPES[id]?.kin ?? id;
export const pitchTypeOf = (id) => PITCH_TYPES[id] ?? STRAIGHT;
export const pitchName = (id) => pitchTypeOf(id).name;

const levelOf = ({ lv, level }) => lv ?? level ?? 1;

// 相手の先発の球。rivals.js の部隊の名前ごと。決め球に、特別な球を1つずつ持つ（試合のあとで教わる。pitch_lessons.js）
const RIVAL_PITCHES = {
  第二遊撃隊: { speedKmh: 131, breakingBalls: [{ name: 'ナックルカーブ', lv: 2 }] },
  北嶺守備隊: { speedKmh: 134, breakingBalls: [{ name: '高速スライダー', lv: 2 }, { name: 'チェンジアップ', lv: 2 }] },
  鉄甲連隊: { speedKmh: 141, breakingBalls: [{ name: '高速シュート', lv: 3 }] },
  近衛独立隊: { speedKmh: 138, breakingBalls: [{ name: 'カーブ', lv: 4 }, { name: '高速シンカー', lv: 3 }] },
  黒鉄大隊: { speedKmh: 148, breakingBalls: [{ name: 'フォーク', lv: 5 }, { name: 'ナックル', lv: 3 }] },
  海王団: { speedKmh: 150, breakingBalls: [{ name: 'カットボール', lv: 5 }, { name: 'スローカーブ', lv: 4 }] }, // 新しい特別な球「ヴォイドファング」ができたら、ここへ足す
  密林義勇団: { speedKmh: 139, breakingBalls: [{ name: 'チェンジアップ', lv: 3 }, { name: 'シンカー', lv: 3 }] },
  灰燼特攻飛行隊: { speedKmh: 146, breakingBalls: [{ name: '昇球', lv: 3 }, { name: 'シュート', lv: 4 }] },
  帝国選抜隊: { speedKmh: 152, breakingBalls: [{ name: 'スライダー', lv: 5 }, { name: 'フォーク', lv: 5 }, { name: '昇球', lv: 4 }] },
};
// 控え投手（rivals.js の reliever）の球
const RELIEF_PITCHES = {
  第二遊撃隊: { speedKmh: 133, breakingBalls: [{ name: 'シュート', lv: 1 }] },
  北嶺守備隊: { speedKmh: 129, breakingBalls: [{ name: 'フォーク', lv: 3 }] },
  鉄甲連隊: { speedKmh: 144, breakingBalls: [{ name: 'カットボール', lv: 1 }] },
  近衛独立隊: { speedKmh: 135, breakingBalls: [{ name: 'スローカーブ', lv: 3 }, { name: 'チェンジアップ', lv: 3 }] },
};
// 先発を引き抜かれた部隊（gauntlet_foe.js）は、代わりの投手の球を使う
const STAND_IN_PITCHES = { speedKmh: 134, breakingBalls: [{ name: 'カーブ', lv: 2 }, { name: 'シュート', lv: 1 }] };
let standInTeam = null;
export const setStandIn = (enemyTeam) => { standInTeam = enemyTeam; };
export const rivalPitches = (enemyTeam, isRelief = false) => (!isRelief && enemyTeam && enemyTeam === standInTeam ? STAND_IN_PITCHES : null) || (isRelief && RELIEF_PITCHES[enemyTeam]) || (RIVAL_PITCHES[enemyTeam] ?? RIVAL_PITCHES.第二遊撃隊);
// 相手の先発の決め球（特別な球）の名前
export const rivalSpecial = (enemyTeam) => RIVAL_PITCHES[enemyTeam]?.breakingBalls.find(({ name }) => PITCH_TYPES[name].isSpecial)?.name ?? null;

const STRAIGHT_WEIGHT = 5;
const CHANGEUP_TACTIC = 2.2; // 緩急重視で、変化球を増やす倍率
const INSIDE_TACTIC = 1.8; // 内角攻めで、直球を増やす倍率
const KMH_SPREAD = 3;
const TIRED_LOSS = 0.08; // 疲れ切ったときに落ちる速さの割合

// 疲れると、いちばん速い球も遅くなる
const topSpeedOf = (speedKmh, freshness) => speedKmh * (1 - TIRED_LOSS * (1 - freshness));

// 1球の球種と速さ。freshness は残りの元気（1 が満タン）、mix は直球の好み（sit_on.js）
export function throwPitch(pitcher, { tacticId, freshness = 1, boost = 0, mix = 1 } = {}, random = Math.random) {
  const balls = pitcher?.breakingBalls ?? [];
  const share = tacticId === 'changeup' ? CHANGEUP_TACTIC : 1;
  const choices = [[null, STRAIGHT_WEIGHT * mix * (tacticId === 'inside' ? INSIDE_TACTIC : 1)], ...balls.map((ball) => [ball, (2 + levelOf(ball) * 0.4) * share])];
  let rest = random() * choices.reduce((sum, [, weight]) => sum + weight, 0);
  const [ball] = choices.find(([, weight]) => (rest -= weight) < 0) ?? choices[0];
  return pitchWith(pitcher, ball, freshness, random, boost);
}

function pitchWith(pitcher, ball, freshness, random, boost = 0) {
  const top = topSpeedOf(pitcher?.speedKmh ?? UNTRAINED.speedKmh, freshness);
  const kmh = Math.round(top * pitchTypeOf(ball?.name).speed - random() * KMH_SPREAD) + boost;
  return { type: ball?.name ?? null, lv: ball ? levelOf(ball) : 0, kmh };
}

// 自操作式で選んだ球を投げる。type が null なら直球
export const throwChosen = (pitcher, type, { freshness = 1 } = {}, random = Math.random) => (
  pitchWith(pitcher, (pitcher?.breakingBalls ?? []).find(({ name }) => name === type) ?? null, freshness, random)
);

// 球速と変化球が、三振と安打の確率に効く分。始めたばかりの投手（132キロ・変化球の合計1）が疲れていないときを 0 とする。
// 疲れると（freshness が下がると）、球速が落ち、変化球のキレも残りの元気と同じ割合になる
const BASE = { kmh: 132, levels: 1 };
export function stuffBonus(pitcher, freshness = 1) {
  if (!pitcher?.speedKmh) return { strikeout: 0, hit: 0 };
  const fast = topSpeedOf(pitcher.speedKmh, freshness) - BASE.kmh;
  const levels = (pitcher.breakingBalls ?? []).reduce((sum, ball) => sum + levelOf(ball), 0) * freshness - BASE.levels;
  return {
    strikeout: Math.min(0.14, fast * 0.003 + levels * 0.005),
    hit: Math.max(-0.07, -(fast * 0.0012 + levels * 0.0025)),
  };
}

// 決め球の持ち味。レベル5で表のとおり、レベル1ではその4割だけ効く
const NO_EFFECT = { k: 0, hit: 0, homer: 1, dp: 1 };
export function ballEffect({ type, lv } = {}) {
  const share = 0.25 + Math.min(7, lv ?? 1) * 0.15;
  const effect = { ...NO_EFFECT, ...pitchTypeOf(type).effect };
  return { k: effect.k * share, hit: effect.hit * share, homer: 1 + (effect.homer - 1) * share, dp: 1 + (effect.dp - 1) * share };
}

// ---- 映像 ----
const FLIGHT = { ms: 350, kmh: 135 }; // 135キロの球が、手を離れてから本塁に着くまで

// 速さによって、球の飛ぶ時間がどれだけ延びるか（速ければ縮む）
export const extraFlightMs = (kmh) => (kmh ? Math.round(FLIGHT.ms * ((FLIGHT.kmh / kmh) ** 1.7 - 1)) : 0);

// 映像用の曲がり。レベルが高いほど大きく曲がる
export function bendOf({ type, lv } = {}) {
  const { bend } = pitchTypeOf(type);
  if (!bend) return null;
  const scale = 0.75 + Math.min(7, lv ?? 1) * 0.09;
  return { ...bend, x: bend.x * scale, y: bend.y * scale, ...(bend.sway && { sway: bend.sway * scale }) };
}

// 球が進んだ割合 q での、まっすぐな道からのずれ。着く所は、曲がらない球と同じ
export function bendAt(bend, q) {
  const { late, sway = 0 } = bend;
  const peak = (1 / late) ** (1 / (late - 1)); // ずれが最大になる所
  const left = (q - q ** late) / (peak - peak ** late);
  return { x: -bend.x * left + sway * Math.sin(q * Math.PI * 3), y: -bend.y * left };
}
