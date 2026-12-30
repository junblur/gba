import assert from 'node:assert/strict';
import test from 'node:test';
import { composeDuel } from '../js/duel_view.js';
import { pitchPose, playPose, resetPose } from '../js/duel_motion.js';
import { TIMING } from '../js/duel_motion.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { addAfterPass, canPass, GRUDGE, PASS, passPitches, RESOLVE, rivalPasses } from '../js/pass_play.js';
import { advanceUntilInterventionOrEnd, applyMatchTactic, createRoyalMatchState, createStoryPrep, getMatchTeam } from '../js/royal_match.js';
import { renderPassBar, renderPassPanel } from '../js/ui_pass.js';
import { moveEffects, spendMoves } from '../js/unique_moves.js';

const start = (over) => {
  const state = ensureNineMembers({ week: 40, morale: 50, luck: 4, food: 50, stamina: 80, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
  const m = createRoyalMatchState(state, null, createStoryPrep(state));
  state.royalMatch = m;
  Object.assign(m, { half: 'bottom', inningNum: 5, inning: '5回表', outs: 1, runners: '2・3塁', runnerNames: [null, '甲', '乙'], done: false, moves: [], ...over });
  return { state, m };
};

test('敬遠は、守りで、1塁が空いていて、得点圏に走者がいるときだけできる', () => {
  const can = (runners, over) => canPass({ half: 'bottom', done: false, runners, ...over });
  assert.deepEqual(['なし', '1塁', '2塁', '3塁', '1・2塁', '1・3塁', '2・3塁', '満塁'].map((runners) => can(runners)), [false, false, true, true, false, false, true, false]);
  assert.deepEqual([can('2塁', { half: 'top' }), can('2塁', { done: true })], [false, false]);
});

test('歩かせると、点もアウトも増えずに1塁が埋まり、投手は次の打者にだけ覚悟を決める。相手が歩かせたら、次の味方が意地になる', () => {
  let [state, m, score, count, batter] = [];
  do { // 敬遠の球は、まれにそれる（loose_ball.js）。それなかった回で確かめる
    ({ state, m } = start());
    [score, count, batter] = [structuredClone(m.score), m.pitchCount.team, m.enemyBatterIndex];
    applyMatchTactic(state, m, PASS.id);
  } while (!m.instructedPlay || m.loose); // すぐあとの打席の前に、暴投などが起きた回も数えない
  const play = m.instructedPlay;
  assert.deepEqual([play.kind, play.label, play.isPass, play.runs, play.pitches.length], ['walk', '敬遠', true, 0, 3]);
  assert.ok(m.pitchCount.team >= count + 4);
  if (m.enemyBatterIndex === batter + 1) assert.deepEqual([m.score, m.outs, m.runners, m.runnerNames.slice(1)], [score, 1, '満塁', ['甲', '乙']]);
  for (const [half, key, gain] of [['bottom', 'control', RESOLVE], ['top', 'meet', GRUDGE]]) {
    const plain = { half, inningNum: 5, moves: [] };
    addAfterPass(plain);
    assert.equal(moveEffects(plain, 'だれか')[key], gain);
    spendMoves(plain, half);
    assert.equal(moveEffects(plain, 'だれか')[key], 0);
  }
});

test('できない場面で押しても、試合は進まない', () => {
  const { state, m } = start({ runners: '1塁', runnerNames: ['甲', null, null] });
  const before = JSON.stringify(m);
  applyMatchTactic(state, m, PASS.id);
  assert.equal(JSON.stringify(m), before);
  assert.equal(renderPassBar(m), '');
});

test('確かめる欄に、いまの打者と次の打者が並ぶ。9番の次は1番', () => {
  const { m } = start({ enemyBatterIndex: 8 });
  assert.match(renderPassBar(m), /match-pass/);
  const html = renderPassPanel(m);
  assert.equal(html.match(/class="ps-row"/g).length, 2);
  assert.doesNotMatch(html, /undefined|NaN/);
});

test('相手は、終盤の接戦で、強い打者のあとに弱い打者がいるときだけ、1人に1回だけ考える', () => {
  const [strong, weak] = [{ name: '強', meet: 70, power: 70 }, { name: '弱', meet: 40, power: 40 }];
  const m = (over) => ({ half: 'top', done: false, inningNum: 8, batterIndex: 3, runners: '2塁', score: { team: 2, enemy: 2 }, ...over });
  const yes = () => 0;
  assert.equal(rivalPasses(m(), strong, weak, yes), true);
  for (const over of [{ inningNum: 5 }, { half: 'bottom' }, { runners: '1・2塁' }, { runners: 'なし' }, { score: { team: 3, enemy: 2 } }, { score: { team: 0, enemy: 3 } }, { isGuest: true }]) assert.equal(rivalPasses(m(over), strong, weak, yes), false);
  assert.equal(rivalPasses(m(), weak, strong, yes), false);
  const once = m();
  assert.deepEqual([rivalPasses(once, strong, weak, () => 0.9), rivalPasses(once, strong, weak, yes)], [false, false]);
});

test('本当の試合で相手が敬遠すると、紙で知らせて、次の味方の打席になる', () => {
  let seen = 0;
  for (let i = 0; i < 60; i++) {
    const { state, m } = start({ half: 'top', inningNum: 8, inning: '8回裏', runners: '2塁', runnerNames: [null, '甲', null], score: { team: 1, enemy: 1 }, notices: [] });
    const team = getMatchTeam(state, m);
    Object.assign(team[0], { meet: 90, power: 90 });
    state.team = state.team.map((member) => (member.id === team[0].id ? { ...member, meet: 90, power: 90 } : member));
    m.batterIndex = 0;
    advanceUntilInterventionOrEnd(state, m);
    if (!m.notices.some(({ title }) => title === '敬遠')) continue;
    seen += 1;
    assert.ok(m.batterIndex >= 1 && m.logs.some((log) => /敬遠/.test(log)));
  }
  assert.ok(seen > 10);
});

test('立って受ける捕手を、右打者でも左打者でも描ける', () => {
  for (const isLeft of [false, true]) for (const isOwnBatting of [false, true]) {
    const forms = { batter: { isLeft }, pitcher: {} };
    const [pitch] = passPitches();
    const poses = [pitchPose(pitch, isOwnBatting, 700, null, forms), resetPose(pitch, isOwnBatting, 0.5, null, forms), playPose({ kind: 'walk', isPass: true, isOwnBatting, forms }, 700)];
    for (const pose of poses) {
      assert.ok(pose.catcher.shift !== 0);
      assert.ok(composeDuel(pose, 230, '近衛独立隊').data.length > 0);
    }
  }
  // ミットは、いつも左手（正面から見ると、体より右）。球が離れるまでは、外へ踏み出さない
  for (const isLeft of [false, true]) {
    const at = (ms) => pitchPose(passPitches()[0], false, ms, null, { batter: { isLeft }, pitcher: {} });
    for (const ms of [0, 400, 900, 1300]) assert.ok(at(ms).mitt.x > at(ms).catcher.shift);
    assert.equal(at(0).catcher.shift, at(TIMING.release).catcher.shift);
    assert.ok(Math.abs(at(TIMING.contact).catcher.shift) > Math.abs(at(0).catcher.shift));
  }
  assert.equal(pitchPose({ call: 'ball', spot: 0 }, true, 700, null, {}).catcher, undefined);
});
