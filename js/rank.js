// 能力値（1〜99）を、S〜G の8段階にする。表示の文字と段階の幅は、この表の1か所だけ。
// （本人の回答 2026-12-20 17:56「等級はG〜Sがいいよ」。未決44の「英字は使わない、甲乙丙丁」を取り消した）
// 色は style.css の .rank[data-g="0"〜"7"]（番号が小さいほど強い）。
import { STAT_MIN } from './config.js';

// 強い順。min はその段階に入る能力値の下限。
export const RANKS = Object.freeze([
  { label: 'S', min: 90 },
  { label: 'A', min: 80 },
  { label: 'B', min: 70 },
  { label: 'C', min: 60 },
  { label: 'D', min: 50 },
  { label: 'E', min: 40 },
  { label: 'F', min: 30 },
  { label: 'G', min: STAT_MIN },
].map(Object.freeze));

// 段階の番号（0 = S … 7 = G）。小数は切り捨てる。数でない値や下限未満は、いちばん下にする。
export function rankIndex(value) {
  const v = Math.floor(Number(value));
  if (!Number.isFinite(v)) return RANKS.length - 1;
  const i = RANKS.findIndex(r => v >= r.min);
  return i === -1 ? RANKS.length - 1 : i;
}

export const rankLabel = value => RANKS[rankIndex(value)].label;
