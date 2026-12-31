// 自操作式の決まり。押した時のずれや、止めたしるしの位置から、打席の確率をどう変えるかを決める。
// ふつうの腕前（ずれの散らばりが0.04秒ほど）なら、作戦式と同じくらい勝てるように合わせてある。上手な人は、少し得をする

import { AIM_ODDS } from './course.js';

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

// ---- 打つ ----
const TOUCH_MS = [['core', 26], ['good', 60], ['graze', 105]]; // ずれがこれ以下なら、その当たり
const SWING_WIDE = { swing: 0.9, contact: 1.12 }; // 強振は合わせにくく、巧打は合わせやすい
const BALL_WIDE = 0.45; // 外れた球は、振っても当たりにくい
const TOUCH_ODDS = { core: { hit: 1.32, homer: 1.4 }, good: { hit: 1.02, homer: 1 }, graze: { hit: 0.5, homer: 0.2 } };
const BALL_SHARE = 1.3; // 外れた球が来る割合（作戦式の四球の何倍か）。つい振ってしまう分を見こむ

// 合わせやすさ。打者のミートが高いほど広く、相手投手の制球が高いほど狭い
export function swingWide({ meet, control }, tacticId) {
  return clamp(1 + (meet - 50) * 0.007 - (control - 50) * 0.003, 0.7, 1.45) * (SWING_WIDE[tacticId] ?? 1);
}

export const ballChance = (walkRate) => Math.min(0.3, walkRate * BALL_SHARE);

// gapMs は、当たるはずの時からのずれ（＋は遅い）。null は、振らなかった
export function touchOf(gapMs, wide, isBall = false) {
  if (gapMs === null) return 'take';
  const gap = Math.abs(gapMs) / (wide * (isBall ? BALL_WIDE : 1));
  return TOUCH_MS.find(([, limit]) => gap <= limit)?.[0] ?? 'miss';
}

// ---- 投げる ----
const REPEAT_LIMIT = 2; // 同じ球を、これだけ続けたあとにもう一度投げると、読まれる
const QUALITY_ODDS = {
  perfect: { strikeout: 1.25, hit: 0.94, homer: 0.85, walk: 0.5 },
  good: { strikeout: 0.85, hit: 1.08, homer: 1.15, walk: 1 },
  sweet: { strikeout: 0.5, hit: 1.4, homer: 1.6, walk: 1.8 },
};

// しるしを止める所の広さ（まんなかからの割合）。制球が高いほど広い
// spot は、投げる場所による広さ（pitch_plan.js の spotZone）
export function gaugeZones(control, spot = 1) {
  const wide = clamp(1 + (control - 50) * 0.007, 0.7, 1.45) * spot;
  return { perfect: 0.13 * wide, good: Math.min(0.75, 0.4 * wide) };
}

export const isRead = (thrown, ball) => thrown.length >= REPEAT_LIMIT && thrown.slice(-REPEAT_LIMIT).every((type) => type === ball);

export function qualityOf(off, zones, isRepeated = false) {
  const level = Math.abs(off) <= zones.perfect ? 0 : Math.abs(off) <= zones.good ? 1 : 2;
  return ['perfect', 'good', 'sweet'][Math.min(2, level + (isRepeated ? 1 : 0))];
}

// ---- 守る ----
const DIVE_MS = { catch: 22, stop: 85 }; // ずれがこれ以下なら、好捕・前で止める
const CLOSE_SHARE = { single: 0.75, double: 0.6 }; // 安打のうち、飛びつけば届く、きわどい打球の割合

export const DIVE_TRADE = 1.25; // 飛びついて捕れる分だけ、安打性の当たりを増やす。好捕を使わない人と、勝ちやすさをそろえる

// 飛びつける打球か。r は 0〜1 の乱数
export const isClosePlay = (play, r) => Boolean(play?.field?.isDivable) && !play.isOwnBatting && r < (CLOSE_SHARE[play.kind] ?? 0);
// 捕りやすさ。守備力 50 で 1。skill は、飛ビ込ミの能力の分
export const diveWide = (defense = 40, skill = 0) => clamp(1 + (defense - 50) * 0.015, 0.6, 1.8) * (1 + skill);
export const diveWord = (wide) => (wide >= 1.25 ? '名手。輪が大きく、捕りやすい' : wide >= 0.9 ? 'ふつうの捕りやすさ' : '守りは苦手。輪が小さい');
export function diveOf(gapMs, wide) {
  if (gapMs === null) return 'miss';
  const gap = Math.abs(gapMs) / wide;
  return gap <= DIVE_MS.catch ? 'catch' : gap <= DIVE_MS.stop ? 'stop' : 'miss';
}

// ---- 打席の確率に効かせる ----
const NO_EDGE = { strikeout: 1, hit: 1, homer: 1 }; // 配球（pitch_plan.js の spotEdge）を使わないとき
const SURE = { strikeout: 0, hit: 0, homer: 0, walk: 0 };
export function skillOdds({ touch, isBall, quality, aimed, isDiving, edge = NO_EDGE }, odds) {
  if (touch === 'miss' || (touch === 'take' && !isBall)) return { ...SURE, strikeout: 1 };
  if (touch === 'take') return { ...SURE, walk: 1 };
  const { strikeout = 0, hit, homer, walk = 0 } = touch ? TOUCH_ODDS[touch] : QUALITY_ODDS[quality];
  const trade = isDiving ? DIVE_TRADE : 1;
  const read = aimed === 'hit' ? AIM_ODDS : { hit: 1, homer: 1 };
  return {
    strikeout: Math.min(0.6, odds.strikeout * strikeout * edge.strikeout),
    hit: clamp(odds.hit * hit * read.hit * trade * edge.hit, 0.02, 0.8),
    homer: Math.min(0.5, odds.homer * homer * read.homer * edge.homer),
    walk: Math.min(0.4, odds.walk * walk),
  };
}
