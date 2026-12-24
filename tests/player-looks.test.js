import test from 'node:test';
import assert from 'node:assert/strict';
import { createUniqueMembers } from '../js/characters.js';
import { idlePose, playPose } from '../js/duel_motion.js';
import { composeDuel } from '../js/duel_view.js';
import { GASPAR_ART } from '../js/gaspar_art.js';
import { decodeAsset } from '../js/pixels.js';
import { lookOf, OWN_LOOK } from '../js/player_looks.js';
import { applyMatchTactic, createRoyalMatchState, getOwnMemberOnField } from '../js/royal_match.js';
import { SOLDIER_ART } from '../js/soldier_art.js';
import { TEAM_NAMES } from '../js/team_colors.js';

const WIDTH = 290;
const BAND = [158, 152, 58]; // ガスパルの帽子の帯。ほかの絵にはない色
const hasBand = ({ data }) => {
  for (let i = 0; i < data.length; i += 4) if (BAND.every((v, c) => data[i + c] === v)) return true;
  return false;
};
const draw = (pose, ownLook, team = TEAM_NAMES[0]) => composeDuel({ ...pose, ownLook }, WIDTH, team);
const half = (image, side) => {
  const from = side === 'left' ? 0 : image.w / 2;
  const data = [];
  for (let y = 0; y < image.h; y++) data.push(...image.data.subarray((y * image.w + from) * 4, (y * image.w + from + image.w / 2) * 4));
  return { data };
};

test('専用の絵になるのはガスパルだけで、名前が同じでも id が違えば共通の絵になる', () => {
  const looks = createUniqueMembers().filter(({ id }) => lookOf(id) !== OWN_LOOK).map(({ name }) => name);
  assert.deepEqual(looks, ['ガスパル']);
  for (const id of ['hero', 'mob_1', 'ガスパル', 'toString', null, undefined]) assert.equal(lookOf(id), OWN_LOOK);
});

test('ガスパルの絵は、自軍の打者か投手の場所にだけ出る', () => {
  const batting = draw(idlePose(true), 'gaspar');
  assert.ok(hasBand(half(batting, 'right')) && !hasBand(half(batting, 'left')));
  const pitching = draw(idlePose(false), 'gaspar');
  assert.ok(hasBand(half(pitching, 'left')) && !hasBand(half(pitching, 'right')));
});

test('どの対戦相手でも、相手の打者・投手・捕手にガスパルの絵は出ない', () => {
  for (const team of TEAM_NAMES) {
    for (const isOwnBatting of [true, false]) {
      for (const ms of [0, 1100, 1450, 1900]) {
        assert.ok(!hasBand(draw(playPose({ isOwnBatting, kind: 'homerun', runs: 1 }, ms), OWN_LOOK, team)));
      }
    }
  }
});

test('すべての表情と結果で、ガスパルを描ける', () => {
  const plain = Object.keys(SOLDIER_ART).filter((name) => !name.includes('rival')).map((name) => `${name.replace(/_own$/, '')}_gaspar`);
  assert.deepEqual(Object.keys(GASPAR_ART).sort(), plain.sort());
  Object.values(GASPAR_ART).forEach(decodeAsset);
  for (const kind of ['homerun', 'double', 'single', 'out', 'strikeout', 'walk']) {
    for (const isOwnBatting of [true, false]) {
      for (let ms = 0; ms <= 2900; ms += 100) assert.ok(hasBand(draw(playPose({ isOwnBatting, kind, runs: 0 }, ms), 'gaspar')));
    }
  }
});

test('打席の記録には、画面に出ていた自軍の隊員の id が入る', () => {
  const team = createUniqueMembers();
  const state = { week: 16, team, items: [], morale: 50 };
  const match = createRoyalMatchState(state);
  match.half = 'top';
  match.batterIndex = team.findIndex(({ id }) => id === 'gaspar');
  match.runners = 'なし';
  assert.equal(getOwnMemberOnField(state, match).id, 'gaspar');
  match.tactics = [{ id: 'contact', name: 'ミート多用', lv: 4 }];
  applyMatchTactic(state, match, 'contact');
  assert.equal(match.instructedPlay.ownMemberId, 'gaspar');
});
