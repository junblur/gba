// js/royal_match.js
// 御前試合（監督指示型ステートマシン）
// 1打席/場面単位で進行し、戦術カード・伝令・選手交代・特能/一服バフを反映する

import { withSeed } from './rng.js';
import { rollPitchCalls } from './pitch_sequence.js';
import { courseOf, formEffects, formsFor, formsInScene, isHeldScene, isLeftBatter, setupBoost, setupDrain } from './player_forms.js';
import { ballEffect, rivalPitches, stuffBonus, throwChosen, throwPitch } from './pitch_types.js';
import { STATUS_DEFAULT } from './config.js';
import { abilitiesOf, battingBonus, isCutOff, LINEUP_SIZE, pitchingBonus, rollConditions, stealSpeedOf } from './match_abilities.js';
import { getPositionFitRate } from './characters.js';
import { cursedConditions, gearBuffs, liftedConditions, matchGearNames } from './gear.js';
import { medalBuffs, tallyPlay } from './medals.js';
import { toolBuffs } from './island.js';
import { advanceOnError, ERROR_KINDS, errorHitTrade, errorText, fieldingSkill, memberAt, rivalNine, rollError } from './fielding_skill.js';
import { ATK_TACTICS, DEF_TACTICS } from './tactics.js';
import { applyQuirks, gambleCards, rollQuirks } from './tactic_quirks.js';
import { drawTactics as drawCards, EXTRA_LEVEL, extraTactics } from './tactic_draw.js';
import { formatRunners, getRunnerList, getRunnerNames, isScoringPosition, RUNNER_PATTERNS, walkRunners } from './runners.js';
import { createRivalStaff, manageRival, pickRunPlan, runSpeedOf, stealGuard } from './rival_staff.js';
import { rivalDefense } from './rival_defense.js';
import { createMatchPrep, lineupTeam, misfitHitRate, rollTeamConditions } from './lineup.js';
import { UNTRAINED } from './member_stats.js';
import { battedBallOdds, ADVANCE_LABEL, BUNTS, DEFAULT_TRAJECTORY, pickEnemyPlan, pickEnemyShift, tendencyOf } from './shift.js';
import { fatigueOf, staminaSupport, tire } from './pitcher_stamina.js';
import { enemyBatterOf, enemyBatting, enemyPitcherOf, enemyPitching, enemyPitchingStats, guestTeamOf, nineOf, rivalTeam } from './rivals.js';
import { guestDefense } from './guest_defense.js';
import { rivalFaceOf, rivalFaceOnField, rollRivalFaces } from './rival_faces.js';
import { addRecap, startRecap } from './recap.js';
import { parkOdds, rollGround, sideWeights, traitsOf } from './park_traits.js';
import { homerWind, isDusty, rollWeather, shiftWind, skyEffect } from './weather.js';
import { announceFeats } from './feats.js';
import { playFated } from './fated.js';
import { startHuddle } from './huddle.js';
import { addRevenge, blamedOf, droppedText, isHitBatter, LOOSE, noteLoose, playLoose, rollDropped, rollLoose, rollWildPass, WORDS } from './loose_ball.js';
import { addAfterPass, canPass, PASS, passNotice, passPitch, passPitches, playPass, rivalPasses } from './pass_play.js';
import { orderPickoff, rivalPickoff } from './pickoff.js';
import { orderHidden } from './hidden_ball.js';
import { orderDouble } from './double_steal.js'; import { orderHomeSteal } from './home_steal.js';
import { autoFoe, finishFoeDouble, startFoeDouble } from './foe_double.js'; import { autoFoeHome, finishFoeHome, foeHomeRates, startFoeHome } from './foe_home.js';
import { autoRundown, catchRunner, finishRundown } from './rundown.js';
import { advanceHalf, endIfSettled, firstHalf, orderWord } from './innings.js'; import { tickWarm } from './bullpen.js'; import { moundEdge, riseEdge, tryRise } from './ash_rise.js';
import { countDeed } from './match_deeds.js';
import { playHit, RUNNING_LABEL } from './hit_play.js'; import { EXTRA_OUT } from './extra_base.js'; import { hideSpeed, lurkerFor } from './jungle_hunter.js'; import { foeWatch, isWatchStop, noteWatchEnd, ownWatch } from './record_watch.js'; import { noteBalls, pickFoeSit, straightMix, useSit } from './sit_on.js';
import { measureHomer } from './homer_far.js';
import { rollOut } from './out_play.js';
import { notePlay } from './player_record.js';
import { keepKeyPlay } from './key_play.js';
import { createLine, recordPlay } from './scoreboard.js';
import { needsDefense } from './substitution.js';
import { extraMatchOf } from './extra_matches.js';
import { bendRunning, momentsOf, noteTurn, tryPickoff } from './ability_moments.js';
import { extraLevelOf, hasSuppressRed, highBallEdge, matchupOf, pitchEdge, withKind } from './matchup.js';
import { placeRunners, playSmallBall, runnerToGo } from './small_ball.js'; import { feintOf, twistPlan, useFeint, WAIT } from './feint_tactics.js';
import { CHOICE_LABEL, thirdOf } from './third_runner.js';
import { noteSteal } from './steal_play.js';
import { handleMessenger } from './messengers.js';
import { ballChance, skillOdds } from './manual_rules.js';
import { bendOdds, moveEffects, readPlan, spendMoves, useMove } from './unique_moves.js';

// enemyPower は試合での強さ。shownPower は画面に出す戦力で、文字が F・E・D・C・B・A になる（team_power.js）。
// isHome は、自軍が後攻の試合。投手が疲れると打ちやすくなる分、終盤ほど enemyPower を高くしてある。勝率を見て直すときは、rivals.js の balance を変える
export const ROYAL_MATCH_SCHEDULE = [
  { week: 16, title: '親善試合', enemyTeam: '第二遊撃隊', enemyPower: 42, shownPower: 42 },
  { week: 40, title: '駐屯地対抗戦', enemyTeam: '北嶺守備隊', enemyPower: 49, shownPower: 48, isHome: true },
  { week: 76, title: '地区予選・御前試合', enemyTeam: '鉄甲連隊', enemyPower: 60, shownPower: 53 },
  { week: 104, title: '百年記念・御前試合', enemyTeam: '近衛独立隊', enemyPower: 78, shownPower: 56, isHome: true },
  { week: 156, title: '決戦前夜・御前試合', enemyTeam: '黒鉄大隊', enemyPower: 87, shownPower: 58 },
  { week: 200, title: '御前大試合', enemyTeam: '帝国選抜隊', enemyPower: 106, shownPower: 60, isHome: true },
];

export { ATK_TACTICS, DEF_TACTICS };

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// 四球の確率。制球が悪い、または疲れた投手ほど増える
const BASE_WALK_PROB = 0.08;
const AVERAGE_CONTROL = 50;
// 四球で増える出塁の分だけ、安打を減らす割合（得点の入り方を保つ）
const WALK_HIT_TRADE = 0.74;
// 守備の能力1につき、相手の安打の確率を下げる量
const DEFENSE_HIT_RATE = 0.001;
// 安打のうち本塁打になる割合の上限（弾道を掛けたあと）
const MAX_HOMER_RATE = 0.35;

const walkChance = (control) => clamp(BASE_WALK_PROB + (AVERAGE_CONTROL - control) * 0.0015, 0.03, 0.18);

export const scheduledMatchOf = (state) => ROYAL_MATCH_SCHEDULE.find(({ week }) => week === state.week) ?? extraMatchOf(state); // 番外試合もここで探す。なければ null

// 備え（gear.js）と勲章は、ほかの人の部隊との対戦では効かない
function buildInitialBuffs(state, isGuest = false) {
  const buffs = [];
  if ((state.eventFlags?.redSuppressTurns ?? 0) > 0) {
    buffs.push({
      target: 'all',
      effect: { suppressRed: true },
      duration: state.eventFlags.redSuppressTurns,
      label: '一服（赤特抑止）',
    });
  }
  return [...buffs, ...toolBuffs(state), ...(isGuest ? [] : [...gearBuffs(state), ...medalBuffs(state)])];
}

// 物語の試合の前の準備。自軍と相手の、全員の調子を決める。相手の調子は、士気に左右されない
export function createStoryPrep(state, random = Math.random) {
  const { players } = rivalTeam(scheduledMatchOf(state)?.enemyTeam);
  return { ...createMatchPrep(state, random, (conditions) => liftedConditions(state, conditions, random)), weather: rollWeather(scheduledMatchOf(state)?.enemyTeam, random), enemyConditions: cursedConditions(state, rollTeamConditions(players, undefined, random)) };
}

/**
 * 御前試合Stateを生成する。pace は、進め方（isPeakOnly）
 */
export function createRoyalMatchState(state, preset = null, prep = null, pace = {}) {
  const sched = preset || scheduledMatchOf(state) || {
    week: state.week || 1,
    title: '親善試合',
    enemyTeam: '第二遊撃隊',
    enemyPower: 45,
  };
  const roster = Array.isArray(state.team) && state.team.length > 0 ? state.team : [];
  const team = lineupTeam(roster, prep?.lineup);
  const focusPlayer = roster[0]?.name || state.heroName || '主人公';
  const pitcher = team.find((m) => m.pos === '投' || m.pos === 'P') || team[0] || { name: '先発投手' };

  const mState = {
    week: sched.week,
    title: sched.title,
    enemyTeam: sched.enemyTeam,
    enemyPower: sched.enemyPower,
    enemyConditions: prep?.enemyConditions ?? {}, // 相手の調子。{ 名前: 調子 }
    ...(sched.isGuest ? { isGuest: true, ownPower: sched.ownPower } : {}), // ほかの人の部隊との対戦（versus.js）
    inningNum: 1,
    ...(prep?.weather ? { weather: prep.weather } : {}), // 天気と風（weather.js）
    ...(sched.isHome ? { isHome: true } : {}), // 自部隊が後攻
    half: firstHalf(sched.isHome), // 'top' = 自部隊攻撃, 'bottom' = 自部隊守備（表・裏の言葉は innings.js）
    inning: '1回表',
    outs: 0,
    runners: 'なし',
    score: { team: 0, enemy: 0 },
    pitchRoll: rollPitch(), // 次の打席の決め球を決める乱数
    line: createLine(), // 回ごとの得点と安打（scoreboard.js）
    pitchCount: { team: 0, enemy: 0 },
    stamina: { team: 100, enemy: 100 },
    denreiAtk: 3,
    denreiDef: 3,
    focusPlayer,
    activePitcherName: pitcher.name,
    batterIndex: 0,
    uniqueTacticUsed: {}, // 固有の技を使った隊員。{ 名前: true }（unique_moves.js）
    moves: [], // いま効いている固有の技
    lineup: prep?.lineup ?? null,
    bench: prep ? roster.map(({ id }) => id).filter((id) => !prep.lineup.order.includes(id)) : [],
    retired: [],
    pinch: {},
    starter: pitcher.name, // 先発した投手
    faced: { pitcher: pitcher.name, count: 0 }, // いまの投手が、この登板で相手にした打者の人数
    sub: null,
    enemyBatterIndex: 0,
    enemyFaces: rollRivalFaces(), // 相手の9人の顔（打順の順）
    ...createRivalStaff(), // 相手の継投・伝令・固有戦術（rival_staff.js）
    enemyShift: 'normal', // 相手の守備シフト
    ownShift: 'normal', // 自軍の守備シフト。守りの回が終わると戻る
    enemyPlan: null, // 相手の打者のねらい
    aim: null, // バントの方向を選んでいるあいだの { tacticId, side }
    conditions: prep?.conditions ?? rollConditions(team),
    activeBuffs: [...buildInitialBuffs(state, sched.isGuest), ...(sched.buffs ?? [])], // buffs は、勝ち抜き戦の異変（gauntlet.js）
    logs: [`【${sched.isGuest ? '対戦' : sched.isPractice ? '練習試合' : '御前試合'}】${state.teamName || '第一補給隊'} vs ${sched.enemyTeam}（${sched.title}）${orderWord(sched)}で開始！`, ...(sched.isGuest ? [] : matchGearNames(state).map((name) => `「${name}」が効いている。`))],
    done: false,
    resultText: '',
    needsIntervention: false,
    tactics: [],
    isPeakOnly: Boolean(pace.isPeakOnly),
    isRushing: false,
  };

  return advanceUntilInterventionOrEnd(state, mState);
}

// 画面に出ている自軍の隊員。攻撃中は打者、守備中は投手
export function getOwnMemberOnField(state, m) {
  const team = getMatchTeam(state, m);
  if (m.half === 'top') return team[(m.batterIndex ?? 0) % team.length] ?? null;
  return findActivePitcher(team, m);
}

// 画面に出ている打者と投手のフォーム
export function getFormsOnField(state, m, tacticId = null) {
  const own = getOwnMemberOnField(state, m);
  return m.half === 'top' ? formsInScene(m, state.week, own, enemyPitcherOf(m), tacticId) : formsInScene(m, state.week, enemyBatterOf(m), own);
}

// 打っている人が左の打席にいるか
export function isLeftOnField(state, m) {
  const own = getOwnMemberOnField(state, m);
  return m.half === 'top' ? isLeftBatter(own, enemyPitcherOf(m)) : isLeftBatter(enemyBatterOf(m), own);
}

// 画面に出ている自軍の捕手（絵を選ぶためだけに使う）。攻撃中は null。
// 本職が負傷・病気か登板中なら、捕手もできる元気な隊員が代わりに務める
export function getOwnCatcherOnField(state, m) {
  if (m.half === 'top') return null;
  const team = getMatchTeam(state, m);
  const pitcher = findActivePitcher(team, m);
  const others = team.slice(0, LINEUP_SIZE).filter((member) => member !== pitcher);
  const isHealthy = ({ status }) => (status || STATUS_DEFAULT) === STATUS_DEFAULT;
  const isCatcher = ({ pos }) => pos === '捕';
  if (m.lineup) return others.find(isCatcher) ?? null; // オーダーで決めた捕手は、具合が悪くてもそのまま
  return (
    others.find((member) => isCatcher(member) && isHealthy(member)) ||
    others.find((member) => member.subPos?.includes('捕') && isHealthy(member)) ||
    others.find(isCatcher) ||
    null
  );
}

function findActivePitcher(team, m) {
  return (
    team.find((x) => x.name === m.activePitcherName) ||
    team.find((x) => x.pos === '投' || x.pos === 'P') ||
    team[0] ||
    null
  );
}

// この試合に出ている隊員を、打順に並べたもの
export function getMatchTeam(state, m) {
  return lineupTeam(state.team || [], m?.lineup);
}

// 打席で使う力。投手には打撃の能力がないので、決まった値にする
export const battingStatsOf = (member) => ({
  trajectory: member?.trajectory ?? DEFAULT_TRAJECTORY, meet: member?.meet ?? 50, power: member?.power ?? 50, speed: member?.speed ?? 40,
});

// 投手の力。野手が投げるときは、低い値にする
export const pitchingStatsOf = (member) => ({ stamina: member?.staminaStat ?? UNTRAINED.staminaStat, control: member?.control ?? 50 });

function getCurrentBatterName(state, m) {
  const team = getMatchTeam(state, m);
  if (m.half !== 'top') return enemyBatterOf(m).name;
  return team.length === 0 ? m.focusPlayer : team[m.batterIndex % team.length].name;
}

function shouldStopForIntervention(state, m) {
  if (m.done) return false;
  if (m.isSameBatter || isWatchStop(m, getCurrentBatterName(state, m))) return true; // 盗塁などのあと、同じ打者への指示を続ける。大記録が近い打席も見せる
  if (m.inningNum >= 9) return true; // 9回と延長は、全部の打席
  if (m.inningNum >= 7 && m.runners !== 'なし') return true;
  if (m.inningNum >= 4 && isScoringPosition(m.runners)) return true;

  if (m.half === 'top' && getCurrentBatterName(state, m) === m.focusPlayer) return true;

  if (m.half === 'bottom' && m.activePitcherName === m.focusPlayer && m.runners !== 'なし') return true;

  return false;
}

// 「山場」で止まる場面。主人公の打席、7回からの接戦の得点圏、主人公が投げているときの得点圏
const CLOSE_GAP = 2;
function isPeak(state, m) {
  if (m.half === 'top' && getCurrentBatterName(state, m) === m.focusPlayer) return true;
  if (isWatchStop(m, getCurrentBatterName(state, m))) return true;
  if (!isScoringPosition(m.runners)) return false;
  if (m.inningNum >= 7 && Math.abs(m.score.team - m.score.enemy) <= CLOSE_GAP) return true;
  return m.half === 'bottom' && m.activePitcherName === m.focusPlayer;
}

// 進め方（control_switch.js）で飛ばす場面か。isPeakOnly は山場だけ、isRushing は決着まで止まらない。
// isFollowUp は、指示した盗塁などのすぐあとで、同じ打者が続くとき
function isPassed(state, m, isFollowUp) {
  if (m.isRushing) return true;
  return Boolean(m.isPeakOnly) && !isFollowUp && !isPeak(state, m);
}

// 進め方で飛ばした打席は、「おまかせ」で指示したことにする。相手も伝令や固有戦術を使わないので、レベルを少し下げて、
// 自分で「おまかせ」を選び続けたときと、勝ちやすさをそろえる
const DELEGATED_LEVEL = 4;
function playDelegated(state, m) {
  readyOpponent(state, m);
  const id = m.half === 'top' ? 'auto_atk' : 'auto_def';
  const tactic = { ...[...ATK_TACTICS, ...DEF_TACTICS].find((t) => t.id === id), lv: DELEGATED_LEVEL };
  const { notices, steal } = m;
  const play = simulateOnePlateAppearance(state, m, tactic);
  Object.assign(m, { notices, steal }); // 飛ばした打席の知らせは、まとめて出さない
  return play;
}

function tickBuffsOnTurn(m) {
  if (!Array.isArray(m.activeBuffs)) m.activeBuffs = [];
  m.activeBuffs = m.activeBuffs
    .map((b) => ({ ...b, duration: (b.duration ?? 1) - 1 }))
    .filter((b) => b.duration > 0);
}

const rollPitch = () => [Math.random(), Math.random()];

function getBuffBonus(m, targetSide, statKey) {
  let sum = 0;
  for (const b of m.activeBuffs || []) {
    if (b.target === targetSide || b.target === 'all') {
      sum += b.effect?.[statKey] || 0;
    }
  }
  return sum;
}

// 2ストライクからのバントのファウルは三振になるので、その球は出さない（カウントは変わらない球なので、抜いてもずれない）
function dropThreeBuntFouls(pitches, bunt) {
  if (!bunt) return pitches;
  return pitches.filter(({ call }, i) => call !== 'foul' || pitches[i - 1]?.strikes !== 2);
}

// 打球の結果の確率。シフトは、指示を出した打席にだけ効く
function getBattedBallOdds(m, tactic, enemyBatter, ownTrajectory) {
  if (m.half === 'top') return battedBallOdds(tactic ? m.enemyShift : 'normal', tendencyOf(tactic?.id), ownTrajectory);
  return battedBallOdds(tactic ? m.ownShift : 'normal', enemyBatter.tendency, enemyBatter.trajectory);
}

function playEnemyPlan(m, runnerNames, { batter, meet, speed }, running) {
  const { tacticId, side } = m.enemyPlan ?? {};
  if (!tacticId) return null;
  return playSmallBall(tacticId, {
    bases: runnerNames, outs: m.outs, batterName: batter.name, shift: m.ownShift, side, stats: { meet, speed, lv: 4 }, ...running,
  });
}

// 投手が代わっていたら、0人から数え直す。途中のセーブで記録がなければ、登板直後とはみなさない
function facedCountOf(m) {
  if (!m.faced) return Infinity;
  return m.faced.pitcher === m.activePitcherName ? m.faced.count : 0;
}

// いまの場面。特殊能力が働くかどうかを決める。試合の計算と、能力の表示（ability_show.js）の両方が使う。state を渡すと、打者と投手の組み合わせも入る
export const sceneOf = (m, tacticId, state = null) => ({
  ...momentsOf(m, state && getOwnMemberOnField(state, m), state?.team),
  inning: m.inningNum,
  isScoring: isScoringPosition(m.runners),
  hasRunner: m.runners !== 'なし',
  isOnThird: m.runners === '満塁' || m.runners.includes('3塁'),
  outs: m.outs,
  lead: m.score.team - m.score.enemy,
  tacticId,
  conditions: m.conditions,
  suppressRed: hasSuppressRed(m),
  facedCount: facedCountOf(m),
});

const rivalThrower = (m, pitcher) => (m.isGuest ? pitcher : { ...pitcher, ...rivalPitches(m.enemyTeam, m.enemyRelief) });

// 自操作式で打つとき、これから来る球を先に知る。applyMatchTactic の決め球と、必ず同じ球になる。
// control は相手投手の制球、ballRate は外れた球が来る割合
export function previewPitch(state, m, tacticId) {
  const rival = enemyPitching(m, sceneOf(m, tacticId, state));
  const control = rival.control + moveEffects(m, getOwnMemberOnField(state, m)?.name).enemyControl + moundEdge(m).control;
  const { rate } = fatigueOf(rival.pitcher, m.stamina.enemy);
  const rolls = [...(m.pitchRoll ?? [0.1, 0.5])];
  const pitch = throwPitch(rivalThrower(m, rival.pitcher), { boost: moundEdge(m).kmh, tacticId, freshness: rate, mix: straightMix(m, rival.pitcher.name) }, () => rolls.shift() ?? 0.5);
  const balls = rivalThrower(m, rival.pitcher).breakingBalls ?? []; // 持ち球。狙いを選ぶときの手がかりに出す
  return { pitch, balls, control: control * rate, ballRate: ballChance(walkChance(control * rate) + rival.walkGiven + riseEdge(m).walk) };
}

// 士気が50から1離れるごとの、安打の確率の増減。士気は、札のレベルと調子にも効くので、ここは控えめにする
const MORALE_HIT_RATE = 0.0007;

function simulateOnePlateAppearance(state, m, chosenTactic = null, extraPower = 0, extraMeet = 0, side = null, skill = null) {
  const team = getMatchTeam(state, m);
  const suppressRed = hasSuppressRed(m);

  const activeBatter = m.half === 'top' && team.length > 0 ? team[m.batterIndex % team.length] : null;
  const activePitcher = findActivePitcher(team, m);
  const ownCatcher = getOwnCatcherOnField(state, m);
  const ownCatcherId = ownCatcher?.id ?? null;
  const rivalFace = rivalFaceOnField(m);

  const scene = sceneOf(m, chosenTactic?.id, state);
  const batting = battingBonus({ team, batter: activeBatter, pitcher: activePitcher, scene });
  const pitching = pitchingBonus({ team, pitcher: activePitcher, scene });
  const batAbBonus = batting.bonus;
  const pitAbBonus = pitching.bonus;
  const enemyBat = enemyBatting(m, scene);
  const move = moveEffects(m, (m.half === 'top' ? activeBatter : activePitcher)?.name);
  const [rawPitching, arm] = [enemyPitching(m, scene), moundEdge(m)]; // arm は、登板したばかりの投手の仕上がり（bullpen.js）
  const enemyPit = { ...rawPitching, control: rawPitching.control + move.enemyControl + (m.half === 'top' ? arm.control : 0) };
  const ownFatigue = fatigueOf(activePitcher, m.stamina.team);
  const enemyFatigue = fatigueOf(enemyPit.pitcher, m.stamina.enemy);
  const abilityLabels = m.half === 'top'
    ? [...move.labels, ...batting.labels, ...enemyPit.labels, ...enemyFatigue.labels]
    : [...move.labels, ...pitching.labels, ...ownFatigue.labels, ...enemyBat.labels];

  const lv = chosenTactic?.lv ?? 4;
  const lvFactor = (lv - 4) * 0.04;
  const moraleFactor = ((state.morale ?? 50) - 50) * MORALE_HIT_RATE;

  const ownStats = battingStatsOf(activeBatter);
  const teamMeet = ownStats.meet + (batAbBonus.meet || 0) + getBuffBonus(m, 'team', 'meet') + move.meet + extraMeet + (chosenTactic?.meetMod || 0) + enemyPit.ownMeet;
  const teamPower = ownStats.power + (batAbBonus.power || 0) + getBuffBonus(m, 'team', 'power') + move.power + extraPower + (chosenTactic?.powerMod || 0) + enemyPit.ownPower;
  const enemyDef = m.enemyPower ?? 50;
  const enemyBatter = enemyBat.batter;
  let odds = getBattedBallOdds(m, chosenTactic, enemyBatter, ownStats.trajectory);

  let hitProb = clamp(0.27 + (teamMeet - enemyPit.control) * 0.003 + moraleFactor + lvFactor - enemyPit.defense * DEFENSE_HIT_RATE, 0.08, 0.62);
  let hrProb = clamp(0.04 + (teamPower - enemyDef) * 0.002 + (chosenTactic?.hrMod || 0) + lvFactor * 0.5, 0.01, 0.25);
  let kProb = clamp(0.18 - (teamMeet - enemyPit.control) * 0.002 + (chosenTactic?.kMod || 0), 0.04, 0.42);

  let walkProb = walkChance(enemyPit.control * enemyFatigue.rate) + enemyPit.walkGiven;

  if (m.half === 'bottom') {
    const pitCtrl = pitchingStatsOf(activePitcher).control + (pitAbBonus.control || 0) + getBuffBonus(m, 'team', 'control') + move.control + (chosenTactic?.controlMod || 0) + arm.control;
    const stamFactor = ownFatigue.rate;
    const enemyMeet = enemyBat.meet + getBuffBonus(m, 'enemy', 'meet') + (pitAbBonus.enemyMeet || 0) + getBuffBonus(m, 'team', 'enemyMeet') + move.enemyMeet + (chosenTactic?.contactMod || 0);
    const enemyPower = enemyBat.power + getBuffBonus(m, 'enemy', 'power') + (pitAbBonus.enemyPower || 0) + getBuffBonus(m, 'team', 'enemyPower') + move.enemyPower + (chosenTactic?.powerMod || 0);
    m.enemyBatterIndex = (m.enemyBatterIndex ?? 0) + 1;
    if (m.faced) m.faced = { pitcher: m.activePitcherName, count: scene.facedCount + 1 };
    const fielding = ((pitAbBonus.defense || 0) + getBuffBonus(m, 'team', 'defense')) * DEFENSE_HIT_RATE - misfitHitRate(team);
    hitProb = clamp(0.28 + (enemyMeet - pitCtrl * stamFactor) * 0.003 - moraleFactor - lvFactor - fielding + (m.isGuest ? 0 : rivalTeam(m.enemyTeam).balance.attack), 0.08, 0.62);
    hrProb = clamp(0.04 + (enemyPower - 50 * stamFactor) * 0.002 + (chosenTactic?.hrMod || 0) - lvFactor * 0.4, 0.01, 0.25);
    kProb = clamp(0.16 + (pitCtrl * stamFactor - enemyMeet) * 0.002 + (chosenTactic?.kMod || 0), 0.04, 0.42);
    walkProb = walkChance(pitCtrl * stamFactor) + (pitAbBonus.walkGiven || 0);
    const skill = fieldingSkill(team, enemyDef);
    hitProb = Math.max(0.05, hitProb + skill.hit);
    odds.dp *= skill.dp; // 走者の生還は、home_rules.js と third_runner.js が肩力を見る
    const stuff = stuffBonus(activePitcher, stamFactor);
    kProb = clamp(kProb + stuff.strikeout, 0.04, 0.5);
    hitProb = clamp(hitProb + stuff.hit, 0.08, 0.62);
    m.stamina.team = tire(m.stamina.team, pitchingStatsOf(activePitcher).stamina + staminaSupport(team, activePitcher, { suppressRed }) + getBuffBonus(m, 'team', 'staminaStat'), (enemyBat.bonus.drain ?? 0) + setupDrain(activePitcher));
  } else {
    const guest = guestTeamOf(m);
    if (guest) {
      const defense = guestDefense(guest, { control: enemyPit.control, fatigue: enemyFatigue.rate, ownPower: m.ownPower });
      hitProb = clamp(0.27 + (teamMeet - defense.control) * 0.003 + moraleFactor + lvFactor - enemyPit.defense * DEFENSE_HIT_RATE + defense.hit, 0.08, 0.62);
      hrProb = clamp(0.04 + defense.homer(teamPower) + (chosenTactic?.hrMod || 0) + lvFactor * 0.5, 0.01, 0.25);
      kProb = clamp(0.18 - (teamMeet - defense.control) * 0.002 + (chosenTactic?.kMod || 0) + defense.strikeout, 0.04, 0.5);
      odds.dp *= defense.odds.dp;
    } else {
      const defense = rivalDefense({ ...enemyPit.pitcher, ...rivalPitches(m.enemyTeam, m.enemyRelief) }, { control: enemyPit.control + getBuffBonus(m, 'enemy', 'control'), fatigue: enemyFatigue.rate, power: enemyDef, balance: rivalTeam(m.enemyTeam).balance.defend });
      hitProb = clamp(0.27 + (teamMeet - defense.control) * 0.003 + moraleFactor + lvFactor - enemyPit.defense * DEFENSE_HIT_RATE + defense.hit, 0.08, 0.62);
      hrProb = clamp(0.04 + (teamPower - defense.power) * 0.002 + (chosenTactic?.hrMod || 0) + lvFactor * 0.5, 0.01, 0.25);
      kProb = clamp(0.18 - (teamMeet - defense.control) * 0.002 + (chosenTactic?.kMod || 0) + defense.strikeout, 0.04, 0.5);
    }
    m.batterIndex += 1;
    m.stamina.enemy = tire(m.stamina.enemy, enemyPit.pitcher.staminaStat + (guest ? staminaSupport(guest.nine, enemyPit.pitcher, {}) : 0), (batAbBonus.drain ?? 0) + setupDrain(enemyPit.pitcher));
  }

  // 決め球と、利き手・フォームの得意不得意
  const isOwnAttack = m.half === 'top';
  const [hitter, thrower] = isOwnAttack ? [activeBatter, rivalThrower(m, enemyPit.pitcher)] : [enemyBatter, activePitcher];
  const isHeld = isHeldScene(m.runners, skill), throwing = { boost: setupBoost(thrower, isHeld) + arm.kmh, tacticId: chosenTactic?.id, freshness: (isOwnAttack ? enemyFatigue : ownFatigue).rate, mix: straightMix(m, thrower?.name) };
  const rolls = [...(m.pitchRoll ?? [0.1, 0.5])];
  const nextRoll = () => rolls.shift() ?? 0.5;
  const lastPitch = chosenTactic?.id === PASS.id ? passPitch() : skill && 'ball' in skill ? throwChosen(thrower, skill.ball, throwing, nextRoll) : throwPitch(thrower, throwing, nextRoll);
  const forms = formsFor(hitter, thrower, isOwnAttack ? chosenTactic?.id : null, m.runners);
  const edge = formEffects({ batter: hitter, pitcher: thrower, pitch: lastPitch, tacticId: isOwnAttack ? chosenTactic?.id : null, course: isOwnAttack ? courseOf(m.pitchRoll?.[1]) : chosenTactic?.id, isHeld });
  const ball = ballEffect(lastPitch);
  const high = highBallEdge(hitter, lastPitch, forms, skill?.course, isOwnAttack && suppressRed);
  const pitchSkill = pitchEdge(thrower, lastPitch);
  abilityLabels.push(...high.labels, ...(arm.label ? [arm.label] : []));
  const abilityK = isOwnAttack ? (batAbBonus.swingMiss ?? 0) + enemyPit.strikeout : (pitAbBonus.strikeout ?? 0) + enemyBat.swingMiss;
  kProb = clamp(kProb + edge.k + ball.k + high.k + abilityK + pitchSkill.k, 0.03, 0.5);
  const risen = isOwnAttack ? riseEdge(m) : { strikeout: 0, walk: 0 }; kProb = Math.min(0.5, kProb + risen.strikeout); walkProb += risen.walk; // 灰カラ甦ル（ash_rise.js）
  hitProb = clamp(hitProb + edge.hit + ball.hit + high.hit + pitchSkill.hit, 0.07, 0.62);
  walkProb = Math.max(0.02, walkProb + edge.walk);
  odds = parkOdds({ ...odds, dp: odds.dp * edge.dp * ball.dp }, m.enemyTeam, { tendency: isOwnAttack ? tendencyOf(chosenTactic?.id) : enemyBatter.tendency, isLeft: forms.batter.isLeft }); // 球場の形

  const wet = skyEffect(m.weather); walkProb += wet.walks;
  hrProb = Math.min(MAX_HOMER_RATE, (hrProb + high.homer) * odds.homer * edge.homer * ball.homer * homerWind(m.weather, abilitiesOf(hitter).some(({ trigger }) => trigger === 'tailwind')));
  hitProb = Math.max(0.05, hitProb - walkProb * WALK_HIT_TRADE);
  if (isOwnAttack) walkProb += batAbBonus.walkDrawn || 0; // 安打を減らしたあとに足すので、凡退だけが減る
  const isRivalDefense = isOwnAttack && !m.isGuest;
  const fielders = !isOwnAttack ? team : m.isGuest ? guestTeamOf(m)?.nine ?? [] : rivalNine(rivalTeam(m.enemyTeam));
  if (isRivalDefense) hitProb = Math.max(0.05, hitProb - errorHitTrade(fielders));
  if (!(chosenTactic?.id in BUNTS)) hitProb = Math.max(0.05, hitProb + odds.hit);

  const feint = feintOf(m, chosenTactic); // 消耗戦と偽装軽打（feint_tactics.js）
  if (feint) ({ strikeout: kProb, hit: hitProb, homer: hrProb, walk: walkProb } = useFeint(m, feint, { strikeout: kProb, hit: hitProb, homer: hrProb, walk: walkProb }, { tactic: chosenTactic, forms, labels: abilityLabels, stat: isOwnAttack ? enemyPit.pitcher.staminaStat : pitchingStatsOf(activePitcher).stamina }));
  ({ strikeout: kProb, hit: hitProb, homer: hrProb, walk: walkProb, odds } = bendOdds({ strikeout: kProb, hit: hitProb, homer: hrProb, walk: walkProb }, odds, move));
  if (skill) ({ strikeout: kProb, hit: hitProb, homer: hrProb, walk: walkProb } = skillOdds(skill, { strikeout: kProb, hit: hitProb, homer: hrProb, walk: walkProb })); // 自操作式の腕前

  const runnerNames = getRunnerNames(m);
  odds = bendRunning(odds, { batting: isOwnAttack ? batAbBonus : enemyBat.bonus, pitching: isOwnAttack ? enemyPit.bonus : pitAbBonus, runner: isOwnAttack ? team.find(({ name }) => name === runnerNames[1]) : guestTeamOf(m)?.nine.find(({ name }) => name === runnerNames[1]) });
  const goer = isOwnAttack ? team.find(({ name }) => name === runnerToGo(runnerNames).name) : null; // これから走る人
  const ownSpecial = m.half === 'top' && chosenTactic
    ? playSmallBall(chosenTactic.id, {
      bases: runnerNames,
      outs: m.outs,
      batterName: activeBatter?.name ?? m.focusPlayer,
      stats: { meet: teamMeet - (chosenTactic.meetMod || 0), speed: ownStats.speed + (batAbBonus.speed ?? 0), lv },
      speedOf: (name) => stealSpeedOf(team.find((x) => x.name === name), m.pinch) + move.steal,
      guard: isCutOff(goer) ? 0 : enemyPit.bonus.runGuard ?? 0,
      hitProb,
      hrProb,
      shift: m.enemyShift,
      side,
    })
    : null;
  const special = chosenTactic?.id === LOOSE ? playLoose(runnerNames, chosenTactic.kind, chosenTactic.who) : chosenTactic?.id === PASS.id ? playPass(runnerNames, (isOwnAttack ? activeBatter : enemyBatter).name) : m.half === 'bottom' && chosenTactic
    ? playEnemyPlan(m, runnerNames, enemyBat, { speedOf: (name) => runSpeedOf(m, name) + hideSpeed(m, name), guard: stealGuard(ownCatcher, chosenTactic.id) + (pitAbBonus.runGuard ?? 0), hitProb, hrProb })
    : catchRunner(m, ownSpecial, chosenTactic?.id, runnerNames);
  if (special?.kind === 'homerun' && traitsOf(m.enemyTeam).isOpen) special.label = '走打が激走弾！'; // 柵のない球場では、走って返る
  if (special && chosenTactic.id === 'safety') m.safetyCount = (m.safetyCount ?? 0) + 1;
  if (special?.keepsBatter) {
    m[m.half === 'top' ? 'batterIndex' : 'enemyBatterIndex'] -= 1;
    if (!special.isLoose) noteSteal(m, special, { runnerNames, ownCatcher, isLeftBatter: isLeftOnField(state, m) });
  }

  const { sit, rates } = special ? { sit: null } : useSit(m, lastPitch, { strikeout: kProb, hit: hitProb, homer: hrProb, walk: walkProb }, abilityLabels); // 山張り（sit_on.js）
  if (sit) ({ strikeout: kProb, hit: hitProb, homer: hrProb } = rates);
  const r = Math.random();
  const bases = getRunnerList(m.runners);
  const isOwnBatting = m.half === 'top';
  const inningNum = m.inningNum;
  const scoreGap = m.score.team - m.score.enemy;
  const batterName = isOwnBatting ? activeBatter?.name ?? m.focusPlayer : enemyBatter.name;
  let kind = 'out';
  let outcomeText = '';
  let runsScored = 0;
  let label = '';
  let dropped = null; // 振り逃げ（loose_ball.js）
  let error = null; // 守る側の失策。{ name, at, kind }
  let [hit, ground, out] = [null, null, null]; // 安打の結果（hit_play.js）・地面のせいで安打になった打球（park_traits.js）・凡退の結果（out_play.js）
  let dive = null; // 自操作式で、飛びついた守備。{ result, from }
  const outsBefore = m.outs;

  if (special) {
    kind = special.kind;
    m.outs += special.outs;
    runsScored = special.runs;
    m.runners = formatRunners(special.bases.map(Boolean));
    const outNote = special.outs > 0 ? `（${m.outs}死）` : '';
    outcomeText = `${m.inning}：${special.actor} ${special.aimText}${special.label}${runsScored > 0 ? `${runsScored}点` : ''}${outNote}`;
  } else if (r < kProb) {
    kind = 'strikeout';
    const battery = batteryOf(state, m);
    dropped = rollDropped(bases, m.outs, battery);
    m.outs += dropped ? 0 : 1;
    label = dropped ? '振り逃げ' : '';
    if (dropped) [runsScored, m.runners] = [bases[2] ? 1 : 0, formatRunners([true, bases[0], bases[1]])];
    outcomeText = `${m.inning}：${batterName} 三振${dropped ? droppedText(dropped, battery, runsScored) : `（${m.outs}死）`}`;
  } else if (r < kProb + hitProb) {
    const onSecond = isOwnBatting ? team.find(({ name }) => name === runnerNames[1]) : null;
    hit = playHit(m, { isShown: Boolean(chosenTactic),
      bases, names: runnerNames, odds, homerRate: hrProb, dive: skill?.dive, touch: skill?.touch, fielders, batterName, ids: [activeBatter?.id, onSecond?.id], shift: isOwnBatting ? m.enemyShift : m.ownShift, advances: move.advances, isRunnerFree: isCutOff(onSecond), sides: sideWeights(isOwnBatting ? tendencyOf(chosenTactic?.id) : enemyBatter.tendency, forms.batter.isLeft),
      speed: isOwnBatting ? ownStats.speed + (batAbBonus.speed ?? 0) : runSpeedOf(m, batterName), runSpeed: isOwnBatting ? stealSpeedOf(onSecond, m.pinch) : runSpeedOf(m, runnerNames[1]),
    });
    ({ kind, label, dive } = hit);
    runsScored = hit.runs;
    m.outs += hit.outs;
    m.runners = hit.runners;
    outcomeText = `${m.inning}：${hit.text}`;
  } else if (r < kProb + hitProb + walkProb) {
    kind = 'walk';
    const isHitByPitch = isHitBatter(isOwnBatting ? enemyPit.control * enemyFatigue.rate : pitchingStatsOf(activePitcher).control * ownFatigue.rate, chosenTactic?.id);
    if (isHitByPitch) label = '死球';
    const walked = walkRunners(bases);
    runsScored = walked.runs;
    m.runners = formatRunners(walked.bases);
    outcomeText = `${m.inning}：${batterName} ${label || '四球'}！${runsScored > 0 ? '押し出しで1点' : ''}`;
  } else if ((error = rollError(fielders, Math.random, { slip: wet.errors * traitsOf(m.enemyTeam).error, suppressRed: !isOwnBatting && suppressRed, isGrounder: chosenTactic?.id === 'grounder', shift: isOwnBatting ? m.enemyShift : m.ownShift }))) {
    kind = 'error';
    label = ERROR_KINDS[error.kind].word;
    const moved = advanceOnError(bases, error.kind);
    runsScored = moved.runs;
    m.runners = formatRunners(moved.bases);
    outcomeText = `${m.inning}：${batterName} の打球で、${errorText(error)}${runsScored > 0 ? `${runsScored}点` : ''}`;
  } else if ((ground = rollGround(m.enemyTeam, move.legHit, Math.random, isDusty(m.weather), Boolean(chosenTactic) && !m.hasSeenPark))) {
    [kind, label] = ['single', ground.label]; if (ground.look && chosenTactic) m.hasSeenPark = true;
    runsScored = bases[2] ? 1 : 0;
    m.runners = formatRunners([true, bases[0], bases[1]]);
    outcomeText = `${m.inning}：${batterName}${ground.text}${runsScored > 0 ? '1点' : ''}`;
  } else {
    out = rollOut(bases, m.outs, { ...odds, advance: move.advances ? 1 : chosenTactic?.advanceMod ?? 0 }, { names: runnerNames, park: m.enemyTeam, shift: isOwnBatting ? m.enemyShift : m.ownShift, fielders, lurker: lurkerFor(m, { fielders, shift: m.enemyShift }, Boolean(chosenTactic)), tendency: isOwnBatting ? tendencyOf(chosenTactic?.id) : enemyBatter.tendency, third: thirdOf(m, { speed: isOwnBatting ? stealSpeedOf(team.find(({ name }) => name === runnerNames[2]), m.pinch) : runSpeedOf(m, runnerNames[2]), ids: [activeBatter?.id, team.find(({ name }) => name === runnerNames[2])?.id, activePitcher?.id] }) });
    m.outs += out.outs;
    [runsScored, label] = [out.runs, out.label];
    m.runners = formatRunners(out.bases);
    const nine = team.slice(0, LINEUP_SIZE);
    const fitNote = nine.length > 0 && nine.reduce((sum, mem) => sum + getPositionFitRate(mem, mem.pos || 'OF'), 0) / nine.length < 0.85 ? '（守備適性注意）' : '';
    outcomeText = `${m.inning}：${batterName}${out.text ?? ` ${label || '凡退'}`}${runsScored > 0 ? `で${runsScored}点` : ''}${fitNote}（${m.outs}死）`;
  }

  m.runnerNames = special
    ? special.bases
    : placeRunners(hit?.names ?? out?.names ?? runnerNames, batterName, getRunnerList(m.runners), runsScored);

  if (runsScored > 0) {
    if (m.half === 'top') m.score.team += runsScored;
    else m.score.enemy += runsScored;
  }
  const watch = isOwnBatting ? foeWatch({ ...m, outs: outsBefore }) : ownWatch(m); // 大記録（record_watch.js）
  recordPlay(m, runsScored, kind);
  m.deeds = countDeed(m.deeds, { isOwnBatting, kind, runs: runsScored, outs: m.outs - outsBefore, batter: activeBatter?.name, pitcher: activePitcher?.name }); // 能力のごほうび（ability_awards.js）で使う
  notePlay(m, { isOwnBatting, keepsBatter: special?.keepsBatter, kind, label: special?.label ?? label, runs: runsScored, outs: m.outs - outsBefore, batter: activeBatter?.name, pitcher: activePitcher?.name, foe: (isOwnBatting ? enemyPitcherOf(m) : enemyBatter)?.name }); // 成績（player_record.js）
  m.tally = tallyPlay(m.tally, isOwnBatting, kind); // 勲章（medals.js）で使う
  if (isOwnBatting && kind === 'homerun' && activeBatter?.id === 'hero') m.heroHomers = (m.heroHomers ?? 0) + 1; // ごほうび（match_reward.js）で使う

  const pitches = special?.isPass ? passPitches() : (special?.keepsBatter ? [] : dropThreeBuntFouls(rollPitchCalls(kind, Math.random, feint === WAIT), special?.bunt)).map((pitch) => ({ ...pitch, ...throwPitch(thrower, throwing) }));
  const pitchingSide = isOwnBatting ? 'enemy' : 'team';
  const pitchesBefore = m.pitchCount[pitchingSide];
  m.pitchCount[pitchingSide] += pitches.length + 1;
  if (!special) noteBalls(m, thrower?.name, [...pitches, lastPitch]);

  // その場面で働いた能力を、結果の文章に添える
  m.logs.push(outcomeText + (special?.isPass || special?.isLoose ? [] : abilityLabels).map((label) => `【${label}】`).join(''));
  tickBuffsOnTurn(m);
  if (!special?.keepsBatter) {
    Object.assign(m, { sit: null, foeSit: null });
    tickWarm(m);
    m.lastKinds = withKind(m.lastKinds, isOwnBatting, kind);
    noteTurn(m, isOwnBatting, batterName, kind);
    spendMoves(m, m.half);
    if (special?.isPass) addAfterPass(m);
    if (label === '死球') addRevenge(m);
  }
  m.pitchRoll = rollPitch();

  const outsAfterPlay = m.outs; if (!special?.keepsBatter) tryRise(m);
  const { cutter = null } = hit ?? {};
  const race = hit?.home ?? out?.home; // 本塁の勝負
  const home = race?.isGoing || race?.isAsked ? { ...race, ...(race.guard?.isHunter && race.isGoing && !race.isSafe ? { isSniped: true } : {}), rivalFace: rivalFaceOf(m, nineOf(m).find(({ name, pos }) => (isOwnBatting ? pos === ({ second: '遊', third: '三' }[race.kind] ?? '捕') : name === race.name)) ?? enemyBatterOf(m)), runnerId: team.find(({ name }) => name === race.name)?.id ?? null, coverId: memberAt(fielders, race.kind === 'second' ? '遊' : '三')?.id } : null;
  const isCutHome = (hit?.label ?? out?.label) === '本塁憤死';
  const wall = hit?.wall ?? out?.wall ?? ground?.wall; if (wall?.isLurk && chosenTactic) m.hasSeenLurk = true; // 塀ぎわで跳んだ人か、枝
  const parkNote = ground?.gloss ?? out?.gloss ?? (hit?.offWall != null ? traitsOf(m.enemyTeam).offWall.word : hit?.kind === 'homerun' && !hit.wall && traitsOf(m.enemyTeam).overSea ? '海へ、ドボン' : hit?.label === RUNNING_LABEL ? 'ランニング本塁打' : null);
  // 打ったあとの映像（fielding.js）の材料。before・after は、塁に走者がいるか
  const field = ['strikeout', 'walk'].includes(kind) ? null : {
    shift: (isOwnBatting ? m.enemyShift : m.ownShift) ?? 'normal',
    tendency: isOwnBatting ? tendencyOf(chosenTactic?.id) : enemyBatter.tendency,
    trajectory: isOwnBatting ? ownStats.trajectory : enemyBatter.trajectory,
    before: bases, after: getRunnerList(m.runners), outsBefore, outs: outsAfterPlay - outsBefore,
    isLeft: forms.batter.isLeft, park: m.enemyTeam, ...(hit?.offWall != null ? { offWall: hit.offWall } : {}), ...(ground?.look ? { ground: ground.look } : {}),
    outAt: special?.outAt ?? out?.outAt ?? (isCutHome ? 1 : null),
    roll: [Math.random(), Math.random(), Math.random()],
    ...(error ? { errorAt: error.at, errorKind: error.kind } : {}), ...(hit?.extra ? { extra: hit.extra } : {}), ...(hit?.chaseAt ? { chaseAt: hit.chaseAt } : {}),
    ...(isCutHome ? { isCutHome } : hit?.isDivable ? { isDivable: true } : {}),
    ...(home ? { home } : {}),
    ...(dive ? { dive } : {}), ...(hit?.wall ? { wall: hit.wall } : {}), ...out?.field,
  };
  if (!endIfSettled(m) && m.outs >= 3) advanceHalf(m);
  else if (m.done && isOwnBatting && m.isHome && !special?.isLoose) m.sayonaraBy = batterName; // 記録（feats.js）で使う
  announceFeats(m);
  const ended = noteWatchEnd(watch, m, Boolean(chosenTactic), batterName);
  shiftWind(m);
  m.isSameBatter = Boolean(special?.keepsBatter) && !m.done && (m.half === 'top') === isOwnBatting && m.outs === outsAfterPlay;

  if (special?.isLoose) noteLoose(m, { ...chosenTactic, runs: runsScored });
  // 盗塁などは打席が終わらないので、打席の演出はしない
  if (special?.keepsBatter) return null;

  // 演出用の記録。ownMemberId・ownCatcherId は画面に出る自軍の隊員、rivalFace は相手の顔（絵を選ぶため）。leadBefore は打席の前の攻撃側のリード、pitches は最後の1球より前の判定
  return keepKeyPlay(m, measureHomer(m, {
    kind,
    runs: runsScored,
    isOwnBatting,
    isHome: Boolean(m.isHome),
    inningNum,
    leadBefore: isOwnBatting ? scoreGap : -scoreGap,
    outsAfter: outsAfterPlay, isPinch: scene.isScoring, // 「奪三振」の筆文字（turning_point.js）が使う
    batterName,
    ownMemberId: (isOwnBatting ? activeBatter : activePitcher)?.id ?? null,
    ownCatcherId,
    rivalFace,
    pitches,
    lastPitch, ...(sit ? { sit } : {}), ...(ended ? { ended } : {}),
    ...(cutter ? { cutter: { id: cutter.id, name: cutter.name, runner: runnerNames[1] } } : {}),
    ...(home ? { home } : {}), ...(wall ? { wall: { ...wall, rivalFace: rivalFaceOf(m, nineOf(m).find(({ name }) => name === wall.name) ?? enemyBatterOf(m)) } } : {}), // 本塁の勝負と、塀際の美技
    ...(dive?.result === 'catch' ? { diver: skill.diver } : {}), // 飛びついて捕った隊員。結果の札に名前を出す
    ...(hit?.isPerfect ? { isPerfect: true } : {}), ...(parkNote ? { parkNote } : {}), forms,
    pitchesBefore,
    field,
    ...(error ? { error } : {}),
    ...(special ? { label: special.label, isGood: special.isGood, bunt: special.bunt, isPass: special.isPass } : label ? { label, isGood: !isCutHome && !Object.values(EXTRA_OUT).includes(label) && (runsScored > 0 || label === ADVANCE_LABEL || label === CHOICE_LABEL || ['error', 'single', 'double', 'walk', 'strikeout'].includes(kind)) } : {}),
    ...(dropped ? { dropped } : {}),
    ...(label === '死球' ? { isHitByPitch: true } : {}),
  }, { batter: activeBatter, power: isOwnBatting ? teamPower : enemyBat.power }), { bases: bases.map(Boolean), outs: outsBefore }, outsAfterPlay);
}

/**
 * 次の介入場面または試合終了までオート進行する
 */
function getCurrentBatter(state, m) {
  const team = getMatchTeam(state, m);
  return team[m.batterIndex % team.length];
}

// 指示を待つ打席の前に、相手の守り方やねらいを決める。盗塁などで同じ打者が続くときは、そのままにする
function readyOpponent(state, m) {
  m.isChoosingShift = false;
  if (m.isSameBatter) return;
  const scene = {
    bases: getRunnerNames(m), outs: m.outs, safetyCount: m.safetyCount, inningNum: m.inningNum,
    power: m.half === 'top' ? getCurrentBatter(state, m)?.power : undefined, batter: enemyBatterOf(m),
    isClose: m.inningNum >= 7 && Math.abs(m.score.team - m.score.enemy) <= 1,
  };
  m.enemyShift = m.half === 'top' ? pickEnemyShift(scene) : 'normal';
  m.quirks = rollQuirks(m, getOwnMemberOnField(state, m));
  m.enemyPlan = m.half === 'bottom' ? pickEnemyPlan(scene) : null;
  if (m.enemyPlan && !m.enemyPlan.tacticId && !m.enemyPlan.hasSign) m.enemyPlan = pickRunPlan(m, scene.bases) ?? m.enemyPlan;
  m.enemyPlan = readPlan(m, twistPlan(m, m.enemyPlan), m.activePitcherName);
  m.foeSit = m.half === 'bottom' && !m.enemyPlan?.tacticId ? pickFoeSit(m, m.activePitcherName) : null;
}

const drawTactics = (state, m) => gambleCards(drawCards(state, m), m, getOwnMemberOnField(state, m));

// 暴投と捕逸。守っている側の投手の制球と、捕手の捕球で決まる
function batteryOf(state, m) {
  const slip = skyEffect(m.weather).errors;
  if (m.half === 'top') {
    const catcher = m.isGuest ? guestTeamOf(m)?.nine.find(({ pos }) => pos === '捕') : null;
    return { pitcher: enemyPitcherOf(m)?.name, catcher: catcher?.name ?? nineOf(m).find(({ pos }) => pos === '捕')?.name, control: enemyPitchingStats(m).control * fatigueOf(enemyPitcherOf(m), m.stamina.enemy).rate, catching: catcher?.errorAvoid ?? rivalTeam(m.enemyTeam).catching, slip };
  }
  const pitcher = findActivePitcher(getMatchTeam(state, m), m);
  const catcher = getOwnCatcherOnField(state, m);
  return { pitcher: pitcher?.name, catcher: catcher?.name, control: pitchingStatsOf(pitcher).control * fatigueOf(pitcher, m.stamina.team).rate, catching: catcher?.errorAvoid, slip };
}
const looseTactic = (loose, battery) => ({ id: LOOSE, ...loose, who: blamedOf(loose.kind, battery), lv: 4 });
function tryLoose(state, m) {
  const battery = batteryOf(state, m);
  const loose = rollLoose(m, battery);
  if (!loose) return false;
  if (loose.kind === 'block') return noteLoose(m, looseTactic(loose, battery)); // 走者は進まない
  const { inningNum, half, isSameBatter } = m;
  const { team, enemy } = m.score;
  simulateOnePlateAppearance(state, m, looseTactic(loose, battery));
  m.isSameBatter = isSameBatter; // 打席の前に起きたことなので、新しい打者なら、新しい打者のまま
  addRecap(m, { inningNum, isOwnBatting: half === 'top', batterName: blamedOf(loose.kind, battery), kind: 'out', label: WORDS[loose.kind], runs: m.score.team + m.score.enemy - team - enemy }, getRunnerList(m.runners));
  return true;
}

const MAX_PASSED = 400; // 続けて飛ばす打席の上限（延長12回までの打席より多い）
export function advanceUntilInterventionOrEnd(state, m, sinceInning = m.inningNum) {
  let guard = 0;
  startRecap(m, sinceInning);
  while (!m.done && !m.rundown && !m.foeDouble && !m.foeHome && !needsDefense(m) && guard < MAX_PASSED) {
    const isRunnerFree = m.half === 'top' && isCutOff(state.team?.find(({ name }) => name === getRunnerNames(m)[0]));
    if ((!isRunnerFree && tryPickoff(m, matchupOf(m, getOwnMemberOnField(state, m)).pitcher)) || rivalPickoff(m, enemyPitcherOf(m))) {
      if (!endIfSettled(m) && m.outs >= 3) advanceHalf(m);
      continue;
    }
    if (tryLoose(state, m)) continue;
    const [batter, next] = [0, 1].map((i) => getMatchTeam(state, m)[(m.batterIndex + i) % getMatchTeam(state, m).length]);
    if (rivalPasses(m, batter, next)) {
      addRecap(m, simulateOnePlateAppearance(state, m, PASS), getRunnerList(m.runners));
      m.isSameBatter = false;
      m.notices = [...(m.notices ?? []), passNotice(batter, next)];
      continue;
    }
    const isStop = shouldStopForIntervention(state, m);
    if (isStop && !isPassed(state, m, guard === 0 && m.isSameBatter)) break;
    manageRival(m, false);
    const play = isStop ? playDelegated(state, m) : simulateOnePlateAppearance(state, m, null);
    addRecap(m, play, getRunnerList(m.runners));
    guard += 1;
  }

  if (needsDefense(m)) {
    Object.assign(m, { needsIntervention: true, tactics: [] }); // 代打や代走のあとは、守備位置を決めるまで進めない
  } else if (!m.done && shouldStopForIntervention(state, m)) {
    m.needsIntervention = true;
    manageRival(m, true);
    if (!startFoeDouble(m, isLeftOnField(state, m))) startFoeHome(m);
    readyOpponent(state, m);
    m.tactics = drawTactics(state, m);
  } else Object.assign(m, { needsIntervention: false, tactics: [] });
  return m;
}

// 戦術カードを選択して1打席進め、次の介入場面まで進める
// side は、バントを転がす方向。選ばなければ、いちばん良い方向になる
// skill は、自操作式の腕前（manual_rules.js）。作戦式では null
export function applyMatchTactic(state, m, tacticId, side = null, skill = null) {
  if (Number.isInteger(skill?.seed)) { // 先に見た打席（previewPlay）と、同じ乱数で進める
    const { seed, homeChoice, ...rest } = skill; // homeChoice は、本塁へ走るかの答え
    if (homeChoice !== undefined) m.homeChoice = homeChoice;
    return withSeed(seed, () => applyMatchTactic(state, m, tacticId, side, Object.keys(rest).length > 0 ? rest : null));
  }
  if (m?.rundown || m?.foeDouble || m?.foeHome) return (m.rundown ? endRundown : m.foeDouble ? endFoeDouble : endFoeHome)(state, m) ?? m; // 挟殺や敵の重盗の途中なら、先に決める
  if (!m || m.done || needsDefense(m) || (tacticId === PASS.id && !canPass(m))) return m;
  m.confirm = null;
  const member = getOwnMemberOnField(state, m);
  const chosen = [...(m.tactics ?? []), ...extraTactics(m, extraLevelOf(m, member))].find((t) => t.id === tacticId) || (tacticId === PASS.id ? PASS : { id: tacticId, name: '指示', lv: 4 });
  const { tactic, meet, power, notices } = applyQuirks(m, member, chosen);
  m.logs.push(`【指示】${tactic.name}（Lv.${tactic.lv}）`);
  Object.assign(m, { aim: null, isShowingAll: false, notices, quirks: null, boldId: null });
  const { inningNum } = m;
  const wild = tactic.id === PASS.id ? rollWildPass(m) : null; // 敬遠の球も、まれにそれる
  m.instructedPlay = playFated(m, member, () => simulateOnePlateAppearance(state, m, wild ? looseTactic(wild, batteryOf(state, m)) : tactic, power, meet, side, skill));
  delete m.homeChoice;
  return advanceUntilInterventionOrEnd(state, m, inningNum);
}
// 自操作式の守備で、打球が飛ぶ前に、その打席の結果を先に見る。試合は変えない。同じ種で applyMatchTactic を呼べば、同じ打球になる
export function previewPlay(state, m, tacticId, skill, side = null) {
  const copy = structuredClone({ ...state, royalMatch: null });
  const match = structuredClone(m);
  return applyMatchTactic(copy, match, tacticId, side, skill)?.instructedPlay ?? null;
}
const handsOf = (state, m) => ({ redraw: () => drawTactics(state, m), advance: () => advanceUntilInterventionOrEnd(state, m) });
export const endRundown = (state, m, end = autoRundown(m)) => finishRundown(m, end, handsOf(state, m), m.activePitcherName); // 挟殺の結果。end がなければ、自動で決める
export const endFoeDouble = (state, m, end = autoFoe(m, getMatchTeam(state, m))) => void finishFoeDouble(m, end, handsOf(state, m), m.activePitcherName); // 敵の重盗の結果
export const endFoeHome = (state, m, end = autoFoeHome(m.foeHome, foeHomeRates(m, getMatchTeam(state, m), getOwnMemberOnField(state, m)))) => void finishFoeHome(m, end, handsOf(state, m), getOwnMemberOnField(state, m), isLeftOnField(state, m)); // 敵の本盗の結果
// 確かめる欄を閉じる。「使う」を押したときだけ、固有の技を使う。「一気」なら、決着まで進める
export function useConfirmed(state, m, isUsing = true) {
  const { confirm } = m;
  m.confirm = null;
  if (isUsing && confirm === 'unique') useMove(m, getOwnMemberOnField(state, m), { redraw: () => drawTactics(state, m) });
  if (isUsing && confirm === 'huddle') startHuddle(m);
  if (isUsing && ['pickoff', 'hidden'].includes(confirm)) (confirm === 'hidden' ? orderHidden : orderPickoff)(m, getOwnMemberOnField(state, m), handsOf(state, m));
  if (isUsing && ['double', 'homesteal'].includes(confirm)) (confirm === 'double' ? orderDouble : orderHomeSteal)(m, { team: getMatchTeam(state, m), isLeftBatter: isLeftOnField(state, m) }, handsOf(state, m));
  if (isUsing && confirm === 'rush') {
    Object.assign(m, { isRushing: true, notices: [] });
    if (m.rundown || m.foeDouble || m.foeHome) (m.rundown ? endRundown : m.foeDouble ? endFoeDouble : endFoeHome)(state, m); // 敵の本盗などの途中なら、自動で決めてから
    advanceUntilInterventionOrEnd(state, m);
  }
}

// 伝令に走らせる隊員を選ぶ画面（messengers.js）の操作
export const useMessenger = (state, m, action, memberId) => handleMessenger(action, m, state.team, memberId, { redraw: () => drawTactics(state, m) });

export { EXTRA_LEVEL, extraTactics, getRunnerNames, RUNNER_PATTERNS };
