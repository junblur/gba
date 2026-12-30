import assert from 'node:assert/strict';
import test from 'node:test';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { boardCues, crowdOf, cuesOf } from '../js/match_cues.js';
import { createPlayTimeline } from '../js/match_scene.js';
import { createMatchSound } from '../js/match_sound.js';
import { MATCH_SOUNDS } from '../js/match_sound_data.js';
import { applyMatchTactic, createRoyalMatchState } from '../js/royal_match.js';
import { turningPointOf } from '../js/turning_point.js';

const timeline = { calls: [{ pitch: { call: 'ball' }, atMs: 1000 }, { pitch: { call: 'foul' }, atMs: 3000 }, { pitch: { call: 'swinging' }, atMs: 5000 }], contactMs: 7000, resultMs: 9000 };
const namesOf = (play, turn) => cuesOf({ runs: 0, isOwnBatting: true, ...play }, timeline, turn).map(({ name }) => name);
const PITCHES = ['mitt', 'foul', 'swing', 'mitt'];

test('打ち方と結果で、音が変わる', () => {
  assert.deepEqual(namesOf({ kind: 'homerun', runs: 1 }), [...PITCHES, 'homer', 'bigcheer']);
  assert.deepEqual(namesOf({ kind: 'single' }), [...PITCHES, 'hit', 'cheer']);
  assert.deepEqual(namesOf({ kind: 'out' }), [...PITCHES, 'weak']);
  assert.deepEqual(namesOf({ kind: 'out', label: '犠飛', runs: 1 }), [...PITCHES, 'hit', 'cheer']);
  assert.deepEqual(namesOf({ kind: 'strikeout' }), [...PITCHES, 'swing', 'mitt', 'strikeout']);
  assert.deepEqual(namesOf({ kind: 'walk' }), [...PITCHES, 'mitt']);
  assert.deepEqual(namesOf({ kind: 'out', bunt: { style: 'sac' } }), ['mitt', 'bunt', 'swing', 'mitt', 'bunt']);
});

test('観客は味方。相手が打つとため息、三振を取ると歓声', () => {
  assert.equal(crowdOf({ kind: 'single', runs: 0, isOwnBatting: false })[0], 'groan');
  assert.equal(crowdOf({ kind: 'strikeout', runs: 0, isOwnBatting: false })[0], 'cheer');
  assert.equal(crowdOf({ kind: 'strikeout', runs: 0, isOwnBatting: true }), null);
});

test('勝負どころは、筆文字と同時に太鼓が鳴る', () => {
  assert.deepEqual(namesOf({ kind: 'homerun', runs: 4 }, { tone: 'good' }).slice(-2), ['don', 'bigcheer']);
  assert.deepEqual(namesOf({ kind: 'single', runs: 1, isOwnBatting: false }, { tone: 'bad' }).slice(-2), ['donlow', 'groan']);
});

test('塁のアウトの数だけ太鼓が鳴り、好捕ではらっぱに替わる', () => {
  const field = { contactMs: 0, resultMs: 1400, fieldMs: 300, diveMs: 700, calls: [], plan: { marks: [{ atMs: 600, isOut: true }, { atMs: 1100, isOut: true }, { atMs: 1100, isOut: false }] } };
  const heard = (play) => cuesOf({ kind: 'out', runs: 0, isOwnBatting: false, ...play }, field).filter(({ name }) => ['outcall', 'dash', 'greatcatch'].includes(name)).map(({ name, atMs }) => [name, atMs]);
  assert.deepEqual(heard({ field: {} }), [['outcall', 900], ['outcall', 1400]]);
  assert.deepEqual(heard({ field: { dive: { result: 'catch' } } }), [['dash', 400], ['greatcatch', 700]]);
});

test('裏をかいた音は、打ち取ったときだけ鳴る', () => {
  assert.ok(namesOf({ kind: 'strikeout', isOwnBatting: false, isOutfoxed: true }).includes('outfox'));
  assert.ok(!namesOf({ kind: 'single', isOwnBatting: false, isOutfoxed: true }).includes('outfox'));
});

test('本当の試合で使う音は、全部データにあり、時刻の順に並ぶ', () => {
  const used = new Set(['heart', 'murmur', 'dash', 'greatcatch', 'outfox', 'goldcard']);
  for (let i = 0; i < 30; i++) {
    const state = ensureNineMembers({ week: 16, morale: 50, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
    const match = createRoyalMatchState(state);
    state.royalMatch = match;
    for (let turn = 0; turn < 300 && !match.done; turn++) {
      applyMatchTactic(state, match, match.tactics[turn % match.tactics.length]?.id ?? 'auto_atk');
      const play = match.instructedPlay;
      if (!play) continue;
      const cues = cuesOf(play, createPlayTimeline(play), turningPointOf(play));
      cues.forEach(({ name, volume, atMs }, k) => {
        used.add(name);
        assert.ok(volume > 0 && volume <= 1 && atMs >= (cues[k - 1]?.atMs ?? 0));
      });
    }
  }
  for (const scene of [{ kind: 'run', scoredSide: 'team' }, { kind: 'run', scoredSide: 'enemy' }, { kind: 'play' }, { kind: 'end', done: true, scoredSide: null }]) boardCues(scene).forEach(([name]) => used.add(name));
  for (const name of used) assert.ok(MATCH_SOUNDS[name], name);
});

function fakeAudio() {
  const log = { made: 0, loads: 0, started: [], stopped: 0, state: 'none' };
  const node = () => ({ connect() {}, gain: { value: 1, linearRampToValueAtTime() {} } });
  class Context {
    constructor() { log.made += 1; this.currentTime = 5; }
    createGain() { return node(); }
    createBufferSource() { return { connect() {}, start(at) { log.started.push([this.buffer, this.loop, at]); }, stop() { log.stopped += 1; } }; }
    async decodeAudioData(bytes) { return new TextDecoder().decode(bytes); }
    async resume() { log.state = 'running'; }
    async suspend() { log.state = 'suspended'; }
  }
  const load = async () => { log.loads += 1; return { hit: btoa('HIT'), murmur: btoa('MUR') }; };
  return { log, sound: createMatchSound({ AudioContextCtor: Context, load }) };
}

test('切のあいだは、何も読まず、鳴らさない', () => {
  const { log, sound } = fakeAudio();
  sound.setMurmur(true);
  sound.play('hit');
  assert.deepEqual([log.made, log.loads, log.started.length, sound.isOn()], [0, 0, 0, false]);
});

test('入にすると鳴り、試合のあいだだけ、ざわめきを流す', async () => {
  const { log, sound } = fakeAudio();
  await sound.setOn(true);
  assert.equal(log.started.length, 0);
  sound.setMurmur(true);
  sound.setMurmur(true);
  sound.play('hit', 1, 500);
  sound.play('ない音');
  assert.deepEqual(log.started, [['MUR', true, undefined], ['HIT', false, 5.5]]);
  sound.setMurmur(false);
  assert.equal(log.stopped, 1);
  await sound.setOn(false);
  assert.equal(log.state, 'suspended');
  await sound.setOn(true);
  assert.deepEqual([log.made, log.loads, log.state], [1, 1, 'running']); // 作り直さない
  sound.setVisible(false);
  assert.equal(log.state, 'suspended');
});

test('音を使えない端末でも、エラーで止まらない', async () => {
  const { error } = console;
  console.error = () => {};
  const sound = createMatchSound({ AudioContextCtor: undefined });
  await sound.setOn(true);
  sound.setMurmur(true);
  sound.play('hit');
  sound.setVisible(false);
  console.error = error;
});
