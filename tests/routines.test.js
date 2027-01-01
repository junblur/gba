import assert from 'node:assert/strict';
import test from 'node:test';
import { entryForm, stanceForm } from '../js/batting_form.js';
import { UNIQUE_MEMBERS } from '../js/characters.js';
import { idlePose } from '../js/duel_motion.js';
import { composeDuel } from '../js/duel_view.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { readyForm, setForm } from '../js/pitching_form.js';
import { FORM_CHOICES, FORM_NOTES, formEffects, formOf, formsFor } from '../js/player_forms.js';
import { rivalTeam } from '../js/rivals.js';
import { BAT_ROUTINES, PITCH_ROUTINES, routineMs } from '../js/routines.js';
import { TEAM_NAMES } from '../js/team_colors.js';
import { decodeTeam, encodeTeam } from '../js/team_code.js';
import { renderFormScreen } from '../js/ui_forms.js';

const bats = Object.keys(BAT_ROUTINES);
const pitches = Object.keys(PITCH_ROUTINES);
const nearly = (a, b, keys) => keys.every((key) => Math.abs((((a[key] - b[key]) % 360) + 540) % 360 - 180) < 3.5);

test('所作は構えから始まり、終わると、とぎれずに構えへ戻る', () => {
  for (const routine of bats) {
    const end = routineMs(BAT_ROUTINES[routine]);
    assert.ok(nearly(entryForm(0, { routine }), stanceForm(0), ['handX', 'handY', 'turn', 'lift', 'headX', 'headY']), routine);
    assert.ok(nearly(entryForm(Math.max(0, end - 1), { routine }), entryForm(end + 1, { routine }), ['handX', 'handY', 'turn', 'lift', 'headX', 'headY']), routine);
  }
  for (const routine of pitches) {
    const end = routineMs(PITCH_ROUTINES[routine]);
    assert.ok(nearly(readyForm(0, routine), setForm(0), ['throwX', 'throwY', 'wrist', 'gloveX', 'headY']), routine);
    assert.ok(nearly(readyForm(Math.max(0, end - 1), routine), readyForm(end + 1, routine), ['throwX', 'throwY', 'wrist', 'gloveX', 'headY']), routine);
  }
});

test('所作は、どれも3秒以内に終わる。なしは、すぐに構える', () => {
  for (const routine of [...Object.values(BAT_ROUTINES), ...Object.values(PITCH_ROUTINES)]) assert.ok(routineMs(routine) <= 3000, routine.name);
  assert.equal(routineMs(BAT_ROUTINES.none), 0);
});

test('どの所作でも、左右どちらでも、絵を描ける', () => {
  bats.forEach((routine, i) => {
    for (const isLeft of [true, false]) for (const isOwnBatting of [true, false]) {
      const forms = { batter: { stance: 'open', method: 'kannushi', routine, isLeft }, pitcher: { arm: 'three', routine: pitches[i % pitches.length], isLeft } };
      for (let ms = 0; ms <= 4200; ms += 210) composeDuel(idlePose(isOwnBatting, ms, forms), 290, TEAM_NAMES[0]);
    }
  });
});

test('仲間と相手にも所作があり、同じ人はいつも同じ。強さは変わらない', () => {
  for (const player of [...UNIQUE_MEMBERS, ...TEAM_NAMES.slice(0, 6).flatMap((name) => rivalTeam(name).players)]) {
    const { batRoutine, pitchRoutine } = formOf(player);
    assert.ok(FORM_CHOICES.batRoutine[batRoutine] && FORM_CHOICES.pitchRoutine[pitchRoutine], player.name);
    assert.deepEqual(formOf(player), formOf({ ...player }));
  }
  const effect = (batRoutine) => formEffects({ batter: { id: 'hero', batRoutine }, pitcher: { id: 'hero', pitchRoutine: 'salute' }, pitch: { type: null, kmh: 130 } });
  assert.deepEqual(effect('swing'), effect('none'));
});

test('主人公は、初めは所作がなく、フォームの画面で選べる', () => {
  const [hero] = createHeroAndTeam('前田', '投');
  assert.deepEqual([formOf(hero).batRoutine, formOf(hero).pitchRoutine], ['none', 'none']);
  hero.pitchRoutine = 'salute';
  assert.equal(formsFor(null, hero).pitcher.routine, 'salute');
  assert.match(renderFormScreen(hero, 'pitch', '', '', 'pitchRoutine'), /data-form="pitchRoutine" data-value="salute" aria-pressed="true">敬礼/);
  assert.match(renderFormScreen(hero, 'bat', '', '', 'batRoutine'), /data-form="batRoutine" data-value="bow"/);
  for (const key of ['batRoutine', 'pitchRoutine']) assert.deepEqual(Object.keys(FORM_NOTES[key]), Object.keys(FORM_CHOICES[key]));
});

test('選んだ所作は合言葉に入り、相手の画面でも同じ所作をする。選んでいなければ、合言葉は長くならない', () => {
  const state = ensureNineMembers({ team: createHeroAndTeam('前田', '投') });
  const plain = encodeTeam(state);
  assert.equal(decodeTeam(plain).team[0].pitchRoutine, undefined);
  Object.assign(state.team[0], { batRoutine: 'point', pitchRoutine: 'toss' });
  const back = decodeTeam(encodeTeam(state)).team[0];
  assert.deepEqual([back.batRoutine, back.pitchRoutine], ['point', 'toss']);
  assert.ok(encodeTeam(state).length > plain.length);
});
