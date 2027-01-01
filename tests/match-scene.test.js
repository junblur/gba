import test from 'node:test';
import assert from 'node:assert/strict';
import { BAT_LENGTH, batLine, CONTACT_MS, FINISH_MS, stanceForm, swingForm } from '../js/batting_form.js';
import { RELEASE_MS, setForm, throwForm } from '../js/pitching_form.js';
import { idlePose } from '../js/duel_motion.js';
import { composeDuel, VIEW_H } from '../js/duel_view.js';
import { ROYAL_MATCH_SCHEDULE } from '../js/royal_match.js';
import { TEAM_NAMES, teamStyle } from '../js/team_colors.js';
import { createPlayTimeline, sceneSize } from '../js/match_scene.js';

const KINDS = ['strikeout', 'out', 'single', 'double', 'homerun'];
const play = (over = {}) => ({ kind: 'homerun', isOwnBatting: true, ...over });

test('投げるまでは投手が球を持ち、打つ瞬間に気合の顔になる', () => {
  const timeline = createPlayTimeline(play());
  assert.equal(timeline.poseAt(0).pitcher.form.hasBall, true);
  assert.equal(timeline.poseAt(0).ball, null);
  const pitched = timeline.poseAt(timeline.contactMs - 200);
  assert.equal(pitched.pitcher.form.hasBall, false);
  assert.equal(pitched.ball.to, 'plate');
  const contact = timeline.poseAt(timeline.contactMs);
  assert.equal(contact.batter.face, 'kiai');
});

test('構えではバットを立て、打つ瞬間は本塁側へ水平に出し、最後は背中側へ振り抜く', () => {
  for (let ms = 0; ms < 1500; ms += 100) assert.ok(batLine(stanceForm(ms)).y < -BAT_LENGTH * 0.85);
  const contact = batLine(swingForm(CONTACT_MS));
  assert.ok(contact.x < -BAT_LENGTH * 0.9);
  assert.ok(Math.abs(contact.y) < 8);
  assert.ok(batLine(swingForm(FINISH_MS)).x > 0);
});

test('投手は足を上げ、頭の横の高い位置で球を放し、左の腰へ振り切る', () => {
  assert.ok(throwForm(640).frontY < setForm().frontY - 10);
  const release = throwForm(RELEASE_MS);
  assert.ok(release.throwY < -70 && release.throwX > 0);
  assert.equal(throwForm(RELEASE_MS - 1).hasBall, true);
  assert.equal(release.hasBall, false);
  assert.ok(throwForm(RELEASE_MS + 120).throwX < 0);
});

test('構えは棒立ちにせず、足を開いて腰を落とし、手を体の前に出す（打者はスクエアスタンス）', () => {
  for (let ms = 0; ms < 2000; ms += 100) {
    const batter = stanceForm(ms);
    const pitcher = setForm(ms);
    // 両足は本塁から同じ距離。投手側の足が手前（下）にくる
    assert.ok(Math.abs(batter.backX - batter.frontX) <= 4 && batter.frontY - batter.backY >= 7);
    assert.ok(batter.hipY > 0 && batter.handX < -20);
    assert.ok(pitcher.frontX - pitcher.pivotX > 20 && pitcher.hipY > 0 && pitcher.throwX > 0);
  }
});

test('三振ではバットが遅れて出る', () => {
  const at = (kind) => createPlayTimeline(play({ kind })).poseAt(CONTACT_MS).batter.form.turn;
  assert.ok(at('strikeout') < at('single') - 45);
});

test('打った瞬間は、指定した時間だけ動きが止まる', () => {
  const timeline = createPlayTimeline(play(), 130);
  assert.deepEqual(timeline.poseAt(timeline.contactMs + 129), timeline.poseAt(timeline.contactMs));
  assert.notDeepEqual(timeline.poseAt(timeline.contactMs + 250), timeline.poseAt(timeline.contactMs));
});

test('結果に合わせて、打者の表情が変わる', () => {
  const resultPose = (result) => {
    const timeline = createPlayTimeline(result);
    return timeline.poseAt(timeline.durationMs);
  };
  assert.equal(resultPose(play({ kind: 'single' })).batter.face, 'smirk');
  assert.equal(resultPose(play({ kind: 'homerun', batterName: 'あ', forms: { batter: { swing: 'power' } } })).batter.face, 'smirk');
  assert.equal(resultPose(play({ kind: 'strikeout' })).batter.face, 'cry');
});

test('どの結果のどの時刻も、実際の部品で絵を組み立てられる', () => {
  for (const kind of KINDS) {
    for (const isOwnBatting of [true, false]) {
      const timeline = createPlayTimeline(play({ kind, isOwnBatting }));
      for (let ms = 0; ms <= timeline.durationMs; ms += 150) {
        const image = composeDuel(timeline.poseAt(ms), 262);
        assert.equal(image.data.length, 262 * VIEW_H * 4);
      }
    }
  }
  assert.notDeepEqual(composeDuel(idlePose(true), 262).data, composeDuel(idlePose(true, 500), 262).data);
});

test('絵は整数倍で、枠の幅を埋める', () => {
  for (const [cssWidth, dpr] of [[313, 2], [258, 2], [313, 3], [470, 1], [470, 2]]) {
    const { scale, width } = sceneSize(cssWidth, dpr);
    assert.ok(Number.isInteger(scale));
    assert.ok(width * scale >= cssWidth * dpr);
    assert.ok(width >= 230 && width <= 480, `${cssWidth}@${dpr}: ${width}`);
  }
});

test('対戦相手は全チーム、登録された配色を持ち、互いに違う絵になる', () => {
  const opponents = ROYAL_MATCH_SCHEDULE.map(({ enemyTeam }) => enemyTeam);
  opponents.forEach((name) => assert.equal(teamStyle(name).name, name));
  const views = opponents.map((name) => Buffer.from(composeDuel(idlePose(true), 262, name).data).toString('base64'));
  assert.equal(new Set(views).size, opponents.length);
});

test('知らないチーム名でも、既定の配色で描ける', () => {
  assert.deepEqual(composeDuel(idlePose(true), 262, '未登録隊').data, composeDuel(idlePose(true), 262, TEAM_NAMES[0]).data);
});
