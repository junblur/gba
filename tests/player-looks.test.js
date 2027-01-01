import test from 'node:test';
import assert from 'node:assert/strict';
import { AKAI_ART } from '../js/akai_art.js';
import { createUniqueMembers, UNIQUE_MEMBERS } from '../js/characters.js';
import { idlePose, playPose } from '../js/duel_motion.js';
import { composeDuel } from '../js/duel_view.js';
import { GASPAR_ART } from '../js/gaspar_art.js';
import { HAYASE_OWN_ART } from '../js/hayase_art.js';
import { HIRATA_ART } from '../js/hirata_art.js';
import { KURODA_ART } from '../js/kuroda_art.js';
import { RECRUIT_ART } from '../js/recruit_art.js';
import { SAEKI_ART } from '../js/saeki_art.js';
import { WASHIO_ART } from '../js/washio_art.js';
import { TEIM_ART } from '../js/teim_art.js';
import { TOUJI_ART } from '../js/touji_art.js';
import { UNIQUE_PITCHER_ART } from '../js/unique_pitcher_art.js';
import { decodeAsset } from '../js/pixels.js';
import { lookOf, OWN_LOOK, RECRUIT_LOOK } from '../js/player_looks.js';
import { ensureBench } from '../js/bench.js';
import { STATUS_INJURED } from '../js/config.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { applyMatchTactic, createRoyalMatchState, getOwnCatcherOnField, getOwnMemberOnField } from '../js/royal_match.js';
import { UNIQUE_SHORTSTOP_ART } from '../js/unique_shortstop_art.js';
import { SOLDIER_ART } from '../js/soldier_art.js';
import { TEAM_NAMES } from '../js/team_colors.js';

const WIDTH = 290;
const SHARED_GEAR = ['near_foot_sole_own', 'near_glove_own', 'core_catch_own', 'mitt']; // 投手か捕手のとき、自軍の全員が共通の絵を使う部品
const SHARED_WITH_TEIM = SHARED_GEAR.filter((part) => part !== 'near_foot_sole_own'); // テイムは靴の裏も専用
const SHARED_UNIFORM = [...SHARED_GEAR, 'core_side_own', 'core_front_own', 'core_open_own', 'near_core_back_side_own', 'near_core_back_square_own', 'near_core_back_open_own', 'near_foot_right_own']; // 夏帽の人は、胴と、投手の靴も共通
const GLOVE_LEATHER = [168, 88, 40];
const ARMY_CLOTH = [148, 127, 59]; // 夏帽と軍服の色。自軍だけが着る
// mark は、その人の絵にしかない色（帽子の帯、日焼けした肌、金縁の眼鏡）
const LOOKS = [
  { id: 'gaspar', name: 'ガスパル', look: 'gaspar', art: GASPAR_ART, shared: SHARED_GEAR, mark: [158, 152, 58] },
  { id: 'unique_shortstop', name: '堰口', look: 'unique_shortstop', art: UNIQUE_SHORTSTOP_ART, shared: SHARED_UNIFORM, mark: [240, 161, 113] },
  { id: 'unique_pitcher', name: '泉水', look: 'unique_pitcher', art: UNIQUE_PITCHER_ART, shared: SHARED_UNIFORM, mark: [176, 126, 42] },
  { id: 'hirata', name: '平田', look: 'hirata', art: HIRATA_ART, shared: SHARED_UNIFORM, mark: [236, 150, 100] },
  { id: 'kuroda', name: '黒田', look: 'kuroda', art: KURODA_ART, shared: SHARED_UNIFORM, mark: [231, 153, 103] },
  { id: 'saeki', name: '佐伯', look: 'saeki', art: SAEKI_ART, shared: SHARED_UNIFORM, mark: [236, 157, 106] },
  { id: 'washio', name: '鷲尾', look: 'washio', art: WASHIO_ART, shared: SHARED_UNIFORM, mark: [254, 197, 147] },
  { id: 'hayase', name: '早瀬', look: 'hayase', art: HAYASE_OWN_ART, shared: SHARED_UNIFORM, mark: [86, 76, 68] }, // 帽子なしの髪。どの場面でも出る
  { id: 'teim', name: 'テイム', look: 'teim', art: TEIM_ART, shared: SHARED_WITH_TEIM, mark: [252, 198, 98] }, // 金髪。どの場面でも出る
  { id: 'touji', name: '凍司', look: 'touji', art: TOUJI_ART, shared: SHARED_WITH_TEIM, mark: [120, 98, 86] }, // 色あせた外套。どの場面でも出る
  ...[['akai_1', '赤井男'], ['akai_2', '赤井次'], ['akai_3', '赤井三']].map(([id, name]) => ({
    id, name, look: id, shared: SHARED_UNIFORM, mark: [176, 80, 46], // 赤茶の髪。三人とも同じ色
    art: Object.fromEntries(Object.entries(AKAI_ART).filter(([part]) => part.endsWith(id))),
  })),
];
const RECRUIT = { name: '補充兵', look: RECRUIT_LOOK, art: RECRUIT_ART, shared: SHARED_UNIFORM, mark: [254, 199, 149] };
const ALL_LOOKS = [...LOOKS, RECRUIT]; // 自軍だけに出る絵の全部

const hasColor = ({ data }, color) => {
  for (let i = 0; i < data.length; i += 4) if (color.every((v, c) => data[i + c] === v)) return true;
  return false;
};
const draw = (pose, ownLook, team = TEAM_NAMES[0]) => composeDuel({ ...pose, ownLook }, WIDTH, team);
const half = (image, side) => {
  const from = side === 'left' ? 0 : image.w / 2;
  const data = [];
  for (let y = 0; y < image.h; y++) data.push(...image.data.subarray((y * image.w + from) * 4, (y * image.w + from + image.w / 2) * 4));
  return { data };
};

test('専用の絵になるのは決めた人だけで、名前が同じでも id が違えば共通の絵になる', () => {
  const special = UNIQUE_MEMBERS.filter(({ id }) => lookOf(id) !== OWN_LOOK).map(({ id, name }) => ({ id, name, look: lookOf(id) }));
  const byId = (a, b) => a.id.localeCompare(b.id);
  assert.deepEqual(special.sort(byId), LOOKS.map(({ id, name, look }) => ({ id, name, look })).sort(byId));
  for (const id of ['hero', 'ガスパル', '堰口', '補充兵1', 'toString', null, undefined]) assert.equal(lookOf(id), OWN_LOOK);
});

test('補充兵は、足りない分も控えも全員が同じ絵になり、主人公は変わらない', () => {
  const { team } = ensureBench(ensureNineMembers({ team: createHeroAndTeam('前田', '遊').slice(0, 5) }));
  const recruits = team.filter(({ id }) => /^(mob|bench)_/.test(id)) /* 炊飯係も、絵は補充兵と同じ */;
  assert.equal(recruits.length, 8);
  assert.ok(recruits.every(({ id }) => lookOf(id) === RECRUIT_LOOK));
  assert.ok(team.filter((member) => !recruits.includes(member)).every(({ id }) => lookOf(id) !== RECRUIT_LOOK));
  assert.equal(lookOf(team[0].id), OWN_LOOK);
});

test('どの対戦相手でも、相手の打者・投手・捕手と、ほかの自軍の隊員に専用の絵は出ない', () => {
  for (const team of TEAM_NAMES) {
    for (const isOwnBatting of [true, false]) {
      for (const ms of [0, 1100, 1450, 1900]) {
        const image = draw(playPose({ isOwnBatting, kind: 'homerun', runs: 1 }, ms), OWN_LOOK, team);
        for (const { mark } of ALL_LOOKS) assert.ok(!hasColor(image, mark));
      }
    }
  }
});

for (const { name, look, art, shared, mark } of ALL_LOOKS) {
  test(`${name}の絵は、自軍の打者か投手の場所にだけ出る`, () => {
    for (const team of TEAM_NAMES) {
      const batting = draw(idlePose(true), look, team);
      assert.ok(hasColor(half(batting, 'right'), mark) && !hasColor(half(batting, 'left'), mark));
      const pitching = draw(idlePose(false), look, team);
      assert.ok(hasColor(half(pitching, 'left'), mark) && !hasColor(half(pitching, 'right'), mark));
    }
  });

  test(`すべての表情と結果で、${name}を描ける`, () => {
    const expected = Object.keys(SOLDIER_ART).filter((part) => !part.includes('rival') && !shared.includes(part)).map((part) => `${part.replace(/_own$/, '')}_${look}`);
    assert.deepEqual(Object.keys(art).sort(), expected.sort());
    Object.values(art).forEach(decodeAsset);
    for (const kind of ['homerun', 'double', 'single', 'out', 'strikeout', 'walk']) {
      for (const isOwnBatting of [true, false]) {
        for (let ms = 0; ms <= 2900; ms += 100) assert.ok(hasColor(draw(playPose({ isOwnBatting, kind, runs: 0 }, ms), look), mark));
      }
    }
  });

}

for (const { id, name } of LOOKS) {
  test(`${name}の打席の記録には、本人の id が入る`, () => {
    const team = structuredClone(UNIQUE_MEMBERS);
    const state = { week: 16, team, items: [], morale: 50 };
    const match = createRoyalMatchState(state);
    match.half = 'top';
    match.batterIndex = team.findIndex((member) => member.id === id);
    match.runners = 'なし';
    assert.equal(getOwnMemberOnField(state, match).id, id);
    match.tactics = [{ id: 'contact', name: '巧打多用', lv: 4 }];
    applyMatchTactic(state, match, 'contact');
    assert.equal(match.instructedPlay.ownMemberId, id);
  });
}

test('投手のグラブは全員が同じ絵で、軍服の色は相手の投手に出ない', () => {
  for (const team of TEAM_NAMES) {
    for (const look of [OWN_LOOK, ...ALL_LOOKS.map((entry) => entry.look)]) {
      assert.ok(hasColor(half(draw(idlePose(false), look, team), 'left'), GLOVE_LEATHER), look);
    }
    assert.ok(hasColor(half(draw(idlePose(false), OWN_LOOK, team), 'left'), ARMY_CLOTH));
    const rival = half(draw(idlePose(true), OWN_LOOK, team), 'left');
    assert.ok(hasColor(rival, GLOVE_LEATHER) && !hasColor(rival, ARMY_CLOTH), `${team}の投手`);
  }
});

test('捕手は黒田で、負傷中か登板中なら堰口が代わる', () => {
  const team = createUniqueMembers();
  const catcherId = (members, activePitcherName = '泉水') =>
    getOwnCatcherOnField({ team: members }, { half: 'bottom', activePitcherName })?.id;
  const change = (id, over) => team.map((member) => (member.id === id ? { ...member, ...over } : member));
  assert.equal(catcherId(team), 'kuroda');
  assert.equal(catcherId(change('kuroda', { status: STATUS_INJURED })), 'unique_shortstop');
  assert.equal(catcherId(team, '黒田'), 'unique_shortstop');
  const bothHurt = change('kuroda', { status: STATUS_INJURED }).map((member) => (member.id === 'unique_shortstop' ? { ...member, status: STATUS_INJURED } : member));
  assert.equal(catcherId(bothHurt), 'kuroda');
  assert.equal(getOwnCatcherOnField({ team }, { half: 'top' }), null);
});

test('黒田・堰口・補充兵の捕手の絵は自軍の守りだけに出て、相手の捕手には出ない', () => {
  for (const { look, mark } of ALL_LOOKS.filter((entry) => ['kuroda', 'unique_shortstop', RECRUIT_LOOK].includes(entry.look))) {
    for (const team of TEAM_NAMES) {
      const drawCatcher = (isOwnBatting) => composeDuel({ ...idlePose(isOwnBatting), catcherLook: look }, WIDTH, team);
      assert.ok(hasColor(drawCatcher(false), mark));
      assert.ok(!hasColor(drawCatcher(true), mark));
    }
  }
});
