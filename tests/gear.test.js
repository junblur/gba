import assert from 'node:assert/strict';
import test from 'node:test';
import { arriveClinic, leaveClinic, operate } from '../js/clinic.js';
import { CAN_INSIDES, PROTOTYPE_ENDS } from '../js/curio_use.js';
import { betCost, canEnterDen, offerTofu, openBowl, openDen, placeBet, stayBet, stopFirst } from '../js/den.js';
import { WELL } from '../js/events.js';
import { closeMissionResult, createHeroAndTeam, doMission, doRest, ensureNineMembers, resolveBomb } from '../js/flow.js';
import { gearStatus, withoutMatchGear } from '../js/gear.js';
import { successRate } from '../js/hardship.js';
import { SPECIAL_BALLS } from '../js/pitch_types.js';
import { BOOK, findRation, MAX_HELD, receive } from '../js/ration_find.js';
import { useBagItem } from '../js/ration_use.js';
import { createRoyalMatchState, createStoryPrep } from '../js/royal_match.js';
import { createBlankState } from '../js/save_store.js';
import { renderBag } from '../js/ui_bag.js';
import { renderDenScreen } from '../js/ui_den.js';

const start = (patch = {}, pos = '遊') => ({
  ...createBlankState(), team: createHeroAndTeam('主人公', pos), week: 10, front: 'north', stamina: 60, food: 60, luck: 4, morale: 50, items: [], eventCounts: { pyo_guide: 1 }, eventFlags: {}, ...patch,
});
const holding = (id, patch, pos) => start({ items: [{ id, qty: 2 }], ...patch }, pos);
const used = (id, patch, pos) => { const state = holding(id, patch, pos); assert.equal(useBagItem(state, id, () => 0).ok, true, id); return state; };
const rolls = (...values) => () => values.shift() ?? 0.99;
const never = () => 0.99;
const die = (face) => (face - 0.5) / 6;
const heroOf = ({ team }) => team.find(({ id }) => id === 'hero');
const sum = (ends) => Math.round(ends.reduce((total, { share }) => total + share, 0) * 100);

test('古びた地図は、次の任務の成功率を10%上げ、任務を1回すると切れる。休養では切れない', () => {
  const state = used('old_map');
  assert.equal(Math.round((successRate(state, 'danger') - successRate(start(), 'danger')) * 100), 10);
  assert.equal(useBagItem(state, 'old_map').ok, false); // 重ねて使えず、減らない
  assert.equal(state.items[0].qty, 1);
  doRest(state, never);
  assert.ok(state.gear.old_map);
  doMission(state, 'safe', never);
  assert.equal(state.gear.old_map, undefined);
});

test('最後の1つを使っても、効いている間は「準備済み」が見える', () => {
  const state = start({ items: [{ id: 'oil_coat', qty: 1 }] });
  useBagItem(state, 'oil_coat');
  assert.deepEqual(state.items, []);
  assert.match(renderBag({ ...state, bagKind: 'gear' }), /油紙の外套.*準備済み/s);
});

test('油紙の外套は、2週のあいだ病気を防ぎ、3週目には切れている', () => {
  const sickRoll = () => { const values = [0, 0.99, 0.99, 0]; return () => values.shift() ?? 0.99; };
  const state = used('oil_coat', { front: 'south' });
  assert.deepEqual(gearStatus(state, 'oil_coat'), ['準備済み', 'あと2週']);
  // どの乱数でも病気にならない2週と、かかりうる3週目
  const catches = (from) => Array.from({ length: 300 }, (_, i) => {
    const copy = structuredClone(from);
    let seed = i + 1;
    doMission(copy, 'danger', () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; });
    return copy.team.some(({ status }) => !['元気', '負傷'].includes(status ?? '元気'));
  }).filter(Boolean).length;
  assert.equal(catches(state), 0);
  doMission(state, 'safe', sickRoll());
  assert.equal(catches({ ...state, stamina: 60 }), 0);
  doMission(state, 'safe', never);
  assert.equal(gearStatus(state, 'oil_coat'), null);
  assert.ok(catches({ ...state, stamina: 60 }) > 0);
});

test('千人針は、直撃の傷を半分にする。体力15未満の即死は防げない', () => {
  const hit = (stamina, gear) => { const state = start({ stamina, gear, bomb: { choice: 0, hit: 0 } }); resolveBomb(state, 0, never); return state; };
  assert.deepEqual([hit(60).stamina, hit(60, { thousand_stitches: 0 }).stamina, hit(14, { thousand_stitches: 1 }).stamina], [40, 50, 0]);
  assert.match(hit(60, { thousand_stitches: 0 }).lastMission.logs[0], /体力 -10.*千人針/);
});

test('鉢巻・松脂・梅干は、次の試合の始めから終わりまで効く。対戦では効かない', () => {
  const gear = { headband: 1, rosin_bag: 1, plum_jar: 1 };
  const effectOf = (match) => Object.assign({}, ...match.activeBuffs.map(({ effect }) => effect));
  const state = start({ week: 16, gear });
  assert.deepEqual(effectOf(createRoyalMatchState(state)), { meet: 4, control: 6, staminaStat: 10 });
  assert.deepEqual(effectOf(createRoyalMatchState(state, { week: 1, title: '対戦', enemyTeam: '北嶺守備隊', enemyPower: 50, isGuest: true })), {});
  assert.deepEqual(withoutMatchGear({ ...gear, oil_coat: 1 }), { oil_coat: 1 });
});

test('式神ノ札は、相手の全員の調子を1段階下げる。使うとツキが1つ減る', () => {
  const state = ensureNineMembers(used('spirit_charm', { week: 16 }));
  assert.equal(state.luck, 3);
  const values = (from) => Object.values(createStoryPrep(from, () => 0.5).enemyConditions);
  assert.ok(values({ ...state, gear: {} }).every((value) => value === 0));
  assert.ok(values(state).every((value) => value === -0.5));
  assert.ok(Object.values(createStoryPrep(state, () => 0.999).enemyConditions).every((value) => value === -1));
});

test('名無しの缶詰と博士の試作品は、決めた割合で中身が変わる', () => {
  assert.deepEqual([sum(CAN_INSIDES), sum(PROTOTYPE_ENDS)], [100, 100]);
  const open = (id, roll, patch) => { const state = holding(id, patch); useBagItem(state, id, () => roll); return state; };
  assert.deepEqual([open('nameless_can', 0).stamina, open('nameless_can', 0.31).luck, open('nameless_can', 0.8).stamina], [85, 6, 50]);
  assert.equal(open('nameless_can', 0.95).items[0].qty, 2); // 中からまた缶詰
  assert.deepEqual([open('prototype', 0).stamina, open('prototype', 0.4).points, open('prototype', 0.9, { stamina: 10 }).stamina], [100, 30, 1]);
});

test('羊羹は、ばれても体力とツキは増える。台本は、ガスパルがいないと使えず、減らない', () => {
  const caught = holding('sergeant_yokan');
  useBagItem(caught, 'sergeant_yokan', () => 0);
  assert.deepEqual([caught.stamina, caught.luck, caught.morale], [90, 5, 40]);
  const alone = holding('comedy_script', { team: start().team.filter(({ id }) => id !== 'gaspar') });
  assert.equal(useBagItem(alone, 'comedy_script').ok, false);
  assert.equal(alone.items[0].qty, 2);
  const show = (roll) => { const state = holding('comedy_script', { team: [...start().team.filter(({ id }) => id !== 'gaspar'), { id: 'gaspar', name: 'ガスパル' }] }); useBagItem(state, 'comedy_script', () => roll); return state.morale; };
  assert.deepEqual([show(0), show(0.9)], [70, 45]);
});

test('慰問袋を開けると1つ減り、別の道具が1つ入る。同じ物は3つをこえない', () => {
  const state = start({ items: [{ id: 'comfort_bag', qty: 1 }] });
  useBagItem(state, 'comfort_bag', () => 0);
  assert.equal(state.items.length, 1);
  assert.notEqual(state.items[0].id, 'comfort_bag');
  const full = start({ items: [{ id: 'comfort_bag', qty: MAX_HELD }] });
  assert.equal(receive(full, 'comfort_bag'), false);
});

test('慰問袋は、司令本部へ帰ったときに届くことがある', () => {
  const back = (roll) => { const state = start({ week: 1, tourWeeksLeft: 0, visitedFronts: ['north'] }); closeMissionResult(state, () => roll); return state; };
  const gone = back(0.99);
  assert.deepEqual([gone.screen, gone.items], ['command', []]);
  const values = [0.99, 0.99, 0.99, 0.99, 0.99, 0.99, 0.99, 0.99, 0.99, 0.99];
  const arrived = values.map((_, at) => { const state = start({ week: 1, tourWeeksLeft: 0, visitedFronts: ['north'] }); let turn = 0; closeMissionResult(state, () => (turn++ === at ? 0.1 : 0.99)); return state; })
    .find(({ items }) => items.some(({ id }) => id === 'comfort_bag'));
  assert.match(arrived.message, /慰問袋/);
});

test('試作品は、軍医の孤島で手術を受けたときだけもらう', () => {
  const visit = (hasOperated) => {
    const state = start({ eventFlags: { isClinicOpen: true } });
    arriveClinic(state);
    if (hasOperated) operate(state, 'safe', () => 0);
    return leaveClinic(state).items.map(({ id }) => id);
  };
  assert.deepEqual([visit(true), visit(false)], [['prototype'], []]);
});

test('撃球奥義書は、40週から、1回のプレイで1冊だけ見つかる', () => {
  const search = (state) => findRation(state, 'danger', rolls(0.9, 0));
  assert.equal(search(start({ week: BOOK.fromWeek - 1 })), null);
  const state = start({ week: BOOK.fromWeek });
  assert.match(search(state), /撃球奥義書/);
  assert.equal(search(state), null);
});

test('奥義書は、野手なら「特」の能力を覚える。投手は技か球を選び、選ぶまでは減らない', () => {
  const batter = holding('secret_book');
  useBagItem(batter, 'secret_book', () => 0);
  assert.equal(heroOf(batter).abilities.at(-1).rank, 'toku');
  const pitcher = holding('secret_book', {}, '投');
  const asked = useBagItem(pitcher, 'secret_book', () => 0);
  assert.deepEqual([asked.ok, asked.isAsking, pitcher.items[0].qty], [false, true, 2]);
  assert.match(renderBag({ ...pitcher, bagAsk: 'secret_book' }), /data-choice="skill".*data-choice="ball"/);
  useBagItem(pitcher, 'secret_book', () => 0, 'ball');
  assert.ok(heroOf(pitcher).breakingBalls.some(({ name }) => name === SPECIAL_BALLS[0]));
  useBagItem(pitcher, 'secret_book', () => 0, 'skill');
  assert.equal(heroOf(pitcher).abilities.at(-1).rank, 'toku');
});

const atDen = (patch) => start({ front: 'curse', eventCounts: { [WELL]: 1 }, screen: 'base', ...patch });

test('油揚げを供えると、ツキがなくても入れて、最初の1勝負が無料になる', () => {
  const state = atDen({ luck: 0, items: [{ id: 'fried_tofu', qty: 1 }] });
  assert.equal(canEnterDen(atDen({ luck: 0 })), false);
  openDen(state, never);
  assert.match(renderDenScreen(state), /供える.*引き返す/s);
  placeBet(state, 'low', never);
  assert.equal(state.den.game, null); // 選ぶまでは、賭けられない
  offerTofu(state, true);
  assert.deepEqual([state.items, betCost(state)], [[], 0]);
  placeBet(state, 'high', never);
  assert.deepEqual([state.luck, state.den.played, betCost(state)], [0, 1, 1]);
});

test('油揚げを供えずに入れるのは、ツキがあるときだけ。供えなければ減らない', () => {
  const tofu = [{ id: 'fried_tofu', qty: 1 }];
  const rich = offerTofu(openDen(atDen({ luck: 4, items: tofu }), never), false);
  assert.deepEqual([rich.screen, betCost(rich), rich.items], ['den', 1, tofu]);
  const poor = offerTofu(openDen(atDen({ luck: 0, items: tofu }), never), false);
  assert.deepEqual([poor.screen, poor.items], ['base', tofu]);
});

test('平田の靴下は、7が出たときだけ1つ使って振り直す。1回の賭場で1回だけ', () => {
  const state = openDen(atDen({ items: [{ id: 'smelly_sock', qty: 2 }] }), never);
  placeBet(state, 'low', rolls(die(3), die(4), die(1), die(2)));
  assert.deepEqual([state.den.game.dice, state.items[0].qty], [[1, 2], 1]);
  openBowl(stayBet(stopFirst(state)));
  assert.match(renderDenScreen(state), /平田の靴下/);
  state.den = { ...state.den, game: null };
  placeBet(state, 'low', rolls(die(3), die(4), die(1), die(2)));
  assert.deepEqual([state.den.game.total, state.items[0].qty], [7, 1]);
});
