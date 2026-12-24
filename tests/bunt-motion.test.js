import assert from 'node:assert/strict';
import test from 'node:test';
import { batLine, buntForm, CONTACT_MS, resetBunt, swingForm } from '../js/batting_form.js';
import { pitchPose, playPose, TIMING } from '../js/duel_motion.js';
import { composeDuel } from '../js/duel_view.js';
import { createPlayTimeline } from '../js/match_scene.js';
import { applyMatchTactic, createRoyalMatchState } from '../js/royal_match.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { playSmallBall } from '../js/small_ball.js';
import { TEAM_NAMES } from '../js/team_colors.js';

const playOf = (style, ball, isGood) => ({ isOwnBatting: true, kind: 'out', runs: 0, isGood, bunt: { style, ball }, pitches: [] });
const isFlat = (form) => Math.abs(batLine(form).y) < 12;

test('送りバントは投げる前に、セーフティは投げたあとに、バットを寝かせる', () => {
  assert.equal(isFlat(buntForm(TIMING.release, 'bunt')), true);
  assert.equal(isFlat(buntForm(TIMING.release, 'safety')), false);
  assert.equal(isFlat(buntForm(CONTACT_MS, 'safety')), true);
});

test('構えから戻るまで、バットと手が急に飛ばない', () => {
  const gap = (a, b) => Math.max(...['handX', 'handY', 'hipX', 'hipY'].map((name) => Math.abs(a[name] - b[name])));
  for (const style of ['bunt', 'safety']) {
    for (let ms = 0; ms < 2600; ms += 16) assert.ok(gap(buntForm(ms, style), buntForm(ms + 16, style)) < 5, `${style} ${ms}`);
    assert.ok(gap(buntForm(2600, style), resetBunt(0)) < 1);
  }
});

test('表情は、作戦が決まったかどうかで変わる', () => {
  const late = TIMING.contact + TIMING.react + 10;
  assert.equal(playPose(playOf('bunt', 'first', true), late).batter.face, 'smirk');
  assert.equal(playPose(playOf('bunt', 'pop', false), late).batter.face, 'shock');
});

test('ころがした球は最後まで見え、上がった球は捕られて消える', () => {
  assert.ok(playPose(playOf('bunt', 'first', true), TIMING.contact + TIMING.end).ball);
  assert.equal(playPose(playOf('bunt', 'pop', false), TIMING.contact + TIMING.end).ball, null);
});

test('途中の球: 送りバントは構え、セーフティは見送る球では構えを見せない', () => {
  const ball = { call: 'ball', spot: 0, balls: 1, strikes: 0 };
  assert.equal(isFlat(pitchPose(ball, true, TIMING.release, { style: 'bunt' }).batter.form), true);
  assert.equal(isFlat(pitchPose(ball, true, CONTACT_MS, { style: 'safety' }).batter.form), false);
});

test('どの時刻でも、絵を描ける', () => {
  for (const style of ['bunt', 'safety']) for (const ball of ['first', 'third', 'gap', 'push', 'pitcher', 'pop']) {
    const pitches = [{ call: 'foul', spot: 0, balls: 0, strikes: 1 }, { call: 'ball', spot: 1, balls: 1, strikes: 1 }];
    const timeline = createPlayTimeline({ ...playOf(style, ball, true), pitches });
    for (let ms = 0; ms <= timeline.durationMs; ms += 130) composeDuel(timeline.poseAt(ms), 290, TEAM_NAMES[0], ms);
  }
});

test('試合: バントの作戦だけに絵が付き、2ストライクからのファウルは出ない', () => {
  const styles = { bunt: 'bunt', squeeze: 'bunt', safety: 'safety', hit_and_run: undefined, swing: undefined };
  for (const [id, style] of Object.entries(styles)) for (let i = 0; i < 150; i += 1) {
    const state = { week: 16, morale: 50, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') };
    ensureNineMembers(state);
    const match = createRoyalMatchState(state);
    Object.assign(match, {
      half: 'top', inningNum: 8, outs: 0, done: false,
      runners: id === 'squeeze' ? '3塁' : '1塁', tactics: [{ id, name: id, lv: 4 }],
    });
    applyMatchTactic(state, match, id);
    const play = match.instructedPlay;
    if (!play) continue; // エンドランの空振りは、打席が続く
    assert.equal(play.bunt?.style, style);
    if (style) play.pitches.forEach(({ call }, n) => assert.ok(call !== 'foul' || play.pitches[n - 1]?.strikes !== 2));
  }
});

test('振るあいだも、足は打席の線を踏み越えない', () => {
  const [far, near, foot] = [142, 161, 152]; // duel_view.js の打席の線と、足元の高さ
  for (let ms = 0; ms < 2600; ms += 20) {
    const { frontX, frontY, backX, backY } = swingForm(ms);
    assert.ok(foot + frontY <= near && foot + backY >= far);
    assert.ok(Math.min(frontX, backX) - 12 > -30 && Math.max(frontX, backX) + 11 < 16);
  }
});

test('ころがす先: 走者1塁は1塁側、2塁にもいれば3塁側、接戦では投手と野手の間も使う', () => {
  const ballsOf = (id, extra) => {
    const seen = {};
    for (let i = 0; i < 4000; i += 1) {
      const play = playSmallBall(id, {
        bases: ['甲', null, null], outs: 0, batterName: '打', stats: { meet: 50, speed: 50, lv: 4 },
        speedOf: () => 50, hitProb: 0.27, hrProb: 0.05, safetyCount: 0, isClose: false, ...extra,
      });
      if (play.isGood) seen[play.bunt.ball] = (seen[play.bunt.ball] ?? 0) + 1;
      else assert.ok(id === 'safety' || ['pitcher', 'pop'].includes(play.bunt.ball));
    }
    return seen;
  };
  assert.deepEqual(Object.keys(ballsOf('bunt', {})), ['first']);
  assert.deepEqual(Object.keys(ballsOf('bunt', { bases: [null, '乙', null] })), ['third']);
  assert.deepEqual(Object.keys(ballsOf('bunt', { bases: ['甲', '乙', null] })), ['third']);
  assert.deepEqual(Object.keys(ballsOf('bunt', { isClose: true })).sort(), ['first', 'gap']);
  const safety = ballsOf('safety', {});
  assert.ok(safety.third > safety.first + safety.push && safety.first > 0 && safety.push > 0 && !safety.pitcher);
});
