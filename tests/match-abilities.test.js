import test from 'node:test';
import assert from 'node:assert/strict';
import { ABILITY_DEFS } from '../js/abilities.js';
import { battingBonus, pitchingBonus, rollConditions } from '../js/match_abilities.js';
import { applyMatchTactic, createRoyalMatchState } from '../js/royal_match.js';

const player = (name, pos, ...ids) => ({ name, pos, abilities: ids.map((id) => ABILITY_DEFS[id]) });
const scene = (over = {}) => ({ inning: 5, isScoring: false, lead: 0, tacticId: 'center', conditions: {}, suppressRed: false, ...over });
const bat = (batter, over, team = [batter]) => battingBonus({ team, batter, pitcher: null, scene: scene(over) });
const pitch = (pitcher, over, team = [pitcher]) => pitchingBonus({ team, pitcher, scene: scene(over) });

test('大砲は、強振と引っ張りのときだけ効く', () => {
  const batter = player('砲', '一', 'taihou');
  assert.equal(bat(batter, { tacticId: 'swing' }).bonus.power, 20);
  assert.equal(bat(batter, { tacticId: 'pull' }).bonus.power, 20);
  assert.equal(bat(batter).bonus.power, 0);
  assert.deepEqual(bat(batter, { tacticId: 'swing' }).labels, ['大砲']);
  assert.deepEqual(bat(batter).labels, []);
});

test('背水は、7回以降に負けているときだけ効く', () => {
  const batter = player('背', '一', 'haisui');
  assert.equal(bat(batter, { inning: 7, lead: -1 }).bonus.meet, 10);
  assert.equal(bat(batter, { inning: 7, lead: 1 }).bonus.meet, 0);
  assert.equal(bat(batter, { inning: 6, lead: -1 }).bonus.meet, 0);
});

test('士気高揚と厭戦気質は、ほかの打者にも効いて打ち消し合う', () => {
  const batter = player('打', '二');
  const up = player('士', '三', 'shiki_up');
  const down = player('厭', '一', 'ensen');
  assert.equal(bat(batter, {}, [batter, up]).bonus.meet, 5);
  assert.equal(bat(batter, {}, [batter, down]).bonus.meet, -5);
  assert.equal(bat(batter, {}, [batter, up, down]).bonus.meet, 0);
  assert.equal(bat(batter, { suppressRed: true }, [batter, up, down]).bonus.meet, 5); // 一服で弱点だけ消える
});

test('名参謀は、捕手を務めているときだけ投手の制球を上げる', () => {
  const pitcher = player('投', '投');
  assert.equal(pitch(pitcher, {}, [pitcher, player('参', '捕', 'meisanbo')]).bonus.control, 12);
  assert.equal(pitch(pitcher, {}, [pitcher, player('参', '一', 'meisanbo')]).bonus.control, 0);
  assert.equal(pitch(pitcher, {}, [player('先', '捕'), pitcher, player('参', '捕', 'meisanbo')]).bonus.control, 0);
});

test('起床難は2回まで、軽弾はいつでも、鉄壁守備は守っているあいだ効く', () => {
  const pitcher = player('泉', '投', 'neoki', 'keidan');
  assert.equal(pitch(pitcher, { inning: 2 }).bonus.control, -8);
  assert.equal(pitch(pitcher, { inning: 2 }).bonus.enemyMeet, 6);
  assert.equal(pitch(pitcher, { inning: 3 }).bonus.control, 0);
  assert.equal(pitch(pitcher, { inning: 3 }).bonus.enemyPower, 6);
  assert.deepEqual(pitch(pitcher, { inning: 2 }).labels, ['起床難']);
  assert.equal(pitch(pitcher, {}, [pitcher, player('壁', '三', 'teppeki')]).bonus.defense, 10);
});

test('調子極端の選手だけ、試合ごとの調子が決まり、一服で絶不調が消える', () => {
  const moody = player('極', '遊', 'choushi_kyokutan');
  const team = [moody, player('普', '二')];
  assert.deepEqual([0, 0.5, 0.9].map((r) => rollConditions(team, () => r)), [{ 極: 1 }, { 極: -1 }, { 極: 0 }]);
  assert.equal(bat(moody, { conditions: { 極: 1 } }).bonus.meet, 10);
  assert.deepEqual(bat(moody, { conditions: { 極: -1 } }).labels, ['絶不調']);
  assert.equal(bat(moody, { conditions: { 極: -1 }, suppressRed: true }).bonus.meet, 0);
});

function hitsAt(t, { abilities, tacticId, half = 'top', roll }) {
  const team = [{ ...player('前田', '投'), meet: 50, power: 50 }, { ...player('捕手', '捕'), abilities }];
  const state = { week: 16, morale: 50, team };
  const match = createRoyalMatchState(state);
  Object.assign(match, { half, inningNum: 7, outs: 0, runners: 'なし', batterIndex: 1, activeBuffs: [], tactics: [{ id: tacticId, lv: 4 }], score: { team: 0, enemy: 0 } });
  Object.assign(match.stamina, { team: 100, enemy: 100 });
  const rolls = [...roll];
  t.mock.method(Math, 'random', () => rolls.shift() ?? 0.5);
  applyMatchTactic(state, match, tacticId);
  t.mock.restoreAll();
  return match;
}

test('試合の結果が実際に変わり、働いた能力が文章に出る', (t) => {
  // 大砲：同じ乱数で、二塁打や単打が本塁打に変わる（0.12 は、ヤシの球場の本塁打の出やすさに合わせた境目）
  const plain = hitsAt(t, { abilities: [], tacticId: 'swing', roll: [0.25, 0.12] });
  const cannon = hitsAt(t, { abilities: [ABILITY_DEFS.taihou], tacticId: 'swing', roll: [0.25, 0.12] });
  assert.equal(plain.instructedPlay.kind, 'single');
  assert.equal(cannon.instructedPlay.kind, 'homerun');
  assert.ok(cannon.logs.at(-1).includes('【大砲】'));
});

test('調子の記録がない、前のセーブの試合も続けられる', () => {
  const state = { week: 16, morale: 50, team: [player('前田', '投'), player('堰口', '遊', 'choushi_kyokutan')] };
  const match = createRoyalMatchState(state);
  delete match.conditions;
  applyMatchTactic(state, match, 'auto_atk');
  assert.ok(match.instructedPlay);
});

test('進軍喇叭は、7回から負けているときだけ、味方全員の打撃を上げる。先頭9人にいなければ効かない', () => {
  const caller = player('平', '外', 'rappa');
  const batter = player('打', '三');
  const at = (scene, team = [batter, caller]) => battingBonus({ team, batter, pitcher: null, scene: { inning: 7, lead: -1, ...scene } });
  assert.deepEqual([at({}).bonus.meet, at({}).bonus.power, at({}).labels], [10, 10, ['進軍喇叭']]);
  [{ inning: 6 }, { lead: 0 }].forEach((scene) => assert.deepEqual([at(scene).bonus.meet, at(scene).labels], [0, []]));
  const bench = [...Array.from({ length: 9 }, () => batter), caller];
  assert.deepEqual([at({}, bench).bonus.meet, at({}, bench).labels], [0, []]);
});

test('暁ノ重砲は、3回から相手の打撃を下げる', () => {
  const pitcher = player('投', '投', 'juuhou');
  assert.equal(pitch(pitcher, { inning: 2 }).bonus.enemyPower, undefined);
  const { bonus, labels } = pitch(pitcher, { inning: 3 });
  assert.deepEqual([bonus.enemyMeet, bonus.enemyPower, labels], [-8, -12, ['暁ノ重砲']]);
});

test('冷汗三斗は、得点圏の打席と、得点圏のピンチの守りで効く', () => {
  const infielder = player('内', '遊', 'reikan');
  assert.deepEqual([bat(infielder, { isScoring: true }).bonus.meet, bat(infielder, { isScoring: true }).labels], [12, ['冷汗三斗']]);
  assert.equal(bat(infielder).bonus.meet, 0);
  const guard = (over) => pitch(player('投', '投'), over, [player('投', '投'), infielder]);
  assert.deepEqual([guard({ isScoring: true }).bonus.defense, guard({ isScoring: true }).labels], [12, ['冷汗三斗']]);
  assert.deepEqual([guard({}).bonus.defense, guard({}).labels], [0, []]);
});

test('渡洋弾は、走者がいるときだけ効く。韋駄天は、打席でも守りでもいつも効き、札は出さない', () => {
  const slugger = player('砲', '一', 'toyou');
  assert.deepEqual([bat(slugger, { hasRunner: true }).bonus.power, bat(slugger, { hasRunner: true }).labels], [18, ['渡洋弾']]);
  assert.equal(bat(slugger).bonus.power, 0);
  const runner = player('足', '遊', 'idaten');
  assert.deepEqual([bat(runner).bonus.meet, bat(runner).labels], [6, []]);
  assert.equal(pitch(player('投', '投'), {}, [player('投', '投'), runner]).bonus.defense, 12);
});

test('必ズ還ルは、3塁に走者がいるときだけ効く', () => {
  const batter = player('三', '三', 'seikan');
  const { bonus, labels } = bat(batter, { isOnThird: true });
  assert.deepEqual([bonus.meet, bonus.power, labels], [16, 10, ['必ズ還ル']]);
  assert.deepEqual([bat(batter, { isScoring: true }).bonus.meet, bat(batter).labels], [0, []]);
});

test('殿軍は、捕手のときの7回からだけ、相手の打撃を下げる', () => {
  const withKuroda = (pos, inning) => pitch(player('投', '投'), { inning }, [player('投', '投'), player('捕', pos, 'shingari')]);
  const { bonus, labels } = withKuroda('捕', 7);
  assert.deepEqual([bonus.enemyMeet, bonus.enemyPower, labels], [-10, -8, ['殿軍']]);
  [withKuroda('捕', 6), withKuroda('一', 7)].forEach((result) => assert.deepEqual([result.bonus.enemyMeet, result.labels], [undefined, []]));
});

test('起死回生は、2アウトの打席だけ効く', () => {
  const batter = player('外', '外', 'kishi');
  const { bonus, labels } = bat(batter, { outs: 2 });
  assert.deepEqual([bonus.meet, bonus.power, labels], [12, 12, ['起死回生']]);
  assert.deepEqual([0, 1].map((outs) => bat(batter, { outs }).labels), [[], []]);
});
