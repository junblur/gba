import assert from 'node:assert/strict';
import test from 'node:test';
import { CONTACT_MS, stanceForm, swingForm } from '../js/batting_form.js';
import { playPose } from '../js/duel_motion.js';
import { composeDuel } from '../js/duel_view.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { BAT_LEGENDS, PITCH_LEGENDS } from '../js/legends.js';
import { createPlayTimeline } from '../js/match_scene.js';
import { leadMsOf, RELEASE_MS, throwForm } from '../js/pitching_form.js';
import { battingLabel, changeForm, FORM_CHOICES, formEffects, formOf, formsFor, setupBoost, setupDrain, setupGuard } from '../js/player_forms.js';
import { TEAM_NAMES } from '../js/team_colors.js';
import { decodeTeam, encodeTeam } from '../js/team_code.js';
import { renderFormScreen } from '../js/ui_forms.js';

const [bats, pitches] = [BAT_LEGENDS, PITCH_LEGENDS].map(Object.keys);
const heroWith = (key, id) => ({ id: 'hero', name: '前田', pos: '投', ...changeForm(key, id) });

test('伝説ノ型を選ぶと、部品がそろう。形を変えると外れ、振り抜きと所作は変えられる', () => {
  for (const [key, legends] of [['batLegend', BAT_LEGENDS], ['pitchLegend', PITCH_LEGENDS]]) for (const [id, { parts, name, text, good, bad }] of Object.entries(legends)) {
    const form = formOf(heroWith(key, id));
    for (const [part, value] of Object.entries(parts)) assert.ok(form[part] === value && FORM_CHOICES[part][value], `${id} ${part}`);
    assert.ok(name && text && good && bad);
  }
  const hero = heroWith('batLegend', 'sori');
  assert.equal(battingLabel(hero), '反り身ノ型');
  assert.equal(formOf({ ...hero, ...changeForm('follow', 'whip') }).batLegend, 'sori');
  assert.equal(formOf({ ...hero, ...changeForm('batRoutine', 'pat') }).batLegend, 'sori');
  assert.equal(formOf({ ...hero, ...changeForm('pitchArm', 'side') }).batLegend, 'sori', '投げ方を変えても、打ち方の型は外れない');
  for (const [key, value] of [['stance', 'open'], ['swingPath', 'down'], ['hold', 'flat']]) assert.equal(formOf({ ...hero, ...changeForm(key, value) }).batLegend, 'none');
});

test('どの型も、左右どちらでも、始めから終わりまで描ける。打者の足は、白い線の中にある', () => {
  for (const isLeft of [false, true]) {
    for (const id of bats) {
      const { batter } = formsFor(heroWith('batLegend', id), null, 'swing');
      for (let ms = 0; ms < 2000; ms += 40) { const { frontY, backY } = swingForm(ms, batter); assert.ok(frontY <= 8.01 && backY >= -7.01, `${id} ${ms}`); }
      assert.ok(swingForm(CONTACT_MS, batter).handZ > 0);
      for (let ms = 0; ms < 2300; ms += 190) composeDuel(playPose({ isOwnBatting: true, kind: 'single', runs: 0, forms: { batter: { ...batter, isLeft }, pitcher: {} } }, ms), 290, TEAM_NAMES[0]);
    }
    for (const id of pitches) {
      const { pitcher } = formsFor(null, heroWith('pitchLegend', id));
      for (let ms = -leadMsOf(pitcher); ms < 1700; ms += 130) composeDuel(playPose({ isOwnBatting: false, kind: 'out', runs: 0, forms: { batter: {}, pitcher: { ...pitcher, isLeft } } }, ms), 290, TEAM_NAMES[1]);
    }
  }
});

test('型だけの動き：コンニャクは揺れ、大閉じは背中を見せ、よそ見は放すときに下を向き、早業は早い', () => {
  const style = (id) => formsFor(heroWith('batLegend', id), null).batter;
  const swayOf = (id) => { const xs = Array.from({ length: 60 }, (_, i) => stanceForm(i * 50, style(id)).headX); return Math.max(...xs) - Math.min(...xs); };
  assert.ok(swayOf('konnyaku') > swayOf('ippon') * 3);
  assert.match(stanceForm(0, style('closed')).chest, /^back/);
  const pitcher = (id) => formsFor(null, heroWith('pitchLegend', id)).pitcher;
  assert.deepEqual([600, RELEASE_MS].map((ms) => throwForm(ms, pitcher('nolook')).isLookingAway), [true, false]);
  assert.ok(throwForm(RELEASE_MS, pitcher('nolook')).headY > 8);
  assert.ok(throwForm(640, pitcher('masakari')).frontY < -60 && throwForm(RELEASE_MS, pitcher('submarine')).headY + throwForm(RELEASE_MS, pitcher('submarine')).forward > throwForm(RELEASE_MS, { arm: 'under' }).headY + 5);
  const line = (id) => createPlayTimeline({ kind: 'strikeout', isOwnBatting: false, runs: 0, pitches: [{ call: 'looking', spot: 0 }], forms: { batter: {}, pitcher: pitcher(id) } });
  assert.ok(line('quick').contactMs < createPlayTimeline({ kind: 'strikeout', isOwnBatting: false, runs: 0, pitches: [{ call: 'looking', spot: 0 }] }).contactMs);
});

test('得意と苦手が働く。疲れ・球速・奪塁にも効く', () => {
  const base = { pitcher: { id: 'x' }, pitch: { type: null, kmh: 130 } };
  const effect = (id, more = {}) => formEffects({ ...base, batter: heroWith('batLegend', id), ...more });
  const [fast, slow] = [{ pitch: { type: null, kmh: 148 } }, { pitch: { type: 'カーブ', kmh: 105 } }];
  for (const id of ['tenbin', 'konnyaku']) assert.ok(effect(id, slow).hit > effect(id, fast).hit, id);
  assert.ok(effect('open', { course: 'inside' }).hit > effect('open', { course: 'outside' }).hit && effect('closed', { course: 'outside' }).hit > effect('closed', { course: 'inside' }).hit);
  assert.ok(effect('gani').walk > 0 && effect('sori').homer > 1.2);
  const pitcher = (id) => heroWith('pitchLegend', id);
  assert.ok(setupDrain(pitcher('masakari')) > 0 && setupDrain(pitcher('ufo')) > 0 && setupBoost(pitcher('submarine'), false) < 0 && setupGuard(pitcher('quick')) > 0 && setupGuard(pitcher('tornado')) < 0);
});

test('合言葉に入り、画面に説明が出る', () => {
  const state = ensureNineMembers({ team: createHeroAndTeam('前田', '投') });
  const plain = encodeTeam(state);
  Object.assign(state.team[0], changeForm('batLegend', 'konnyaku'), changeForm('pitchLegend', 'ufo'));
  const back = decodeTeam(encodeTeam(state)).team[0];
  assert.deepEqual([back.batLegend, back.pitchLegend, back.pitchArm], ['konnyaku', 'ufo', 'over']);
  assert.ok(decodeTeam(plain).ok && encodeTeam(state).length > plain.length);
  assert.match(renderFormScreen(state.team[0], 'pitch', '', ''), /むちのように振り下ろす/);
});
