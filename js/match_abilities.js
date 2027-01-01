// 御前試合で、特殊能力がどの場面で効くかを決めて、補正を合計する
import { ABILITY_DEFS, calcAbilityBonus, facesOf } from './abilities.js';
import { formOf, isLeftBatter, setupGuard } from './player_forms.js';

const EARLY_INNINGS = 2;
const LATE_INNING = 7;
const LAST_INNING = 9;
const FIRST_AND_SIXTH = [1, 6];
const QUICK_BATTERS = 3; // 登板直後とみなす、打者の人数
const FULL_BASES = 3;
const BIG_LEAD = 3; // 「慢心」が出る点差
const SHORT_BATTLE = { until: 4, after: -0.7 }; // 「短期決戦」が強い回と、そのあとの倍率
const LAST_OUT = 2; // あと1つで攻撃が終わるアウトの数
export const LINEUP_SIZE = 9;
const DEFAULT_SPEED = 40;
// 選んだカードで効く条件と、そのカード
const ATTACK_CARDS = {
  power_swing: ['swing', 'pull'], contact: ['contact', 'opposite'],
  card_pull: ['pull'], card_opposite: ['opposite'], card_center: ['center'], card_grounder: ['grounder'],
  card_bunt: ['bunt', 'squeeze', 'safety'], card_hit_and_run: ['hit_and_run'],
};
const DEFENSE_CARDS = {
  card_low_ball: ['low_ball'], card_inside: ['inside'], card_outside: ['outside'],
  card_strikeout: ['strikeout'], card_changeup: ['changeup'], card_to_contact: ['pitch_to_contact'],
};
export const CARD_TRIGGERS = { ...ATTACK_CARDS, ...DEFENSE_CARDS };
export const NO_CARD = 'none'; // ねらいのない、相手の打者
const cardTriggers = (cards, tacticId) => Object.keys(cards).filter((trigger) => cards[trigger].includes(tacticId));

// 「調子極端」の選手が、試合ごとに絶好調・絶不調になる割合と、その強さ
const CONDITION_ABILITY = 'choushi_kyokutan';
const CONDITION_CHANCE = 0.4;
const CONDITION_SWING = 10;
const CONDITION_LABELS = { 1: '絶好調', '-1': '絶不調' };

// 足の速さは打席でも守りでもいつも効くので、結果の札には出さない
const ALWAYS_SWIFT = 'swift';

const toDef = (ability) => (typeof ability === 'string' ? ABILITY_DEFS[ability] : ability);
export const abilitiesOf = (member) => (member?.abilities ?? []).map(toDef).filter(Boolean);

// 「異界還リ」。ほかの人の能力の効き目を、よいものも悪いものも受けない。自分の能力・調子・作戦・疲れは、そのまま働く
const CUT_OFF = 'ikai';
export const isCutOff = (member) => abilitiesOf(member).some(({ id }) => id === CUT_OFF);
// 相手が「異界還リ」のとき、届かなくなる効き目。打者には、打力・三振・併殺へのもの、投手には、余分に疲れさせるもの。能力を持つ本人の力が上がる分は、そのまま
const FOE_KEYS = { batter: ['enemyMeet', 'enemyPower', 'strikeout', 'doublePlay'], pitcher: ['drain'] };
const blockedKeys = ({ matchup }, foe) => (isCutOff(matchup?.[foe]) ? FOE_KEYS[foe] : []);
const without = (bonus, keys) => Object.fromEntries(Object.entries(bonus).filter(([key]) => !keys.includes(key)));
// その能力の効き目が、1つでも相手に届くか
export const isFelt = (def, scene, foe) => {
  const keys = facesOf(def).flatMap(({ bonus }) => Object.keys(bonus ?? {}));
  const blocked = blockedKeys(scene, foe);
  return keys.length === 0 || keys.some((key) => !blocked.includes(key));
};

const addUp = (bonuses) => bonuses.reduce(
  (total, bonus) => Object.entries(bonus).reduce((sum, [key, value]) => ({ ...sum, [key]: (sum[key] ?? 0) + value }), total),
  {},
);

function rollCondition(random) {
  const r = random();
  if (r < CONDITION_CHANCE) return 1;
  return r < CONDITION_CHANCE * 2 ? -1 : 0;
}

// 試合の始めに、調子極端の選手の調子を決める。{ 名前: 1（絶好調）・0・-1（絶不調） }
export function rollConditions(team, random = Math.random) {
  return Object.fromEntries(
    team
      .filter((member) => abilitiesOf(member).some(({ id }) => id === CONDITION_ABILITY))
      .map(({ name }) => [name, rollCondition(random)]),
  );
}

// 絶不調は弱点なので、一服で弱点を抑えているあいだは出ない
function conditionOf(member, { conditions = {}, suppressRed }) {
  const condition = conditions[member?.name] ?? 0;
  return suppressRed ? Math.max(0, condition) : condition;
}

const isOddInning = (inning) => inning % 2 === 1;
// 回で決まる場面。打席でも登板中でも同じ
const inningTriggers = (inning) => [
  isOddInning(inning) ? 'odd_inning' : 'even_inning',
  FIRST_AND_SIXTH.includes(inning) && 'first_and_sixth',
  inning === LATE_INNING && 'seventh',
];
const leadTriggers = (lead) => [lead >= BIG_LEAD && 'big_lead', lead < 0 ? 'behind' : 'not_behind'];
// 打者と投手の組み合わせで決まる場面。matchup（matchup.js）がなければ、どれも働かない
const LOW_ARMS = ['side', 'under'];
function pitcherFormTriggers(pitcher) {
  if (!pitcher) return [];
  const { throws, pitchArm } = formOf(pitcher);
  return [throws === 'L' && 'vs_lefty', LOW_ARMS.includes(pitchArm) ? 'vs_lower' : 'vs_upper'];
}
function batterFormTriggers({ batter, pitcher } = {}) {
  if (!batter) return [];
  return [isLeftBatter(batter, pitcher) && 'vs_left_batter', formOf(batter).method !== 'normal' && 'vs_odd_form'];
}
// 走者の数や、相手の調子の良さに応じて、大きくなる能力の倍率。foe は相手（batter か pitcher）
const scalesOf = ({ inning, runnerCount = 0, matchup }, foe) => ({
  short_battle: foe === 'pitcher' ? 0 : inning <= SHORT_BATTLE.until ? 1 : SHORT_BATTLE.after,
  per_runner: runnerCount, foe_condition: Math.max(0, matchup?.conditions?.[foe] ?? 0),
});
const scaleTriggers = (scene, foe) => Object.entries(scalesOf(scene, foe)).filter(([, times]) => times !== 0).map(([trigger]) => trigger);

export const isLateTrailing = ({ inning, lead }) => inning >= LATE_INNING && lead < 0;

export function batterTriggers(scene) {
  const { inning, isScoring, hasRunner, isOnThird, outs, lead, tacticId } = scene;
  return [
    !hasRunner && 'no_runner',
    lead < 0 && 'trailing',
    inning >= LATE_INNING ? 'late' : 'before_late',
    inning >= LAST_INNING && lead <= 0 && 'last_chance',
    ...inningTriggers(inning),
    inning <= EARLY_INNINGS && 'quick_draw',
    isScoring && 'risp',
    isScoring && 'clutch',
    hasRunner && 'runners_on',
    isOnThird && 'runner_on_third',
    outs === LAST_OUT && 'two_outs',
    isLateTrailing(scene) && 'late_trailing',
    scene.runnerCount === FULL_BASES && 'bases_loaded',
    scene.hasReached && 'after_reach',
    scene.isPinchHit && 'pinch_hit',
    scene.isTailwind && 'tailwind',
    scene.isPinchHit && 'entered_late',
    scene.isLeadoff && 'leadoff',
    scene.isHot && 'hot_bat',
    lead === 0 && 'tied',
    inning > LAST_INNING && 'extra_inning',
    'lone_wolf',
    ...leadTriggers(lead),
    ...cardTriggers(ATTACK_CARDS, tacticId),
    tacticId && tacticId !== NO_CARD && !ATTACK_CARDS.power_swing.includes(tacticId) && 'not_power_swing',
    ...pitcherFormTriggers(scene.matchup?.pitcher),
    ...scaleTriggers(scene, 'pitcher'),
  ].filter(Boolean);
}

// facedCount は、いまの投手がこの登板で相手にした打者の人数
export function pitcherTriggers(scene) {
  const { inning, isScoring, hasRunner, outs, facedCount, tacticId, lead } = scene;
  return [
    facedCount < QUICK_BATTERS && 'quick_draw',
    ...inningTriggers(inning),
    isScoring && 'risp',
    hasRunner ? 'runners_pitch' : 'no_runner_pitch',
    outs === LAST_OUT && 'two_outs_pitch',
    inning >= LATE_INNING && 'late_pitch',
    inning <= EARLY_INNINGS ? 'early_inning' : 'awake',
    scene.isJolted && 'jolted',
    scene.hasReached && 'after_reach_pitch',
    scene.isRelief && 'relief',
    scene.isWet && 'wet',
    scene.isRelief && 'entered_late',
    scene.isRelief && hasRunner && 'relief_runners',
    scene.isStarter && inning >= LATE_INNING && 'starter_late',
    scene.isOnFirst && 'first_base_pitch',
    scene.isCleanup && 'vs_cleanup',
    inning >= LAST_INNING && lead > 0 && 'save',
    inning > LAST_INNING && 'extra_inning',
    ...leadTriggers(lead),
    ...cardTriggers(DEFENSE_CARDS, tacticId),
    ...batterFormTriggers(scene.matchup),
    ...scaleTriggers(scene, 'batter'),
  ].filter(Boolean);
}

// 結果の文章に付ける札。いつも効いている能力は出さず、その場面で働いたものだけを出す。otherRole は、いまは働かない役（打席なら投手の能力）
function activeLabels(member, triggers, scene, otherRole) {
  const names = abilitiesOf(member)
    .filter((def) => isFelt(def, scene, otherRole))
    .filter((def) => facesOf(def).some(({ trigger }) => triggers.includes(trigger)))
    .filter(({ type, trigger, role, bonus }) => trigger !== 'lone_wolf' && !bonus?.pickoff && role !== otherRole && !(scene.suppressRed && type === 'red'))
    .map(({ name }) => name);
  const condition = CONDITION_LABELS[conditionOf(member, scene)];
  return condition ? [...names, condition] : names;
}

// 味方全体に効く能力。投手の能力は、登板しているときだけ効く
function teamBonus(lineup, pitcher, options) {
  return addUp(lineup.map((member) => {
    const abilities = abilitiesOf(member).filter(({ trigger, role }) =>
      trigger === 'team_buff' && (role !== 'pitcher' || member === pitcher));
    return calcAbilityBonus({ abilities }, 'team_buff', options);
  }));
}

// 一匹狼が、ほかの味方の打席に与える害
const wolfBonus = (lineup, batter) => addUp(lineup.filter((member) => member !== batter)
  .flatMap(abilitiesOf).map(({ othersBonus }) => othersBonus).filter(Boolean));

// 7回から負けているとき、先頭9人の誰かの声で、味方全員の打撃が上がる能力
const rallyAbilities = (lineup, scene) => (isLateTrailing(scene)
  ? lineup.flatMap(abilitiesOf).filter(({ trigger }) => trigger === 'team_rally') : []);

// 自軍の打席。返り値は { bonus: { meet, power, walkDrawn, swingMiss（三振の増え方） }, labels }
export function battingBonus({ team, batter, pitcher, scene }) {
  const options = { suppressRed: scene.suppressRed };
  const triggers = batterTriggers(scene);
  const swing = conditionOf(batter, scene) * CONDITION_SWING;
  const lineup = team.slice(0, LINEUP_SIZE);
  const isAlone = isCutOff(batter);
  const rally = isAlone ? [] : rallyAbilities(lineup, scene);
  return {
    bonus: without(addUp([
      calcAbilityBonus(batter, [...triggers, ALWAYS_SWIFT], { ...options, scales: scalesOf(scene, 'pitcher') }),
      ...(isAlone ? [{ meet: 0, power: 0 }] : [teamBonus(lineup, pitcher, options), wolfBonus(lineup, batter), ...(scene.bench ?? []).map(({ bonus }) => bonus)]),
      ...rally.map(({ bonus }) => bonus),
      { meet: swing, power: swing },
    ]), blockedKeys(scene, 'pitcher')),
    labels: [...activeLabels(batter, triggers, scene, 'pitcher'), ...rally.map(({ name }) => name)],
  };
}

// 守っている9人の能力。得点圏のピンチでだけ効くものは、結果の札にも出す
function fieldingOf(lineup, { isScoring }, options) {
  const triggers = ['defense', ALWAYS_SWIFT, ...(isScoring ? ['clutch'] : [])];
  const abilities = lineup.flatMap(abilitiesOf).filter(({ trigger }) => triggers.includes(trigger));
  const { defense = 0 } = calcAbilityBonus({ abilities }, triggers, options);
  return { bonus: { defense }, labels: abilities.filter(({ trigger }) => trigger === 'clutch').map(({ name }) => name) };
}

// 自軍の守り。返り値は { bonus: { control, enemyMeet, enemyPower, defense, strikeout }, labels }
export function pitchingBonus({ team, pitcher, scene }) {
  const options = { suppressRed: scene.suppressRed };
  const triggers = pitcherTriggers(scene);
  const lineup = team.slice(0, LINEUP_SIZE);
  const catcher = isCutOff(pitcher) ? null : lineup.find(({ pos }) => pos === '捕'); // 捕手の能力は、投手への助け。守備の能力は、守る人のものなので、そのまま
  const fielding = fieldingOf(lineup, scene, options);
  const calling = { abilities: abilitiesOf(catcher).filter(({ trigger }) => trigger === 'catcher') };
  // 捕手が、7回から相手の打撃を抑える能力
  const closing = scene.inning >= LATE_INNING ? abilitiesOf(catcher).filter(({ trigger }) => trigger === 'catcher_late') : [];
  return {
    bonus: without(addUp([
      calcAbilityBonus(pitcher, triggers, { ...options, scales: scalesOf(scene, 'batter') }),
      calcAbilityBonus(calling, 'catcher', options),
      ...closing.map(({ bonus }) => bonus),
      { control: conditionOf(pitcher, scene) * CONDITION_SWING, runGuard: setupGuard(pitcher) },
      fielding.bonus,
    ]), blockedKeys(scene, 'batter')),
    labels: [...activeLabels(pitcher, triggers, scene, 'batter'), ...closing.map(({ name }) => name), ...fielding.labels],
  };
}

// 走者として走るときの足の速さ。奪塁の能力の分を足す。pinch は、代打・代走で出た隊員（試合の pinch）
export const isPinchRunner = (member, pinch) => pinch?.[member?.id] === '代走';
export const stealSpeedOf = (member, pinch = {}) => (member?.speed ?? DEFAULT_SPEED)
  + (calcAbilityBonus(member, ['steal', ...(isPinchRunner(member, pinch) ? ['pinch_run'] : [])]).speed ?? 0);
