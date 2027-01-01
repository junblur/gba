// フォームごとの、上げやすい能力と上げにくい能力。経験点の必要数に掛ける。割合は、すべてここで決める
import { kinOf, pitchName } from './pitch_types.js';
import { formOf } from './player_forms.js';

const EASY = 0.8; // 上げやすい：2割引き
const HARD = 1.2; // 上げにくい：2割増し
const BALL = 'break:';
const ball = (...names) => names.map((name) => BALL + name);

// 変化球は基本の6球だけを書く。そこから分かれた球は、もとの球と同じ（pitch_types.js の kin）
// 投げ方は投げる力、打法は打つ力と守る力だけに効く。書いていない能力は、いままでどおり
export const FORM_GROWTH = {
  pitchArm: {
    over: { easy: ['speedKmh', ...ball('フォーク', 'カーブ')], hard: ball('スライダー', 'シュート', 'シンカー') },
    three: { easy: ball('スライダー', 'チェンジアップ'), hard: ball('フォーク') },
    side: { easy: ball('スライダー', 'シュート', 'シンカー', 'チェンジアップ'), hard: ball('フォーク', 'カーブ') },
    under: { easy: ['control', ...ball('カーブ', 'シンカー')], hard: ['speedKmh', ...ball('スライダー', 'フォーク')] },
  },
  method: {
    normal: { easy: [], hard: [] },
    kannushi: { easy: ['meet', 'power'], hard: ['speed'] },
    flamingo: { easy: ['power', 'trajectory'], hard: ['meet'] },
    pendulum: { easy: ['meet', 'speed'], hard: ['power'] },
    slide: { easy: ['meet', 'defense'], hard: ['trajectory'] },
    nostep: { easy: ['meet', 'errorAvoid'], hard: ['power'] },
    hitch: { easy: ['power', 'arm'], hard: ['meet'] },
  },
};
const GROUPS = Object.keys(FORM_GROWTH);

const NAMES = { speedKmh: '球速', control: '制球', meet: '巧打', power: '長打力', trajectory: '弾道', speed: '走力', defense: '守備' };
const nameOf = (key) => NAMES[key] ?? pitchName(key.slice(BALL.length));

// フォームを選ぶ画面に出す、上げやすい能力と上げにくい能力の名前。無ければ空
export function growthNames(group, form) {
  const { easy = [], hard = [] } = FORM_GROWTH[group]?.[form] ?? {};
  return { easy: easy.map(nameOf), hard: hard.map(nameOf) };
}

// 'easy'・'hard'・null
export function growthOf(member, statKey) {
  const form = formOf(member);
  const key = statKey.startsWith(BALL) ? BALL + kinOf(statKey.slice(BALL.length)) : statKey;
  const has = (kind) => GROUPS.some((group) => FORM_GROWTH[group][form[group]]?.[kind].includes(key));
  if (has('easy')) return 'easy';
  return has('hard') ? 'hard' : null;
}

export const growthRate = (member, statKey) => ({ easy: EASY, hard: HARD })[growthOf(member, statKey)] ?? 1;
