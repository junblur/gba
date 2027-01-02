// 凡退の中身を、もう一段くわしく決める。邪飛（ファウルフライ）・内野飛球（インフィールドフライ）・本塁併殺・三重殺。数字はすべてここで調整する。
// 邪飛と内野飛球は、ふつうの凡退の一部を置きかえるだけなので、勝ちやすさは変わらない
import { memberAt } from './fielding_skill.js';
import { HUNT, lurkOut } from './jungle_hunter.js';
import { isOpenAt } from './park_traits.js';
import { BROKEN_LABEL, resolveOut } from './shift.js';
import { playFly, rollChoice, SAC_LABEL, THIRD } from './third_runner.js';

export const [FOUL, INFIELD_FLY, HOME_DOUBLE, TRIPLE] = ['邪飛', '内野飛球', '本塁併殺', '三重殺'];
export const DOUBLES = ['併殺打', HOME_DOUBLE, TRIPLE]; // 一度に2つ以上の死をとられた打球
export const OUTS = {
  foul: 0.1, // ふつうの凡退のうち、線の外へ上がる割合
  wall: 0.35, // 一塁手と三塁手の邪飛のうち、塀ぎわまで追う割合
  infield: 0.3, // 走者が一・二塁か満塁の凡退のうち、内野へ高く上がる割合
  drop: 0.12, // 宣告のあと、野手が球を落とす割合。打者は、もうアウトになっている
  home: 0.5, homeIn: 0.85, // 満塁の併殺のうち、本塁から始める割合。homeIn は、前に出て守っているとき
  triple: 0.15, // 無死で一・二塁が埋まったときの併殺のうち、三重殺になる割合
  ground: 0.4, // ゴロの多い打ち方では、フライの割合をこれだけ減らす
};
const FOUL_FIELDERS = [['捕', 0.4], ['一', 0.7], ['三', 1]]; // 追う人と、そこまでの割合の合計
const FRONT_SHIFTS = ['in', 'five'];

// 宣告する条件。無死か1死で、走者が一・二塁か満塁。打球は、内野手が楽に捕れるフライ（バントやライナーは入らない）
export const canCallInfieldFly = ([first, second], outs) => outs < 2 && Boolean(first && second);

function rollFoul(result, { fielders, park }, random) {
  const roll = random();
  const [at] = FOUL_FIELDERS.find(([, sum]) => roll < sum);
  const { name = '野手', id = null } = memberAt(fielders, at) ?? {};
  const wall = random() < OUTS.wall && at !== '捕' && !isOpenAt(park) ? { at, name, id, result: 'catch', isFoul: true } : null; // 塀ぎわの大写し（wall_view.js）
  return { ...result, label: FOUL, gloss: wall ? '塀ぎわのファウルフライ' : 'ファウルフライ', text: `の打球は線の外へ。${name}が${wall ? '塀ぎわで' : ''}捕って、${FOUL}`, field: { foul: { at, isWall: Boolean(wall) } }, wall };
}

function rollInfieldFly(result, random) {
  const isDropped = random() < OUTS.drop;
  return {
    ...result, label: INFIELD_FLY, gloss: isDropped ? '落としても、打者アウト' : 'インフィールドフライ',
    text: ` ${INFIELD_FLY}を宣告、打者アウト${isDropped ? '。野手は落としたが、走者は動けない' : ''}`, field: { infieldFly: { isDropped } },
  };
}

// 併殺を、本塁から始まるものや、三重殺に変える。names は塁の走者
function rollDouble(result, bases, outs, { names, shift }, random) {
  const [first, second, third] = bases;
  if (outs === 0 && first && second && random() < OUTS.triple) return { bases: [false, false, false], outs: 3, runs: 0, label: TRIPLE, gloss: 'トリプルプレー', outAt: [1, 0], field: { forced: names[0] } };
  if (first && second && third && random() < (FRONT_SHIFTS.includes(shift) ? OUTS.homeIn : OUTS.home)) {
    return { bases: [false, true, true], outs: 2, runs: 0, label: HOME_DOUBLE, gloss: '本塁から一塁へ', outAt: 2, names: [names[0], names[1], null], field: { forced: names[2] } };
  }
  return { ...result, outAt: 0, field: { forced: names[0] } };
}

// scene は { names, park（相手の部隊の名前）, shift, fielders（守っている9人）, lurker（jungle_hunter.js の lurkerFor）, tendency（打球の傾向） }。
// 返り値は resolveOut に、gloss（やさしい言葉）・text（記録の文）・outAt（アウトになった走者の塁）・names・field（fielding.js の材料）・wall を足したもの
export function rollOut(bases, outs, odds, scene, random = Math.random) {
  const { third } = scene; // 3塁の走者の材料（third_runner.js）
  const result = resolveOut(bases, outs, third ? { ...odds, sac: odds.sac * THIRD.fly.tries } : odds, random);
  if (third && result.label === SAC_LABEL) return playFly(bases, outs, scene, random);
  if (result.label === '併殺打') return rollDouble(result, bases, outs, scene, random);
  if (result.label === BROKEN_LABEL) return { ...result, outAt: 0, names: [null, null, null], field: { forced: scene.names[0] } };
  if (result.label) return result;
  const choice = rollChoice(bases, outs, scene, random);
  if (choice) return choice;
  const share = scene.tendency === 'ground' ? OUTS.ground : 1;
  if (random() < OUTS.foul * share) return rollFoul(result, scene, random);
  if (canCallInfieldFly(bases, outs) && random() < OUTS.infield * share) return rollInfieldFly(result, random);
  const isStill = !bases[2] && !(result.runs > 0) && result.bases.every((is, i) => Boolean(is) === Boolean(bases[i])); // 走者が動かない凡退
  return scene.lurker && isStill && random() < HUNT.first.out ? lurkOut(result, scene.lurker) : result;
}
