import assert from 'node:assert/strict';
import test from 'node:test';
import { createJudgeCounts, isFlareHit, isSeventhScene, pickJudge, seventhTitle } from '../js/festival.js';
import { composeFlare, composeJudge, composeSeventh, FLARE_MS, JUDGE_MS, SEVENTH_MS } from '../js/festival_view.js';
import { cuesOf } from '../js/match_cues.js';
import { createPlayTimeline } from '../js/match_scene.js';

const pitches = (calls) => calls.map((call) => ({ call, spot: 0 }));
const walk = (more = {}) => ({ kind: 'walk', inningNum: 3, isOwnBatting: true, pitches: pitches(['ball', 'foul', 'ball', 'looking', 'ball']), ...more });
const strikeout = (more = {}) => ({ kind: 'strikeout', inningNum: 3, isOwnBatting: false, pitches: pitches(['ball', 'foul', 'ball', 'foul']), ...more });

test('7回の帽子投げは、7回の味方の攻撃で1回だけ。先頭打者かどうかで、文字が変わる', () => {
  const match = (more = {}) => ({ done: false, half: 'top', inningNum: 7, outs: 0, runners: 'なし', ...more });
  assert.ok(isSeventhScene(match()) && isSeventhScene(match({ outs: 2 })));
  for (const more of [{ half: 'bottom' }, { inningNum: 6 }, { inningNum: 8 }, { done: true }, { hasSeventh: true }]) assert.equal(isSeventhScene(match(more)), false);
  assert.notEqual(seventhTitle(match()), seventhTitle(match({ outs: 1 })));
});

test('照明弾は、味方のとても大きな本塁打だけ。会心の一撃では出さない', () => {
  const homer = (more = {}) => ({ kind: 'homerun', isOwnBatting: true, meters: 132, ...more });
  assert.equal(isFlareHit(homer()), true);
  for (const more of [{ meters: 129 }, { isOwnBatting: false }, { isPerfect: true }, { kind: 'double' }, { meters: undefined }]) assert.equal(isFlareHit(homer(more)), false);
});

test('球審の溜めは、きわどい四球と三振だけで、1試合に3回まで。次の試合では数え直す', () => {
  assert.equal(pickJudge(walk(), createJudgeCounts()).judge, 'walk');
  for (const more of [{ isPass: true }, { isHitByPitch: true }, { pitches: pitches(['ball', 'ball', 'ball']) }, { manual: {} }]) assert.equal(pickJudge(walk(more), createJudgeCounts()).judge, null);
  const seen = Array.from({ length: 40 }, (_, i) => pickJudge(strikeout({ pitchesBefore: i }), createJudgeCounts()).judge);
  assert.ok(seen.includes('strikeout') && seen.includes(null)); // 空振りも残る
  assert.equal(pickJudge(strikeout({ dropped: { kind: 'wild' } }), createJudgeCounts()).judge, null);
  let counts = createJudgeCounts();
  const shown = Array.from({ length: 5 }, (_, i) => { const got = pickJudge(walk({ inningNum: i + 1 }), counts); counts = got.counts; return got.judge; });
  assert.deepEqual(shown, ['walk', 'walk', 'walk', null, null]);
  assert.equal(pickJudge(walk({ inningNum: 1 }), counts).judge, 'walk');
});

test('球審の溜めのあいだは、打席の時計が止まり、結果はそのあとに出る。見逃しでは、バットを振らない', () => {
  for (const play of [walk(), strikeout()]) {
    const [plain, held] = [createPlayTimeline(play), createPlayTimeline({ ...play, judge: play.kind })];
    assert.equal(held.contactMs, plain.contactMs);
    assert.equal(held.durationMs - plain.durationMs, JUDGE_MS);
    assert.equal(held.resultMs, held.clashEndMs);
    assert.equal(held.poseAt(held.clashAtMs + 10).judge.kind, play.kind);
    assert.equal(held.poseAt(held.clashAtMs - 10).judge, undefined);
    assert.ok(held.poseAt(held.clashEndMs + 10).umpire.sinceMs < 60); // 止めた所の続きから
    const names = cuesOf({ ...play, judge: play.kind }, held).filter(({ atMs }) => atMs > held.contactMs - 200).map(({ name }) => name);
    assert.ok(names.includes('heart') && !names.includes('swing'));
  }
});

test('3つの絵は、始めから終わりまで描ける', () => {
  for (const enemyTeam of ['鉄甲連隊', '知らない部隊']) for (let ms = 0; ms < SEVENTH_MS; ms += 350) assert.equal(composeSeventh({ main: 'hirata', enemyTeam }, ms).w, 210);
  for (let ms = 0; ms < FLARE_MS; ms += 250) assert.equal(composeFlare({}, ms).w, 210);
  for (const kind of ['walk', 'strikeout']) for (let ms = 0; ms < JUDGE_MS; ms += 200) assert.equal(composeJudge({ kind }, ms, 290).w, 290);
});
