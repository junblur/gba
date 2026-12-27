import assert from 'node:assert/strict';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { ensureBench } from '../js/bench.js';
import { createHayase, createTeim, createTouji, createWashio, UNIQUE_MEMBERS } from '../js/characters.js';
import { bytesToB64Url, b64UrlToBytes, crc32 } from '../js/codec.js';
import { ALL_BREAKING_BALLS, createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { autoLineup } from '../js/lineup.js';
import { FORM_CHOICES } from '../js/player_forms.js';
import { ABILITY_IDS, BALL_NAMES, decodeTeam, encodeTeam, FORMS, MEMBER_IDS } from '../js/team_code.js';

const cleared = (name = '前田', pos = '投') => {
  const state = ensureBench(ensureNineMembers({ team: createHeroAndTeam(name, pos, { throws: 'L', bats: 'S' }) }));
  const team = [...state.team, createWashio(name), createHayase(name), createTeim(name), createTouji(name)]
    .map((member) => (member.id === 'hero' ? { ...member, method: 'flamingo', subPos: ['外', '一'], abilities: [ABILITY_DEFS.kunshou, ABILITY_DEFS.zengun] } : member));
  return { team, savedLineup: autoLineup(team) };
};
const statsOf = ({ name, pos, meet, power, speed, arm, defense, errorAvoid, speedKmh, control, staminaStat, breakingBalls, abilities }) => ({
  name, pos, meet, power, speed, arm, defense, errorAvoid, speedKmh, control, staminaStat, breakingBalls, abilities: abilities.map(({ id }) => id),
});
// 中身を書きかえ、検査の数値も付け直した合言葉（改造のまね）
function tamper(code, change) {
  const bytes = change([...b64UrlToBytes(code.slice(4)).slice(0, -4)]);
  const check = crc32(Uint8Array.from(bytes));
  return `HK1.${bytesToB64Url(Uint8Array.from([...bytes, check >>> 24, (check >>> 16) & 255, (check >>> 8) & 255, check & 255]))}`;
}

test('番号の表に、いまの隊員・特殊能力・変化球・フォームが全部ある', () => {
  assert.deepEqual(Object.keys(ABILITY_DEFS).filter((id) => !ABILITY_IDS.includes(id)), []);
  assert.deepEqual(ALL_BREAKING_BALLS.map(({ name }) => name).filter((name) => !BALL_NAMES.includes(name)), []);
  assert.deepEqual(UNIQUE_MEMBERS.map(({ id }) => id).filter((id) => !MEMBER_IDS.includes(id)), []);
  const forms = Object.fromEntries(FORMS);
  for (const [key, choices] of Object.entries(FORM_CHOICES)) assert.deepEqual(Object.keys(choices).filter((id) => !forms[key].includes(id)), []);
});

test('合言葉にして戻すと、名前・能力・オーダー・フォームが同じになる', () => {
  for (const pos of ['投', '遊']) {
    const { team, savedLineup } = cleared('前田', pos);
    const back = decodeTeam(encodeTeam({ team, savedLineup }));
    assert.equal(back.ok, true);
    assert.equal(back.name, '前田隊');
    assert.equal(back.team[0].id, 'hero');
    assert.deepEqual([back.team[0].throws, back.team[0].bats, back.team[0].method, back.team[0].subPos], ['L', 'S', 'flamingo', ['一', '外']]);
    assert.equal(back.team.length, team.length);
    for (const member of team) assert.deepEqual(statsOf(back.team.find(({ name }) => name === member.name)), statsOf(member));
    const names = ({ order, positions }, members) => order.map((id) => [members.find((member) => member.id === id).name, positions[id]]);
    assert.deepEqual(names(back.lineup, back.team), names(savedLineup, team));
  }
});

test('主人公が隊員と同じ苗字でも、改行や空白が混ざっても読める', () => {
  const code = encodeTeam(cleared('平田'));
  const back = decodeTeam(` ${code.slice(0, 40)}\n${code.slice(40)}　`);
  assert.equal(back.ok, true);
  assert.equal(back.team.find(({ id }) => id === 'hirata').name, '平田圭');
});

test('空・別の文字列・途中で切れた・1文字違う合言葉は断る', () => {
  const code = encodeTeam(cleared());
  const swapped = code.slice(0, 50) + (code[50] === 'A' ? 'B' : 'A') + code.slice(51);
  for (const text of ['', null, 'こんにちは', 'HK1.', code.slice(0, -5), swapped, 'A'.repeat(5000)]) {
    const result = decodeTeam(text);
    assert.equal(result.ok, false);
    assert.ok(result.message);
  }
});

test('検査を通るように改造しても、危ない名前・ありえない数値・余分な中身は断る', () => {
  const code = encodeTeam(cleared('ABCDEFG'));
  assert.equal(decodeTeam(tamper(code, (bytes) => bytes)).ok, true);
  const rename = (name) => tamper(code, (bytes) => [name.length, ...new TextEncoder().encode(name), ...bytes.slice(1 + bytes[0])]);
  for (const name of ['<b>x</b>', '"onload', "a'b", 'a&b', ' 前']) assert.equal(decodeTeam(rename(name)).ok, false, name);
  assert.equal(decodeTeam(tamper(code, (bytes) => [...bytes, 0])).ok, false);
  assert.equal(decodeTeam(tamper(code, (bytes) => bytes.slice(0, -3))).ok, false);
  for (let at = 0; at < 120; at += 1) {
    const result = decodeTeam(tamper(code, (bytes) => bytes.map((byte, i) => (i === at ? 255 : byte))));
    if (result.ok) for (const member of result.team) for (const key of ['meet', 'power', 'control']) assert.ok((member[key] ?? 1) <= 100);
  }
});
