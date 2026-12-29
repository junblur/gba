import test from 'node:test';
import assert from 'node:assert/strict';
import { rollPitchCalls } from '../js/pitch_sequence.js';
import { describePitchCall } from '../js/pitch_call.js';
import { createPlayTimeline } from '../js/match_scene.js';
import { composeDuel } from '../js/duel_view.js';
import { applyMatchTactic, createRoyalMatchState } from '../js/royal_match.js';

const KINDS = ['strikeout', 'walk', 'out', 'single', 'double', 'homerun'];

test('カウントは野球の決まりどおりに進み、初球では決着せず、三振は2ストライクから決まる', () => {
  for (const kind of KINDS) {
    for (let i = 0; i < 400; i++) {
      const calls = rollPitchCalls(kind);
      assert.ok(calls.length >= 1 && calls.length <= 9);
      let [balls, strikes] = [0, 0];
      for (const pitch of calls) {
        if (pitch.call === 'ball') balls += 1;
        else if (pitch.call !== 'foul' || strikes < 2) strikes += 1;
        assert.deepEqual([pitch.balls, pitch.strikes], [balls, strikes]);
        assert.ok(balls <= 3 && strikes <= 2);
      }
      if (kind === 'strikeout') assert.equal(strikes, 2);
      if (kind === 'walk') assert.equal(balls, 3);
    }
  }
});

test('乱数がかたよっても、配球の作成は必ず終わる', () => {
  for (const value of [0, 0.5, 0.999999]) {
    for (const kind of KINDS) assert.ok(rollPitchCalls(kind, () => value).length <= 9);
  }
});

test('判定の文字には、球の順番とカウントが入る', () => {
  const label = describePitchCall({ call: 'swinging', balls: 1, strikes: 2 }, 4);
  assert.equal(label.title, 'よし二本');
  assert.equal(label.message, '4球目：よし二本（空振り）　悪球1 正球2');
});

test('指示した打席の球数だけ、投手の球数が増える', () => {
  const state = { week: 16, morale: 50, team: [{ name: '前田', pos: '投' }, { name: '平田', pos: '捕' }] };
  const match = createRoyalMatchState(state);
  const before = match.pitchCount.enemy;
  applyMatchTactic(state, match, 'auto_atk');
  assert.equal(match.instructedPlay.pitchesBefore, before);
  assert.ok(match.pitchCount.enemy >= before + match.instructedPlay.pitches.length + 1);
});

test('球ごとの判定が順に並び、最後に結果が出て、どの時刻も絵にできる', () => {
  const pitches = ['ball', 'looking', 'swinging', 'foul'].flatMap((call) =>
    [0, 1, 2].map((spot) => ({ call, spot, balls: 0, strikes: 0 })));
  for (const isOwnBatting of [true, false]) {
    const timeline = createPlayTimeline({ kind: 'single', isOwnBatting, pitches }, 50);
    const times = [0, ...timeline.calls.map(({ atMs }) => atMs), timeline.contactMs, timeline.durationMs];
    assert.equal(timeline.calls.length, pitches.length);
    times.slice(1).forEach((time, i) => assert.ok(time > times[i]));
    for (let ms = 0; ms <= timeline.durationMs; ms += 130) composeDuel(timeline.poseAt(ms), 262);
  }
});

test('球と球のあいだで、投手と打者の姿勢が急に飛ばない', () => {
  const pitches = ['ball', 'swinging', 'foul', 'looking'].map((call) => ({ call, spot: 0, balls: 0, strikes: 0 }));
  const timeline = createPlayTimeline({ kind: 'single', isOwnBatting: true, pitches });
  const step = 4;
  for (const { atMs } of timeline.calls) {
    for (let ms = atMs + 350; ms < atMs + 1100; ms += step) {
      const [a, b] = [timeline.poseAt(ms), timeline.poseAt(ms + step)];
      for (const name of ['hipX', 'headX', 'handX', 'handY']) assert.ok(Math.abs(a.batter.form[name] - b.batter.form[name]) < 4, `打者 ${name} ${ms}`);
      for (const name of ['hipX', 'headX', 'throwX', 'gloveX']) assert.ok(Math.abs(a.pitcher.form[name] - b.pitcher.form[name]) < 4, `投手 ${name} ${ms}`);
    }
  }
});

// 三振・安打にならず、必ず四球になる乱数で1打席を進める
function walkOnce(t, runners) {
  const state = { week: 16, morale: 50, team: [{ name: '前田', pos: '投' }, { name: '平田', pos: '捕' }] };
  const match = createRoyalMatchState(state);
  Object.assign(match, { half: 'top', runners, outs: 0, inningNum: 7, enemyShift: 'normal', tactics: [] }); // 7回以降は、次の打席の前で必ず止まる。札は引いていないことにして、レベル4で進める
  const random = t.mock.method(Math, 'random', () => 0.5);
  random.mock.mockImplementationOnce(() => 0.37);
  const score = match.score.team;
  applyMatchTactic(state, match, 'auto_atk');
  return { match, gained: match.score.team - score };
}

test('四球では、押し出される走者だけが進む', (t) => {
  const cases = [['なし', '1塁', 0], ['1塁', '1・2塁', 0], ['2塁', '1・2塁', 0], ['3塁', '1・3塁', 0], ['1・3塁', '満塁', 0], ['2・3塁', '満塁', 0], ['満塁', '満塁', 1]];
  for (const [before, after, runs] of cases) {
    const { match, gained } = walkOnce(t, before);
    assert.equal(match.instructedPlay.kind, 'walk', before);
    assert.equal(match.runners, after);
    assert.ok(match.logs.at(-1).includes(`${match.instructedPlay.batterName} 四球！`));
    assert.equal(gained, runs);
    assert.equal(match.outs, 0);
    t.mock.restoreAll();
  }
});

test('四球の最後の球では、打者はバットを振らずに見送る', () => {
  const timeline = createPlayTimeline({ kind: 'walk', isOwnBatting: true, pitches: [] });
  for (let ms = 0; ms <= timeline.durationMs; ms += 50) {
    const pose = timeline.poseAt(ms);
    assert.equal(pose.batter.form.trail.length, 0);
    composeDuel(pose, 262);
  }
  assert.equal(timeline.poseAt(timeline.durationMs).batter.face, 'smirk');
});
