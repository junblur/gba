import assert from 'node:assert/strict';
import test from 'node:test';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { fieldPose, planField } from '../js/fielding.js';
import { composeField } from '../js/fielding_view.js';
import { createPlayTimeline } from '../js/match_scene.js';
import { applyMatchTactic, createRoyalMatchState } from '../js/royal_match.js';
import { SHIFTS } from '../js/shift.js';
import { TEAM_NAMES } from '../js/team_colors.js';

// 試合をたくさん進めて、指示を出した打席の結果を集める
function collectPlays(games) {
  const plays = [];
  const shifts = Object.keys(SHIFTS);
  for (let i = 0; i < games; i += 1) {
    const state = ensureNineMembers({ week: 16, morale: 50, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
    const match = createRoyalMatchState(state);
    state.royalMatch = match;
    let guard = 0;
    while (!match.done && guard < 200) {
      guard += 1;
      match.ownShift = shifts[(i + guard) % shifts.length];
      applyMatchTactic(state, match, match.tactics[guard % match.tactics.length].id);
      if (match.instructedPlay) plays.push(match.instructedPlay);
    }
  }
  return plays;
}
const plays = collectPlays(250);
const inField = plays.filter(({ field }) => field);

test('三振と四球のほかは、グラウンドの映像がある', () => {
  for (const { kind, field } of plays) assert.equal(Boolean(field), !['strikeout', 'walk'].includes(kind));
  const labels = new Set(inField.map(({ label, kind }) => label ?? kind));
  for (const want of ['併殺打', '犠牲飛球', '送り軽打成功！', 'single', 'double', 'homerun', 'out']) assert.ok(labels.has(want), want);
});

test('走者の行き先とアウトの数が、試合の結果と合う', () => {
  for (const play of inField) {
    const { runners, marks } = planField(play);
    const { before, after, outs, outsBefore } = play.field;
    const name = `${play.label ?? play.kind} ${before} → ${after}`;
    assert.equal(runners.length, before.filter(Boolean).length + 1, name);
    assert.equal(runners.filter(({ isOut }) => isOut).length, outs, name);
    assert.equal(marks.filter(({ isOut }) => isOut).length, outs, name);
    const safe = runners.filter(({ isOut }) => !isOut);
    assert.equal(safe.filter(({ to }) => to === 4).length, play.runs, name);
    if (outsBefore + outs < 3) assert.deepEqual([1, 2, 3].map((base) => safe.some(({ to }) => to === base)), after.map(Boolean), name);
  }
});

test('アウトの走者は送球より遅く、結果は映像の途中で出る。長すぎない', () => {
  for (const play of inField) {
    const plan = planField(play);
    for (const { outMs, isOut } of plan.runners) if (isOut) assert.ok(outMs <= plan.resultMs, play.label);
    for (const { t0, t1 } of plan.ball) assert.ok(Number.isFinite(t0) && t1 >= t0, play.label);
    assert.ok(plan.resultMs > 0 && plan.resultMs < plan.endMs && plan.endMs < 5500, `${play.label} ${plan.endMs}`);
  }
});

test('どの時刻でも、全員が画面の中にいて、絵を描ける', () => {
  for (const play of inField.slice(0, 250)) {
    const plan = planField(play);
    for (let ms = 0; ms <= plan.endMs + 100; ms += 90) {
      const { people, runners, ball } = fieldPose(plan, ms);
      for (const { at: [x, y] } of [...people, ...runners, ball]) assert.ok(x > -6 && x < 118 && y > -20 && y < 100, `${play.label} ${x} ${y}`);
    }
    composeField({ plan, ms: plan.resultMs, isOwnBatting: play.isOwnBatting }, 290, TEAM_NAMES[0]);
  }
});

test('結果の札は、守備が終わってから出る', () => {
  const play = inField.find(({ kind }) => kind === 'out');
  const timeline = createPlayTimeline(play);
  assert.ok(timeline.resultMs > timeline.contactMs + 400);
  assert.ok(timeline.poseAt(timeline.resultMs).field);
  assert.equal(timeline.poseAt(timeline.contactMs).field, undefined);
  const strikeout = createPlayTimeline({ kind: 'strikeout', isOwnBatting: true, runs: 0, pitches: [] });
  assert.equal(strikeout.resultMs, strikeout.contactMs);
});

test('弾道が低い打者の凡退はゴロが多く、高い打者はフライが多い。弾道の記録がない打席は、ふつうとして動く', () => {
  const groundShare = (trajectory) => {
    const isGrounder = (r) => planField({
      kind: 'out', runs: 0,
      field: { shift: 'normal', tendency: 'normal', trajectory, before: [false, false, false], after: [false, false, false], outsBefore: 0, outs: 1, outAt: null, roll: [r, 0.5, 0.5] },
    }).ball[0].isGround;
    return Array.from({ length: 100 }, (_, i) => isGrounder(i / 100)).filter(Boolean).length;
  };
  assert.deepEqual([1, 2, 3, 4].map(groundShare), [70, 50, 40, 30]);
  assert.equal(groundShare(undefined), 50);
});

test('球に関わらない人も動き、守る人どうしは、ほとんど重ならない', () => {
  let crowded = 0;
  let moved = 0;
  for (const play of inField) {
    const plan = planField(play);
    const [start, end] = [0, plan.resultMs].map((ms) => fieldPose(plan, ms).people);
    const far = (a, b) => Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]);
    moved += end.filter((one, i) => far(one, start[i]) > 2).length;
    crowded += end.some((one, i) => end.slice(i + 1).some((other) => far(one, other) < 4)) ? 1 : 0;
  }
  assert.ok(moved / inField.length > 4, `動く人 ${moved / inField.length}`);
  assert.ok(crowded / inField.length < 0.05, `重なり ${crowded / inField.length}`);
});

test('捕る人は、捕る瞬間に捕る姿勢をする。きわどい塁では、すべりこむ', () => {
  let slides = 0;
  for (const play of inField.slice(0, 600)) {
    const plan = planField(play);
    for (const { name, atMs } of plan.catches) {
      const person = fieldPose(plan, atMs).people.find((one) => one.name === name);
      assert.ok(person.catching || person.isThrowing, `${play.label ?? play.kind} ${name}`);
    }
    for (let ms = 0; ms < plan.endMs; ms += 120) slides += fieldPose(plan, ms).runners.filter(({ isSliding }) => isSliding).length;
  }
  assert.ok(slides > 0);
});

test('一塁手がゴロを捕ったら投手が1塁へ。外野からの遠い返球には、中継が入る', () => {
  let toPitcher = 0;
  let relays = 0;
  for (const play of inField) {
    const { ball } = planField(play);
    const throws = ball.filter(({ thrower }) => thrower);
    const [first, second] = throws;
    if (first?.thrower === '一' && !play.bunt && play.kind === 'out' && first.to[0] === 82) {
      const person = fieldPose(planField(play), first.t1).people.find(({ name }) => name === '投');
      if (Math.hypot(person.at[0] - 82, person.at[1] - 61) < 2) toPitcher += 1;
    }
    if (['左', '中', '右'].includes(first?.thrower) && second && ['遊', '二', '三', '一'].includes(second.thrower)) relays += 1;
  }
  assert.ok(toPitcher > 0 && relays > 0, `${toPitcher} ${relays}`);
});
