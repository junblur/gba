// 特別な球を教わる。どの球があるかは pitch_types.js（isSpecial）。イベントからは learnBall を呼ぶだけでよい
//   import { learnBall } from './special_balls.js';
//   const learned = learnBall(hero, 'ナックル'); // learned.message を画面に出す
// 会話の出来事では、隊員を写してから覚えさせる teachBall を使う（教わる話は pitch_lessons.js）
import { isTwoWay } from './lineup.js';
import { pitchTypeOf, SPECIAL_BALLS } from './pitch_types.js';

const FIRST_LEVEL = 2; // 教わった時のレベル
const MAX_LEVEL = 7;

// 投げる人か（二刀流もふくむ）
export const canThrow = (member) => Boolean(member) && (member.pos === '投' || isTwoWay(member));

// 投げる人が、まだ覚えていない特別な球
export const learnableBalls = (hero) => (canThrow(hero)
  ? SPECIAL_BALLS.filter((id) => !(hero.breakingBalls ?? []).some(({ name }) => name === id))
  : []);

// 覚えていなければ覚え、もう覚えていればレベルが1つ上がる。教われない人や、ない球なら null
export function learnBall(hero, id) {
  if (!canThrow(hero) || !SPECIAL_BALLS.includes(id)) return null;
  const { name, gloss } = pitchTypeOf(id);
  const known = (hero.breakingBalls ?? []).find((ball) => ball.name === id);
  if (!known) {
    hero.breakingBalls = [...(hero.breakingBalls ?? []), { name: id, lv: FIRST_LEVEL }];
    return { id, lv: FIRST_LEVEL, isNew: true, message: `${hero.name} は、特別な球「${name}（${gloss}）」を教わった！` };
  }
  if (known.lv >= MAX_LEVEL) return { id, lv: known.lv, isNew: false, message: `「${name}」は、もう極めている。` };
  known.lv += 1;
  return { id, lv: known.lv, isNew: false, message: `「${name}」が Lv${known.lv} に上がった！` };
}

// 元の隊員は変えずに、球を覚えた隊員を返す。教われない人なら、そのまま
export function teachBall(member, id) {
  const student = { ...member, breakingBalls: (member.breakingBalls ?? []).map((ball) => ({ ...ball })) };
  return learnBall(student, id) ? student : member;
}
