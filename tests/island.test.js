import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceEvent, dueIsleTale, eventPage, isIslandDue, LAST_TOOL, openEvent } from '../js/events.js';
import { chooseShelter, closeMissionResult, createHeroAndTeam, doMission, ensureNineMembers, isCurseIslandShown, isCurseIslandUnlocked, nextEventPage, resolveBomb, selectFront } from '../js/flow.js';
import { successRate } from '../js/hardship.js';
import { countTools, landTools, outTools, searchTool, shelfOf, storeTool, takeTool, TOOL_FIND_CHANCE, TOOL_GOOD_CHANCE, TOOL_KINDS, toolBuffs, toolPlace } from '../js/island.js';
import { passIllWeek, rollHeroIllness } from '../js/illness.js';
import { guardLuck, spillLuck } from '../js/war_abilities.js';
import { ISLAND_SCENES } from '../js/island_scenes.js';
import { createRoyalMatchState } from '../js/royal_match.js';

const NEVER = () => 0.99;
const hasLegacy = ({ team }) => team.find(({ id }) => id === 'hero').abilities.some(({ id }) => id === 'kyuuhou');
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

const at = (front, out, extra = {}) => start({ front, items: tools([...out, ...(extra.also ?? [])]), shelf: { out, bag: extra.bag ?? [] } });
const addBad = (state, kind) => ({ ...state, items: [...state.items, ...tools([kind], 'bad')] });

test('道具は、確率どおりに見つかり、良い物と悪い物に分かれる', () => {
  assert.equal(searchTool(start(), () => TOOL_FIND_CHANCE), null);
  const good = start();
  assert.match(searchTool(good, roller(0, TOOL_GOOD_CHANCE - 0.01, 0)), /不動の捕手面」を見つけた！ さっそく、持っていく/);
  const bad = start();
  assert.match(searchTool(bad, roller(0, TOOL_GOOD_CHANCE, 0)), /歪んだ捕手面」を拾ってしまった……。試合用の枠が、1つふさがった/);
  assert.deepEqual([countTools(good), countTools(bad)], [1, 1]);
});

test('8種類は、島と3つの戦線で2つずつ見つかり、同じ種類は1回しか見つからない', () => {
  const found = ['curse', 'north', 'west', 'south'].map((front) => {
    const state = start({ front });
    while (searchTool(state, () => 0));
    return TOOL_KINDS.filter((kind) => state.items.some(({ id }) => id === `kikoku_${kind}_good`));
  });
  assert.deepEqual(found, [['mask', 'band'], ['boots', 'cap'], ['glove', 'bat'], ['ball', 'canteen']]);
});

test('九つの棚の1回目を見るまでは、どの戦線でも見つからず、乱数も使わない', () => {
  const state = start({ front: 'north', eventCounts: {} });
  assert.equal(searchTool(state, () => assert.fail('乱数を使った')), null);
  assert.match(doMission(start({ front: 'north' }), 'safe', () => 0.1).lastMission.logs.join(), /見つけた！/);
});

test('枠がいっぱいなら、良い物は、戦線では荷に、島では棚に入る', () => {
  const north = at('north', ['boots', 'canteen']);
  assert.match(searchTool(north, () => 0), /荷に入れて/);
  assert.deepEqual([north.shelf, toolPlace(north, 'kikoku_cap_good')], [{ out: ['boots', 'canteen'], bag: ['cap'] }, '荷の中']);
  const isle = at('curse', ['ball', 'glove', 'bat']);
  assert.match(searchTool(isle, () => 0), /小屋の棚に置いた/);
  assert.deepEqual([isle.shelf, toolPlace(isle, 'kikoku_mask_good')], [{ out: ['ball', 'glove', 'bat'], bag: [] }, '島の棚']);
});

test('悪い物は、島では良い道具を1つ押し戻して入る。枠をふさぐのは1つだけ', () => {
  const isle = at('curse', ['ball', 'glove', 'bat']);
  assert.match(searchTool(isle, roller(0, 0.99, 0)), /試合用の道具を1つ、棚へ戻した/);
  assert.deepEqual(isle.shelf.out, ['ball', 'glove', 'mask']);
  assert.match(searchTool(isle, roller(0, 0.99, 0)), /小屋の棚に置いた/);
  assert.deepEqual(isle.shelf.out, ['ball', 'glove', 'mask']);
  const north = at('north', ['boots', 'canteen']);
  assert.match(searchTool(north, roller(0, 0.99, 0)), /荷に入れて/);
});

test('荷の中の悪い物は、島に着くと枠をふさぐ。ほかの厄がふさいでいれば、棚に置く', () => {
  const state = addBad(at('south', ['boots', 'canteen'], { bag: ['cap'] }), 'cap');
  const landed = selectFront(state, 'curse');
  assert.match(landed.message, /虫食いの戦闘帽」が、任務用の枠をふさいだ/);
  assert.deepEqual(landed.shelf, { out: ['boots', 'cap'], bag: [] });
  const second = addBad(landed, 'mask');
  assert.equal(landTools(second), null);
  assert.deepEqual(second.shelf.out, ['boots', 'cap']);
});

test('入れ替えは島でだけできる。厄は戻せず、種類のちがう枠には入らない', () => {
  const isle = at('curse', ['ball', 'glove', 'bat'], { also: ['band', 'cap'] });
  assert.deepEqual([takeTool(isle, 'band'), takeTool(isle, 'cap', 'ball'), takeTool(isle, 'band', 'glove'), takeTool(isle, 'cap')], [false, false, true, true]);
  assert.deepEqual([outTools(isle, 'match'), outTools(isle, 'war')], [['ball', 'band', 'bat'], ['cap']]);
  assert.deepEqual([storeTool(isle, 'ball'), storeTool(isle, 'ball')], [true, false]);
  const north = at('north', ['ball'], { also: ['band'] });
  const home = { ...at('curse', ['ball'], { also: ['band'] }), tourWeeksLeft: 0 }; // 司令本部に帰っても、front は残る
  assert.deepEqual([north, home].map((state) => takeTool(state, 'band') || storeTool(state, 'ball')), [false, false]);
  const cursed = addBad(at('curse', ['ball', 'glove']), 'mask');
  landTools(cursed);
  assert.deepEqual([storeTool(cursed, 'mask'), takeTool(cursed, 'mask')], [false, false]);
});

test('前のセーブは、厄1つと良い物を、枠に入るだけ持ち出した形で始まる', () => {
  const old = start({ items: [...tools(['ball', 'glove', 'bat', 'boots']), ...tools(['band'], 'bad')] });
  assert.deepEqual(shelfOf(old), { out: ['band', 'boots', 'bat', 'glove'], bag: [] });
  assert.equal(old.shelf, undefined);
});

test('試合に効くのは、持ち出した試合用の道具だけ。悪い物は、同じ数だけ逆に効く', () => {
  const state = at('curse', ['mask', 'glove', 'band', 'boots'], { also: ['ball', 'bat'] });
  assert.deepEqual(toolBuffs(state).map(({ effect }) => effect), [{ enemyPower: -10 }, { defense: 10 }, { meet: 6, power: 8 }]);
  const cursed = start({ items: tools(['band'], 'bad') });
  assert.deepEqual(toolBuffs(cursed).map(({ effect }) => effect), [{ meet: -6, power: -8 }]);
  const { activeBuffs } = createRoyalMatchState(start({ items: tools(['bat']) }));
  assert.deepEqual([activeBuffs.length, activeBuffs[0].duration > 200], [1, true]);
});

test('軍靴は、任務の成功率と、爆弾のよけやすさを変える', () => {
  const rates = [tools(['boots']), [], tools(['boots'], 'bad')].map((items) => Math.round(successRate(start({ items }), 'normal') * 100));
  assert.deepEqual(rates, [80, 75, 70]);
  const isHit = (items) => chooseShelter(start({ items }), 0, roller(0.15, 0)).bomb.hit === 0; // 星4つでは、17.6%で当たる
  assert.deepEqual([tools(['boots']), []].map(isHit), [false, true]);
});

test('帽子は、主人公が病気にかかる確率を、半分か1.5倍にする', () => {
  const isIll = (items, roll) => rollHeroIllness(start({ front: 'north', items }), () => roll) !== null; // 北方の風邪は3%
  assert.deepEqual([isIll([], 0.02), isIll(tools(['cap']), 0.02), isIll([], 0.04), isIll(tools(['cap'], 'bad'), 0.04)], [true, false, false, true]);
});

test('水筒は、ツキの減りを15%で防ぐ。悪い水筒は、15%でもう1つ減らす', () => {
  const good = start({ items: tools(['canteen']) });
  assert.deepEqual([guardLuck(good, () => 0.14), guardLuck(good, () => 0.15), guardLuck(start(), () => 0)], ['満々たる水筒', null, null]);
  const bad = start({ items: tools(['canteen'], 'bad') });
  assert.deepEqual([spillLuck(bad, () => 0.15), bad.luck], [null, 4]);
  assert.match(spillLuck(bad, () => 0.14), /底漏れの水筒/);
  assert.equal(bad.luck, 3);
  assert.equal(spillLuck({ ...bad, luck: 0 }, () => 0), null);
  const feverish = { ...bad, team: bad.team.map((member) => (member.id === 'hero' ? { ...member, status: '黄熱' } : member)) };
  assert.deepEqual([passIllWeek(feverish, () => 0).changes.luck, feverish.luck], [1, 3]); // 元の state は変えない
});

test('任務・直撃・帰還でも、悪い水筒はツキをもう1つこぼし、記録に出る', () => {
  const luckless = (extra) => start({ front: 'south', items: tools(['canteen'], 'bad'), eventFlags: { lastEventWeek: 50 }, ...extra });
  const failed = doMission(luckless(), 'safe', roller(0.99, 0, 0));
  assert.deepEqual([failed.lastMission.isFailed, failed.luck, /底漏れの水筒/.test(failed.lastMission.logs.join())], [true, 2, true]);
  const hit = resolveBomb(luckless({ bomb: { choice: 0, hit: 0 } }), 0, roller(0, 0));
  assert.deepEqual([hit.luck, /底漏れの水筒/.test(hit.lastMission.logs[0])], [2, true]);
  const home = closeMissionResult(luckless({ screen: 'mission_result', tourWeeksLeft: 0, eventFlags: { lastEventWeek: 50, hasSeenIsland: true } }), roller(0.5, 0));
  assert.deepEqual([home.screen, home.luck, /底漏れの水筒/.test(home.message)], ['command', 2, true]);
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

test('2回目は3種類そろった任務のあとに、同じ週にほかの話があっても起きる。3回目は、良い道具が8つそろうまで起きない', () => {
  const isDue = (met, count) => isIslandDue(start({ eventCounts: { island: met }, items: tools(TOOL_KINDS.slice(0, count)) }));
  assert.deepEqual([isDue(1, 2), isDue(1, 3), isDue(2, 7), isDue(2, 8), isDue(3, 8)], [false, true, false, true, false]);
  const oneBad = [...tools(TOOL_KINDS.slice(1)), ...tools(TOOL_KINDS.slice(0, 1), 'bad')];
  assert.equal(isIslandDue(start({ eventCounts: { island: 2 }, items: oneBad })), false);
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

test('3回目で、主人公が「九棚遺志」を覚える。道具は変わらない', () => {
  const state = openEvent(start({ eventCounts: { island: 2 }, items: tools(TOOL_KINDS) }), 'island', NEVER);
  const lines = readAll(state);
  assert.match(lines.at(-1), /九棚遺志/);
  assert.deepEqual([hasLegacy(state), state.morale, state.items], [true, 55, tools(TOOL_KINDS)]);
});

test('八つ目は、前の版で3回目まで見た人だけに、良い道具が8つそろうと1回だけ起き、同じ能力をもらえる', () => {
  const at = (scene) => dueIsleTale(start({ eventCounts: { island: 3, shelf: 1, well: 1 }, items: tools(TOOL_KINDS), ...scene }));
  assert.equal(at(), LAST_TOOL);
  const oneBad = [...tools(TOOL_KINDS.slice(1)), ...tools(TOOL_KINDS.slice(0, 1), 'bad')];
  assert.deepEqual([at({ items: oneBad }), at({ front: 'south' }), at({ eventCounts: { island: 2, well: 1 } })], [null, null, null]);
  const state = openEvent(start({ eventCounts: { island: 3, shelf: 1, well: 1 }, items: tools(TOOL_KINDS) }), LAST_TOOL, NEVER);
  readAll(state);
  assert.deepEqual([hasLegacy(state), dueIsleTale(state)], [true, null]);
  assert.equal(at({ team: state.team }), null);
});

test('島では、九つ目の棚の主を明かさない。最終戦のあと、最後まで見た人にだけわかる', () => {
  assert.doesNotMatch(JSON.stringify(ISLAND_SCENES), /獅子堂|選抜隊|軍神/);
  const lastTalk = (island) => readAll(openEvent(start({ week: 201, front: 'south', eventCounts: { island }, eventFlags: { finalMatch: 'win' } }), 'rollcall', NEVER));
  assert.match(lastTalk(3).join(), /九つ目の棚/);
  assert.doesNotMatch(lastTalk(2).join(), /棚/);
  assert.equal(lastTalk(3).at(-1), lastTalk(0).at(-1));
});
