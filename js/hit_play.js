// 安打の結果。塁打・走者の進み方・本塁の勝負（home_rules.js）・曳光弾・自操作式の好捕を、1つにまとめて決める
import { throwHome } from './ability_moments.js';
import { EXTRA_OUT, extraText, tryExtra } from './extra_base.js';
import { advanceTrailer, decideThrow, guardFor, throwText } from './throw_choice.js';
import { homeRate, isAskedHome, isLateClose, isTriple, runHome } from './home_rules.js';
import { HUNT, LURK_LABEL, rollLurk, rollSniper, SNIPE_LABEL } from './jungle_hunter.js';
import { rollOffWall, traitsOf } from './park_traits.js';
import { formatRunners } from './runners.js';
import { playWall, rollWall } from './wall_catch.js';

const LABELS = { single: '安打', double: '二塁打', triple: '三塁打', homerun: '本塁打' };
export const PERFECT_SHARE = 0.5; // 作戦式で打った本塁打が、会心の一撃（grand_view.js）になる割合。自操作式で芯に当てた本塁打は、必ずなる
export const STUCK_LABEL = '規定二塁打'; // エンタイトルツーベース
export const RUNNING_LABEL = '激走弾'; // ランニング本塁打
const LENGTHS = { single: 1, double: 2, triple: 3, homerun: 4 };

// 柵のない球場（park_traits.js の OPEN）で、柵ごえになるはずの当たりを打ったとき。足が速ければ、走って本塁まで返る
const clamp = (value, { min, max }) => Math.min(max, Math.max(min, value));
export const runRate = (speed, run) => clamp(run.base + ((speed ?? run.average) - run.average) * run.speed, run);

// hit は { bases, names, odds, homerRate, dive（自操作式の守備の結果）, fielders, speed（打者）, runSpeed（2塁の走者）, batterName, ids（打者と走者の id）, isShown（映像が出る打席か） }。
// 返り値は { kind, label, runs, outs, runners, names, text, cutter, home, dive, isDivable, wall（柵ぎわで跳んだ外野手。wall_catch.js）, isPerfect }
export function playHit(m, { bases, names, odds, homerRate, dive: diveResult, fielders, speed, runSpeed, batterName, ids, shift, advances, touch = null, isRunnerFree = false, sides = null, isShown = false }, random = Math.random) {
  const { isOpen, run } = traitsOf(m.enemyTeam);
  const isHomer = random() < homerRate;
  const isRolling = isHomer && isOpen; // 外野の奥へ、どこまでも転がる
  const isHalted = isRolling && random() >= runRate(speed, run); // 三塁で止まる
  const wall = isHomer && !isOpen ? rollWall(fielders, { shift, ...traitsOf(m.enemyTeam) }, random) : null; // 外野手が、柵ぎわで跳ぶ
  if (wall?.result === 'catch') {
    const { label, runs, bases: next, names: kept } = playWall(bases, names, m.outs, advances);
    return { kind: 'out', label, runs, outs: 1, runners: formatRunners(next.map(Boolean)), names: kept, text: `${batterName}の本塁打性の当たりを、${wall.name}がもぎ取った！${runs ? '3塁走者は返って1点' : ''}（${m.outs + 1}死）`, cutter: null, home: null, dive: null, isDivable: false, wall };
  }
  const isPerfect = isHomer && !isOpen && m.half === 'top' && (touch === 'core' || (!touch && random() < PERFECT_SHARE)); // 味方だけ。特別な場面を見せるだけで、点は変わらない
  const isLong = !isHomer && random() < odds.double;
  const dive = isHomer || !diveResult ? null : { result: diveResult, from: isLong ? 'double' : 'single' }; // 捕れば凡退、止めれば単打
  if (dive?.result === 'catch') {
    return { kind: 'out', label: '好捕', runs: 0, outs: 1, runners: formatRunners(bases), names, text: `${batterName} 好捕に倒れる！（${m.outs + 1}死）`, cutter: null, home: null, dive, isDivable: true };
  }
  const lurk = isHomer || dive ? null : rollLurk(m, { fielders, sides, shift, isLong, isFirst: isShown && !m.hasSeenLurk }, random); // 神出鬼没
  if (lurk) {
    const { runs, bases: next, names: kept } = playWall(bases, names, m.outs, advances);
    return { kind: 'out', label: LURK_LABEL, runs, outs: 1, runners: formatRunners(next.map(Boolean)), names: kept, text: `${batterName}の抜けそうな当たりを、葉の中から${lurk.name}が飛び出して捕った！${runs ? '3塁走者は返って1点' : ''}（${m.outs + 1}死）【${LURK_LABEL}】`, cutter: null, home: null, dive: null, isDivable: false, wall: lurk };
  }
  const isTripled = isLong && isTriple(speed, random, odds.triple) && dive?.result !== 'stop';
  const swung = isHalted ? 'triple' : isHomer ? 'homerun' : isTripled ? 'triple' : isLong && dive?.result !== 'stop' ? 'double' : 'single';

  const offWall = ['double', 'triple'].includes(swung) && !dive ? rollOffWall(m.enemyTeam, random, isShown && !m.hasSeenPark) : null; // 柵に当たった長打の向き
  if (isShown && offWall !== null) m.hasSeenPark = true; // 映像で見た（park_traits.js の FIRST）
  const isStuck = offWall !== null && Boolean(traitsOf(m.enemyTeam).offWall.isStuck); // 雪の壁にうまった球。試合が止まり、打者も走者も、ちょうど2つ進む
  const kind = isStuck ? 'double' : swung;

  // 単打で2塁に走者がいれば、本塁へ走るかの勝負になる。前に落として止めた打球では、走れない
  const canRun = kind === 'single' && !isLong && bases[1] && dive?.result !== 'stop';
  const guard = canRun ? guardFor(m, { fielders, sides, shift }, random) : null; // 守りで、球を追う外野手。飛びついたあと（dive）は、返球をきかない
  const sniper = canRun ? rollSniper(m, { fielders, sides, shift }, random) : null; // 精密射撃
  const rate = canRun ? Math.min(0.96, Math.max(0.08, homeRate({ speed: runSpeed, fielders, outs: m.outs, score: odds.score, depth: random() }) - (guard?.edge ?? 0) - (sniper ? HUNT.throwCut : 0))) : 0;
  const race = canRun ? { ...runHome(rate, { choice: isAskedHome(m, ids) ? m.homeChoice : undefined, canAsk: isAskedHome(m, ids), isLate: isLateClose(m) }, random), name: names[1], ...(sniper ? { guard: sniper } : {}) } : null;
  const { home, isConceded, isForced } = decideThrow(m, race, { guard: dive ? null : guard, runSpeed, will: race ? random() : 1 }); // 守る側が、どこへ投げるか
  const thrower = race?.isGoing && !isRunnerFree ? throwHome(fielders, random) : null;
  const cutter = isConceded ? null : thrower;
  const isCut = Boolean(cutter) || Boolean(home?.isGoing && !home.isSafe);

  const next = [false, false, false];
  let runs = kind === 'homerun' ? 1 : 0;
  const length = LENGTHS[kind];
  bases.forEach((isOn, i) => {
    if (!isOn || (i === 1 && isCut)) return;
    const to = i + 1 + length + (i === 1 && home?.isGoing ? 1 : 0);
    if (to >= 4) runs += 1;
    else next[to - 1] = true;
  });
  if (kind !== 'homerun') next[length - 1] = true;
  const outs = isCut ? 1 : 0;
  // もう1つ先の塁をねらう。本塁へ送球しているすきなら、打者は楽に二塁へ進める
  const canExtra = !dive && !isForced && !isConceded && !(guard && home?.isGoing) && !isStuck && !(home?.isAsked && !home.isGoing) && !isHalted && !(isCut && m.outs >= 2);
  const hasMoved = isForced && m.outs + outs < 3 && advanceTrailer(next, bases[0]);
  const dice = [random(), random(), random(), random()]; // きく前と後で打球が変わらないよう、ねらえなくても同じ数だけ振る
  const extra = canExtra ? tryExtra(m, { kind, next, speed, fielders, sides: offWall === null ? sides : [0, 1, 2].map((i) => Number(i === offWall)), shift, batterName, isFree: Boolean(home?.isGoing) }, dice) : null;
  if (extra?.isGoing) {
    next[length - 1] = false;
    if (extra.isSafe) next[extra.base - 1] = true;
  }
  if (extra && !extra.isFree) return {
    kind: extra.isGoing && extra.isSafe ? { 2: 'double', 3: 'triple' }[extra.base] : kind, label: extra.isGoing && !extra.isSafe ? EXTRA_OUT[extra.base] : '', runs, outs: extra.isGoing && !extra.isSafe ? 1 : 0, runners: formatRunners(next), names,
    text: `${batterName} ${LABELS[kind]}！${runs > 0 ? `${runs}点` : ''}${extra.isGoing ? ` ${extraText(extra, m.outs + 1)}` : ''}`, cutter: null, home: extra.home, dive: null, isDivable: false, wall: null, isPerfect: false, offWall,
    extra: { from: kind, base: extra.base, isGoing: extra.isGoing, isSafe: extra.isSafe, at: extra.home.guard.at },
  };
  const moveText = isConceded ? throwText(m, home, bases[0]) : hasMoved ? ` そのすきに、${bases[0] ? '1塁の走者は3塁へ' : '打者は2塁へ'}` : '';
  const cutText = isCut ? ` 2塁の${names[1]}は、${cutter ? `${cutter.name}の返球で` : sniper ? `${sniper.name}の矢のような返球で` : ''}本塁憤死！（${m.outs + 1}死）${cutter ? '【曳光弾】' : sniper ? `【${SNIPE_LABEL}】` : ''}` : '';
  return {
    kind, label: isCut ? '本塁憤死' : isStuck ? STUCK_LABEL : isRolling && !isHalted ? RUNNING_LABEL : '', runs, outs, runners: formatRunners(next), names: isCut ? [names[0], null, names[2]] : names,
    text: `${batterName}${isStuck ? 'の打球が雪の壁にうまり、規定二塁打' : isRolling ? `の打球は草原の奥へ！ 走って${isHalted ? '三塁打' : '、走って、激走弾'}` : ` ${LABELS[kind]}`}！${runs > 0 ? `${runs}点` : ''}${moveText}${cutText}`, cutter, home: cutter ? null : home, dive, isDivable: !isHomer && !isTripled, chaseAt: guard?.at ?? null, wall: isPerfect ? null : wall, isPerfect, offWall,
  };
}
