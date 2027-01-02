import assert from 'node:assert/strict';
import test from 'node:test';
import { outfielderOf, tryExtra } from '../js/extra_base.js';
import { EXTRA_MATCHES, openExtraMatches } from '../js/extra_matches.js';
import { planField } from '../js/fielding.js';
import { rivalNine } from '../js/fielding_skill.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { playHit } from '../js/hit_play.js';
import { composeHomePlay } from '../js/home_play.js';
import { hideSpeed, HUNT, hunterInCenter, LURK_LABEL, lurkerFor, rollLurk, rollSniper } from '../js/jungle_hunter.js';
import { composeLurk, LURK_MS } from '../js/jungle_hunter_view.js';
import { rollOut } from '../js/out_play.js';
import { rollGround, traitsOf } from '../js/park_traits.js';
import { applyMatchTactic, createRoyalMatchState, createStoryPrep } from '../js/royal_match.js';
import { rivalTeam } from '../js/rivals.js';
import { composeStart } from '../js/steal_start.js';

const TEAM = '密林義勇団';
const fielders = rivalNine(rivalTeam(TEAM));
const at = (over = {}) => ({ enemyTeam: TEAM, half: 'top', outs: 0, inningNum: 3, score: { team: 0, enemy: 0 }, ...over });
const TO_CENTER = [0, 1, 0];

test('ラウは中堅を守る。5人内野・こちらの守り・ほかの部隊では、技は出ない', () => {
  assert.equal(hunterInCenter(at(), { fielders }).name, 'ラウ');
  assert.equal(hunterInCenter(at(), { fielders, shift: 'five' }), null);
  for (const over of [{ half: 'bottom' }, { isGuest: true }]) assert.equal(hunterInCenter(at(over), { fielders }), null);
  const others = rivalNine(rivalTeam('鉄甲連隊'));
  assert.equal(hunterInCenter(at({ enemyTeam: '鉄甲連隊' }), { fielders: others }), null);
  assert.ok(others.every((one) => !('isHunter' in one)));
});

test('神出鬼没は、中堅への長打に強い。左右への打球には届かない', () => {
  const between = (HUNT.short + HUNT.long) / 2;
  assert.equal(rollLurk(at(), { fielders, sides: TO_CENTER, isLong: true }, () => between).isLurk, true);
  assert.equal(rollLurk(at(), { fielders, sides: TO_CENTER, isLong: false }, () => between), null);
  assert.equal(rollLurk(at(), { fielders, sides: [1, 0, 1], isLong: true }, () => 0), null);
});

test('捕られたら凡退になり、無死か1死の3塁の走者だけが返る', () => {
  const hit = { bases: [false, false, true], names: [null, null, '平田'], odds: { double: 1, triple: 1, score: 0 }, homerRate: 0, fielders, speed: 50, runSpeed: 50, batterName: '前田', ids: [], sides: TO_CENTER };
  const play = (outs) => { let n = 0; return playHit(at({ outs }), hit, () => [0.9, 0, 0][n++] ?? 0.5); };
  for (const [outs, runs] of [[0, 1], [2, 0]]) {
    const result = play(outs);
    assert.deepEqual([result.kind, result.label, result.outs, result.runs, result.wall.name], ['out', LURK_LABEL, 1, runs, 'ラウ']);
  }
});

test('映像が出る打席では、1度見るまで、ただの凡退も飛び出して捕る形で見せる。アウトの数と走者は変わらない', () => {
  assert.equal(lurkerFor(at(), { fielders }, true).name, 'ラウ');
  for (const [over, isShown] of [[{}, false], [{ hasSeenLurk: true }, true], [{ half: 'bottom' }, true]]) assert.equal(lurkerFor(at(over), { fielders }, isShown), null);
  const lurker = lurkerFor(at(), { fielders }, true);
  const rolls = [true, false].map((has) => Array.from({ length: 400 }, () => rollOut([false, false, false], 0, { sac: 0, double: 0, advance: 0 }, { names: [null, null, null], park: TEAM, fielders, lurker: has ? lurker : null, tendency: 'normal' })));
  const caught = rolls[0].filter(({ wall }) => wall?.isLurk);
  assert.ok(caught.length > 0 && caught.every(({ label, outs, runs, bases }) => label === LURK_LABEL && outs === 1 && !runs && !bases.some(Boolean)));
  assert.ok(rolls[1].every(({ wall }) => !wall?.isLurk));
  const plan = planField({ kind: 'out', label: LURK_LABEL, runs: 0, field: { shift: 'normal', tendency: 'ground', trajectory: 2, before: [false, false, false], after: [false, false, false], outsBefore: 0, outs: 1, park: TEAM, outAt: null, roll: [0.4, 0.5, 0.5], ...caught[0].field } });
  assert.ok(plan.clashMs > 0); // 飛び出す大写しが、映像にはさまる
});

test('精密射撃は、肩が強く、無茶な走塁でも、いどむかをきかれる', () => {
  const guard = outfielderOf(fielders, '中', true);
  assert.deepEqual([guard.name, guard.isHunter], ['ラウ', true]);
  assert.ok(guard.arm > outfielderOf(fielders, '左', true).arm);
  assert.equal(rollSniper(at(), { fielders, sides: TO_CENTER }, () => 0.5).name, 'ラウ');
  const extra = (sides) => tryExtra(at({ homeChoice: true }), { kind: 'single', next: [true, false, false], speed: 62, fielders, sides, batterName: '前田' }, [0.5, 0.5, 0.99, 0]);
  const risky = extra(TO_CENTER);
  assert.ok(risky.home.rate < 0.4 && risky.home.isAsked && !risky.isSafe);
});

test('密林迷彩は、ラウが塁に出たときだけ', () => {
  assert.equal(hideSpeed(at({ half: 'bottom' }), 'ラウ'), HUNT.steal);
  for (const [m, name] of [[at({ half: 'bottom' }), '蔦谷'], [at(), 'ラウ'], [at({ half: 'bottom', enemyTeam: '海王団' }), 'ラウ']]) assert.equal(hideSpeed(m, name), 0);
});

test('密林ノ奥では、枝に当たった打球が安打になる。ほかの球場では起きない', () => {
  assert.equal(traitsOf(TEAM).name, '密林ノ奥');
  assert.equal(rollGround(TEAM, 0, () => 0).label, '枝ニ当ル');
  for (const other of ['鉄甲連隊', '近衛独立隊', '海王団']) assert.equal(traitsOf(other).bough, 0);
});

test('出会いの話を見るまで試合は起きず、見たあとは最後まで戦える', () => {
  const match = EXTRA_MATCHES.find(({ enemyTeam }) => enemyTeam === TEAM);
  assert.ok(!openExtraMatches({ eventCounts: {} }).includes(match));
  assert.ok(openExtraMatches({ eventCounts: { [match.metEvent]: 1 } }).includes(match));
  for (let i = 0; i < 4; i++) {
    const state = ensureNineMembers({ week: match.week, morale: 50, luck: 4, food: 50, stamina: 80, items: [], eventFlags: {}, eventCounts: { [match.metEvent]: 1 }, team: createHeroAndTeam('前田', '遊') });
    const m = state.royalMatch = createRoyalMatchState(state, match, createStoryPrep(state));
    for (let n = 0; n < 300 && !m.done; n++) applyMatchTactic(state, m, m.tactics?.[0]?.id ?? 'auto_atk');
    assert.ok(m.done);
  }
});

test('飛び出す場面は最後まで描け、迷彩と矢は絵を変える', () => {
  const scene = { rivalFace: 'rau', enemyTeam: TEAM };
  for (let ms = 0; ms < LURK_MS; ms += 200) assert.equal(composeLurk(scene, ms, 210).data.length, 210 * 200 * 4);
  const differs = (a, b) => a.data.some((one, i) => one !== b.data[i]);
  const start = (isHidden, ms) => composeStart({ look: 'rival', ...scene, isHidden }, ms, 210);
  assert.ok(differs(start(true, 800), start(false, 800)) && !differs(start(true, 0), start(false, 0)));
  const home = (isSniped) => composeHomePlay({ runnerLook: 'own', catcherLook: null, ...scene, isSafe: false, isSniped }, 640);
  assert.ok(differs(home(true), home(false)));
});
