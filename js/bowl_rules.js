// 四人の丼勝負の決まり。画面には触らない。調整する数字は RULES にまとめる
import { BOWL_MESSAGES, BOWL_MOVES, BOWL_TOOLS } from './bowl_skills.js';
import { PARTY } from './bowl_members.js';

export const RULES = {
  // 一面は赤井男を取り込んだ審判擬キ、二面は真の姿。two は必殺の痛手（0なら、二の目が出ても何も起きない）
  stages: { one: { boss: 60, attack: 4, two: 0 }, two: { boss: 290, attack: 7, two: 23 } },
  windupChance: 0.4, windupTwo: 1.6, // 必殺の予告が出る割合と、予告のあとの必殺の倍率
  twins: 5, // 二面で、こちらの目が二と二のときに、前衛が受ける痛手。倒れはしない
  assistChance: 0.125, maxTimes: 6, // 二面で、控えの能力が倍率に乗る割合と、乗せたあとの上限
  foxBack: 10, guard: 0.5, sideLow: 3, jamLess: 1, meal: 10, luckPer: 3, maxCard: 9,
};
const LADDER = [0, 1, 2, 3, 5]; // 倍率の段
const SEVEN = 7;
const KEEN = 2; // 敵の必殺の目
export const timesOf = (sum) => (sum === SEVEN ? 5 : sum === 2 ? 0 : sum <= 5 ? 1 : sum <= 9 ? 2 : 3);
export const sumOf = ([a, b]) => a + b;
const die = (random) => 1 + Math.floor(random() * 6);
export const hasKeen = (dice) => sumOf(dice) !== SEVEN && dice.includes(KEEN);

export const foeOf = ({ stage }) => RULES.stages[stage];
export const frontOf = (fight) => fight.team[fight.front];
export const patchMate = (fight, index, patch) => ({ ...fight, team: fight.team.map((mate, n) => (n === index ? { ...mate, ...patch } : mate)) });
export const standing = (fight) => fight.team.filter(({ hp }) => hp > 0).length;
const withOn = (fight, keys) => ({ ...fight, on: [...fight.on, ...keys.filter((key) => !fight.on.includes(key))] });
const withoutOn = (fight, ...keys) => ({ ...fight, on: fight.on.filter((key) => !keys.includes(key)) });
const sumSpells = (fight, kind) => fight.spells.filter((spell) => spell.kind === kind).reduce((total, { num }) => total + num, 0);
const healed = (fight, index, num) => { const { hp, max } = fight.team[index]; return hp > 0 ? patchMate(fight, index, { hp: Math.min(max, hp + num) }) : fight; };

// 前衛の札から3枚を配る。add は、引き直したときに足す数。役割（守り・並・一撃）は、数字が増えても変わらない
function deal(fight, random, add = 0) {
  const shuffled = frontOf(fight).deck.map((card) => ({ card, key: random() })).sort((a, b) => a.key - b.key);
  const hand = shuffled.slice(0, 3).map(({ card }) => ({ ...card, num: Math.min(RULES.maxCard, card.num + add) })).sort((a, b) => a.num - b.num);
  return { ...fight, hand };
}
// team は [主人公, 仲間3人]（bowl_members.js の fighterOf）。振り直しは、ツキ3につき1回
export const newFight = ({ team, tools = [], luck = 0 }, random) => deal({
  stage: 'one', team: team.slice(0, PARTY + 1), front: 0, boss: RULES.stages.one.boss, rerolls: Math.floor(luck / RULES.luckPer), tools: tools.map((id) => ({ id, isUsed: false })),
  next: 0, spells: [], on: [], peek: null, hasActed: false, isWindup: false, turn: 1, hand: [],
}, random);
// 二面へ。体力・使った技・道具・効いている技は引き継ぎ、飯盒の男の飯で、前衛の体力が戻る
export const toStageTwo = (fight, random) => deal({ ...healed(fight, fight.front, RULES.meal), stage: 'two', boss: RULES.stages.two.boss, peek: null, hasActed: false, isWindup: false, turn: 1 }, random);

// 敵の目を先に決める。予告の番は3つ振るので、二の目が出やすい
function rollFoe(isWindup, random) {
  const pool = [die(random), die(random), ...(isWindup ? [die(random)] : [])];
  return pool.indexOf(KEEN) > 1 ? [pool[0], KEEN] : [pool[0], pool[1]];
}

const addSpell = (kind, [num, left]) => (fight) => ({ ...fight, spells: [...fight.spells, { kind, num, left }] });
const EFFECTS = {
  next: (num) => (fight) => ({ ...fight, next: fight.next + num }),
  crowd: (num) => (fight) => ({ ...fight, next: fight.next + num * (standing(fight) - 1) }),
  plus: (spell) => addSpell('plus', spell),
  less: (spell) => addSpell('less', spell),
  on: (keys) => (fight) => withOn(fight, keys),
  reroll: (num) => (fight) => ({ ...fight, rerolls: fight.rerolls + num }),
  sharp: (num) => (fight) => patchMate(fight, fight.front, { sharp: frontOf(fight).sharp + num }),
  heal: (num) => (fight) => healed(fight, fight.front, num),
  healAll: (num) => (fight) => fight.team.reduce((current, _, n) => healed(current, n, num), fight),
  hurt: (num) => (fight) => patchMate(fight, fight.front, { hp: Math.max(1, frontOf(fight).hp - num) }),
  raise: (hp) => (fight) => { const fallen = fight.team.findIndex((mate) => mate.hp <= 0); return fallen < 0 ? fight : patchMate(fight, fallen, { hp }); },
  calm: () => (fight) => ({ ...fight, isWindup: false }),
  peek: (_, random) => (fight) => ({ ...fight, peek: rollFoe(fight.isWindup, random) }),
  redraw: (_, random) => (fight) => deal(fight, random, 1),
  free: () => (fight) => fight,
};
const applyEffect = (fight, effect, random) => Object.entries(effect).reduce((current, [key, value]) => EFFECTS[key](value, random)(current), { ...fight, hasActed: !effect.free });

const moveOf = (mate) => BOWL_MOVES[mate.move];
const messageOf = (mate) => BOWL_MESSAGES[mate.msg];
export const useMove = (fight, random) => applyEffect(patchMate(fight, fight.front, { hasMove: false }), moveOf(frontOf(fight)).effect, random);
export const useMessage = (fight, index, random) => applyEffect(patchMate(fight, index, { hasMsg: false }), messageOf(fight.team[index]).effect, random);
export const useTool = (fight, index, random) => applyEffect({ ...fight, tools: fight.tools.map((tool, n) => (n === index ? { ...tool, isUsed: true } : tool)) }, BOWL_TOOLS[fight.tools[index].id].effect, random);
// 前衛を替える。自分から替えた番は、次に受ける痛手が半分。倒れたあとの交代（isForced）は、1手に数えず、半分にもならない
export function swap(fight, index, random, isForced = false) {
  const next = deal({ ...fight, front: index }, random);
  return isForced ? next : withOn({ ...next, hasActed: true }, ['halve']);
}

const isHurt = ({ hp, max }) => hp > 0 && hp < max;
export const canSwap = (fight, index) => index !== fight.front && fight.team[index].hp > 0;
export const canMove = (fight) => frontOf(fight).hasMove && !(moveOf(frontOf(fight)).effect.crowd && standing(fight) < 2);
export const isUseful = (fight, index) => !messageOf(fight.team[index]).effect.heal || isHurt(frontOf(fight)); // 満タンなら、回復の伝令は使えない
export const canMessage = (fight, index) => canSwap(fight, index) && fight.team[index].hasMsg && isUseful(fight, index);
export function canTool(fight, index) {
  const { id, isUsed } = fight.tools[index];
  const { effect } = BOWL_TOOLS[id];
  if (isUsed) return false;
  if (effect.raise) return fight.team.some(({ hp }) => hp <= 0);
  if (effect.heal) return isHurt(frontOf(fight));
  if (effect.healAll) return fight.team.some(isHurt);
  return !effect.on || !effect.on.every((key) => fight.on.includes(key));
}

// 二面では、こちらの二と二も「あれの目」。攻撃は外れ、振り直しも、必ず当たる技も効かない
export const isTwins = ([a, b]) => a === KEEN && b === KEEN;
const isCurse = (fight, dice) => foeOf(fight).two > 0 && isTwins(dice);
// 自分の目。三つ振るときは、いちばんよい2つを使う。faces は振った目の全部、spareAt は使わなかった1つの番号
function throwOwn(fight, random) {
  const pair = [die(random), die(random)];
  if (!fight.on.includes('three')) return { dice: pair, faces: pair, spareAt: null };
  const faces = [...pair, die(random)];
  const rankOf = (dice) => (isCurse(fight, dice) ? -1 : timesOf(sumOf(dice)));
  return [2, 1, 0].map((spareAt) => ({ dice: faces.filter((_, n) => n !== spareAt), faces, spareAt })).reduce((best, set) => (rankOf(set.dice) > rankOf(best.dice) ? set : best));
}
// まれに、立っている控えの能力が1つ、倍率に乗る。足す数は、能力のランクで決まる（bowl_members.js の cardOf）
function callAssist(fight, times, random) {
  if (foeOf(fight).two === 0 || random() >= RULES.assistChance) return null;
  const helpers = fight.team.map((mate, index) => ({ index, hp: mate.hp, cards: mate.deck.filter(({ lift }) => lift) })).filter(({ index, hp, cards }) => index !== fight.front && hp > 0 && cards.length);
  if (!helpers.length) return null;
  const { index, cards } = helpers[Math.floor(random() * helpers.length)];
  const { icon, name, lift } = cards[Math.floor(random() * cards.length)];
  const add = Math.min(lift, RULES.maxTimes - times);
  return add > 0 ? { index, icon, name, add } : null;
}
const isMiss = (card, sum, way) => timesOf(sum) === 0 || (card.role === 'heavy' && timesOf(sum) === 1 && way !== 'drop');
const liftOf = (times) => LADDER[Math.min(LADDER.length - 1, LADDER.indexOf(times) + 1)];

// こちらの攻撃。first は振り直す前の振り（throwOwn の形）、isSaved は深呼吸や不時着で当たりに変えたとき
export function strike(fight, index, random) {
  const { arm } = frontOf(fight);
  const card = fight.hand[index];
  const [isSure, isSafe] = ['sure', 'safe'].map((key) => fight.on.includes(key));
  const thrown = throwOwn(fight, random);
  const isAgain = !isSure && !isCurse(fight, thrown.dice) && isMiss(card, sumOf(thrown.dice), arm.way) && fight.rerolls > 0;
  const last = isAgain ? throwOwn(fight, random) : thrown;
  const { dice } = last;
  const sum = sumOf(dice);
  const isCursed = isCurse(fight, dice);
  const wouldMiss = isCursed || isMiss(card, sum, arm.way);
  const isSaved = !isCursed && wouldMiss && (isSure || isSafe);
  const missed = wouldMiss && !isSaved;
  const base = missed ? 0 : Math.max(1, timesOf(sum));
  const isLifted = fight.on.includes('lift') && base > 0 && base < 5;
  const own = isLifted ? liftOf(base) : base;
  const assist = missed || sum === SEVEN ? null : callAssist(fight, own, random);
  const times = own + (assist?.add ?? 0);
  const bonus = arm.lv + (arm.way === 'side' && timesOf(sum) === 1 ? RULES.sideLow : 0);
  const boost = fight.next + sumSpells(fight, 'plus');
  const damage = missed ? 0 : card.num * times + bonus + boost;
  const curse = isCursed ? Math.min(RULES.twins, frontOf(fight).hp - 1) : 0;
  const spent = withoutOn(
    { ...patchMate(fight, fight.front, { hp: frontOf(fight).hp - curse }), boss: Math.max(0, fight.boss - damage), rerolls: fight.rerolls - (isAgain ? 1 : 0), next: missed ? fight.next : 0 },
    'three', ...(missed ? [] : ['sure']), ...(isLifted ? ['lift'] : []), ...(isSaved && !isSure ? ['safe'] : []),
  );
  return { fight: spent, card, first: isAgain ? thrown : null, last, dice, sum, own, times, assist, missed, isCursed, curse, isSaved, isLifted, damage, arm, bonus, boost };
}

// 必殺の痛手。画面にも出す
export const specialHit = (fight, isWindup = fight.isWindup) => Math.round(foeOf(fight).two * (isWindup ? RULES.windupTwo : 1));

// 敵の目と、キレ・空気読ミの効き目
function readFoe(fight, random) {
  const isTofu = fight.on.includes('fox');
  const before = isTofu ? [4, 3] : fight.peek ?? rollFoe(fight.isWindup, random);
  const canKill = foeOf(fight).two > 0;
  const isKeen = canKill && hasKeen(before);
  const isTame = isKeen && fight.on.includes('tame');
  const isParried = isKeen && !isTame && frontOf(fight).sharp > 0;
  const dice = isParried ? [die(random), die(random)] : before;
  const isTwo = hasKeen(dice);
  return { first: isParried ? before : null, dice, sum: sumOf(dice), isTame, isFox: sumOf(dice) === SEVEN, isSpecial: canKill && isTwo && !isTame, isQuiet: !canKill && isTwo };
}
// 敵の番。act は strike の結果。skip は、凍結や早抜キで番がなくなったとき、isQuiet は、一面で二の目が出て何も起きないとき
export function counter(fight, act, random) {
  const isStun = fight.on.includes('stun');
  const isQuick = fight.on.includes('quick') && !act.missed && act.times >= 2;
  if (isStun || isQuick) return { fight: { ...withoutOn(fight, isStun ? 'stun' : 'quick'), peek: null }, skip: isStun ? 'stun' : 'quick', damage: 0, back: 0 };
  const mate = frontOf(fight);
  const foe = readFoe(fight, random);
  const isHushed = foe.isSpecial && fight.on.includes('hush');
  const isHalved = fight.on.includes('halve');
  const isGuarded = act.card.role === 'guard';
  const share = (isGuarded ? RULES.guard : 1) * (isHalved ? 0.5 : 1) * (isHushed ? 0.5 : 1); // 守り・交代・技が重なると、4分の1になる
  const raw = foe.isFox || foe.isQuiet ? 0 : foe.isSpecial ? specialHit(fight) : foeOf(fight).attack * timesOf(foe.sum);
  const less = sumSpells(fight, 'less') + (mate.arm.way === 'jam' ? RULES.jamLess : 0);
  const damage = raw ? Math.max(1, Math.round(raw * share) - less) : 0;
  const isEndured = damage >= mate.hp && fight.on.includes('endure');
  const back = foe.isFox ? RULES.foxBack : 0;
  const hit = patchMate({ ...fight, boss: Math.max(0, fight.boss - back), peek: null }, fight.front, { hp: isEndured ? 1 : Math.max(0, mate.hp - damage), sharp: mate.sharp - (foe.first ? 1 : 0) });
  const spent = withoutOn(hit, 'fox', 'quick', ...(damage ? ['halve'] : []), ...(foe.isTame ? ['tame'] : []), ...(isHushed ? ['hush'] : []), ...(isEndured ? ['endure'] : []));
  return { ...foe, fight: spent, isHushed, isGuarded, isHalved: share < 1, share, isEndured, damage, less, back };
}

const canWindup = (fight) => foeOf(fight).two > 0 && !fight.isWindup;
export const nextTurn = (fight, random) => deal({
  ...fight, turn: fight.turn + 1, hasActed: false, isWindup: canWindup(fight) && random() < RULES.windupChance,
  spells: fight.spells.map((spell) => ({ ...spell, left: spell.left - 1 })).filter(({ left }) => left > 0),
}, random);
