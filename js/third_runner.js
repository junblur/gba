// 3塁の走者の勝負。外野フライで本塁へ走る「犠牲フライの勝負」と、内野ゴロで守る側がどこへ投げるかの「野選（フィルダースチョイス）」。
// 両チームに同じように起きる。大事な場面では、走らせるか・どこへ投げるかを自分で選ぶ。数字はすべてここで調整する
import { memberAt } from './fielding_skill.js';
import { homeAim, isAskedHome, isLateClose, runHome } from './home_rules.js';

export const [SAC_LABEL, CUT_LABEL, CHOICE_LABEL] = ['犠牲飛球', '本塁憤死', '野選'];
export const THIRD = {
  // 外野フライ。tries は、昔の「必ず返れる犠牲フライ」に掛けて、勝負になる回数を増やす倍率（止まる分と、刺される分）
  fly: { tries: 1.6, base: 0.72, speed: 0.007, arm: 0.007, aim: 0.1, depth: 0.5, min: 0.08, max: 0.97 },
  // 内野ゴロ。share は、ふつうの凡退のうち、3塁の走者が本塁へ走る割合。base からは、走者が助かる割合
  ground: { share: 0.16, base: 0.45, speed: 0.008, arm: 0.006, spread: 0.5, min: 0.08, max: 0.92 },
  second: 0.035, // 1塁に走者がいる凡退のうち、2塁へ投げて間に合わず、全員が助かる割合
  throwRate: 0.5, // 自動のとき、刺せる見こみがこれ以上なら本塁へ投げる
  grounder: 1.6, // ゴロの多い打ち方での、内野ゴロの起きやすさ（倍）
};
const AVERAGE = 50;
const INFIELD = ['一', '二', '三', '遊'];
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const averageArm = (members) => (members.length ? members.reduce((sum, { arm = AVERAGE }) => sum + arm, 0) / members.length : AVERAGE);

// 走者が助かる割合。depth（0〜1）は、フライの深さか、ゴロの転がり方
export function flyRate({ speed, fielders, depth }) {
  const { base, speed: legs, arm, aim, depth: deep, min, max } = THIRD.fly;
  const outfield = fielders.filter(({ pos }) => pos === '外');
  return clamp(base + (speed - AVERAGE) * legs - (averageArm(outfield) - AVERAGE) * arm - homeAim(outfield) * aim + (depth - 0.5) * deep, min, max);
}
export function groundRate({ speed, fielders, depth }) {
  const { base, speed: legs, arm, spread, min, max } = THIRD.ground;
  return clamp(base + (speed - AVERAGE) * legs - (averageArm(INFIELD.map((at) => memberAt(fielders, at)).filter(Boolean)) - AVERAGE) * arm + (depth - 0.5) * spread, min, max);
}

// 3塁の走者の材料。choice は自分で選んだ答え（走る・本塁へ投げるなら true）。asks は、選べる場面か
export function thirdOf(m, { speed, ids }) {
  const isOwn = m.half === 'top';
  return { speed, choice: m.homeChoice, isLate: isLateClose(m), asksRun: isOwn && isAskedHome(m, ids), asksThrow: isAskedThrow(m, ids[2]) };
}
// 守りで、どこへ投げるかを選ぶ場面か。7回からの接戦と、主人公が投げているとき
export const isAskedThrow = (m, pitcherId) => m.half === 'bottom' && (isLateClose(m) || pitcherId === 'hero');

// 外野フライで、3塁の走者が走るか。返り値は out_play.js の結果と同じ形
export function playFly([first, second], outs, { names, fielders, third }, random) {
  const depth = random();
  const rate = flyRate({ speed: third.speed, fielders, depth });
  const home = { ...runHome(rate, { choice: third.choice, canAsk: third.asksRun, isLate: third.isLate }, random), name: names[2], kind: 'fly', from: 3 };
  const field = { fly: { depth } };
  const stay = [names[0], names[1]];
  if (!home.isGoing) return { bases: [first, second, true], outs: 1, runs: 0, label: '', text: ` 外野フライ。3塁の${names[2]}は止まった`, field, home };
  if (home.isSafe) return { bases: [first, second, false], outs: 1, runs: 1, label: SAC_LABEL, gloss: '犠牲フライ', names: [...stay, null], field, home };
  return { bases: [first, second, false], outs: 2, runs: 0, label: CUT_LABEL, gloss: '犠牲フライならず', outAt: 2, names: [...stay, null], text: `の外野フライで、3塁の${names[2]}が本塁へ。返球で刺され、併殺`, field: { ...field, isCutHome: true }, home };
}

// 内野ゴロで、3塁の走者が本塁へ走った。守る側は、本塁で刺すか、1塁で確実に1つ取るかを選ぶ
export function playGrounder([first, second], { names, fielders, third }, random) {
  const rate = groundRate({ speed: third.speed, fielders, depth: random() });
  const isThrown = third.choice ?? 1 - rate >= THIRD.throwRate;
  const isSafe = random() < rate;
  const home = { rate, isAsked: third.asksThrow, isGoing: isThrown, isSafe, isShown: isThrown && (third.asksThrow || third.isLate || !isSafe), name: names[2], kind: 'ground', from: 3 };
  const moved = [true, first, second]; // 打者は1塁へ。前の走者も1つずつ進む
  if (!isThrown) return { bases: [false, first, second], outs: 1, runs: 1, label: 'ゴロの間に生還', gloss: '1塁でアウトを取る', field: { choice: 1 }, home };
  if (isSafe) return { bases: moved, outs: 0, runs: 1, label: CHOICE_LABEL, gloss: 'フィルダースチョイス', text: `の内野ゴロ。本塁へ投げたが間に合わず、${CHOICE_LABEL}`, field: { choice: 4 }, home };
  return { bases: moved, outs: 1, runs: 0, label: CUT_LABEL, gloss: '内野ゴロを本塁へ', outAt: 2, names: [names[0], names[1], null], text: `の内野ゴロ。3塁の${names[2]}は本塁で刺された`, field: { choice: 4, isCutHome: true }, home };
}

// 1塁の走者を2塁で刺そうとして、間に合わない。全員が助かる
export const playLateSecond = ([, second]) => ({ bases: [true, true, second], outs: 0, runs: 0, label: CHOICE_LABEL, gloss: 'フィルダースチョイス', text: `の内野ゴロ。2塁へ投げたが間に合わず、${CHOICE_LABEL}`, field: { choice: 2 } });

// ふつうの凡退を、野選の場面に変えるか。変えなければ null
export function rollChoice(bases, outs, scene, random) {
  const [first, , third] = bases;
  if (outs >= 2 || !scene.third || !(first || third)) return null;
  const often = scene.tendency === 'ground' ? THIRD.grounder : 1;
  const roll = random();
  if (third) return roll < THIRD.ground.share * often ? playGrounder(bases, scene, random) : null;
  return roll < THIRD.second * often ? playLateSecond(bases) : null;
}
