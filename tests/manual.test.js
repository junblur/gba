import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_STATE } from '../js/config.js';
import { ensureBench } from '../js/bench.js';
import { playPose, TIMING } from '../js/duel_motion.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { ballChance, gaugeZones, isRead, qualityOf, skillOdds, swingWide, touchOf } from '../js/manual_rules.js';
import { arrivalOf, ballsOf, poseTime, skillWord } from '../js/manual_view.js';
import { applyMatchTactic, createRoyalMatchState, createStoryPrep, previewPitch, ROYAL_MATCH_SCHEDULE } from '../js/royal_match.js';
import { isSmallBall } from '../js/small_ball.js';

const ODDS = { strikeout: 0.2, hit: 0.3, homer: 0.1, walk: 0.08 };

function startMatch(half) {
  const state = { ...structuredClone(INITIAL_STATE), week: 16, team: createHeroAndTeam('前田', '投', { breakingBalls: [{ name: 'フォーク', lv: 3 }, { name: 'SFF', lv: 5 }] }) };
  ensureBench(ensureNineMembers(state));
  state.matchPrep = createStoryPrep(state);
  const match = createRoyalMatchState(state, { ...ROYAL_MATCH_SCHEDULE[0] }, state.matchPrep);
  Object.assign(match, { half, inningNum: 5, inning: half === 'top' ? '5回表' : '5回裏', outs: 0, rundown: null, foeDouble: null, foeHome: null }); // 始まりの場面で起きた塁の駆け引きは、残さない
  state.royalMatch = match;
  return { state, match };
}

test('ずれが小さいほど良い当たり。巧打は合わせやすく、強振と外れた球は合わせにくい', () => {
  assert.deepEqual([0, 40, 90, 140, null].map((gap) => touchOf(gap, 1)), ['core', 'good', 'graze', 'miss', 'take']);
  assert.equal(touchOf(-40, 1), touchOf(40, 1));
  assert.equal(touchOf(40, 1, true), 'graze');
  const rates = { meet: 50, control: 50 };
  assert.ok(swingWide(rates, 'contact') > swingWide(rates, 'low_ball') && swingWide(rates, 'low_ball') > swingWide(rates, 'swing'));
});

test('ミートが高い打者ほど打ちやすく、制球が高い投手ほど、まんなかが広い', () => {
  assert.ok(swingWide({ meet: 80, control: 50 }) > swingWide({ meet: 30, control: 50 }));
  assert.ok(swingWide({ meet: 50, control: 90 }) < swingWide({ meet: 50, control: 30 }));
  assert.ok(gaugeZones(80).perfect > gaugeZones(30).perfect);
  assert.ok(gaugeZones(100).good < 1);
  assert.ok(ballChance(0.9) <= 0.3);
});

test('同じ球を2回続けたあとは読まれ、球が1段悪くなる', () => {
  assert.deepEqual([isRead(['フォーク'], 'フォーク'), isRead(['フォーク', 'フォーク'], 'フォーク'), isRead([null, null], null), isRead([null, 'フォーク'], null)], [false, true, true, false]);
  const zones = gaugeZones(50);
  assert.deepEqual([qualityOf(0, zones), qualityOf(0, zones, true), qualityOf(0.9, zones, true)], ['perfect', 'good', 'sweet']);
});

test('腕前が良いほど、打つ側も投げる側も得をする。振らなければ、四球か三振', () => {
  const hits = ['core', 'good', 'graze'].map((touch) => skillOdds({ touch }, ODDS));
  assert.ok(hits[0].hit > hits[1].hit && hits[1].hit > hits[2].hit);
  assert.ok(hits.every(({ strikeout, walk }) => strikeout === 0 && walk === 0));
  assert.equal(skillOdds({ touch: 'miss' }, ODDS).strikeout, 1);
  assert.equal(skillOdds({ touch: 'take', isBall: false }, ODDS).strikeout, 1);
  assert.equal(skillOdds({ touch: 'take', isBall: true }, ODDS).walk, 1);
  const [perfect, good, sweet] = ['perfect', 'good', 'sweet'].map((quality) => skillOdds({ quality }, ODDS));
  assert.ok(perfect.hit < good.hit && good.hit < sweet.hit && perfect.strikeout > sweet.strikeout);
});

test('先に見せた球と、結果の球は同じ。三振・四球・当たりも、腕前のとおりになる', () => {
  for (let i = 0; i < 150; i += 1) {
    const { state, match } = startMatch('top');
    const { pitch } = previewPitch(state, match, 'contact');
    const skill = [{ touch: 'miss', isBall: false }, { touch: 'take', isBall: true }, { touch: 'core', isBall: false }][i % 3];
    applyMatchTactic(state, match, 'contact', null, skill);
    const { lastPitch, kind } = match.instructedPlay;
    assert.deepEqual(lastPitch, pitch);
    if (i % 3 === 0) assert.equal(kind, 'strikeout');
    else if (i % 3 === 1) assert.equal(kind, 'walk');
    else assert.ok(!['strikeout', 'walk'].includes(kind));
  }
});

test('投げる側は、選んだ球が決め球になる', () => {
  for (const ball of [null, 'フォーク', 'SFF']) {
    const { state, match } = startMatch('bottom');
    match.enemyPlan = null;
    applyMatchTactic(state, match, 'low_ball', null, { quality: 'good', ball });
    if (match.instructedPlay) assert.equal(match.instructedPlay.lastPitch.type, ball);
  }
  assert.deepEqual(ballsOf({ breakingBalls: [{ name: 'フォーク', lv: 3 }, { name: 'SFF', lv: 5 }] }), [null, 'SFF', 'フォーク']);
});

test('球は、手を離れてから本塁までだけ、ゆっくり進む。届く時刻に、ちょうど当たる瞬間になる', () => {
  const flight = 700;
  assert.ok(Math.abs(poseTime(arrivalOf(flight), flight) - TIMING.contact) < 1);
  assert.ok(Math.abs(poseTime(arrivalOf(flight) - flight, flight) - TIMING.release) < 1);
});

test('バントや盗塁は、自操作式でも作戦式のまま。ひとことは、腕前に合う', () => {
  assert.ok(isSmallBall('steal') || isSmallBall('safety'));
  assert.ok(!isSmallBall('swing') && !isSmallBall('auto_atk'));
  assert.equal(skillWord({ touch: 'core', gapMs: 5 }), '芯でとらえた！');
  assert.match(skillWord({ touch: 'good', gapMs: -40 }), /早い/);
  assert.match(skillWord({ touch: 'take', isBall: true, gapMs: null }), /よく見た/);
  assert.match(skillWord({ quality: 'good', isRepeated: true }), /読まれた/);
});

test('配球で投げたあとも、打者は作戦式と同じに構えて、球に合わせて振る', () => {
  const formAt = (manual, ms) => playPose({ kind: 'out', isOwnBatting: false, runs: 0, forms: { batter: { stance: 'square' }, pitcher: {} }, manual }, ms).batter.form;
  for (const ms of [420, 1000, 1300, TIMING.contact, TIMING.contact + 300]) assert.deepEqual(formAt({ course: 4 }, ms), formAt(null, ms), `${ms}`);
  assert.notEqual(Math.round(formAt({ course: 4 }, 420).turn), Math.round(formAt({ course: 4 }, TIMING.contact + 300).turn), '投げる前は、振り終わっていない');
});
