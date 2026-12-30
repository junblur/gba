import assert from 'node:assert/strict';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { bagOf, canEnterDen, canSwitch, finishShow, foldBet, isDenKnown, leaveDen, moodOf, nextGame, openBowl, openDen, peekBag, peekCell, placeBet, stayBet, stopFirst, switchBet } from '../js/den.js';
import { answerBig, stakeBig, stakesOf } from '../js/den_big.js';
import { dealBoard, DEN_ONLY, FOX, HERO_OWN } from '../js/den_board.js';
import { createHeroAndTeam, selectFront } from '../js/flow.js';
import { battingBonus, pitchingBonus } from '../js/match_abilities.js';

const start = (scene = {}) => ({ week: 60, front: 'curse', screen: 'base', luck: 5, stamina: 50, eventCounts: { well: 1, island: 1 }, eventFlags: {}, visitedFronts: ['curse'], team: createHeroAndTeam('前田', '遊'), ...scene });
const rolls = (...values) => () => values.shift() ?? 0;
const die = (face) => (face - 0.5) / 6;
// 1つ目が止まったら、そのまま待って、出目を見る
const reveal = (state) => openBowl(stayBet(stopFirst(state)));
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
  const play = (side, a, b, gift = 0) => {
    const state = reveal(placeBet(openDen(start()), side, rolls(die(a), die(b))));
    const gained = bagOf(state).at(-1) ?? null;
    assert.equal(gained, state.den.game.abilityId);
    assert.deepEqual(state.team[0].abilities, []);
    assert.equal(state.luck, 4 + gift);
    return [moodOf(state), gained === null ? null : state.den.board[a + b] === gained];
  };
  assert.deepEqual(play('low', 1, 1, 2), ['unique', true]);
  assert.deepEqual(play('high', 5, 6), ['hit', true]);
  assert.deepEqual(play('low', 1, 4), ['red', true]);
  assert.deepEqual(play('high', 1, 4), ['miss', null]);
  assert.deepEqual(play('low', 3, 4), ['house', null]);
});

test('1回の派遣で5勝負まで。勝負の前なら、出入りしても盤は変わらない', () => {
  const state = openDen(start({ luck: 7 }));
  const { board } = state.den;
  assert.deepEqual(openDen(leaveDen(state)).den.board, board);
  for (let i = 0; i < 5; i += 1) {
    placeBet(answerBig(state, false), 'low', rolls(die(1 + i), die(2)));
    assert.equal(leaveDen(state).screen, 'den'); // 振っている間は出られない
    const { game } = state.den;
    assert.equal(placeBet(state, 'high').den.game, game);
    nextGame(finishShow(finishShow(reveal(state))));
  }
  assert.deepEqual([state.den.played, state.luck, canEnterDen(state)], [5, 3, false]);
  leaveDen(state);
  assert.equal(leaveDen(state).screen, 'base'); // 雑嚢に中身があれば、1回目は中身を見せる
  assert.equal(canEnterDen(selectFront(state, 'curse')), true);
});

// 決まった目で、続けて勝負する
// 掛け声と能力の、2つの演出を終える
const settle = (state) => finishShow(finishShow(reveal(state)));
const playAll = (state, ...games) => games.reduce((now, [side, a, b]) => {
  if (now.den.game) nextGame(now);
  return settle(placeBet(now, side, rolls(die(a), die(b))));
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
  reveal(state);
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
  assert.equal(moodOf(reveal(placeBet(state, 'low', rolls(die(1), die(1))))), 'empty');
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

// 1つ目が止まって、選ぶのを待っているところ
const halfway = (side, a, b, scene = {}) => stopFirst(placeBet(openDen(start(scene)), side, rolls(die(a), die(b))));

test('1つ目が止まると、選ぶまで進まない。その間も、盤の説明は見られる', () => {
  const state = halfway('low', 1, 1);
  assert.equal(moodOf(openBowl(state)), 'choose');
  assert.equal(leaveDen(state).screen, 'den');
  assert.equal(peekCell(state, 3).den.peek, 3);
  assert.equal(peekCell(state, 3).den.peek, null); // もう一度押すと閉じる
  assert.equal(moodOf(openBowl(stayBet(state))), 'unique');
});

test('降りると、七でも雑嚢は無事で、当たりでも何も入らない。星と1番分は戻らない', () => {
  const fold = (a, b) => {
    const state = playAll(openDen(start()), ['low', 1, 2]);
    const held = bagOf(state);
    openBowl(foldBet(stopFirst(placeBet(nextGame(state), 'low', rolls(die(a), die(b))))));
    assert.deepEqual([bagOf(state), state.den.played, state.luck], [held, 2, 3]);
    return moodOf(state);
  };
  assert.deepEqual([fold(3, 4), fold(1, 1), fold(6, 6)], ['saved', 'regret', 'folded']);
});

test('張り替えると、星1つで以下と以上が入れ替わる。1回の派遣で1度だけで、星がなければできない', () => {
  const state = halfway('low', 6, 6);
  openBowl(switchBet(state));
  assert.deepEqual([state.den.game.side, bagOf(state), state.luck], ['high', [state.den.board[12]], 4]);
  stopFirst(placeBet(nextGame(finishShow(finishShow(state))), 'low', rolls(die(6), die(6))));
  assert.equal(canSwitch(state), false);
  assert.equal(moodOf(switchBet(state)), 'choose');
  const poor = halfway('low', 6, 6, { luck: 2 });
  assert.equal(canSwitch({ ...poor, luck: 0 }), false);
});

test('平田の勘は、七でもそうでなくても、4回に3回当たる', () => {
  const smell = (b, luck) => placeBet(openDen(start()), 'low', rolls(die(3), die(b), luck)).den.game.isSmelly;
  assert.deepEqual([smell(4, 0.74), smell(4, 0.76), smell(5, 0.74), smell(5, 0.76)], [true, false, false, true]);
});

const SPILL = 0.99; // こぼれる目
const spilled = (scene = {}) => stopFirst(placeBet(openDen(start({ morale: 50, ...scene })), 'low', rolls(die(6), die(6), 0, SPILL)));

test('ゾロ目で当てると、星が1つ、ピンゾロなら2つ増える。10をこえず、外れや降りたときは増えない', () => {
  const luckAfter = (side, a, luck = 5) => openBowl(stayBet(stopFirst(placeBet(openDen(start({ luck })), side, rolls(die(a), die(a)))))).luck;
  assert.deepEqual([luckAfter('low', 1), luckAfter('low', 3), luckAfter('high', 6), luckAfter('high', 1)], [6, 5, 5, 4]);
  assert.equal(luckAfter('low', 1, 10), 10);
  assert.equal(openBowl(foldBet(halfway('low', 1, 1))).luck, 4);
});

test('ゾロ目の演出は、掛け声、能力の順に2つ続く', () => {
  const state = openBowl(stayBet(halfway('low', 2, 2)));
  assert.deepEqual([state.den.game.isCalling, state.den.game.isShowing], [true, true]);
  finishShow(state);
  assert.deepEqual([state.den.game.isCalling, state.den.game.isShowing], [false, true]);
  assert.equal(finishShow(state).den.game.isShowing, false);
});

test('こぼれたら、星・張り替え・1番分が戻り、雑嚢も盤もそのままで、士気だけ2下がる', () => {
  const state = spilled();
  const { board } = state.den;
  openBowl(switchBet(state));
  assert.deepEqual([moodOf(state), state.luck, state.morale, state.den.played, state.den.hasSwitched, bagOf(state)], ['spill', 5, 48, 0, false, []]);
  nextGame(finishShow(state));
  assert.deepEqual([state.den.game, state.den.board], [null, board]);
  assert.equal(placeBet(state, 'low', rolls(die(6), die(6), 0, SPILL)).den.game.isSpilled, false); // 1回の派遣で1度だけ
});

test('降りたときはこぼれず、出入りしても、もう一度はこぼれない。無料の1勝負は無料のまま', () => {
  assert.equal(moodOf(openBowl(foldBet(spilled()))), 'folded');
  const state = spilled();
  openDen(leaveDen(finishShow(openBowl(stayBet(state)))));
  assert.equal(placeBet(state, 'low', rolls(die(6), die(6), 0, SPILL)).den.game.isSpilled, false);
  const free = start({ luck: 0, morale: 1, den: { played: 0, isFree: true } });
  openBowl(stayBet(stopFirst(placeBet(openDen(free), 'low', rolls(die(6), die(6), 0, SPILL)))));
  assert.deepEqual([free.luck, free.morale, free.den.isFree, free.den.played], [0, 0, true, 0]);
});

const SEVEN = ['low', 3, 4];
const bagItem = (id, qty = 1) => ({ id, qty });

test('雑嚢が空で7が出ると、狐が握り飯、なければ作物を1つ食べる。どちらもなければ食糧が3減る。士気は減らない', () => {
  const eat = (scene) => {
    const state = playAll(openDen(start({ food: 10, morale: 50, ...scene })), SEVEN);
    assert.equal(state.morale, 50);
    return [state.den.game.snack, state.items ?? [], state.food];
  };
  assert.deepEqual(eat({ items: [bagItem('field_crop'), bagItem('onigiri', 2)] }), [{ kind: 'onigiri' }, [bagItem('field_crop'), bagItem('onigiri')], 10]);
  assert.deepEqual(eat({ items: [bagItem('field_crop')] }), [{ kind: 'field_crop' }, [], 10]);
  assert.deepEqual(eat({ items: [bagItem('rat'), bagItem('coconut')] }), [{ kind: 'food', food: 3, isRefusing: true }, [bagItem('rat'), bagItem('coconut')], 7]);
  assert.deepEqual(eat({ items: [], food: 2 }), [{ kind: 'food', food: 2, isRefusing: false }, [], 0]);
  assert.deepEqual(eat({ items: [], food: 0 }), [null, [], 0]);
});

test('つまみ食いは1回の派遣で1度だけ。雑嚢に中身があるときと、降りたときは起きない', () => {
  const items = [bagItem('onigiri', 3)];
  const state = playAll(openDen(start({ items })), SEVEN, SEVEN);
  assert.deepEqual([state.den.game.snack, state.items], [{ kind: 'full' }, [bagItem('onigiri', 2)]]);
  const seized = playAll(openDen(start({ items })), ['high', 6, 5], SEVEN);
  assert.deepEqual([seized.den.game.snack, seized.den.game.seized.length, seized.items], [null, 1, items]);
  const folded = openBowl(foldBet(stopFirst(placeBet(openDen(start({ items })), 'low', rolls(die(3), die(4))))));
  assert.deepEqual([folded.den.game.snack, folded.items], [null, items]);
});

test('総取りの演出のあとに、つまみ食いの演出が続く。満腹なら続かない', () => {
  const state = reveal(placeBet(openDen(start({ items: [bagItem('onigiri')] })), 'low', rolls(die(3), die(4))));
  assert.deepEqual([state.den.game.isShowing, Boolean(state.den.game.isSnacking)], [true, false]);
  finishShow(state);
  assert.deepEqual([state.den.game.isShowing, state.den.game.isSnacking], [true, true]);
  assert.equal(finishShow(state).den.game.isShowing, false);
  nextGame(state);
  assert.equal(finishShow(reveal(placeBet(state, 'low', rolls(die(3), die(4))))).den.game.isShowing, false);
});

// 4番を終えて、雑嚢に bag を持ち、5番目に進むところ
const beforeLast = (bag, scene = {}) => {
  const state = openDen(start({ morale: 50, ...scene }));
  state.den = { ...state.den, played: 3, bag };
  return nextGame(finishShow(reveal(placeBet(state, 'high', rolls(die(1), die(2))))));
};
const [HEI_ID, OTSU_ID, KOU_ID] = ['hei', 'otsu', 'kou'].map((rank) => Object.values(ABILITY_DEFS).find((def) => def.rank === rank && def.role === 'both').id);
const bigGame = (bag, stake, scene) => stakeBig(answerBig(beforeLast(bag, scene), true), stake);

test('大勝負は、5番目で、賭けられる能力があるときだけ。弱点と固有は賭けられず、断ればふつうの5番目になる', () => {
  const state = beforeLast([HEI_ID, FOX, DEN_ONLY[0]]);
  assert.deepEqual([moodOf(state), stakesOf(state)], ['dare', [HEI_ID]]);
  assert.equal(placeBet(state, 'low').den.game, null); // 決めるまで張れない
  assert.equal(moodOf(answerBig(state, false)), 'bet');
  assert.equal(moodOf(beforeLast([FOX, DEN_ONLY[0]])), 'bet');
  const third = openDen(start());
  third.den = { ...third.den, played: 2, bag: [HEI_ID] };
  assert.equal(moodOf(nextGame(finishShow(reveal(placeBet(third, 'high', rolls(die(1), die(2))))))), 'bet');
  const picking = answerBig(beforeLast([HEI_ID, FOX]), true);
  assert.equal(moodOf(stakeBig(picking, FOX)), 'pick');
  assert.equal(moodOf(stakeBig(picking, HEI_ID)), 'bet');
});

test('大勝負に当たると、賭けた能力が1段上に変わる。盤の能力はもらえない', () => {
  [[HEI_ID, 'otsu'], [OTSU_ID, 'kou'], [KOU_ID, 'unique']].forEach(([stake, rank]) => {
    const state = settle(placeBet(bigGame([FOX, stake], stake), 'low', rolls(die(1), die(3))));
    const [kept, raised] = bagOf(state);
    assert.deepEqual([bagOf(state).length, kept, looks(raised), state.den.game.abilityId], [2, FOX, rank, raised]);
  });
  const switched = openBowl(switchBet(stopFirst(placeBet(bigGame([HEI_ID], HEI_ID), 'high', rolls(die(1), die(3))))));
  assert.equal(looks(bagOf(switched)[0]), 'otsu');
});

test('大勝負に外れるか降りると、賭けた能力だけ失う。7なら全部没収され、こぼれたら戻る', () => {
  const bag = [FOX, HEI_ID];
  const lost = reveal(placeBet(bigGame(bag, HEI_ID), 'high', rolls(die(1), die(3))));
  assert.deepEqual([bagOf(lost), lost.den.game.isLost, lost.den.game.isShowing], [[FOX], true, true]);
  assert.deepEqual(bagOf(openBowl(foldBet(stopFirst(placeBet(bigGame(bag, HEI_ID), 'low', rolls(die(3), die(4))))))), [FOX]);
  assert.deepEqual(bagOf(reveal(placeBet(bigGame(bag, HEI_ID), 'low', rolls(die(3), die(4))))), []);
  const redo = reveal(placeBet(bigGame(bag, HEI_ID), 'low', rolls(die(1), die(3), 0, SPILL)));
  assert.deepEqual(bagOf(redo), bag);
  assert.equal(moodOf(nextGame(finishShow(redo))), 'dare');
});

test('大勝負に賭けたあとでも、張る前なら、全部持って引き揚げられる', () => {
  assert.deepEqual(leaveDen(bigGame([HEI_ID, KOU_ID], KOU_ID)).den.taken, [HEI_ID, KOU_ID]);
});
