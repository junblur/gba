import assert from 'node:assert/strict';
import test from 'node:test';
import { createHeroAndTeam, toRank } from '../js/flow.js';
import { GENIUS_CHANCE, GOOD_CHANCE, rollTalent, WEAK_CHANCE } from '../js/talent.js';

const TIMES = 4000;
const STATS = { 投: ['control', 'staminaStat'], 遊: ['meet', 'power', 'speed', 'arm', 'defense', 'errorAvoid'] };
// 最初の1回（天才型かどうか）だけを決めて、残りは運にまかせる
const rollAs = (pos, first) => {
  const rolls = [first];
  return rollTalent(pos, () => rolls.shift() ?? Math.random());
};
const many = (pos, first) => Array.from({ length: TIMES }, () => rollAs(pos, first));
const ranksOf = (heroes, pos) => [...new Set(heroes.flatMap((hero) => STATS[pos].map((key) => toRank(hero[key]))))].sort();
const kinds = (values) => [...new Set(values)].sort();
const isGifted = ({ abilities }) => abilities.some(({ id }) => id === 'gunsen');

test('ふつうの主人公は、投手も野手も能力がG〜E。球速は132キロまで、球種と弾道も変わる', () => {
  for (const pos of ['投', '遊']) assert.deepEqual(ranksOf(many(pos, GENIUS_CHANCE), pos), ['E', 'F', 'G']);
  const pitchers = many('投', GENIUS_CHANCE);
  assert.deepEqual([Math.min(...pitchers.map(({ speedKmh }) => speedKmh)), Math.max(...pitchers.map(({ speedKmh }) => speedKmh))], [122, 132]);
  assert.ok(pitchers.every(({ breakingBalls }) => breakingBalls.length === 1 && breakingBalls[0].lv === 1));
  assert.equal(kinds(pitchers.map(({ breakingBalls }) => breakingBalls[0].name)).length, 6);
  assert.deepEqual(kinds(many('遊', GENIUS_CHANCE).map(({ trajectory }) => trajectory)), [1, 2, 3]);
  assert.ok(!pitchers.some(isGifted));
});

test('天才型は「軍扇ノ才」を持ち、能力はDまで届く。球速と変化球も少し多い', () => {
  for (const pos of ['投', '遊']) {
    const heroes = many(pos, 0);
    assert.ok(heroes.every(isGifted));
    assert.deepEqual(ranksOf(heroes, pos), ['D', 'E', 'F', 'G']);
  }
  const pitchers = many('投', 0);
  assert.ok(pitchers.every(({ speedKmh }) => speedKmh >= 130 && speedKmh <= 138));
  assert.ok(pitchers.every(({ breakingBalls: [a, b] }) => a.name !== b.name && a.lv + b.lv === 3));
});

test('まれに、レア度が丙の能力や弱点を持って始まる。役に合わないものは付かない', () => {
  for (const [pos, other] of [['投', 'batter'], ['遊', 'pitcher']]) {
    const heroes = many(pos, GENIUS_CHANCE);
    const abilities = heroes.flatMap((hero) => hero.abilities);
    assert.ok(abilities.every(({ rank, type, role }) => (rank === 'hei' || type === 'red') && role !== other));
    const share = (isIt) => heroes.filter((hero) => hero.abilities.some(isIt)).length / TIMES;
    assert.ok(Math.abs(share(({ rank }) => rank === 'hei') - GOOD_CHANCE) < 0.03);
    assert.ok(Math.abs(share(({ type }) => type === 'red') - WEAK_CHANCE) < 0.03);
  }
});

test('素質は主人公だけに重なり、ほかの隊員は変わらない', () => {
  const talent = rollAs('投', 0);
  const [hero, ...mates] = createHeroAndTeam('前田', '投', { throws: 'L', bats: 'L' }, talent);
  assert.deepEqual({ ...hero, ...talent }, hero);
  assert.deepEqual([hero.name, hero.pos, hero.throws], ['前田', '投', 'L']);
  assert.deepEqual(mates, createHeroAndTeam('前田', '投').slice(1));
});
