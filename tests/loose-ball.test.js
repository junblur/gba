import assert from 'node:assert/strict';
import test from 'node:test';
import { playPose, TIMING } from '../js/duel_motion.js';
import { composeDuel, layoutFor } from '../js/duel_view.js';
import { releasePoint } from '../js/pitching_form.js';
import { NEAR_SCALE } from '../js/soldier_art.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { addRevenge, blamedOf, blockRate, isHitBatter, noteLoose, passedRate, playLoose, REVENGE, rollDropped, rollLoose, rollWildPass, STYLE_NOTES, wildRate } from '../js/loose_ball.js';
import { composeLoose, LOOSE_CUES, LOOSE_MS } from '../js/loose_view.js';
import { LOOSE_STYLES, loosePose, routeOf } from '../js/loose_motion.js';
import { takeNotices } from '../js/rival_staff.js';
import { createRng } from '../js/rng.js';
import { applyMatchTactic, createRoyalMatchState, createStoryPrep } from '../js/royal_match.js';
import { moveEffects, spendMoves } from '../js/unique_moves.js';

// さいころの出目を決めて試す。ときどき落ちる試験にしないため
const withDice = (seed, run) => {
  const original = Math.random;
  Math.random = createRng(seed).next;
  try { return run(); } finally { Math.random = original; }
};
const start = (over) => {
  const state = ensureNineMembers({ week: 40, morale: 50, luck: 4, food: 50, stamina: 80, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
  const m = createRoyalMatchState(state, null, createStoryPrep(state));
  state.royalMatch = m;
  return { state, m: Object.assign(m, over) };
};
const at = (over) => ({ inningNum: 3, half: 'bottom', batterIndex: 1, enemyBatterIndex: 2, runners: '1塁', done: false, ...over });

test('暴投は制球が悪いほど、雨の日ほど多く、捕逸は捕手の捕球が悪いほど多い', () => {
  assert.ok(wildRate(20) > wildRate(50) && wildRate(50) > wildRate(80) && wildRate(50, 1.5) > wildRate(50));
  assert.ok(passedRate(20) > passedRate(50) && passedRate(50) > passedRate(80));
  assert.ok(wildRate(-99, 2) <= 0.04 && passedRate(-99) <= 0.025 && Number.isFinite(passedRate(undefined)) === true);
});

test('走者がいるときだけ、1打席に1回だけ試す', () => {
  const battery = { control: 50, catching: 50, slip: 1 };
  const kindOf = (...rolls) => rollLoose(at(), battery, () => rolls.shift() ?? 0)?.kind;
  assert.deepEqual([kindOf(0, 0.9), kindOf(0, 0.1), kindOf(0.013), kindOf(0.02)], ['wild', 'block', 'wild', 'passed']);
  assert.equal(rollLoose(at(), battery, () => 0.5), null);
  assert.equal(rollLoose(at({ runners: 'なし' }), battery, () => 0), null);
  const m = at();
  assert.deepEqual([rollLoose(m, battery, () => 0.5), rollLoose(m, battery, () => 0)], [null, null]);
  assert.deepEqual([rollWildPass(at(), () => 0).kind, rollWildPass(at(), () => 0.5), rollWildPass(at({ runners: 'なし' }), () => 0)], ['wild', null, null]);
});

test('走者は全員1つ進み、3塁なら1点。打席は続き、紙は場面の中だけで出す', () => {
  assert.deepEqual((({ bases, runs, outs, keepsBatter }) => [bases, runs, outs, keepsBatter])(playLoose(['甲', '乙', '丙'], 'wild', '投')), [[null, '甲', '乙'], 1, 0, true]);
  const m = at({ notices: [] });
  noteLoose(m, { kind: 'passed', style: 'spill', who: '捕', runs: 0 });
  assert.match(m.notices[0].text, /捕の捕逸/);
  assert.ok(LOOSE_STYLES.passed.includes(m.loose.style) && STYLE_NOTES[m.loose.style]);
  assert.deepEqual(takeNotices(m), []);
});

test('振り逃げは、1塁が空いているか2死のときだけ。責任は、暴投なら投手、捕逸なら捕手', () => {
  const battery = { control: 50, catching: 50, slip: 1, pitcher: '投', catcher: '捕' };
  const can = (bases, outs) => Boolean(rollDropped(bases, outs, battery, () => 0));
  assert.deepEqual([can([false, false, false], 0), can([true, false, false], 1), can([true, true, true], 2), can([false, true, true], 1)], [true, false, true, true]);
  assert.equal(rollDropped([false], 0, battery, () => 0.5), null);
  assert.deepEqual([blamedOf('wild', battery), blamedOf('passed', battery)], ['投', '捕']);
});

test('捕逸の「弾く」だけがミットに届き、どの外れ方でも、最後は捕手が追いかける', () => {
  for (const style of ['low', ...Object.values(LOOSE_STYLES).flat()]) for (const isLeft of [false, true]) {
    const at = (ms) => loosePose({ style, isLeft }, ms);
    assert.equal(at(TIMING.release + 100).ball.to === 'crouch', style === 'spill');
    assert.equal(at(0).ball, null);
    assert.ok(Math.abs(at(TIMING.contact + 1200).catcher.shift) > 8 || at(TIMING.contact + 1200).catcher.up > 25);
  }
});

test('右打者なら外角は左奥、内角は右奥へそれる。左打者は逆で、投手の左右では変わらない', () => {
  const width = 230;
  for (const isLeftPitcher of [false, true]) for (const isLeft of [false, true]) for (const course of ['outer', 'inner']) for (const style of ['low', 'high', 'side', 'through']) {
    const { aim, end, toLeft } = routeOf({ style, course, isLeft, isLeftPitcher });
    assert.equal(toLeft, isLeft ? course === 'inner' : course === 'outer');
    assert.equal(end.x < 110 / width, toLeft); // 捕手の左か右か
    // 上手投げの手から見て、投げた角度のまま先へ進む（折り返さない）
    const hand = layoutFor(width).pitcher + (isLeftPitcher ? (isLeft ? 0 : 14) - releasePoint('over').x * NEAR_SCALE : releasePoint('over').x * NEAR_SCALE);
    const isAimedAway = toLeft && isLeft && !isLeftPitcher; // 右投手が左打者の内角へ投げる球だけは、打者をよけて少し曲がる
    assert.ok(isAimedAway || (aim.x - hand / width) * (end.x - aim.x) >= -0.005, `${style} ${course} 左投手${isLeftPitcher} 左打者${isLeft}`);
  }
});

test('手前で跳ねる球は、捕球のうまい捕手ほど体で止める。止めたら走者は進まず、球は手前に落ちて、追いかけない', () => {
  assert.ok(blockRate(20) < blockRate(50) && blockRate(50) < blockRate(80) && blockRate(200) <= 0.9 && blockRate(undefined) === 0.5);
  const m = at({ notices: [] });
  assert.equal(noteLoose(m, { kind: 'block', style: 'block', who: '捕' }), true);
  assert.deepEqual([m.runners, m.loose.style], ['1塁', 'block']);
  assert.match(m.notices[0].text, /体で止めた/);
  const pose = (ms) => loosePose({ style: 'block' }, ms);
  assert.ok(pose(TIMING.contact).catcher.drop > 0.9);
  for (const ms of [300, 700, 1200]) assert.equal(pose(TIMING.contact + ms).catcher.isBack, undefined);
  assert.equal(pose(TIMING.contact + 900).ball, null); // ミットの下
});

test('捕手は、低い球を手と上半身から前へ落ちて止めにいき、それたら面を外してうしろを向き、かがんで拾う', () => {
  const at = (ms, style = 'low') => loosePose({ style }, ms);
  const early = at(TIMING.contact - 150).catcher;
  const late = at(TIMING.contact - 5).catcher;
  assert.ok(early.drop > 0 && late.drop > early.drop && !late.isBack);
  assert.ok(at(TIMING.contact - 5).mitt.y > 5); // ミットは地面へ
  for (const style of ['low', ...Object.values(LOOSE_STYLES).flat()]) {
    const running = at(TIMING.contact + 700, style).catcher;
    const picking = at(TIMING.contact + 1400, style);
    assert.ok(running.isBack && running.mask && running.stepMs !== null && running.stoop === 0);
    assert.deepEqual([picking.catcher.isBack, picking.catcher.stoop, picking.catcher.stepMs, picking.ball], [true, 1, null, null]);
  }
});

test('死球は制球が悪いほど多く、内角攻めで増える。当てられたチームは、3人だけ打力が上がる', () => {
  const rate = (control, tactic) => { const { next } = createRng(5); return Array.from({ length: 6000 }, () => isHitBatter(control, tactic, next)).filter(Boolean).length; };
  assert.ok(rate(20) > rate(50) && rate(50) > rate(80) && rate(50, 'inside') > rate(50) * 1.6);
  for (const [half, keys] of [['top', ['meet', 'power']], ['bottom', ['enemyMeet', 'enemyPower']]]) {
    const m = at({ half, moves: [], notices: [] });
    addRevenge(m);
    for (let i = 0; i < REVENGE.batters; i++) {
      for (const key of keys) assert.equal(moveEffects(m, 'だれか')[key], REVENGE.gain);
      spendMoves(m, half);
    }
    assert.equal(moveEffects(m, 'だれか')[keys[0]], 0);
  }
});

test('本当の試合を何度も進めると、3つとも起きて、点と得点板が合い、けがはしない', () => {
  const seen = { 体で止めた: 0, 死球: 0, 暴投: 0, 捕逸: 0, 振り逃げ: 0 };
  for (let i = 0; i < 200; i++) {
    const { state, m } = start();
    let blocks = 0;
    for (let turn = 0; turn < 400 && !m.done; turn++) {
      applyMatchTactic(state, m, m.half === 'top' ? 'auto_atk' : 'inside');
      blocks += m.notices.filter(({ title }) => title === '死守').length;
    }
    assert.equal(m.done, true);
    const logs = m.logs.join('\n');
    seen.体で止めた += blocks;
    for (const word of ['死球', '暴投', '捕逸', '振り逃げ']) seen[word] += logs.split(word).length - 1;
    for (const side of ['team', 'enemy']) assert.equal(m.line[side].runs.reduce((sum, runs) => sum + (runs ?? 0), 0), m.score[side]);
    assert.doesNotMatch(logs, /undefined|NaN/);
    assert.ok(state.team.every(({ status }) => !/傷/.test(status ?? '')));
  }
  assert.ok(Object.values(seen).every((count) => count > 5), JSON.stringify(seen));
});

test('死球も、振り逃げも、暴投と捕逸の場面も、右打ちでも左打ちでも描ける', () => {
  for (const isLeft of [false, true]) for (const isOwnBatting of [false, true]) {
    const forms = { batter: { isLeft }, pitcher: {} };
    for (const ms of [500, TIMING.contact + 90, TIMING.contact + 900]) assert.ok(composeDuel(playPose({ kind: 'strikeout', dropped: { kind: 'passed', style: 'spill' }, isOwnBatting, forms }, ms), 230, '近衛独立隊').data.length > 0);
    for (const ms of [0, TIMING.release + 50, TIMING.contact + 60, TIMING.contact + 700]) assert.ok(composeDuel(playPose({ kind: 'walk', isHitByPitch: true, isOwnBatting, forms }, ms), 230, '近衛独立隊').data.length > 0);
    for (const style of Object.keys(LOOSE_CUES)) for (let ms = 0; ms <= LOOSE_MS; ms += 600) assert.ok(composeLoose({ style, isOwnBatting, forms, enemyTeam: '近衛独立隊' }, ms).data.length > 0);
  }
  assert.ok(Object.values(LOOSE_CUES).flat().every(([, volume, ms]) => volume <= 1 && ms < LOOSE_MS));
});

test('敵の長打力を上げる効き目は、本当の打席の本塁打に働く', () => {
  const homersWith = (enemyPower) => withDice(11, () => {
    let homers = 0;
    for (let i = 0; i < 1200; i++) {
      const { state, m } = start(at({ runners: 'なし' }));
      m.moves = [{ id: 'revenge', name: '報復', who: '', half: 'bottom', left: 1, isShared: true, inning: 3, effect: { enemyPower } }];
      applyMatchTactic(state, m, 'inside');
      homers += Number(m.instructedPlay?.kind === 'homerun');
    }
    return homers;
  });
  assert.ok(homersWith(200) > homersWith(0) * 2);
});
