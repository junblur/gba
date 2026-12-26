import assert from 'node:assert/strict';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { canEnterDen, dealBoard, DEN_ONLY, FOX, HERO_OWN, isDenKnown, leaveDen, moodOf, nextGame, openBowl, openDen, placeBet } from '../js/den.js';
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

test('当たれば出た目の能力を覚え、赤い目なら弱点が付く。外れと七は何もない。星は毎回1つ減る', () => {
  const play = (side, a, b) => {
    const state = openBowl(placeBet(openDen(start()), side, rolls(die(a), die(b))));
    const gained = state.team[0].abilities.at(-1)?.id ?? null;
    assert.equal(gained, state.den.game.abilityId);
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
    nextGame(openBowl(state));
  }
  assert.deepEqual([state.den.played, state.luck, canEnterDen(state)], [3, 2, false]);
  assert.equal(leaveDen(state).screen, 'base');
  assert.equal(canEnterDen(selectFront(state, 'curse')), true);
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
