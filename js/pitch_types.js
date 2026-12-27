// 球種と球速。球の曲がり方、1球ごとの球種と速さの決め方、三振・安打への効き目を持つ。
// bend は、いちばん大きいところでの曲がりの量（ドット。x は右が正、y は下が正）。late が大きいほど、打者の近くで急に曲がる。
// 向きは、投手の後ろから見た右投げ
import { UNTRAINED } from './member_stats.js';

const STRAIGHT = { name: '直球', gloss: '', speed: 1, bend: null };
export const PITCH_TYPES = {
  カーブ: { name: '曲球', gloss: 'カーブ', speed: 0.8, bend: { x: -9, y: 30, late: 2 } },
  スライダー: { name: '滑球', gloss: 'スライダー', speed: 0.89, bend: { x: -30, y: 4, late: 4 } },
  フォーク: { name: '落球', gloss: 'フォーク', speed: 0.9, bend: { x: 0, y: 28, late: 8 } },
  シュート: { name: '逃球', gloss: 'シュート', speed: 0.95, bend: { x: 28, y: 4, late: 4 } },
  シンカー: { name: '沈球', gloss: 'シンカー', speed: 0.88, bend: { x: 14, y: 27, late: 4 } },
  チェンジアップ: { name: '緩球', gloss: 'チェンジアップ', speed: 0.77, bend: { x: 0, y: 14, late: 2 } },
};
export const pitchTypeOf = (id) => PITCH_TYPES[id] ?? STRAIGHT;
export const pitchName = (id) => pitchTypeOf(id).name;

const levelOf = ({ lv, level }) => lv ?? level ?? 1;

// 相手の投手の球。rivals.js の部隊の名前ごと
const RIVAL_PITCHES = {
  第二遊撃隊: { speedKmh: 131, breakingBalls: [{ name: 'カーブ', lv: 2 }] },
  北嶺守備隊: { speedKmh: 134, breakingBalls: [{ name: 'スライダー', lv: 2 }, { name: 'チェンジアップ', lv: 2 }] },
  鉄甲連隊: { speedKmh: 141, breakingBalls: [{ name: 'シュート', lv: 3 }] },
  近衛独立隊: { speedKmh: 138, breakingBalls: [{ name: 'カーブ', lv: 4 }, { name: 'シンカー', lv: 3 }] },
  黒鉄大隊: { speedKmh: 148, breakingBalls: [{ name: 'フォーク', lv: 5 }, { name: 'シュート', lv: 3 }] },
  帝国選抜隊: { speedKmh: 152, breakingBalls: [{ name: 'スライダー', lv: 5 }, { name: 'フォーク', lv: 5 }, { name: 'カーブ', lv: 4 }] },
};
// 控え投手（rivals.js の reliever）の球
const RELIEF_PITCHES = {
  第二遊撃隊: { speedKmh: 133, breakingBalls: [{ name: 'シュート', lv: 1 }] },
  北嶺守備隊: { speedKmh: 129, breakingBalls: [{ name: 'フォーク', lv: 3 }] },
  鉄甲連隊: { speedKmh: 144, breakingBalls: [{ name: 'スライダー', lv: 1 }] },
  近衛独立隊: { speedKmh: 135, breakingBalls: [{ name: 'スライダー', lv: 3 }, { name: 'チェンジアップ', lv: 3 }] },
};
export const rivalPitches = (enemyTeam, isRelief = false) => (isRelief && RELIEF_PITCHES[enemyTeam]) || (RIVAL_PITCHES[enemyTeam] ?? RIVAL_PITCHES.第二遊撃隊);

const STRAIGHT_WEIGHT = 5;
const CHANGEUP_TACTIC = 2.2; // 緩急重視で、変化球を増やす倍率
const KMH_SPREAD = 3;
const TIRED_LOSS = 0.08; // 疲れ切ったときに落ちる速さの割合

// 疲れると、いちばん速い球も遅くなる
const topSpeedOf = (speedKmh, freshness) => speedKmh * (1 - TIRED_LOSS * (1 - freshness));

// 1球の球種と速さ。freshness は残りの元気（1 が満タン）
export function throwPitch(pitcher, { tacticId, freshness = 1 } = {}, random = Math.random) {
  const balls = pitcher?.breakingBalls ?? [];
  const share = tacticId === 'changeup' ? CHANGEUP_TACTIC : 1;
  const choices = [[null, STRAIGHT_WEIGHT], ...balls.map((ball) => [ball, (2 + levelOf(ball) * 0.4) * share])];
  let rest = random() * choices.reduce((sum, [, weight]) => sum + weight, 0);
  const [ball] = choices.find(([, weight]) => (rest -= weight) < 0) ?? choices[0];
  const top = topSpeedOf(pitcher?.speedKmh ?? UNTRAINED.speedKmh, freshness);
  const kmh = Math.round(top * pitchTypeOf(ball?.name).speed - random() * KMH_SPREAD);
  return { type: ball?.name ?? null, lv: ball ? levelOf(ball) : 0, kmh };
}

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

// ---- 映像 ----
const FLIGHT = { ms: 350, kmh: 135 }; // 135キロの球が、手を離れてから本塁に着くまで

// 速さによって、球の飛ぶ時間がどれだけ延びるか（速ければ縮む）
export const extraFlightMs = (kmh) => (kmh ? Math.round(FLIGHT.ms * ((FLIGHT.kmh / kmh) ** 1.7 - 1)) : 0);

// 映像用の曲がり。レベルが高いほど大きく曲がる
export function bendOf({ type, lv } = {}) {
  const { bend } = pitchTypeOf(type);
  if (!bend) return null;
  const scale = 0.75 + Math.min(7, lv ?? 1) * 0.09;
  return { ...bend, x: bend.x * scale, y: bend.y * scale };
}

// 球が進んだ割合 q での、まっすぐな道からのずれ。着く所は、曲がらない球と同じ
export function bendAt(bend, q) {
  const { late } = bend;
  const peak = (1 / late) ** (1 / (late - 1)); // ずれが最大になる所
  const left = (q - q ** late) / (peak - peak ** late);
  return { x: -bend.x * left, y: -bend.y * left };
}
