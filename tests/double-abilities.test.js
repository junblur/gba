import assert from 'node:assert/strict';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { isLearnable } from '../js/ability_awards.js';
import { canEnterDen, entryLuck } from '../js/den.js';
import { WELL } from '../js/events.js';
import { battingBonus, pitchingBonus, stealSpeedOf } from '../js/match_abilities.js';
import { highBallEdge } from '../js/matchup.js';
import { applyMatchTactic, createRoyalMatchState } from '../js/royal_match.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { applyQuirks, gambleCards, obeyOrder, rollQuirks, seenShift } from '../js/tactic_quirks.js';
import { forage } from '../js/war_abilities.js';

const player = (name, ...ids) => ({ name, id: name, pos: '一', speed: 50, abilities: ids.map((id) => ABILITY_DEFS[id]) });
const scene = (over) => ({ inning: 5, isScoring: false, hasRunner: false, isOnThird: false, outs: 0, lead: 0, facedCount: 9, conditions: {}, runnerCount: 0, ...over });
const bat = (id, over = {}) => battingBonus({ team: [player('甲', id)], batter: player('甲', id), pitcher: null, scene: scene(over) }).bonus;
const pitch = (id, over = {}) => pitchingBonus({ team: [player('乙', id)], pitcher: player('乙', id), scene: scene(over) }).bonus;
const signs = (values) => values.map((value) => Math.sign(value ?? 0));

test('両面のある能力は、場面で良い面と悪い面が入れ替わる', () => {
  assert.deepEqual(signs(['swing', 'pull', 'center', null].map((tacticId) => bat('reckless', { tacticId }).meet)), [1, 1, -1, 0]);
  assert.deepEqual(signs([6, 7].map((inning) => bat('night_fighter', { inning }).power)), [-1, 1]);
  assert.deepEqual(signs([false, true].map((hasRunner) => pitch('shoreline', { hasRunner }).enemyMeet)), [-1, 1]);
  const { strikeout, walkGiven } = pitch('rough_warrior');
  assert.ok(strikeout > 0 && walkGiven > 0);
});

test('蛆虫根性は巧打を上げて足を遅くし、落伍兵は奪塁だけを遅くする', () => {
  assert.equal(bat('maggot').meet, 12);
  assert.deepEqual([[], ['maggot'], ['straggler'], ['steal_pro']].map((ids) => stealSpeedOf(player('甲', ...ids))), [50, 35, 30, 62]);
  assert.equal(bat('straggler').speed ?? 0, 0);
});

test('敗戦思想・弾薬欠乏・対空不備は、書いてある場面だけで害が出る', () => {
  assert.deepEqual(signs([-1, 0].map((lead) => bat('defeatist', { lead }).meet)), [-1, 0]);
  assert.deepEqual(signs([6, 7].map((inning) => pitch('out_of_ammo', { inning }).control)), [0, -1]);
  const forms = { batter: { isLeft: false }, pitcher: { isLeft: false } };
  const strikeouts = (course, isCalm) => highBallEdge(player('甲', 'no_flak'), { type: null }, forms, course, isCalm).k;
  assert.deepEqual([strikeouts(1), strikeouts(7), strikeouts(1, true)], [0.1, 0, 0]);
});

const HAND = ['swing', 'contact', 'center'].map((id) => ({ id, name: id, lv: 5 }));
const top = (over = {}) => ({ half: 'top', enemyTeam: '近衛独立隊', enemyShift: 'pull', tactics: HAND, pitchRoll: [0.5, 0], ...over });

test('独断専行は、別の作戦になったときだけ力が上がり、命令違反は上がらない', () => {
  const maverick = player('甲', 'maverick');
  const bold = obeyOrder(top(), maverick, 'center');
  assert.deepEqual([bold.tacticId, bold.boldId], ['swing', 'swing']);
  assert.ok(applyQuirks(top({ boldId: 'swing' }), maverick, HAND[0]).power > 0);
  assert.equal(applyQuirks(top({ boldId: null }), maverick, HAND[0]).power, 0);
  assert.equal(obeyOrder(top(), player('甲', 'disobedient'), 'center').boldId, null);
});

test('独断専行と命令違反は、1人に両方は付かない', () => {
  const canLearn = (has, id) => isLearnable(player('甲', has), 'batter')(ABILITY_DEFS[id]);
  assert.deepEqual([canLearn('disobedient', 'maverick'), canLearn('maverick', 'disobedient'), canLearn('taihou', 'maverick')], [false, false, true]);
});

test('誤認報告は15%で違う布陣を見せ、打席のあとに本当の布陣を知らせる', () => {
  const batter = player('甲', 'false_report');
  assert.equal(rollQuirks(top(), batter, () => 0.15).seenShift, null);
  const m = top({ quirks: rollQuirks(top(), batter, () => 0) });
  assert.notEqual(seenShift(m), 'pull');
  assert.match(applyQuirks(m, batter, HAND[0]).notices[0].text, /誤認報告.*左翼集中の陣/);
  assert.equal(seenShift(top()), 'pull');
  assert.equal(rollQuirks({ half: 'bottom' }, batter, () => 0).seenShift, null);
});

test('暗号漏洩は15%でレベルを2下げ、1より下にはしない', () => {
  const pitcher = player('乙', 'code_leak');
  assert.deepEqual([0.14, 0.15].map((roll) => rollQuirks({ half: 'bottom' }, pitcher, () => roll).isLeaked), [true, false]);
  const levelOf = (lv) => applyQuirks({ quirks: { isLeaked: true } }, pitcher, { id: 'inside', name: '内角', lv }).tactic.lv;
  assert.deepEqual([levelOf(7), levelOf(2)], [5, 1]);
});

test('持つ人がいなければ、乱数を使わず、作戦も変わらない', () => {
  const never = () => assert.fail('乱数を使った');
  assert.deepEqual(rollQuirks(top(), player('甲'), never), { seenShift: null, isLeaked: false });
  assert.equal(gambleCards(HAND, top(), player('甲'), never), HAND);
  assert.deepEqual(applyQuirks(top(), player('甲'), HAND[0]), { tactic: HAND[0], meet: 0, power: 0, notices: [] });
  assert.equal(forage({ team: [player('甲')] }, never), null);
});

test('一六勝負の札は、1か6だけになり、6は3割', () => {
  const rolls = [0, 0.29, 0.3];
  assert.deepEqual(gambleCards(HAND, top(), player('甲', 'one_six'), () => rolls.shift()).map(({ lv }) => lv), [6, 6, 1]);
});

test('試合では、一六勝負の札が配られ、暗号漏洩でレベルが下がって紙が出る', () => {
  const base = ensureNineMembers({ ...createStateAt(104) });
  const state = { ...base, team: base.team.map((member) => ({ ...member, abilities: [ABILITY_DEFS.one_six, ABILITY_DEFS.code_leak] })) };
  const m = createRoyalMatchState(state, null);
  state.royalMatch = m;
  applyMatchTactic(state, m, 'auto_def');
  assert.ok(m.done || m.tactics.every(({ lv }) => [1, 6].includes(lv)));
  if (m.done) return;
  m.quirks = { seenShift: null, isLeaked: true };
  const [card] = m.tactics;
  applyMatchTactic(state, m, card.id);
  assert.match(m.logs.join(), new RegExp(`【指示】${card.name}（Lv.${Math.max(1, card.lv - 2)}）`));
  assert.ok(m.notices.some(({ title }) => title === '暗号漏洩！'));
});

function createStateAt(week) {
  return { week, food: 60, stamina: 80, luck: 4, morale: 50, points: 0, items: [], eventCounts: {}, eventFlags: {}, team: createHeroAndTeam('前田', '遊') };
}

test('現地調達は食糧を増やして士気を減らし、5%で食べ物が見つかる', () => {
  const state = { team: [player('甲', 'foraging'), player('乙', 'foraging')] };
  const plain = forage(state, () => 0.05);
  assert.deepEqual([plain.food, plain.morale, plain.itemId], [5, -2, null]);
  const lucky = forage(state, () => 0);
  assert.equal(lucky.itemId, 'fruit');
  assert.match(lucky.note, /くだものも見つけた/);
});

test('木戸御免は、主人公だけが覚え、ツキ1で賭場に入れる', () => {
  const learn = (id) => isLearnable({ id, pos: '遊' }, 'batter')(ABILITY_DEFS.free_pass);
  assert.deepEqual([learn('hero'), learn('hirata')], [true, false]);
  const at = (owner) => ({ front: 'curse', luck: 1, eventCounts: { [WELL]: 1 }, team: ['hero', 'hirata'].map((id) => ({ id, name: id, pos: '遊', abilities: id === owner ? [ABILITY_DEFS.free_pass] : [] })) });
  assert.deepEqual([canEnterDen(at('hero')), canEnterDen(at('hirata')), entryLuck(at('hero'))], [true, false, 1]);
  assert.equal(canEnterDen({ ...at('hero'), luck: 0 }), false);
});
