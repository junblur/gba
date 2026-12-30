import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceEvent, eventPage, isIslandDue, openEvent } from '../js/events.js';
import { chooseShelter, closeMissionResult, createHeroAndTeam, doMission, ensureNineMembers, isCurseIslandShown, isCurseIslandUnlocked, nextEventPage, selectFront } from '../js/flow.js';
import { successRate } from '../js/hardship.js';
import { countTools, mendTools, searchTool, TOOL_FIND_CHANCE, TOOL_GOOD_CHANCE, TOOL_KINDS, toolBuffs } from '../js/island.js';
import { ISLAND_SCENES } from '../js/island_scenes.js';
import { createRoyalMatchState } from '../js/royal_match.js';

const NEVER = () => 0.99;
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const tools = (kinds, quality = 'good') => kinds.map((kind) => ({ id: `kikoku_${kind}_${quality}`, qty: 1 }));
const start = (scene = {}) => ({
  week: 50, food: 50, stamina: 80, luck: 4, morale: 50, rating: 0, points: 0, tourWeeksLeft: 4, items: [], front: 'curse', screen: 'base',
  visitedFronts: ['north', 'west', 'south'], team: structuredClone(TEAM), eventFlags: {}, eventCounts: { island: 1, hayase: 1, washio: 3, mud: 1, pyo_guide: 1 }, ...scene,
});
const roller = (...rolls) => () => rolls.shift() ?? 0.99;
const readAll = (state) => {
  const lines = [];
  let isDone = false;
  while (!isDone) {
    const { who, text, put } = eventPage(state);
    assert.ok(text && (!who || (put[who] && put[who] !== 'off')), text);
    lines.push(text);
    isDone = advanceEvent(state);
  }
  return lines;
};

test('道具は、確率どおりに見つかり、良い物と悪い物に分かれる', () => {
  assert.equal(searchTool(start(), () => TOOL_FIND_CHANCE), null);
  const good = start();
  assert.match(searchTool(good, roller(0, TOOL_GOOD_CHANCE - 0.01, 0)), /陽光の白球.*見つけた/);
  const bad = start();
  assert.match(searchTool(bad, roller(0, TOOL_GOOD_CHANCE, 0)), /黒塗りの白球.*拾ってしまった/);
  assert.deepEqual([countTools(good), countTools(bad)], [1, 1]);
});

test('同じ種類は1回しか見つからず、5種類そろうと、もう見つからない', () => {
  const state = start();
  TOOL_KINDS.forEach(() => searchTool(state, () => 0));
  assert.deepEqual([countTools(state), state.items.length, searchTool(state, () => 0)], [5, 5, null]);
});

test('道具が見つかるのは、鬼哭島の任務だけ。見つけたことは、任務の記録に出る', () => {
  const missionAt = (front) => doMission(start({ front }), 'safe', () => 0.1);
  assert.match(missionAt('curse').lastMission.logs.join(), /見つけた！/);
  assert.equal(countTools(missionAt('south')), 0);
});

test('試合に効く道具は、試合の終わりまで続く。悪い物は、同じ数だけ逆に効く', () => {
  const effectsOf = (quality) => toolBuffs(start({ items: tools(TOOL_KINDS, quality) })).map(({ effect }) => effect);
  assert.deepEqual(effectsOf('good'), [{ enemyMeet: -6 }, { defense: 10 }, { meet: 6, power: 8 }, { power: 10 }]);
  assert.deepEqual(effectsOf('bad'), [{ enemyMeet: 6 }, { defense: -10 }, { meet: -6, power: -8 }, { power: -10 }]);
  const { activeBuffs } = createRoyalMatchState(start({ items: tools(['bat']) }));
  assert.deepEqual([activeBuffs.length, activeBuffs[0].duration > 200], [1, true]);
});

test('軍靴は、任務の成功率と、爆弾のよけやすさを変える', () => {
  const rates = [tools(['boots']), [], tools(['boots'], 'bad')].map((items) => Math.round(successRate(start({ items }), 'normal') * 100));
  assert.deepEqual(rates, [80, 75, 70]);
  const isHit = (items) => chooseShelter(start({ items }), 0, roller(0.15, 0)).bomb.hit === 0; // 星4つでは、17.6%で当たる
  assert.deepEqual([tools(['boots']), []].map(isHit), [false, true]);
});

test('初めて上陸すると、すぐに話が始まり、終わると拠点へ着く。2回目の上陸では起きない', () => {
  const state = selectFront(start({ front: 'south', eventCounts: { hayase: 1, washio: 3, mud: 1 } }), 'curse');
  assert.deepEqual([state.screen, state.event.id, state.event.step], ['event', 'island', 0]);
  while (state.screen === 'event') nextEventPage(state, NEVER);
  assert.deepEqual([state.screen, state.morale, state.tourWeeksLeft, state.eventCounts.island], ['base', 55, 4, 1]);
  assert.ok(state.visitedFronts.includes('curse') && isCurseIslandUnlocked(state));
  assert.equal(selectFront(state, 'curse').screen, 'base');
});

test('鬼哭島が現れた知らせは、最初に帰還したときの1回だけ。もう上陸した人には出ない', () => {
  const goHome = (state) => closeMissionResult({ ...state, screen: 'mission_result', tourWeeksLeft: 0 }, NEVER);
  const talked = { front: 'south', eventFlags: { lastEventWeek: 50 } }; // 今週は、もうほかの話が起きない
  const first = goHome(start({ ...talked }));
  assert.deepEqual([first.screen, /鬼哭島.*現れた/.test(first.message)], ['command', true]);
  assert.match(goHome(first).message, /司令本部に帰還した/);
  assert.match(goHome(start({ ...talked, visitedFronts: ['north', 'west', 'south', 'curse'] })).message, /司令本部に帰還した/);
  assert.match(goHome(start({ ...talked, visitedFronts: ['north', 'west'] })).message, /司令本部に帰還した/);
});

test('鬼哭島は、訪ねると消え、ほかの戦線へ1回行くと、また現れる', () => {
  const sail = (state, front) => closeMissionResult({ ...selectFront(state, front), screen: 'mission_result', tourWeeksLeft: 0 }, NEVER);
  const talked = start({ front: 'south', eventFlags: { lastEventWeek: 50, hasSeenIsland: true } });
  assert.equal(isCurseIslandShown(talked), true);
  const gone = sail(talked, 'curse');
  assert.deepEqual([gone.screen, isCurseIslandShown(gone), /鬼哭島は、霧に消えた。/.test(gone.message)], ['command', false, true]);
  const back = sail(gone, 'west');
  assert.deepEqual([isCurseIslandShown(back), /鬼哭島が、また見える。/.test(back.message)], [true, true]);
  assert.doesNotMatch(sail(back, 'north').message, /鬼哭島/); // 変わらなければ、知らせない
});

test('迎えの船が来ない間は、鬼哭島にいられる。軍医の孤島へ渡っても、鬼哭島は戻らない', () => {
  const stranded = closeMissionResult(start({ screen: 'mission_result', tourWeeksLeft: 0, eventFlags: { lastEventWeek: 50 } }), () => 0.01);
  assert.deepEqual([stranded.screen, stranded.front, stranded.tourWeeksLeft], ['base', 'curse', 2]);
  const clinic = selectFront(start({ screen: 'command', eventCounts: { dolls: 3 } }), 'karakuri');
  assert.equal(isCurseIslandShown(clinic), false);
});

test('2回目は3種類、3回目は5種類そろった任務のあとに、同じ週にほかの話があっても起きる', () => {
  const at = (met, count) => isIslandDue(start({ eventCounts: { island: met }, items: tools(TOOL_KINDS.slice(0, count)) }));
  assert.deepEqual([at(1, 2), at(1, 3), at(2, 4), at(2, 5), at(3, 5)], [false, true, false, true, false]);
  const state = start({ screen: 'mission_result', tourWeeksLeft: 0, items: tools(TOOL_KINDS.slice(0, 3)), eventFlags: { lastEventWeek: 50 } });
  assert.equal(closeMissionResult(state, NEVER).event?.id, 'island');
  assert.equal(isIslandDue({ ...state, front: 'south' }), false);
});

test('転戦命令と同じ週なら、島の話のあとに命令が続き、どちらも見られる', () => {
  const state = closeMissionResult(start({ week: 72, screen: 'mission_result', items: tools(TOOL_KINDS.slice(0, 3)), eventCounts: { island: 1, hayase: 1, washio: 3, mud: 1, shield: 1 } }), NEVER);
  const seen = [];
  while (state.screen === 'event') {
    if (seen.at(-1) !== state.event.id) seen.push(state.event.id);
    nextEventPage(state, NEVER);
  }
  assert.deepEqual([seen.slice(0, 2), state.front], [['island', 'ride'], 'west']);
});

test('3回目で、悪い道具はすべて良い道具に変わり、良い道具はそのまま', () => {
  const items = [{ id: 'fruit', qty: 2 }, ...tools(['ball', 'bat'], 'bad'), ...tools(['glove', 'boots', 'band'])];
  const state = openEvent(start({ eventCounts: { island: 2 }, items }), 'island', NEVER);
  assert.match(readAll(state).at(-1), /悪い道具/);
  assert.deepEqual(state.items, [{ id: 'fruit', qty: 2 }, ...tools(['ball', 'bat', 'glove', 'boots', 'band'])]);
  assert.deepEqual(mendTools(state.items), state.items);
  const shiny = openEvent(start({ eventCounts: { island: 2 }, items: tools(TOOL_KINDS) }), 'island', NEVER);
  assert.doesNotMatch(readAll(shiny).at(-1), /悪い道具/);
});

test('島では、九つ目の棚の主を明かさない。最終戦のあと、最後まで見た人にだけわかる', () => {
  assert.doesNotMatch(JSON.stringify(ISLAND_SCENES), /獅子堂|選抜隊|軍神/);
  const lastTalk = (island) => readAll(openEvent(start({ week: 201, front: 'south', eventCounts: { island }, eventFlags: { finalMatch: 'win' } }), 'rollcall', NEVER));
  assert.match(lastTalk(3).join(), /九つ目の棚/);
  assert.doesNotMatch(lastTalk(2).join(), /棚/);
  assert.equal(lastTalk(3).at(-1), lastTalk(0).at(-1));
});
