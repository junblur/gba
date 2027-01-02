import test from 'node:test';
import assert from 'node:assert/strict';
import { createUniqueMembers } from '../js/characters.js';
import { idlePose, playPose } from '../js/duel_motion.js';
import { composeDuel } from '../js/duel_view.js';
import { HAYASE_ART } from '../js/hayase_art.js';
import { decodeAsset } from '../js/pixels.js';
import { COLOR_ROLES, RIVAL_ART } from '../js/rival_art.js';
import { RIVAL_FACES, rivalFaceOnField, rollRivalFaces } from '../js/rival_faces.js';
import { rivalTeam } from '../js/rivals.js';
import { applyMatchTactic, createRoyalMatchState } from '../js/royal_match.js';
import { TEAM_NAMES } from '../js/team_colors.js';
import { YUKIMURA_ART } from '../js/yukimura_art.js';
import { HIMURO_ART } from '../js/himuro_art.js';
import { AMAGI_ART } from '../js/amagi_art.js';
import { SHISHIDOU_ART } from '../js/shishidou_art.js';
import { SCORPION_ART } from '../js/scorpion_art.js';
import { SHARK_ART } from '../js/shark_art.js';
import { MOERUO_ART } from '../js/moeruo_art.js';
import { RAU_ART } from '../js/rau_art.js';
import { MIKAGE_ART } from '../js/mikage_art.js';
import { KITOU_ART, TODOROKI_ART } from '../js/tanker_art.js';

const WIDTH = 290;
const KINDS = ['homerun', 'double', 'single', 'out', 'strikeout', 'walk'];
const draw = (pose, rivalFace, team = TEAM_NAMES[0]) => composeDuel({ ...pose, rivalFace }, WIDTH, team);
const isSame = (a, b) => Buffer.compare(Buffer.from(a.data), Buffer.from(b.data)) === 0;
const newMatch = () => {
  const state = { week: 16, team: createUniqueMembers(), items: [], morale: 50 };
  return { state, match: createRoyalMatchState(state) };
};

test('どの試合でも、9人に2種類の顔が偏らずに混ざる', () => {
  const rolls = Array.from({ length: 50 }, () => rollRivalFaces());
  for (const faces of rolls) {
    const sleepy = faces.filter((face) => face === 'sleepy').length;
    assert.equal(faces.length, 9);
    assert.ok(faces.every((face) => RIVAL_FACES.includes(face)));
    assert.ok(sleepy === 4 || sleepy === 5);
  }
  assert.ok(new Set(rolls.map((faces) => faces.join())).size > 1);
});

test('顔は選手ごとに決まり、攻撃中は捕手、守備中は打者の顔になる', () => {
  const enemyFaces = ['round', 'sleepy', 'sleepy', 'round', 'sleepy', 'round', 'round', 'sleepy', 'sleepy'];
  for (const enemyTeam of TEAM_NAMES) {
    const { players } = rivalTeam(enemyTeam);
    const catcher = players.findIndex(({ pos }) => pos === '捕');
    assert.equal(rivalFaceOnField({ enemyTeam, enemyFaces, half: 'top' }), players[catcher].look ?? enemyFaces[catcher]);
    enemyFaces.forEach((face, enemyBatterIndex) => {
      assert.equal(rivalFaceOnField({ enemyTeam, enemyFaces, half: 'bottom', enemyBatterIndex }), players[enemyBatterIndex].look ?? face);
    });
  }
});

test('顔の記録がない途中のセーブでも、顔が決まる', () => {
  for (const half of ['top', 'bottom']) assert.ok(RIVAL_FACES.includes(rivalFaceOnField({ enemyTeam: TEAM_NAMES[0], half, enemyBatterIndex: 1 })));
});

test('試合の記録と打席の記録に、相手の顔が入る', () => {
  const { state, match } = newMatch();
  assert.equal(match.enemyFaces.length, 9);
  match.half = 'top';
  match.runners = 'なし';
  match.tactics = [{ id: 'contact', name: '巧打多用', lv: 4 }];
  const expected = rivalFaceOnField(match);
  applyMatchTactic(state, match, 'contact');
  assert.equal(match.instructedPlay.rivalFace, expected);
});

test('2種類の顔は別の絵で、どのチームのどの場面でも描ける', () => {
  Object.values(RIVAL_ART).forEach(decodeAsset);
  for (const team of TEAM_NAMES) {
    for (const isOwnBatting of [true, false]) {
      assert.ok(!isSame(draw(idlePose(isOwnBatting), 'sleepy', team), draw(idlePose(isOwnBatting), 'round', team)));
      for (const face of RIVAL_FACES) for (const kind of KINDS) draw(playPose({ isOwnBatting, kind, runs: 0 }, 2300), face, team);
    }
  }
});

test('相手の絵は、目印の色を残さずチームの色に染まる', () => {
  const marks = new Set(Object.keys(COLOR_ROLES).map((color) => parseInt(color.slice(1), 16)));
  for (const team of TEAM_NAMES) {
    for (const isOwnBatting of [true, false]) {
      const { data } = draw(idlePose(isOwnBatting), 'round', team);
      for (let i = 0; i < data.length; i += 4) assert.ok(!marks.has(data[i] * 65536 + data[i + 1] * 256 + data[i + 2]));
    }
  }
});

test('早瀬だけがいつも専用の顔になり、どの場面でも、帽子なしの髪と本人の手で描ける', () => {
  const owners = TEAM_NAMES.flatMap((enemyTeam) => rivalTeam(enemyTeam).players.filter(({ look }) => look === 'hayase').map(({ name }) => [enemyTeam, name]));
  assert.deepEqual(owners, [['第二遊撃隊', '早瀬']]);
  Object.values(HAYASE_ART).forEach(decodeAsset);
  const hair = [86, 76, 68];
  const skin = [254, 220, 184];
  const has = ({ data }, color) => {
    for (let i = 0; i < data.length; i += 4) if (color.every((v, c) => data[i + c] === v)) return true;
    return false;
  };
  for (const kind of KINDS) {
    for (let ms = 0; ms <= 2900; ms += 100) {
      const pose = playPose({ isOwnBatting: false, kind, runs: 0 }, ms);
      const image = draw(pose, 'hayase');
      assert.ok(has(image, hair) && has(image, skin));
      for (const face of RIVAL_FACES) assert.ok(!has(draw(pose, face), hair));
    }
  }
});

test('雪村だけがいつも専用の顔になり、打者でも捕手でも、防寒帽と本人の手で描ける', () => {
  const owners = TEAM_NAMES.flatMap((enemyTeam) => rivalTeam(enemyTeam).players.filter(({ look }) => look === 'yukimura').map(({ name, pos }) => [enemyTeam, name, pos]));
  assert.deepEqual(owners, [['北嶺守備隊', '雪村', '捕']]);
  assert.equal(rivalFaceOnField({ enemyTeam: '北嶺守備隊', half: 'top' }), 'yukimura');
  Object.values(YUKIMURA_ART).forEach(decodeAsset);
  const fur = [218, 196, 158];
  const skin = [253, 206, 170];
  const has = ({ data }, color) => {
    for (let i = 0; i < data.length; i += 4) if (color.every((v, c) => data[i + c] === v)) return true;
    return false;
  };
  for (const isOwnBatting of [true, false]) {
    for (const kind of KINDS) {
      for (let ms = 0; ms <= 2900; ms += 290) {
        const pose = playPose({ isOwnBatting, kind, runs: 0 }, ms);
        const image = draw(pose, 'yukimura', '北嶺守備隊');
        assert.ok(has(image, fur) && has(image, skin));
        for (const face of RIVAL_FACES) assert.ok(!has(draw(pose, face, '北嶺守備隊'), fur));
      }
    }
  }
});

test('轟・鬼頭・御影・氷室・獅子堂・天城・黒サソリ・シャーク・燃エル男・ラウだけが専用の顔になり、野球帽をかぶらずに、本人の頭と手で描ける', () => {
  const owned = { todoroki: { art: TODOROKI_ART, owner: ['鉄甲連隊', '轟'] }, kitou: { art: KITOU_ART, owner: ['鉄甲連隊', '鬼頭'] }, mikage: { art: MIKAGE_ART, owner: ['近衛独立隊', '御影'] }, shishidou: { art: SHISHIDOU_ART, owner: ['帝国選抜隊', '獅子堂'] }, amagi: { art: AMAGI_ART, owner: ['帝国選抜隊', '天城'], back: ['near_head_back_amagi_rival', 'near_hand_right_amagi_rival'] }, himuro: { art: HIMURO_ART, owner: ['黒鉄大隊', '氷室'], back: ['near_head_back_himuro_rival', 'near_hand_right_himuro_rival'] },
    scorpion: { art: SCORPION_ART, owner: ['海王団', '黒サソリ'] }, shark: { art: SHARK_ART, owner: ['海王団', 'シャーク'], back: ['near_head_back_shark_rival', 'near_hand_right_shark_rival'] },
    moeruo: { art: MOERUO_ART, owner: ['灰燼特攻飛行隊', '燃エル男'], back: ['near_head_back_moeruo_rival', 'near_hand_right_moeruo_rival'] },
    rau: { art: RAU_ART, owner: ['密林義勇団', 'ラウ'], back: [] } };
  const heads = ['base', 'smirk', 'kiai', 'shock', 'cry'];
  for (const [look, { art, owner, back = [] }] of Object.entries(owned)) {
    const owners = TEAM_NAMES.flatMap((enemyTeam) => rivalTeam(enemyTeam).players.filter((player) => player.look === look).map(({ name }) => [enemyTeam, name]));
    assert.deepEqual(owners, [owner]);
    Object.values(art).forEach(decodeAsset);
    const names = [...heads.map((face) => `head_${look}_${face}_rival`), `head_side_${look}_base_rival`, `head_side_${look}_kiai_rival`, `hand_left_${look}_rival`, `hand_right_${look}_rival`, ...back];
    assert.deepEqual(Object.keys(art).sort(), names.sort());
    for (const kind of KINDS) {
      for (let ms = 0; ms <= 2900; ms += 290) {
        const pose = playPose({ isOwnBatting: false, kind, runs: 0 }, ms);
        const image = draw(pose, look, owner[0]);
        for (const face of RIVAL_FACES) assert.notDeepEqual(image.data, draw(pose, face, owner[0]).data);
      }
    }
  }
});

test('マウンドの氷室は、黒鉄大隊のときだけ、帽子なしの銀髪の後ろ姿になる', () => {
  const silver = [203, 224, 241];
  const countOf = ({ data }) => {
    let count = 0;
    for (let i = 0; i < data.length; i += 4) if (silver.every((v, c) => data[i + c] === v)) count += 1;
    return count;
  };
  const pose = playPose({ isOwnBatting: true, kind: 'out', runs: 0 }, 0);
  TEAM_NAMES.forEach((team) => assert.equal(countOf(draw(pose, RIVAL_FACES[0], team)) > 300, team === '黒鉄大隊', team));
  assert.ok(countOf(draw(playPose({ isOwnBatting: false, kind: 'out', runs: 0 }, 0), RIVAL_FACES[0], '黒鉄大隊')) < 300);
});
