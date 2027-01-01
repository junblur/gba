import assert from 'node:assert/strict';
import test from 'node:test';
import { BOWL_MESSAGES, BOWL_MOVES } from '../js/bowl_skills.js';
import { canMessage, canTool, counter, frontOf, newFight, nextTurn, patchMate, RULES, specialHit, strike, swap, timesOf, toStageTwo, trade, tradeKind, useMessage, useMove, useTool } from '../js/bowl_rules.js';

const dice = (...faces) => { let n = 0; return () => (faces[n++ % faces.length] - 0.5) / 6; }; // 決めた目を、順に出す
const CARDS = [{ name: '守', num: 2, role: 'guard' }, { name: '並', num: 5, role: 'plain' }, { name: '撃', num: 8, role: 'heavy' }, { name: '山', num: 6, role: 'plain' }].map((card, key) => ({ ...card, key })); // 乱数がいつも同じ値なら、この順に配られ、「山」が1枚残る
const [GUARD, PLAIN, HEAVY] = [0, 1, 2];
const mate = (id, over = {}) => ({
  id, name: id, max: 30, hp: 30, arm: { name: '長打', way: null, lv: 3, isBall: false }, sharp: 0, deck: CARDS, lines: [], move: 'resolve', msg: 'shout', hasMove: true, hasMsg: true, ...over,
});
const fightOf = ({ front = {}, tools = [], luck = 0, ...over } = {}) => ({ ...newFight({ team: [mate('hero', front), mate('a'), mate('b'), mate('c')], tools, luck }, dice(3)), ...over });
const stageTwo = (over) => ({ ...fightOf(over), stage: 'two', boss: RULES.stages.two.boss });
const waited = { card: CARDS[PLAIN], missed: false, times: 1 };

test('二つの合計で、倍率が決まる', () => {
  assert.deepEqual([2, 3, 5, 6, 7, 8, 9, 10, 12].map(timesOf), [0, 1, 1, 2, 7, 2, 2, 3, 3]);
});

test('痛手は「札 × 倍率 ＋ 球か打の強さ」。一撃の札は、三〜五で空振り、落ちる球なら当たる', () => {
  assert.equal(strike(fightOf(), PLAIN, dice(4, 4)).damage, 5 * 2 + 3);
  assert.equal(strike(fightOf(), HEAVY, dice(3, 4)).damage, 8 * 7 + 3);
  assert.deepEqual([strike(fightOf(), HEAVY, dice(1, 3)).missed, strike(fightOf(), HEAVY, dice(1, 3)).damage], [true, 0]);
  assert.equal(strike(fightOf({ front: { arm: { name: '沈む球', way: 'drop', lv: 4, isBall: true } } }), HEAVY, dice(1, 3)).damage, 8 + 4);
  assert.equal(strike(fightOf(), PLAIN, dice(1, 1)).missed, true);
});

test('外れたら、ツキ3につき1回だけ、ひとりでに振り直す', () => {
  const hit = strike(fightOf({ luck: 5 }), HEAVY, dice(1, 3, 4, 4));
  assert.deepEqual([hit.first.dice, hit.dice, hit.missed, hit.fight.rerolls], [[1, 3], [4, 4], false, 0]);
  assert.equal(strike(fightOf({ luck: 2 }), HEAVY, dice(1, 3, 4, 4)).missed, true);
  assert.equal(fightOf({ luck: 10 }).rerolls, 3);
});

test('二面でこちらが二と二を出すと、外れて前衛が5の痛手。振り直しも効かず、倒れはしない。一面では、ただの一倍', () => {
  const cursed = strike(stageTwo({ luck: 6 }), PLAIN, dice(2, 2));
  assert.deepEqual([cursed.isCursed, cursed.missed, cursed.first, cursed.curse, frontOf(cursed.fight).hp, cursed.fight.rerolls], [true, true, null, RULES.twins, 30 - RULES.twins, 2]);
  assert.equal(strike({ ...stageTwo(), on: ['sure'] }, PLAIN, dice(2, 2)).missed, true);
  assert.equal(frontOf(strike(stageTwo({ front: { hp: 3 } }), PLAIN, dice(2, 2)).fight).hp, 1);
  const calm = strike(fightOf(), PLAIN, dice(2, 2));
  assert.deepEqual([calm.isCursed, calm.damage, frontOf(calm.fight).hp], [false, 5 + 3, 30]);
});

test('三つ振ると、いちばんよい2つを使い、残りの番号が分かる', () => {
  const act = (fight, ...faces) => { const { dice: used, faces: all, spareAt } = strike({ ...fight, on: ['three'] }, PLAIN, dice(...faces)).last; return [used, all, spareAt]; };
  assert.deepEqual(act(fightOf(), 1, 3, 4), [[3, 4], [1, 3, 4], 0]);
  assert.deepEqual(act(stageTwo(), 2, 2, 1), [[2, 1], [2, 2, 1], 1]); // 二と二は、選ばない
});

test('控えの能力は、二面で当たったときだけ、まれに倍率へ乗る。七と外れには乗らず、6倍まで', () => {
  const deck = CARDS.map((card) => ({ ...card, icon: 1, lift: 3 }));
  const withDeck = (fight) => ({ ...fight, team: fight.team.map((one, n) => (n ? { ...one, deck } : one)) });
  const roll = (a, b, chance) => { const list = [(a - 0.5) / 6, (b - 0.5) / 6, chance, 0, 0]; return () => list.shift() ?? 0; };
  const act = (fight, a, b, chance = 0) => strike(withDeck(fight), PLAIN, roll(a, b, chance));
  assert.deepEqual([act(stageTwo(), 4, 4).own, act(stageTwo(), 4, 4).times, act(stageTwo(), 4, 4).assist.index], [2, 5, 1]);
  assert.equal(act(stageTwo(), 6, 6).times, RULES.maxTimes);
  assert.deepEqual([act(stageTwo(), 3, 4).assist, act(stageTwo(), 1, 1).assist, act(fightOf(), 4, 4).assist, act(stageTwo(), 4, 4, 0.9).assist], [null, null, null, null]);
  const alone = { ...stageTwo(), team: stageTwo().team.map((one, n) => (n ? { ...one, hp: 0 } : one)) };
  assert.equal(act(alone, 4, 4).assist, null);
});

test('二の目は、一面では何も起きず、二面では必殺になる。守りの札なら半分', () => {
  const quiet = counter(fightOf(), waited, dice(2, 4));
  assert.deepEqual([quiet.isQuiet, quiet.damage], [true, 0]);
  const keen = counter(stageTwo(), waited, dice(2, 4));
  assert.deepEqual([keen.isSpecial, keen.damage], [true, RULES.stages.two.two]);
  assert.equal(counter(stageTwo(), { ...waited, card: CARDS[GUARD] }, dice(2, 4)).damage, Math.round(RULES.stages.two.two / 2));
  assert.ok(specialHit(stageTwo(), true) > specialHit(stageTwo(), false));
});

test('敵の七は、狐がはね返す。二と五の七も、必殺にはならない', () => {
  const fox = counter(stageTwo(), waited, dice(2, 5));
  assert.deepEqual([fox.isFox, fox.isSpecial, fox.damage, fox.fight.boss], [true, false, 0, RULES.stages.two.boss - RULES.foxBack]);
});

test('キレは二の目を1回はじき、使うと減る', () => {
  const foe = counter(stageTwo({ front: { sharp: 1 } }), waited, dice(2, 4, 4, 4));
  assert.deepEqual([foe.first, foe.dice, foe.isSpecial, frontOf(foe.fight).sharp], [[2, 4], [4, 4], false, 0]);
});

test('交代・固有・伝令・道具は、1ターンに1つ。自分から替えると、次の痛手が半分', () => {
  const swapped = swap(fightOf(), 1, dice(3));
  assert.deepEqual([swapped.front, swapped.hasActed], [1, true]);
  assert.equal(counter(swapped, waited, dice(4, 4)).damage, RULES.stages.one.attack); // 2倍の半分
  const forced = swap(fightOf(), 1, dice(3), true);
  assert.deepEqual([forced.hasActed, forced.on], [false, []]);
  assert.equal(useMove(fightOf(), dice(3)).hasActed, true);
  assert.equal(useMessage(fightOf(), 1, dice(3)).hasActed, true);
  assert.equal(useTool(fightOf({ tools: ['tobacco'] }), 0, dice(3)).hasActed, true);
  assert.equal(nextTurn(swapped, dice(3)).hasActed, false);
});

test('「次に受ける痛手が半分」は、受けるまで残る。守りと重なると4分の1。「一段上がる」は、七では減らない', () => {
  const ready = { ...stageTwo(), on: ['halve', 'lift'] };
  assert.ok(counter(ready, waited, dice(3, 4)).fight.on.includes('halve'));
  const both = counter(ready, { ...waited, card: CARDS[GUARD] }, dice(4, 4));
  assert.deepEqual([both.share, both.damage, both.fight.on.includes('halve')], [0.25, Math.round(RULES.stages.two.attack * 2 / 4), false]);
  assert.deepEqual([strike(ready, PLAIN, dice(3, 4)).fight.on.includes('lift'), strike(ready, PLAIN, dice(4, 4)).fight.on.includes('lift')], [true, false]);
});

test('回復は、減っているときだけ使え、上限を超えない', () => {
  const full = fightOf({ tools: ['onigiri', 'bandage'] });
  assert.deepEqual([canTool(full, 0), canTool(full, 1)], [false, false]);
  const hurt = patchMate(full, 0, { hp: 25 });
  assert.equal(frontOf(useTool(hurt, 0, dice(3))).hp, 30);
  assert.equal(useTool(patchMate(full, 2, { hp: 0 }), 1, dice(3)).team[2].hp, 15);
  assert.equal(canMessage(patchMate(full, 1, { hp: 0 }), 1), false);
});

test('どの固有の技と伝令も、使うと勝負が続けられる形のままで、もとの様子を書きかえない', () => {
  const check = (fight, use) => {
    const before = structuredClone(fight);
    const after = use(fight);
    assert.deepEqual(fight, before);
    assert.ok(after.hand.length === 3 && after.team.every(({ hp, max }) => hp >= 0 && hp <= max));
    const hit = strike(after, PLAIN, dice(4, 4));
    counter(hit.fight, hit, dice(4, 4));
  };
  Object.keys(BOWL_MOVES).forEach((move) => check(fightOf({ front: { move, hp: 12 } }), (fight) => useMove(fight, dice(3))));
  Object.keys(BOWL_MESSAGES).forEach((msg) => check(patchMate(fightOf({ front: { hp: 12 } }), 1, { msg }), (fight) => useMessage(fight, 1, dice(3))));
});

test('二面へは、体力・使った技・道具を引き継ぎ、前衛だけが飯で10戻る', () => {
  const one = useTool(patchMate(patchMate(fightOf({ tools: ['tobacco'] }), 0, { hp: 5, hasMove: false }), 1, { hp: 7 }), 0, dice(3));
  const two = toStageTwo(one, dice(3));
  assert.deepEqual([two.stage, two.boss, two.team[0].hp, two.team[1].hp, two.team[0].hasMove, two.tools[0].isUsed], ['two', RULES.stages.two.boss, 15, 7, false, true]);
});

// ---- 札の山・替える・敵の隙
const OWN_ONLY = () => 0.99; // 控えの札が来ない乱数
const numsOf = (cards) => cards.map(({ num }) => num);
const played = (fight, index) => nextTurn(strike(fight, index, dice(4, 4)).fight, OWN_ONLY);

test('使った札は、4枚とも使うまで戻らない。手札は3・3・2・1枚と減り、一巡で3枚に戻る', () => {
  const second = played(fightOf(), HEAVY);
  assert.deepEqual([numsOf(second.hand), frontOf(second).pile.length, numsOf(frontOf(second).used)], [[2, 5, 6], 0, [8]]);
  const third = played(second, 0);
  const fourth = played(third, 0);
  assert.deepEqual([numsOf(third.hand), numsOf(fourth.hand)], [[5, 6], [6]]);
  const round = played(fourth, 0);
  assert.deepEqual([round.isRound, round.hand.length, frontOf(round).pile.length, frontOf(round).used.length], [true, 3, 1, 0]);
});

test('札は1ターンに1枚だけ、山の一枚と替えられる。山は1人ずつ別で、交代しても残る', () => {
  const traded = trade(fightOf(), GUARD, OWN_ONLY);
  assert.deepEqual([numsOf(traded.hand), numsOf(frontOf(traded).pile), tradeKind(traded)], [[5, 6, 8], [2], null]);
  assert.equal(tradeKind(nextTurn(traded, OWN_ONLY)), 'pile');
  const away = swap(played(fightOf(), HEAVY), 1, OWN_ONLY);
  assert.deepEqual([numsOf(away.hand), numsOf(swap(away, 0, OWN_ONLY).hand)].map((list) => list.length), [3, 3]);
  assert.deepEqual(numsOf(frontOf(swap(away, 0, OWN_ONLY)).used), [8]);
});

test('替えると、まれに控えの札が来る。持ち主の球で撃ち、前衛の札は減らず、使わなければその番で消える', () => {
  const ball = { name: '曲がる球', way: 'side', lv: 9, isBall: true };
  const fight = patchMate(fightOf(), 1, { arm: ball, deck: [{ name: '貸', num: 9, role: 'heavy', key: 0 }] });
  const lent = trade(fight, GUARD, () => 0);
  const at = lent.hand.findIndex(({ from }) => from === 1);
  assert.deepEqual([lent.hand.length, lent.hand[at].name, frontOf(lent).own.length], [3, '貸', 2]);
  const hit = strike(lent, at, dice(4, 4));
  assert.deepEqual([hit.arm, hit.damage, frontOf(hit.fight).used.length], [ball, 9 * 2 + 9, 0]);
  const left = nextTurn(lent, OWN_ONLY);
  assert.deepEqual([left.guest, left.hand.length, left.hand.some(({ from }) => from !== undefined)], [null, 3, false]);
});

test('山が空なら、必ず控えから借りる。貸せるのは1人1回で、二面に入ると戻る', () => {
  const borrow = (fight) => { const empty = patchMate(fight, 0, { pile: [], used: [CARDS[3]] }); return tradeKind(empty) === 'lend' ? nextTurn(trade(empty, 0, OWN_ONLY), OWN_ONLY) : null; };
  const all = borrow(borrow(borrow(fightOf())));
  assert.deepEqual(all.team.map(({ hasLent }) => Boolean(hasLent)), [false, true, true, true]);
  assert.equal(borrow(all), null);
  assert.ok(toStageTwo(all, OWN_ONLY).team.every(({ hasLent }) => !hasLent));
  assert.equal(borrow({ ...fightOf(), team: fightOf().team.map((one, n) => (n ? { ...one, hp: 0 } : one)) }), null);
});

test('何をどの順に使っても、札は1人4枚のまま。手札は1〜3枚', () => {
  let seed = 7;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  let fight = patchMate(stageTwo({ front: { move: 'yes' } }), 2, { msg: 'yesyes' });
  for (let turn = 0; turn < 400; turn += 1) {
    if (random() < 0.3) fight = swap(fight, (fight.front + 1) % 4, random);
    else if (random() < 0.3) fight = useMessage(fight, 2, random);
    else if (random() < 0.3) fight = useMove(fight, random);
    if (tradeKind(fight) && random() < 0.6) fight = trade(fight, 0, random);
    assert.ok(fight.hand.length >= 1 && fight.hand.length <= 3);
    fight = nextTurn(strike({ ...fight, boss: 999 }, Math.floor(random() * fight.hand.length), random).fight, random);
    fight = { ...fight, team: fight.team.map((one) => ({ ...one, hp: one.max })) };
    fight.team.forEach(({ own, pile, used }) => assert.deepEqual([...own, ...pile, ...used].map(({ key }) => key).sort(), [0, 1, 2, 3]));
  }
});

test('引き直しで増えた数字は、次の番には戻る', () => {
  const raised = useMove(fightOf({ front: { move: 'yes' } }), OWN_ONLY);
  assert.equal(frontOf(raised).own.every(({ num, base }) => num === base + 1), true);
  const next = nextTurn(raised, OWN_ONLY);
  next.hand.forEach(({ key, num }) => assert.equal(num, CARDS[key].num));
});

test('必殺の予告の次の番は、敵に隙ができて倍率＋2。七なら9倍。外れには効かず、次の番で消える', () => {
  const open = nextTurn({ ...stageTwo(), isWindup: true }, OWN_ONLY);
  assert.deepEqual([open.isGap, open.isWindup], [true, false]);
  const fresh = { ...open, hand: CARDS.slice(0, 3) };
  const act = (...faces) => { const { times, opened } = strike(fresh, HEAVY, dice(...faces)); return [times, opened]; };
  assert.deepEqual([act(4, 4)[0] >= 4, act(3, 4), act(1, 3)], [true, [9, 2], [0, 0]]);
  assert.equal(nextTurn(open, OWN_ONLY).isGap, false);
  assert.equal(nextTurn(fightOf(), OWN_ONLY).isGap, false);
});
