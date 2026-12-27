// 御前試合で、特殊能力がどの場面で効くかを決めて、補正を合計する
import { ABILITY_DEFS, calcAbilityBonus } from './abilities.js';

const EARLY_INNINGS = 2;
const LATE_INNING = 7;
const LAST_INNING = 9;
const FIRST_AND_SIXTH = [1, 6];
const QUICK_BATTERS = 3; // 登板直後とみなす、打者の人数
const LAST_OUT = 2; // あと1つで攻撃が終わるアウトの数
export const LINEUP_SIZE = 9;
const DEFAULT_SPEED = 40;
export const POWER_SWINGS = ['swing', 'pull'];
export const CONTACT_SWINGS = ['contact', 'opposite'];

// 「調子極端」の選手が、試合ごとに絶好調・絶不調になる割合と、その強さ
const CONDITION_ABILITY = 'choushi_kyokutan';
const CONDITION_CHANCE = 0.4;
const CONDITION_SWING = 10;
const CONDITION_LABELS = { 1: '絶好調', '-1': '絶不調' };

// 足の速さは打席でも守りでもいつも効くので、結果の札には出さない
const ALWAYS_SWIFT = 'swift';

const toDef = (ability) => (typeof ability === 'string' ? ABILITY_DEFS[ability] : ability);
export const abilitiesOf = (member) => (member?.abilities ?? []).map(toDef).filter(Boolean);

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
export const isLateTrailing = ({ inning, lead }) => inning >= LATE_INNING && lead < 0;

export function batterTriggers(scene) {
  const { inning, isScoring, hasRunner, isOnThird, outs, lead, tacticId } = scene;
  return [
    !hasRunner && 'no_runner',
    lead < 0 && 'trailing',
    inning >= LATE_INNING && 'late',
    inning >= LAST_INNING && lead <= 0 && 'last_chance',
    ...inningTriggers(inning),
    inning <= EARLY_INNINGS && 'quick_draw',
    isScoring && 'risp',
    isScoring && 'clutch',
    hasRunner && 'runners_on',
    isOnThird && 'runner_on_third',
    outs === LAST_OUT && 'two_outs',
    isLateTrailing(scene) && 'late_trailing',
    POWER_SWINGS.includes(tacticId) && 'power_swing',
    CONTACT_SWINGS.includes(tacticId) && 'contact',
  ].filter(Boolean);
}

// facedCount は、いまの投手がこの登板で相手にした打者の人数
export function pitcherTriggers({ inning, isScoring, hasRunner, outs, facedCount }) {
  return [
    facedCount < QUICK_BATTERS && 'quick_draw',
    ...inningTriggers(inning),
    isScoring && 'risp',
    hasRunner ? 'runners_pitch' : 'no_runner_pitch',
    outs === LAST_OUT && 'two_outs_pitch',
    inning >= LATE_INNING && 'late_pitch',
    inning <= EARLY_INNINGS ? 'early_inning' : 'awake',
  ].filter(Boolean);
}

// 結果の文章に付ける札。いつも効いている能力は出さず、その場面で働いたものだけを出す。otherRole は、いまは働かない役（打席なら投手の能力）
function activeLabels(member, triggers, scene, otherRole) {
  const names = abilitiesOf(member)
    .filter(({ type, trigger, role }) => triggers.includes(trigger) && role !== otherRole && !(scene.suppressRed && type === 'red'))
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

// 7回から負けているとき、先頭9人の誰かの声で、味方全員の打撃が上がる能力
const rallyAbilities = (lineup, scene) => (isLateTrailing(scene)
  ? lineup.flatMap(abilitiesOf).filter(({ trigger }) => trigger === 'team_rally') : []);

// 自軍の打席。返り値は { bonus: { meet, power }, labels }
export function battingBonus({ team, batter, pitcher, scene }) {
  const options = { suppressRed: scene.suppressRed };
  const triggers = batterTriggers(scene);
  const swing = conditionOf(batter, scene) * CONDITION_SWING;
  const lineup = team.slice(0, LINEUP_SIZE);
  const rally = rallyAbilities(lineup, scene);
  return {
    bonus: addUp([
      calcAbilityBonus(batter, [...triggers, ALWAYS_SWIFT], options),
      teamBonus(lineup, pitcher, options),
      ...rally.map(({ bonus }) => bonus),
      { meet: swing, power: swing },
    ]),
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

// 自軍の守り。返り値は { bonus: { control, enemyMeet, enemyPower, defense }, labels }
export function pitchingBonus({ team, pitcher, scene }) {
  const options = { suppressRed: scene.suppressRed };
  const triggers = pitcherTriggers(scene);
  const lineup = team.slice(0, LINEUP_SIZE);
  const catcher = lineup.find(({ pos }) => pos === '捕');
  const fielding = fieldingOf(lineup, scene, options);
  const calling = { abilities: abilitiesOf(catcher).filter(({ trigger }) => trigger === 'catcher') };
  // 捕手が、7回から相手の打撃を抑える能力
  const closing = scene.inning >= LATE_INNING ? abilitiesOf(catcher).filter(({ trigger }) => trigger === 'catcher_late') : [];
  return {
    bonus: addUp([
      calcAbilityBonus(pitcher, triggers, options),
      calcAbilityBonus(calling, 'catcher', options),
      ...closing.map(({ bonus }) => bonus),
      { control: conditionOf(pitcher, scene) * CONDITION_SWING },
      fielding.bonus,
    ]),
    labels: [...activeLabels(pitcher, triggers, scene, 'batter'), ...closing.map(({ name }) => name), ...fielding.labels],
  };
}

// 走者として走るときの足の速さ。奪塁の能力の分を足す
export const stealSpeedOf = (member) => (member?.speed ?? DEFAULT_SPEED) + (calcAbilityBonus({ abilities: abilitiesOf(member).filter(({ trigger }) => trigger === 'steal') }, 'steal').speed ?? 0);
