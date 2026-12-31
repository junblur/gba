// いまの場面で、どの特殊能力が効いているかを調べる。試合の計算と同じ判定（match_abilities.js の〜Triggers）を使う。
// state は now（この場面だから効く）・always（いつも効く）・card（カードしだい）・off（いまは効かない）
import { facesOf } from './abilities.js';
import { abilitiesOf, batterTriggers, CARD_TRIGGERS, isCutOff, isFelt, isLateTrailing, isPinchRunner, LINEUP_SIZE, NO_CARD, pitcherTriggers } from './match_abilities.js';
import { fatigueOf } from './pitcher_stamina.js';
import { runnerToGo } from './small_ball.js';
import { enemyBatterOf, enemyPitcherOf, nineOf, TYPE_TACTICS } from './rivals.js';
import { getMatchTeam, getOwnMemberOnField, getRunnerNames, sceneOf } from './royal_match.js';

const LATE_INNING = 7;
const STRIP_MAX = 3; // 試合画面に出す絵の数
const RUN_CARDS = ['steal', 'hit_and_run'];
const CARDS = { ...CARD_TRIGGERS, steal: RUN_CARDS, pinch_run: RUN_CARDS };

const onlyWhen = (isOn) => (isOn ? 'now' : 'off');
const always = () => 'always';

// 打者か投手本人の能力で、場面（得点圏など）では決まらないもの。ここにも NOT_OWN にもない条件は、場面で決まる
const HAND = { disobey: always, narrow_view: always, one_six: always, code_leak: always, false_report: always }; // 数字ではなく、手札や布陣に効くもの
const OWN_RULES = {
  batter: { always, swift: always, high_ball: always, extra_cards: always, lone_wolf: always, ...HAND },
  pitcher: { always, extra_cards: always, fastball: always, breaking_ball: always, ...HAND, stamina: always, fatigue: ({ isTired }) => onlyWhen(isTired) },
};
// 先頭9人の誰かが持っていれば、味方のために効くもの
const TEAM_RULES = {
  batter: { lone_wolf: always, team_buff: always, team_rally: (scene) => onlyWhen(isLateTrailing(scene)) },
  pitcher: {
    defense: always,
    swift: always,
    fielding: always,
    team_stamina: always,
    catcher: always,
    home_throw: always,
    aim: always,
    wet: ({ isWet }) => onlyWhen(isWet),
    catcher_late: ({ inning }) => onlyWhen(inning >= LATE_INNING),
    clutch: ({ isScoring }) => onlyWhen(isScoring),
  },
};
const NOT_OWN = ['defense', 'fielding', 'team_buff', 'team_rally', 'team_stamina', 'catcher', 'catcher_late', 'steal', 'pinch_run', 'runner_dash', 'bench', 'home_throw', 'aim', 'stamina', 'fatigue'];
const NEEDS_CATCHER = ['catcher', 'catcher_late'];

const hasMatchEffect = ({ bonus, trigger }) => Object.keys(bonus ?? {}).length > 0 || trigger in HAND;

function ownState(ability, role, scene) {
  const { trigger } = ability;
  if (trigger in OWN_RULES[role]) return OWN_RULES[role][trigger](scene);
  if (trigger in CARDS && !scene.tacticId) return 'card';
  const triggers = role === 'batter' ? batterTriggers(scene) : pitcherTriggers(scene);
  return onlyWhen(facesOf(ability).some((face) => triggers.includes(face.trigger)));
}

// 味方のために効く能力か。投手の能力は登板中だけ、捕手の能力は捕手のときだけ
function helpsTeam({ trigger, role }, member, { own, pitcher }, rules) {
  if (!(trigger in rules)) return false;
  if (trigger === 'lone_wolf') return member !== own; // 本人の分は、打者の能力として出る
  if (NEEDS_CATCHER.includes(trigger)) return member.pos === '捕';
  if (trigger === 'home_throw') return member.pos === '外';
  if (trigger === 'fielding') return member !== pitcher; // 失策は、投手には起きない
  if (trigger === 'wet') return member !== pitcher; // 投手の分は、本人の能力として出る
  return trigger !== 'team_buff' || role !== 'pitcher' || member === pitcher;
}

// 1つのチームの、いまの能力。own は打者か投手、scene はそのチームから見た場面
// runner は次に走る走者、second は2塁の走者の名前、reserves は控えの隊員、pinch は代打・代走で出た隊員
function listOf({ lineup, own, pitcher, runner = null, second = null, reserves = [], pinch = {}, scene, role }) {
  const entry = (ability, owner, state) => ({ ability, owner, isOwn: owner === own, state: scene.suppressRed && ability.type === 'red' ? 'off' : state });
  const pick = (member, isWanted, stateOf) => abilitiesOf(member).filter((ability) => hasMatchEffect(ability) && isWanted(ability)).map((ability) => entry(ability, member, stateOf(ability)));
  const isMine = ({ trigger, role: owner }) => [role, 'both'].includes(owner) && (trigger in OWN_RULES[role] || !NOT_OWN.includes(trigger));
  const rules = TEAM_RULES[role];
  return [
    ...pick(own, isMine, (ability) => ownState(ability, role, scene)),
    ...lineup.flatMap((member) => pick(member, (ability) => helpsTeam(ability, member, { own, pitcher }, rules), ({ trigger }) => rules[trigger](scene))),
    ...lineup.filter(({ name }) => name === runner).flatMap((member) => pick(member, ({ trigger }) => trigger === 'steal' || (trigger === 'pinch_run' && isPinchRunner(member, pinch)), () => 'card')),
    ...lineup.filter(({ name }) => name === second).flatMap((member) => pick(member, ({ trigger }) => trigger === 'runner_dash', () => 'now')),
    ...reserves.flatMap((member) => pick(member, ({ trigger }) => trigger === 'bench', () => 'always')),
  ];
}

// 「異界還リ」の人には、味方の助けも、相手の技も届かない。守備の能力は、守る人のものなので、そのまま
const AID = { batter: () => true, pitcher: ({ trigger }) => ['team_stamina', 'catcher', 'catcher_late'].includes(trigger) };
function withCutOff(entries, { own, role, scene }) {
  const isAlone = isCutOff(own);
  const foe = role === 'batter' ? 'pitcher' : 'batter';
  return entries.map((entry) => ((isAlone && !entry.isOwn && AID[role](entry.ability)) || !isFelt(entry.ability, scene, foe) ? { ...entry, state: 'off' } : entry));
}

const entriesOf = (sides) => withCutOff(listOf(sides), sides);

const roleOf = (isBatting) => (isBatting ? 'batter' : 'pitcher');
const isTiredOut = (pitcher, stamina) => fatigueOf(pitcher, stamina).labels.length > 0;

// 自軍の、いまの能力
export function ownAbilities(state, m) {
  const lineup = getMatchTeam(state, m).slice(0, LINEUP_SIZE);
  const isBatting = m.half === 'top';
  const own = getOwnMemberOnField(state, m);
  const pitcher = lineup.find(({ name }) => name === m.activePitcherName);
  const scene = { ...sceneOf(m, null, state), isTired: !isBatting && isTiredOut(own, m.stamina.team) };
  return entriesOf({ lineup, own, pitcher, scene, role: roleOf(isBatting), ...(isBatting && { runner: runnerToGo(getRunnerNames(m)).name, second: getRunnerNames(m)[1], pinch: m.pinch, reserves: state.team.filter(({ id }) => m.bench?.includes(id)) }) });
}

// 相手の、いまの能力。打者のねらい方は、型で決まっている
export function rivalAbilities(m, state = null) {
  const isBatting = m.half === 'bottom';
  const pitcher = enemyPitcherOf(m);
  const own = isBatting ? enemyBatterOf(m) : pitcher;
  const base = { ...sceneOf(m, null, state), suppressRed: false };
  const scene = isBatting
    ? { ...base, lead: -base.lead, tacticId: TYPE_TACTICS[own.type] ?? NO_CARD }
    : { ...base, lead: -base.lead, isTired: isTiredOut(pitcher, m.stamina.enemy) };
  const lineup = nineOf(m);
  return entriesOf({ lineup, own: lineup.find(({ name }) => name === own.name), pitcher: lineup.find(({ name }) => name === pitcher.name), scene, role: roleOf(isBatting) });
}

const isActive = ({ state }) => state === 'now' || state === 'always';
const isWeak = ({ ability }) => ability.type === 'red';

// 試合画面に出す絵。この場面だから効くもの → 弱点 → いつも効くもの の順。弱点があれば、必ず1つは見せる
export function stripOf(entries) {
  const active = entries.filter(isActive);
  const wanted = [
    ...active.filter((entry) => entry.state === 'now' && !isWeak(entry)),
    ...active.filter(isWeak),
    ...active.filter((entry) => entry.state === 'always' && !isWeak(entry)),
  ];
  const first = wanted.slice(0, STRIP_MAX);
  const weak = wanted.find(isWeak);
  const shown = weak && !first.includes(weak) ? [...first.slice(0, -1), weak] : first;
  return { shown, more: active.length - shown.length };
}

// そのカードを選ぶと効く能力
export const abilitiesForCard = (entries, tacticId) =>
  entries.filter(({ state, ability }) => state === 'card' && CARDS[ability.trigger].includes(tacticId)).map(({ ability }) => ability);

export const activeNow = (entries) => entries.filter(({ state }) => state === 'now');

// 一覧の見出しと中身。自軍と相手を混ぜ、いま効いているものを上にまとめる。「全作戦」でも選べないカードの能力は、いまは効かないものに入れる
export function groupsOf(own, rivals, cards) {
  const canUse = ({ ability }) => cards.some(({ id }) => CARDS[ability.trigger].includes(id));
  const all = [...own, ...rivals.map((entry) => ({ ...entry, isRival: true }))]
    .map((entry) => (entry.state === 'card' && !canUse(entry) ? { ...entry, state: 'off' } : entry));
  return [['now', 'いま効いている'], ['card', 'カードを選ぶと効く'], ['always', 'いつも効く'], ['off', 'いまは効かない']]
    .map(([wanted, title]) => ({ title, isOff: wanted === 'off', list: all.filter(({ state }) => state === wanted) }))
    .filter(({ list }) => list.length > 0);
}
