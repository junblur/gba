import assert from 'node:assert/strict';
import test from 'node:test';
import { CONTACT_MS, FINISHES, HOLDS, METHODS, PATHS, STANCES, stanceForm, swingForm } from '../js/batting_form.js';
import { withClutch } from '../js/clutch_routines.js';
import { idlePose, pitchPose, playPose } from '../js/duel_motion.js';
import { composeDuel } from '../js/duel_view.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { createPlayTimeline } from '../js/match_scene.js';
import { ARMS, KICKS, leadMsOf, RELEASE_MS, setForm, SETUPS, throwForm } from '../js/pitching_form.js';
import { courseOf, FORM_CHOICES, FORM_NOTES, FORM_TRAITS, formEffects, formOf, formsFor, heldForms, isHeldScene, setupBoost, setupDrain, setupGuard } from '../js/player_forms.js';
import { TEAM_NAMES } from '../js/team_colors.js';
import { decodeTeam, encodeTeam } from '../js/team_code.js';
import { createEnlistment, renderEnlistScreen } from '../js/ui_enlist.js';

const ids = Object.keys;

test('どの構え・打ち方・軌道でも、足は打席の白い線の中にある', () => {
  for (const stance of ids(STANCES)) for (const method of ids(METHODS)) for (const path of ids(PATHS)) for (const swing of ['normal', 'power', 'compact']) for (let ms = 0; ms < 2000; ms += 50) {
    const { frontY, backY } = swingForm(ms, { stance, method, path, swing });
    assert.ok(frontY <= 8.01 && backY >= -7.01, `${stance} ${method} ${path} ${ms}`);
  }
});

test('どの軌道でも、当たる瞬間はバットが本塁のほうを向く。片手の振り抜きは、打ったあとに手を離す', () => {
  for (const path of ids(PATHS)) {
    const { turn, handZ } = swingForm(CONTACT_MS, { path });
    assert.ok(turn > 60 && turn < 120 && handZ > 0, path);
  }
  for (const finish of ids(FINISHES)) {
    assert.ok(!swingForm(CONTACT_MS, { finish }).isOff, finish);
    assert.equal(Boolean(swingForm(CONTACT_MS + 280, { finish }).isOff), Boolean(FINISHES[finish].off), finish);
  }
});

test('新しい構えと足の上げ方は、左右どちらでも、始めから終わりまで描ける', () => {
  for (const isLeft of [false, true]) {
    for (const hold of ids(HOLDS)) for (const finish of ids(FINISHES)) for (let ms = 0; ms < 2400; ms += 300) composeDuel(playPose({ isOwnBatting: true, kind: 'single', runs: 0, forms: { batter: { hold, finish, isLeft }, pitcher: {} } }, ms), 290, TEAM_NAMES[0]);
    for (const setup of ids(SETUPS)) for (const kick of ids(KICKS)) for (let ms = -leadMsOf({ setup }); ms < 1700; ms += 260) composeDuel(pitchPose({ call: 'looking', spot: 0 }, false, ms, null, { batter: {}, pitcher: { setup, kick, arm: 'over', isLeft } }), 290, TEAM_NAMES[1]);
    composeDuel(idlePose(false, 9000, { batter: {}, pitcher: { setup: 'windup', isLeft } }), 290, TEAM_NAMES[1]);
  }
  assert.ok(stanceForm(0, { hold: 'crouch' }).headY > stanceForm(0).headY + 8);
});

test('振りかぶりでは、軸足と逆の足をうしろへ引き、軸足は動かない。両手は体の真ん中から頭の上へ上がる', () => {
  const at = (ms) => throwForm(ms, { setup: 'windup', arm: 'over' });
  const [start, back] = [at(-560), at(-190)];
  assert.ok(start.frontX < start.pivotX && back.frontX < back.pivotX, '右投げの左足は、うしろから見て左');
  assert.ok(back.frontY > start.frontY + 8 && Math.abs(back.pivotX - start.pivotX) < 1);
  for (const { throwX, gloveX, hipX } of [start, back]) assert.ok(Math.abs((throwX + gloveX) / 2 - hipX) < 6);
  assert.ok(back.throwY < back.headY - 60);
});

test('投げる手は、手を割ってから放すまで、体の右側を通る', () => {
  for (const arm of ids(ARMS)) for (const setup of ids(SETUPS)) for (let ms = setup === 'tornado' ? 780 : 700; ms <= RELEASE_MS; ms += 20) { // 竜巻は、体を戻してから
    const { throwX, hipX } = throwForm(ms, { arm, setup });
    assert.ok(throwX > hipX + 8, `${arm} ${setup} ${ms}`);
  }
});

test('振りかぶる投手は、投げ始めるまでが長い。走者がいるときと自操作式では、セットから投げる', () => {
  const [hero] = createHeroAndTeam('前田', '投');
  hero.setup = 'windup';
  const play = (forms, more) => createPlayTimeline({ kind: 'strikeout', isOwnBatting: false, runs: 0, pitches: [{ call: 'looking', spot: 0 }], forms, ...more });
  const [free, held] = [formsFor(null, hero), formsFor(null, hero, null, '1塁')];
  assert.deepEqual([free.pitcher.setup, held.pitcher.setup], ['windup', 'chest']);
  assert.ok(play(free).contactMs > play(held).contactMs + 2 * leadMsOf({ setup: 'windup' }));
  assert.equal(play(free, { manual: { course: null } }).contactMs, play(held).contactMs);
  assert.equal(heldForms(free).pitcher.setup, 'chest');
  const line = play(free);
  for (let ms = 0; ms < line.durationMs; ms += 120) composeDuel(line.poseAt(ms), 290, TEAM_NAMES[2]);
  assert.ok(Math.abs(setForm(0, { setup: 'windup' }).frontX - throwForm(-560, { setup: 'windup' }).frontX) < 0.01);
});

test('得意と苦手は、決めた場面で働き、重ねても大きくなりすぎない', () => {
  const pitcher = { id: 'hero' };
  const effect = (form, more = {}) => formEffects({ batter: { id: 'hero', ...form }, pitcher, pitch: { type: null, kmh: 130 }, ...more });
  const [fast, slow] = [{ pitch: { type: null, kmh: 148 } }, { pitch: { type: 'カーブ', kmh: 105 } }];
  assert.ok(effect({ swingPath: 'upper' }).homer > 1 && effect({ swingPath: 'upper' }).k > effect({}).k);
  assert.ok(effect({ swingPath: 'golf' }).homer > effect({ swingPath: 'upper' }).homer);
  assert.ok(effect({ swingPath: 'chop' }, fast).hit > effect({ swingPath: 'chop' }, slow).hit);
  assert.ok(effect({ method: 'nostep' }, slow).hit > effect({ method: 'nostep' }, fast).hit);
  assert.ok(effect({ swingPath: 'door' }, { tacticId: 'pull' }).homer > effect({ swingPath: 'door' }).homer);
  assert.ok(effect({ stance: 'narrow' }, { course: 'inside' }).hit > effect({ stance: 'narrow' }, { course: 'outside' }).hit);
  assert.ok(effect({ stance: 'closed', method: 'flamingo', swingPath: 'golf' }).homer <= 1.55);
  for (const [key, looks] of [['hold', HOLDS], ['follow', FINISHES]]) for (const id of ids(looks)) assert.deepEqual(effect({ [key]: id }), effect({}), id);
  for (const [key, traits] of Object.entries(FORM_TRAITS)) for (const id of ids(traits)) assert.ok(FORM_CHOICES[key][id] && traits[id].good && traits[id].bad);
  for (const key of ids(FORM_CHOICES)) assert.deepEqual(ids(FORM_NOTES[key]), ids(FORM_CHOICES[key]));
  const courses = Array.from({ length: 4000 }, (_, i) => courseOf(Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1));
  for (const course of ['inside', 'outside']) assert.ok(Math.abs(courses.filter((one) => one === course).length - 1000) < 150, course);
});

test('竜巻は、背中を向けてから投げる。走者がいれば、セットになって強みが消え、奪塁されやすい', () => {
  const hero = { id: 'hero', setup: 'tornado' };
  const views = Array.from({ length: 80 }, (_, i) => throwForm(-940 + i * 20, { setup: 'tornado' }).back);
  for (const view of ['square', 'twist', 'front', 'over', 'peek', 'side']) assert.ok(views.includes(view), view);
  for (const isLeft of [false, true]) for (const arm of ids(ARMS)) for (let ms = -940; ms < 1700; ms += 90) composeDuel(pitchPose({ call: 'looking', spot: 0 }, false, ms, null, { batter: {}, pitcher: { setup: 'tornado', arm, isLeft } }), 290, TEAM_NAMES[1]);
  const effect = (isHeld) => formEffects({ batter: { id: 'x' }, pitcher: hero, pitch: { type: null, kmh: 130 }, isHeld });
  assert.ok(effect(false).k > effect(true).k && effect(false).walk > effect(true).walk && effect(true).walk > 0);
  assert.deepEqual([setupBoost(hero, false), setupBoost(hero, true), setupBoost({ id: 'hero' }, false)], [2, 0, 0]);
  assert.ok(setupGuard(hero) < 0 && setupDrain(hero) > 0 && setupDrain({ id: 'hero' }) === 0);
  assert.deepEqual([isHeldScene('なし'), isHeldScene('1塁'), isHeldScene('なし', { ball: null })], [false, true, true]);
  assert.equal(formsFor(null, hero, null, '2塁').pitcher.setup, 'chest');
});

test('主人公が所作を選んでいれば、好機や窮地でも、それをする。ほかの隊員と、選んでいない主人公は、特別な所作をする', () => {
  const hero = { id: 'hero', batRoutine: 'pat', pitchRoutine: 'hide' };
  const done = (batter, pitcher) => withClutch(formsFor(batter, pitcher), batter, pitcher, { seed: 'a' });
  assert.deepEqual([done(hero, { name: '風間' }).batter.routine, done({ name: '小暮' }, hero).pitcher.routine], ['pat', 'hide']);
  assert.notEqual(done({ id: 'hero' }, { name: '風間' }).batter.routine, 'none');
  assert.ok(FORM_CHOICES.batRoutine.gaze && !/[ァ-ヶ]/.test(FORM_CHOICES.pitchRoutine.sweat.name));
});

test('選んだ形は、合言葉にして戻しても同じ。選んでいなければ、合言葉は前と同じ長さ', () => {
  const state = ensureNineMembers({ team: createHeroAndTeam('前田', '投') });
  const plain = encodeTeam(state);
  const forms = { setup: 'windup', kick: 'pause', hold: 'front', swingPath: 'chop', follow: 'stop', stance: 'narrow', method: 'hitch', batRoutine: 'trace', pitchRoutine: 'vow' };
  Object.assign(state.team[0], forms);
  const back = decodeTeam(encodeTeam(state)).team[0];
  assert.deepEqual(Object.fromEntries(ids(forms).map((key) => [key, back[key]])), forms);
  assert.ok(encodeTeam(state).length > plain.length && decodeTeam(plain).ok);
});

test('入隊届の2枚目で、動きを見ながら選べる。投手の打ち方は、おまかせで決まる', () => {
  const sent = [];
  const sheet = createEnlistment({ submit: (draft) => sent.push(draft), root: { querySelector: () => null }, isStill: () => true });
  assert.equal(sheet.drilled(), null);
  sheet.turnPage(true);
  const html = renderEnlistScreen(sheet.draft());
  assert.match(html, /動作検査/);
  assert.equal(html.match(/data-action="form-tab"/g).length, 5);
  sheet.setForm('setup', 'windup');
  assert.equal(formOf(sheet.drilled()).setup, 'windup');
  sheet.stamp();
  assert.equal(sent[0].forms.setup, 'windup');
  assert.ok(STANCES[sent[0].forms.stance] && PATHS[sent[0].forms.swingPath] && !('isDrill' in sent[0]));
  sheet.turnPage(false);
  sheet.pick({ pos: '遊' });
  sheet.turnPage(true);
  assert.deepEqual(sheet.draft().forms, {}, '野手に変えたら、投げ方は消える');
  assert.equal(renderEnlistScreen(sheet.draft()).match(/data-action="form-tab"/g).length, 7);
  sheet.shuffle();
  assert.deepEqual(ids(sheet.draft().forms), ['batLegend', 'stance', 'hold', 'method', 'swingPath', 'follow', 'batRoutine']);
});
