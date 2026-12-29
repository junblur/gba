// 打席の、打者と投手の組み合わせ。利き手・フォーム・相手の調子・球の高さで効く特殊能力（match_abilities.js）が使う
import { rollCourse } from './course.js';
import { abilitiesOf } from './match_abilities.js';
import { enemyBatterOf, enemyPitcherOf } from './rivals.js';
import { getRunnerList } from './runners.js';
import { EXTRA_LEVEL } from './tactic_draw.js';

const HIGH_BALL = 'high_ball';
const EXTRA_CARDS = 'extra_cards';
const HIGH_CELLS = 3; // 九分割の番号が、これより小さければ高め
// 打力を確率に直す割合。royal_match.js の計算と同じ
const RATES = { hit: 0.003, k: -0.002, homer: 0.002 };
const NO_EDGE = { hit: 0, k: 0, homer: 0, labels: [] };

const sideOf = (half) => (half === 'top' ? 'team' : 'enemy');

// いまの打者と投手。own は、画面に出ている自軍の隊員。conditions は2人の調子
export function matchupOf(m, own) {
  const isBatting = m.half === 'top';
  const rival = isBatting ? enemyPitcherOf(m) : enemyBatterOf(m);
  const [ownMood, rivalMood] = [m.conditions?.[own?.name] ?? 0, m.enemyConditions?.[rival?.name] ?? 0];
  return isBatting
    ? { batter: own, pitcher: rival, conditions: { batter: ownMood, pitcher: rivalMood } }
    : { batter: rival, pitcher: own, conditions: { batter: rivalMood, pitcher: ownMood } };
}

// 塁の人数と、同じ攻撃側の前の打者が安打か四球で出たか
export const basesScene = (m) => ({ runnerCount: getRunnerList(m.runners).filter(Boolean).length, hasReached: Boolean(m.reached?.[sideOf(m.half)]) });
export const withReached = (reached, isOwnBatting, kind) => ({
  ...reached, [isOwnBatting ? 'team' : 'enemy']: ['single', 'double', 'homerun', 'walk'].includes(kind),
});

// 高めの球に強い打者の、確率への足し引き。自操作式で場所が決まっていればそれを、なければ球種のくせで決める
export function highBallEdge(batter, pitch, forms, course = null) {
  const abilities = abilitiesOf(batter).filter(({ trigger }) => trigger === HIGH_BALL);
  if (!abilities.length) return NO_EDGE;
  const cell = course ?? rollCourse(pitch?.type ?? null, { isLeftBatter: forms.batter.isLeft, isLeftPitcher: forms.pitcher.isLeft });
  if (cell >= HIGH_CELLS) return NO_EDGE;
  const sum = (key) => abilities.reduce((total, { bonus }) => total + (bonus[key] ?? 0), 0);
  return { hit: sum('meet') * RATES.hit, k: sum('meet') * RATES.k, homer: sum('power') * RATES.homer, labels: abilities.map(({ name }) => name) };
}

// 「全作戦」で選ぶ、引かなかった作戦のレベル。member は、打席かマウンドにいる隊員
export const extraLevelOf = (member) => EXTRA_LEVEL + abilitiesOf(member)
  .filter(({ trigger }) => trigger === EXTRA_CARDS).reduce((total, { bonus }) => total + bonus.extraLevel, 0);
