// 御前試合で、特殊能力がどの場面で効くかを決めて、補正を合計する
import { ABILITY_DEFS, calcAbilityBonus } from './abilities.js';

const EARLY_INNINGS = 2;
const LATE_INNING = 7;
export const LINEUP_SIZE = 9;
const POWER_SWINGS = ['swing', 'pull'];
const CONTACT_SWINGS = ['contact', 'opposite'];

// 「調子極端」の選手が、試合ごとに絶好調・絶不調になる割合と、その強さ
const CONDITION_ABILITY = 'choushi_kyokutan';
const CONDITION_CHANCE = 0.4;
const CONDITION_SWING = 10;
const CONDITION_LABELS = { 1: '絶好調', '-1': '絶不調' };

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

function batterTriggers({ inning, isScoring, lead, tacticId }) {
  return [
    isScoring && 'risp',
    inning >= LATE_INNING && lead < 0 && 'late_trailing',
    POWER_SWINGS.includes(tacticId) && 'power_swing',
    CONTACT_SWINGS.includes(tacticId) && 'contact',
  ].filter(Boolean);
}

function pitcherTriggers({ inning, isScoring }) {
  return [isScoring && 'risp', inning <= EARLY_INNINGS && 'early_inning'].filter(Boolean);
}

// 結果の文章に付ける札。いつも効いている能力は出さず、その場面で働いたものだけを出す
function activeLabels(member, triggers, scene) {
  const names = abilitiesOf(member)
    .filter(({ type, trigger }) => triggers.includes(trigger) && !(scene.suppressRed && type === 'red'))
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

// 自軍の打席。返り値は { bonus: { meet, power }, labels }
export function battingBonus({ team, batter, pitcher, scene }) {
  const options = { suppressRed: scene.suppressRed };
  const triggers = batterTriggers(scene);
  const swing = conditionOf(batter, scene) * CONDITION_SWING;
  return {
    bonus: addUp([
      calcAbilityBonus(batter, triggers, options),
      teamBonus(team.slice(0, LINEUP_SIZE), pitcher, options),
      { meet: swing, power: swing },
    ]),
    labels: activeLabels(batter, triggers, scene),
  };
}

// 自軍の守り。返り値は { bonus: { control, enemyMeet, enemyPower, defense }, labels }
export function pitchingBonus({ team, pitcher, scene }) {
  const options = { suppressRed: scene.suppressRed };
  const triggers = pitcherTriggers(scene);
  const lineup = team.slice(0, LINEUP_SIZE);
  const catcher = lineup.find(({ pos }) => pos === '捕');
  const fielding = lineup.map((member) =>
    calcAbilityBonus({ abilities: abilitiesOf(member).filter(({ trigger }) => trigger === 'defense') }, 'defense', options));
  const calling = { abilities: abilitiesOf(catcher).filter(({ trigger }) => trigger === 'catcher') };
  return {
    bonus: addUp([
      calcAbilityBonus(pitcher, triggers, options),
      calcAbilityBonus(calling, 'catcher', options),
      { control: conditionOf(pitcher, scene) * CONDITION_SWING },
      ...fielding,
    ]),
    labels: activeLabels(pitcher, triggers, scene),
  };
}
