// 特殊能力のための、試合の細かい場面（代打・救援・回の先頭・その日の安打など）と、能力だけが起こす結果（牽制死・本塁での刺殺）。
// 数字は能力の一覧（ability_ranks.js・ability_weak.js）に書き、確率の決まりだけをここに置く
import { calcAbilityBonus } from './abilities.js';
import { abilitiesOf } from './match_abilities.js';
import { basesScene, matchupOf } from './matchup.js';
import { keepScene } from './pickoff.js';
import { notePlay } from './player_record.js';
import { isTailwind, isWet } from './weather.js';
import { formatRunners, getRunnerList, getRunnerNames } from './runners.js';

export const PINCH_HIT = '代打';
const CLEANUP = 3; // 4番打者。打順は0から数える
const LINEUP = 9;
const HITS = ['single', 'double', 'triple', 'homerun'];
const HOME_THROW = 0.4; // 曳光弾の外野手がいるとき、2塁から本塁へ走る走者を刺す割合
const MAX_DASH = 0.95;
const NO_RUNNERS = 'なし';

const turnKey = ({ inningNum, half }) => `${inningNum}${half}`;
const batterKey = (isOwnBatting, name) => `${isOwnBatting ? 'team' : 'enemy'}/${name}`;
const sumOf = (member, trigger, key, options) => calcAbilityBonus({ abilities: abilitiesOf(member).filter((ability) => ability.trigger === trigger) }, trigger, options)[key] ?? 0;

// いまの投手が、先発か救援か。前のセーブで先発の記録がなければ、どちらでもない
function pitcherRole(m) {
  if (m.half === 'top') return { isStarter: !m.enemyRelief, isRelief: Boolean(m.enemyRelief) };
  return { isStarter: m.starter === m.activePitcherName, isRelief: Boolean(m.starter) && m.starter !== m.activePitcherName };
}

// 控えにいるだけで、味方の打席に効く能力
export const benchAbilities = (m, team = []) => (m.half === 'top' ? (m.bench ?? []) : [])
  .flatMap((id) => abilitiesOf(team.find((member) => member.id === id))).filter(({ trigger }) => trigger === 'bench');

// 場面の材料。own は画面に出ている自軍の隊員、team は控えも入れた部隊
export function momentsOf(m, own = null, team = []) {
  const isOwnBatting = m.half === 'top';
  const bases = basesScene(m);
  const matchup = own && matchupOf(m, own);
  const order = (isOwnBatting ? m.batterIndex : m.enemyBatterIndex) ?? 0;
  return {
    ...bases,
    ...(matchup && { matchup }),
    ...pitcherRole(m),
    isPinchHit: isOwnBatting && m.pinch?.[own?.id] === PINCH_HIT,
    isLeadoff: m.outs === 0 && bases.runnerCount === 0 && m.track?.turn !== turnKey(m),
    isHot: Boolean(m.track?.hits?.[batterKey(isOwnBatting, matchup?.batter?.name)]),
    isCleanup: order % LINEUP === CLEANUP,
    isWet: isWet(m.weather),
    isTailwind: isTailwind(m.weather),
    isOnFirst: Boolean(getRunnerList(m.runners)[0]),
    bench: benchAbilities(m, team),
  };
}

// 打席が終わるたびに残す記録。turn は、先頭打者が済んだ回
export function noteTurn(m, isOwnBatting, name, kind) {
  const key = batterKey(isOwnBatting, name);
  const { hits = {} } = m.track ?? {};
  m.track = { turn: turnKey(m), hits: HITS.includes(kind) ? { ...hits, [key]: (hits[key] ?? 0) + 1 } : hits };
}

// 打者と投手の能力で、併殺と、2塁からの生還の割合を変える。runner は2塁の走者
export function bendRunning(odds, { batting = {}, pitching = {}, runner = null }) {
  return {
    ...odds,
    dp: odds.dp * (1 + (batting.rollOver ?? 0)) * (1 + (pitching.doublePlay ?? 0)),
    score: Math.min(MAX_DASH, odds.score * (1 + sumOf(runner, 'runner_dash', 'dash'))),
  };
}

const isOutfielder = ({ pos }) => pos === '外';
// 曳光弾。2塁から本塁へ走る走者を、外野からの返球で刺す隊員。刺せなければ null
export function throwHome(fielders, random = Math.random) {
  const thrower = fielders.slice(0, LINEUP).find((member) => isOutfielder(member) && abilitiesOf(member).some(({ trigger }) => trigger === 'home_throw'));
  return thrower && random() < HOME_THROW ? thrower : null;
}

// 見張リ番。打席の前に、1塁の走者を牽制で刺す。1打席に1回だけ試し、刺したら true
export function tryPickoff(m, pitcher, random = Math.random) {
  const key = `${turnKey(m)}${m.batterIndex}/${m.enemyBatterIndex}`;
  const [first, second] = getRunnerList(m.runners);
  if (m.pickKey === key || m.isSameBatter || !first || second || m.runners === NO_RUNNERS) return false;
  const chance = sumOf(pitcher, 'first_base_pitch', 'pickoff');
  if (chance <= 0) return false;
  m.pickKey = key;
  if (random() >= chance) return false;
  const names = getRunnerNames(m);
  const bases = getRunnerList(m.runners);
  m.outs += 1;
  m.runners = formatRunners([false, bases[1], bases[2]]);
  m.runnerNames = [null, names[1], names[2]];
  keepScene(m, 'out', { pitcher, base: 0, runner: names[0] });
  const text = `${pitcher.name}が、1塁の${names[0]}を牽制で刺した！（${m.outs}死）`;
  notePlay(m, { isOwnBatting: m.half === 'top', keepsBatter: true, outs: 1, pitcher: pitcher.name });
  m.logs.push(`${m.inning}：${text}【見張リ番】`);
  m.notices = [...(m.notices ?? []), { title: '牽制死', gloss: '見張リ番', detail: `${names[0]}を1塁で刺す`, text, isShown: m.outs < 3 }];
  return true;
}
