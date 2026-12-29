// 軍医の孤島。4か所すべてを訪れたあと、司令本部へ帰ると、ときどき地図に現れる。週を進めずに、主人公が手術を1回だけ受けられる
// 島にいる間の様子は state.clinic に残す。手術の前は {}、受けたあとは { id, isSuccess, logs }
import { ABILITY_DEFS } from './abilities.js';
import { roleOf, rollGood } from './ability_awards.js';
import { FULL_LUCK, TOTAL_WEEKS } from './config.js';
import { isTwoWay } from './lineup.js';
import { UNTRAINED } from './member_stats.js';
import { receive } from './ration_find.js';
import { TALK_VERSIONS } from './talk_versions.js';

export const CLINIC = 'karakuri';
export const CLINIC_CHANCE = 0.25; // 司令本部へ帰るたびの確率
export const CLINIC_GAP_WEEKS = 20; // 一度訪れたら、この週数は現れない
export const FAN_CHANCE = 0.5; // 危険な手術に成功したとき、さらにこの確率で「軍扇ノ才」を覚える
export const SURGERY_RANKS = { hei: 0.5, otsu: 0.35, kou: 0.15 }; // 固有の能力が出なかったときに覚える能力の、レア度の割合
const NEEDED_FRONTS = ['north', 'west', 'south', 'curse'];
const IS_DOCTOR_DRAWN = Object.hasOwn(TALK_VERSIONS, CLINIC); // 博士の立ち絵（img/talk/karakuri.png）ができるまでは、島を出さない

export const STAMINA_COST = 10; // stamina を書いていない手術で減る体力
const MIN_STAMINA = 1; // 手術で力尽きることはない
const MAX_STAT = 100;
const MAX_SPEED_KMH = 165;

// success と fail は、成功と失敗で変わる数。危険な手術（isRisky）だけは、下の STAT_CHANGES の能力も変わる（打つ力と投げる力から、運で1つずつ）
export const TREATMENTS = {
  safe: { label: '安全', chance: 0.85, success: { points: 15 }, fail: { points: -10 } },
  normal: { label: '普通', chance: 0.6, success: { points: 35 }, fail: { points: -20, luck: -1 } },
  danger: { label: '危険', chance: 0.35, isRisky: true, success: {}, fail: { luck: -3, stamina: -30 } },
};
const STAT_CHANGES = {
  pitcher: [
    { key: 'speedKmh', label: '球速', success: 12, fail: -4, max: MAX_SPEED_KMH },
    { key: 'control', label: '制球', success: 24, fail: -8, max: MAX_STAT },
  ],
  batter: [
    { key: 'power', label: '長打力', success: 30, fail: -10, max: MAX_STAT },
    { key: 'meet', label: '巧打', success: 24, fail: -8, max: MAX_STAT },
  ],
};

// 危険な手術で変わるかもしれない能力の組。それぞれの組から、運で1つずつ変わる。成功（success）なら、打つ力と投げる力の両方の組。
// 失敗（fail）で下がるのは本職の組で、二刀流なら両方。本職を先に並べる
export function statChangesOf(hero, result) {
  const { pitcher, batter } = STAT_CHANGES;
  const [own, other] = hero?.pos === '投' ? [pitcher, batter] : [batter, pitcher];
  return result === 'success' || isTwoWay(hero) ? [own, other] : [own];
}
export const isClinicOpen = (state) => Boolean(state.eventFlags?.isClinicOpen);

const setFlags = (state, flags) => ({ ...state.eventFlags, ...flags });

// 司令本部へ帰ったときに、島が現れるかを決める。現れたら true
export function rollClinic(state, rng = Math.random, isReady = IS_DOCTOR_DRAWN) {
  const canAppear = isReady && state.week < TOTAL_WEEKS
    && NEEDED_FRONTS.every((id) => state.visitedFronts?.includes(id))
    && state.week >= (state.eventFlags?.clinicNextWeek ?? 0);
  const isOpen = canAppear && rng() < CLINIC_CHANCE;
  state.eventFlags = setFlags(state, { isClinicOpen: isOpen });
  return isOpen;
}

// ほかの戦線へ出発すると、島は見えなくなる
export function hideClinic(state) {
  if (isClinicOpen(state)) state.eventFlags = setFlags(state, { isClinicOpen: false });
}

export function arriveClinic(state) {
  if (!isClinicOpen(state)) return state;
  state.clinic = {};
  state.eventFlags = setFlags(state, { isClinicOpen: false, clinicNextWeek: state.week + CLINIC_GAP_WEEKS });
  return openClinic(state);
}

// 手術を選ぶ画面を出す
export function openClinic(state) {
  state.screen = 'clinic';
  state.message = '手術は一回だけ。どれを受ける？';
  return state;
}

const signed = (amount) => (amount > 0 ? `+${amount}` : `${amount}`);
// hasRank は、段階（S〜G）で見せる能力。球速は、ほかの画面と同じく km/h だけで見せる
const changeOf = (label, before, after, hasRank = false) => (before === after ? null : { label, before, after, hasRank });
const changeText = ({ label, before, after }) => `${label} ${signed(after - before)}`;
const pick = (list, rng) => list[Math.floor(rng() * list.length)];
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

// 主人公の能力を、成功なら上げ、失敗なら下げる。result は success か fail。新しい主人公と、変わった数（前とあと）を返す
function rebuildHero(hero, result, rng) {
  const valueOf = ({ key }) => hero[key] ?? UNTRAINED[key];
  const afterOf = (change) => clamp(valueOf(change) + change[result], 1, change.max);
  return statChangesOf(hero, result).map((group) => {
    const movable = group.filter((change) => afterOf(change) !== valueOf(change)); // もう上がらない能力は選ばない
    return pick(movable.length > 0 ? movable : group, rng);
  }).reduce(({ hero: current, notes }, change) => {
    const { key, label } = change;
    const [before, after] = [valueOf(change), afterOf(change)];
    return { hero: { ...current, [key]: after }, notes: [...notes, changeOf(label, before, after, key !== 'speedKmh')] };
  }, { hero, notes: [] });
}

const hasAbility = (hero, id) => (hero.abilities ?? []).some((ability) => (ability.id ?? ability) === id);
const learn = (hero, id) => ({ ...hero, abilities: [...(hero.abilities ?? []), ABILITY_DEFS[id]] });

// 危険な手術に初めて成功すると、二刀流になる。野手には「投」、投手には「外」と「一」のサブ守備が付く。
// 持っていない能力は、慣れないことをするときの値で始め、経験点でも伸ばせるようにする（upgrade_menu.js）
const NEW_ROLES = {
  pitcher: { subPos: ['外', '一'], desc: '野手としても試合に出られる' },
  batter: { subPos: ['投'], desc: '投手としてマウンドに立てる' },
};
const newRoleOf = (hero) => NEW_ROLES[hero.pos === '投' ? 'pitcher' : 'batter'];
const becomeTwoWay = (hero) => ({
  ...UNTRAINED, breakingBalls: [], ...hero, subPos: [...new Set([...(hero.subPos ?? []), ...newRoleOf(hero).subPos])],
});

// 危険な手術に成功したときに覚える能力。軍扇ノ才は、覚えるまで成功のたびに確率で、絡繰ノ腕は2回目の成功で必ず。
// どちらも出なかったら、丙・乙・甲のどれかを1つ（本職で役に立ち、まだ持っていないもの）
function abilitiesToLearn(hero, isFirstSuccess, rng) {
  const hasFan = !hasAbility(hero, 'gunsen') && rng() < FAN_CHANCE;
  const hasArm = !isFirstSuccess && !hasAbility(hero, 'karakuri_arm');
  const own = [hasFan && 'gunsen', hasArm && 'karakuri_arm'].filter(Boolean);
  return own.length > 0 ? own : [rollGood(hero, roleOf(hero), SURGERY_RANKS, rng)?.id].filter(Boolean);
}

// 手術を受ける。1回の訪問で1つだけ
export function operate(state, id, rng = Math.random) {
  const treatment = TREATMENTS[id];
  if (!treatment || !state.clinic || state.clinic.id) return state;
  const isSuccess = rng() < treatment.chance;
  const result = isSuccess ? 'success' : 'fail';
  const { points = 0, luck = 0, stamina = -STAMINA_COST } = treatment[result];
  const [before, ...mates] = state.team;
  const { hero: rebuilt, notes } = treatment.isRisky ? rebuildHero(before, result, rng) : { hero: before, notes: [] };
  const isNewRole = Boolean(treatment.isRisky) && isSuccess && !isTwoWay(rebuilt);
  const hero = isNewRole ? becomeTwoWay(rebuilt) : rebuilt;
  const learnt = treatment.isRisky && isSuccess ? abilitiesToLearn(hero, isNewRole, rng) : [];
  const now = { points: state.points ?? 0, luck: state.luck ?? 0, stamina: state.stamina };
  state.points = Math.max(0, now.points + points);
  state.luck = clamp(now.luck + luck, 0, FULL_LUCK);
  state.stamina = Math.min(now.stamina, Math.max(MIN_STAMINA, now.stamina + stamina));
  state.team = [learnt.reduce(learn, hero), ...mates];
  const changes = [changeOf('経験点', now.points, state.points), ...notes, changeOf('体力', now.stamina, state.stamina), changeOf('ツキ', now.luck, state.luck)].filter(Boolean);
  const role = isNewRole ? newRoleOf(hero) : null;
  state.clinic = {
    id,
    label: treatment.label,
    isSuccess,
    changes,
    learnt,
    role,
    logs: [
      `${treatment.label}な手術は、${isSuccess ? '成功した！' : '失敗した……。'}`,
      changes.map(changeText).join('／'),
      learnt.length > 0 && `${learnt.map((ability) => `「${ABILITY_DEFS[ability].name}」`).join('')}を覚えた！`,
      role && `守備位置${role.subPos.map((pos) => `「${pos}」`).join('')}を習得した！`,
    ].filter(Boolean),
  };
  state.message = isSuccess ? '体が、軽い……！' : '体が、言うことをきかない……。';
  return state;
}

// 島を出て、戦線選びに戻る。週は進まない
export function leaveClinic(state) {
  const hasGift = Boolean(state.clinic?.id) && receive(state, 'prototype'); // 手術を受けると、試作品を持たされる
  state.clinic = null;
  state.screen = 'command';
  state.passage = 'home'; // 船で司令本部へ帰る（js/voyage.js）
  state.message = `${hasGift ? '「博士の試作品」を持たされた！ ' : ''}島は、霧の向こうに消えた。次の戦線を選べ！`;
  return state;
}
