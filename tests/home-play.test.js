import assert from 'node:assert/strict';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { bendRunning } from '../js/ability_moments.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { playHit } from '../js/hit_play.js';
import { createTacticPlay } from '../js/home_order.js';
import { composeHomePlay, HOME_MS } from '../js/home_play.js';
import { homeRate, isAskedHome, isTriple, rateText, runHome } from '../js/home_rules.js';
import { cuesOf } from '../js/match_cues.js';
import { rollError } from '../js/fielding_skill.js';
import { createRng } from '../js/rng.js';
import { createPlayTimeline } from '../js/match_scene.js';
import { createRoyalMatchState } from '../js/royal_match.js';

const guards = (arm, defense) => [...['外', '外', '外'].map((pos) => ({ pos, arm, defense })), { pos: '捕', arm: 50, defense }];
const base = { speed: 50, fielders: guards(50, 50), outs: 0, score: 0.5, depth: 0.5 };
const rate = (over) => homeRate({ ...base, ...over });

test('生還できる割合は、走力が高いほど上がり、相手の肩力と守備が高いほど下がる', () => {
  assert.ok(rate({ speed: 80 }) > rate() && rate() > rate({ speed: 20 }));
  assert.ok(rate({ fielders: guards(20, 50) }) > rate() && rate() > rate({ fielders: guards(80, 50) }));
  assert.ok(rate({ fielders: guards(50, 20) }) > rate() && rate() > rate({ fielders: guards(50, 80) }));
  assert.ok(rate({ outs: 2 }) > rate() && rate({ depth: 1 }) > rate({ depth: 0 }));
  assert.ok(rate({ speed: 999 }) <= 0.96 && rate({ speed: -999 }) >= 0.08);
});

test('走塁の能力で、成功率が変わる', () => {
  const withSkill = (id) => rate({ score: bendRunning({ dp: 1, score: 0.5 }, { runner: { abilities: id ? [ABILITY_DEFS[id]] : [] } }).score });
  assert.ok(withSkill('one_breath') > withSkill('force_through') && withSkill('force_through') > withSkill() && withSkill() > withSkill('hesitant'));
});

test('送球のうまい外野手がいると刺しやすく、へたなら刺しにくい', () => {
  const withAim = (id) => rate({ fielders: guards(50, 50).map((member, i) => (i === 0 ? { ...member, abilities: [ABILITY_DEFS[id]] } : member)) });
  assert.ok(withAim('gun_sight') < rate() && rate() < withAim('off_sight'));
  const wilds = (id) => {
    const { next } = createRng(5);
    const team = [{ name: '甲', pos: '遊', arm: 50, errorAvoid: 10, abilities: id ? [ABILITY_DEFS[id]] : [] }];
    return Array.from({ length: 6000 }, () => rollError(team, next)?.kind).filter((kind) => kind === 'wild').length;
  };
  assert.ok(wilds('gun_sight') < wilds() * 0.6 && wilds('off_sight') > wilds() * 1.3);
});

test('自分で決めれば、そのとおりに走る。決めなければ、割合が高いときだけ走る', () => {
  assert.deepEqual([runHome(0.2, { choice: true }, () => 0).isGoing, runHome(0.9, { choice: false }, () => 0).isGoing], [true, false]);
  assert.deepEqual([0.59, 0.61].map((value) => runHome(value, {}, () => 0).isGoing), [false, true]);
  assert.deepEqual([runHome(0.5, { choice: true }, () => 0.49).isSafe, runHome(0.5, { choice: true }, () => 0.51).isSafe], [true, false]);
  assert.deepEqual([0.72, 0.99, 0.01].map(rateText), ['成功は七割ほど', '成功は九割ほど', '成功は一割ほど']);
});

test('きくのは、自分の攻撃の、7回からの接戦か、主人公が関わるときだけ', () => {
  const m = (over) => ({ half: 'top', inningNum: 3, score: { team: 0, enemy: 0 }, ...over });
  assert.deepEqual([isAskedHome(m(), ['a']), isAskedHome(m(), ['hero']), isAskedHome(m({ inningNum: 7 }), ['a']), isAskedHome(m({ inningNum: 7, score: { team: 5, enemy: 0 } }), ['a']), isAskedHome(m({ half: 'bottom' }), ['hero'])], [false, true, true, false, false]);
});

const hit = (over = {}, rolls = []) => {
  const queue = [...rolls];
  return playHit({ half: 'top', inningNum: 3, outs: 1, score: { team: 0, enemy: 0 }, ...over.m }, {
    bases: [false, true, false], names: [null, '走者', null], odds: { double: 0.2, score: 0.5 }, homerRate: 0.1, fielders: guards(50, 50), speed: 50, runSpeed: 50, batterName: '打者', ids: [], ...over,
  }, () => queue.shift() ?? 0.5);
};
test('本塁で憤死すれば1つアウトが増え、止まれば三塁に残る', () => {
  const out = hit({ m: { homeChoice: true } }, [0.9, 0.9, 0.5, 0.99]);
  assert.deepEqual([out.kind, out.label, out.runs, out.outs, out.runners], ['single', '本塁憤死', 0, 1, '1塁']);
  const safe = hit({ m: { homeChoice: true } }, [0.9, 0.9, 0.5, 0]);
  assert.deepEqual([safe.label, safe.runs, safe.outs, safe.runners], ['', 1, 0, '1塁']);
  const held = hit({ m: { homeChoice: false, inningNum: 8 } }, [0.9, 0.9, 0.5, 0]);
  assert.deepEqual([held.runs, held.outs, held.home.isShown], [0, 0, false]);
  assert.match(held.runners, /1.*3/);
});

test('三塁打は、足が速いほど出やすく、走者は全員帰る', () => {
  assert.deepEqual([isTriple(90, () => 0.25), isTriple(40, () => 0.25)], [true, false]);
  const triple = hit({ bases: [true, true, true] }, [0.9, 0.1, 0]);
  assert.deepEqual([triple.kind, triple.runs, triple.runners], ['triple', 3, '3塁']);
});

const forms = { batter: { stance: 'square', method: 'normal', swing: 'normal', routine: 'none' }, pitcher: { arm: 'over', routine: 'none' } };
const playOf = (isSafe, over = {}) => ({
  kind: 'single', runs: Number(isSafe), label: isSafe ? '' : '本塁憤死', isGood: isSafe, batterName: '打者', pitches: [], forms, isOwnBatting: true, lastPitch: { type: null, kmh: 130 },
  home: { name: '走者', runnerId: 'kuroda', rivalFace: 'round', isSafe, isShown: true, isGoing: true, rate: 0.6 },
  field: { shift: 'normal', tendency: 'normal', trajectory: 2, before: [false, true, false], after: [true, false, false], outsBefore: 1, outs: Number(!isSafe), outAt: isSafe ? null : 1, roll: [0.5, 0.5, 0.5], home: { isSafe, isShown: true }, ...(isSafe ? {} : { isCutHome: true }) }, ...over,
});
test('大写しをはさんでも、守りの映像の時刻は前に戻らず、三塁を回るのは大写しより前', () => {
  for (const isSafe of [true, false]) for (const roll of [[0.1, 0.1, 0.1], [0.5, 0.5, 0.5], [0.9, 0.9, 0.9]]) {
    const play = playOf(isSafe);
    play.field.roll = roll;
    const line = createPlayTimeline(play);
    assert.ok(line.homeAskMs < line.clashAtMs && line.clashAtMs + HOME_MS < line.durationMs && line.resultMs > line.clashAtMs + HOME_MS);
    let last = -1;
    let clashes = 0;
    for (let ms = line.fieldMs; ms < line.durationMs; ms += 16) {
      const pose = line.poseAt(ms);
      if (pose.clash) clashes += 1;
      if (!pose.field) continue;
      assert.ok(pose.field.ms >= last - 0.001);
      last = pose.field.ms;
    }
    assert.ok(clashes > 100);
    assert.ok(cuesOf(play, line).every(({ atMs }) => Number.isFinite(atMs)));
  }
  for (const isSafe of [true, false]) for (const ms of [0, 700, 1000, 1500, 1800, 3200]) assert.equal(composeHomePlay({ runnerLook: 'own', catcherLook: null, rivalFace: 'round', isSafe, enemyTeam: '黒鉄大隊' }, ms, 160).w, 160);
});

test('本当の試合で、きかれてから答えると、同じ打席の続きになる', () => {
  let asked = 0;
  for (let i = 0; i < 2000 && asked < 12; i++) {
    const state = ensureNineMembers({ week: 40, morale: 50, luck: 4, food: 50, stamina: 80, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
    const m = createRoyalMatchState(state);
    state.royalMatch = Object.assign(m, { half: 'top', inning: '8回表', inningNum: 8, outs: 0, score: { team: 2, enemy: 2 }, runners: '2塁', runnerNames: [null, '平田', null], needsIntervention: true });
    let preview = null;
    const player = createTacticPlay({ getState: () => state, ask: (play) => { preview = play; } });
    const before = JSON.stringify(m);
    const first = player.start({ tacticId: 'swing' });
    if (first || preview.home.guard) continue; // 打者の欲張リ走塁は、extra-base.test.js で確かめる
    asked += 1;
    assert.equal(JSON.stringify(m), before); // 答えるまで、試合は進まない
    const isGoing = asked % 2 === 0;
    const play = player.answer(isGoing);
    assert.deepEqual([play.kind, play.field.roll, play.home.isGoing, play.isHomeChosen, player.isAsking()], ['single', preview.field.roll, isGoing, true, false]);
    if (!isGoing) assert.equal(play.runs, 0);
    assert.equal(m.homeChoice, undefined);
  }
  assert.ok(asked >= 6, `${asked}回`);
});
