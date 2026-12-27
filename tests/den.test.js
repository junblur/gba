import assert from 'node:assert/strict';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { bagOf, canEnterDen, dealBoard, DEN_ONLY, finishShow, FOX, HERO_OWN, isDenKnown, leaveDen, moodOf, nextGame, openBowl, openDen, peekBag, placeBet } from '../js/den.js';
import { createHeroAndTeam, selectFront } from '../js/flow.js';
import { battingBonus, pitchingBonus } from '../js/match_abilities.js';

const start = (scene = {}) => ({ week: 60, front: 'curse', screen: 'base', luck: 5, stamina: 50, eventCounts: { well: 1, island: 1 }, eventFlags: {}, visitedFronts: ['curse'], team: createHeroAndTeam('前田', '遊'), ...scene });
const rolls = (...values) => () => values.shift() ?? 0;
const die = (face) => (face - 0.5) / 6;
const looks = (id) => ABILITY_DEFS[id].rank ?? 'weak';

test('賭場へは、井戸の話を見たあと、鬼哭島で、ツキの星が2つ以上あるときに入れる', () => {
  assert.equal(isDenKnown(start({ eventCounts: {} })), false);
  assert.equal(isDenKnown(start({ front: 'south' })), false);
  assert.deepEqual([1, 2].map((luck) => canEnterDen(start({ luck }))), [false, true]);
  assert.equal(openDen(start()).luck, 5);
});

test('盤は決まったレア度で並び、同じ能力はなく、主人公に役立つものだけ。勲章・特・隊員の固有は出ない', () => {
  for (const pos of ['遊', '投']) {
    const [hero] = createHeroAndTeam('前田', pos);
    const wrongRole = pos === '投' ? 'batter' : 'pitcher';
    for (let i = 0; i < 200; i += 1) {
      const board = dealBoard(hero);
      assert.deepEqual([3, 4, 5, 6, 8, 9, 10, 11].map((total) => looks(board[total])), ['kou', 'otsu', 'weak', 'hei', 'hei', 'weak', 'otsu', 'kou']);
      const ends = [board[2], board[12]];
      assert.ok(ends.some((id) => DEN_ONLY.includes(id)) && ends.some((id) => HERO_OWN.includes(id)));
      const ids = Object.values(board);
      assert.equal(new Set(ids).size, 10);
      ids.forEach((id) => assert.notEqual(ABILITY_DEFS[id].role, wrongRole));
    }
  }
});

test('当たれば出た目の能力が雑嚢に入り、まだ覚えない。外れと七は何もない。星は毎回1つ減る', () => {
  const play = (side, a, b) => {
    const state = openBowl(placeBet(openDen(start()), side, rolls(die(a), die(b))));
    const gained = bagOf(state).at(-1) ?? null;
    assert.equal(gained, state.den.game.abilityId);
    assert.deepEqual(state.team[0].abilities, []);
    assert.equal(state.luck, 4);
    return [moodOf(state), gained === null ? null : state.den.board[a + b] === gained];
  };
  assert.deepEqual(play('low', 1, 1), ['unique', true]);
  assert.deepEqual(play('high', 5, 6), ['hit', true]);
  assert.deepEqual(play('low', 1, 4), ['red', true]);
  assert.deepEqual(play('high', 1, 4), ['miss', null]);
  assert.deepEqual(play('low', 3, 4), ['house', null]);
});

test('1回の派遣で3勝負まで。勝負の前なら、出入りしても盤は変わらない', () => {
  const state = openDen(start());
  const { board } = state.den;
  assert.deepEqual(openDen(leaveDen(state)).den.board, board);
  for (let i = 0; i < 3; i += 1) {
    placeBet(state, 'low');
    assert.equal(leaveDen(state).screen, 'den'); // 振っている間は出られない
    const { game } = state.den;
    assert.equal(placeBet(state, 'high').den.game, game);
    nextGame(finishShow(openBowl(state)));
  }
  assert.deepEqual([state.den.played, state.luck, canEnterDen(state)], [3, 2, false]);
  leaveDen(state);
  assert.equal(leaveDen(state).screen, 'base'); // 雑嚢に中身があれば、1回目は中身を見せる
  assert.equal(canEnterDen(selectFront(state, 'curse')), true);
});

// 決まった目で、続けて勝負する
const playAll = (state, ...games) => games.reduce((now, [side, a, b]) => {
  if (now.den.game) nextGame(now);
  return finishShow(openBowl(placeBet(now, side, rolls(die(a), die(b)))));
}, state);

test('引き揚げると、雑嚢の中身を全部覚える。そのあとは、次の派遣まで入れない', () => {
  const state = playAll(openDen(start()), ['low', 1, 2], ['low', 1, 4]);
  const bag = bagOf(state);
  assert.equal(bag.length, 2);
  assert.ok(Object.values(nextGame(state).den.board).every((id) => !bag.includes(id))); // 預かり中の能力は、もう並ばない
  assert.equal(moodOf(leaveDen(state)), 'taken');
  assert.deepEqual(state.team[0].abilities.map(({ id }) => id), bag);
  assert.deepEqual([leaveDen(state).screen, canEnterDen(state), state.team[0].abilities.length], ['base', false, 2]);
  assert.equal(canEnterDen(selectFront(state, 'curse')), true);
});

test('七が出たら、雑嚢の中身だけを没収される。前から持っている能力は残る', () => {
  const state = start();
  state.team[0].abilities = [ABILITY_DEFS.heitan];
  playAll(openDen(state), ['low', 1, 2], ['high', 5, 5]);
  const held = bagOf(state);
  placeBet(nextGame(state), 'low', rolls(die(3), die(4)));
  assert.deepEqual(bagOf(state), held); // 丼をのぞくまでは、まだ雑嚢にある
  openBowl(state);
  assert.deepEqual([bagOf(state), state.den.game.seized], [[], held]);
  assert.equal(leaveDen(state).screen, 'den'); // 演出の間は出られない
  assert.equal(leaveDen(finishShow(state)).screen, 'base');
  assert.deepEqual(state.team[0].abilities.map(({ id }) => id), ['heitan']);
});

test('雑嚢の中の能力も、説明を見られる。前のセーブに雑嚢がなくても止まらない', () => {
  const state = playAll(openDen(start()), ['low', 1, 2]);
  const [id] = bagOf(state);
  assert.equal(peekBag(state, id).den.peek, id);
  assert.equal(peekBag(state, 'chouhan').den.peek, id);
  const old = start({ screen: 'den', den: { played: 1, board: { 2: null }, game: null, peek: null } });
  assert.deepEqual([bagOf(old), leaveDen(old).screen], [[], 'base']);
});

test('全部覚えても止まらず、覚えるものがない目は空になる', () => {
  const state = start();
  state.team[0].abilities = Object.values(ABILITY_DEFS);
  assert.deepEqual(Object.values(openDen(state).den.board), Array(10).fill(null));
  assert.equal(moodOf(openBowl(placeBet(state, 'low', rolls(die(1), die(1))))), 'empty');
});

test('賭場限定の能力は、決まった回だけ、打席でも登板中でも働く', () => {
  const inningsOf = (id) => {
    const hero = { name: '前田', pos: '投', abilities: [ABILITY_DEFS[id]] };
    const at = (inning) => {
      const scene = { inning, lead: 0, outs: 0, facedCount: 5 };
      const bat = battingBonus({ team: [hero], batter: hero, pitcher: hero, scene }).bonus.power ?? 0;
      const pitch = pitchingBonus({ team: [hero], pitcher: hero, scene }).bonus.enemyPower ?? 0;
      return bat !== 0 && Math.sign(bat) === -Math.sign(pitch);
    };
    return [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(at);
  };
  assert.deepEqual(['chouhan', 'itten', FOX].map(inningsOf), [[2, 4, 6, 8], [1, 6], [7]]);
});
