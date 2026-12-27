import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { ensureBench, RESERVES } from '../js/bench.js';
import { UNIQUE_MEMBERS } from '../js/characters.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { canSendMessenger, handleMessenger, MESSAGES, messageIdOf, messengersOf, sendMessenger } from '../js/messengers.js';
import { applyMatchTactic, createRoyalMatchState, createStoryPrep, useMessenger } from '../js/royal_match.js';
import { renderRoyalMatchScreen } from '../js/ui.js';
import { MOVES, moveEffects, readPlan, spendMoves } from '../js/unique_moves.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url));
const FRESH = { half: 'top', inning: '8回表', inningNum: 8, outs: 0, runners: 'なし', runnerNames: [null, null, null], done: false, needsIntervention: true, isSameBatter: false, enemyShift: 'normal', enemyPlan: null, activeBuffs: [], moves: [], notices: [], conditions: {} };

function start(scene = {}) {
  const state = ensureBench(ensureNineMembers({ week: 16, morale: 50, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') }));
  const match = createRoyalMatchState(state, null, createStoryPrep(state));
  state.royalMatch = match;
  Object.assign(match, FRESH, { tactics: [{ id: 'center', name: 'センター返し', lv: 4 }] }, scene);
  return { state, match };
}
// 決まった隊員だけが控えにいる場面
function sendOf(memberId, scene = {}, options = {}) {
  const team = [{ id: memberId, name: '隊員' }];
  const m = { ...FRESH, lineup: { order: [] }, denreiAtk: 3, denreiDef: 3, stamina: { team: 40, enemy: 100 }, activePitcherName: '投手', tactics: [], ...scene };
  sendMessenger(m, team, memberId, options);
  return m;
}

test('名前は4文字までで、ひらがなを使わず、能力や固有の技と重ならない。説明は26文字まで', () => {
  const names = Object.values(MESSAGES).map(({ name }) => name);
  const taken = [...Object.values(ABILITY_DEFS), ...Object.values(MOVES)].map(({ name }) => name);
  assert.equal(new Set(names).size, names.length);
  assert.deepEqual(names.filter((name) => [...name].length > 4 || /\p{Script=Hiragana}/u.test(name) || taken.includes(name)), []);
  assert.deepEqual(Object.values(MESSAGES).flatMap(({ atk, def }) => [atk, def]).filter(({ desc }) => [...desc].length > 26), []);
});

test('絵は MESSAGES と同じ順で、全部の分がある', () => {
  const source = read('tools/art/messenger_icons.py').toString();
  const drawn = [...source.slice(source.indexOf('ICONS = {')).matchAll(/'(\w+)': \w+/g)].map(([, id]) => id);
  assert.deepEqual(drawn, Object.keys(MESSAGES));
  const png = read('img/messengers.png');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [24 * drawn.length, 24]);
});

test('固有の隊員と控えの4人は1人ずつ違い、ほかの補充兵は「激励」', () => {
  const ids = ['hero', ...UNIQUE_MEMBERS.map(({ id }) => id), ...RESERVES.map(({ id }) => id)].map((id) => messageIdOf({ id }));
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(!ids.includes('cheer'));
  assert.equal(messageIdOf({ id: 'mob_1' }), 'cheer');
});

test('試合に出ていない人だけが走れて、1人1回だけ。ケガや病気の人は走れない', () => {
  const { state, match } = start();
  const waiting = messengersOf(state.team, match);
  assert.ok(waiting.length >= 4);
  assert.ok(waiting.every(({ id }) => !match.lineup.order.includes(id)));
  const [first, second] = waiting;
  sendMessenger(match, state.team, match.lineup.order[0]);
  assert.equal(match.denreiAtk, 3);
  sendMessenger(match, state.team, first.id);
  sendMessenger(match, state.team, first.id);
  assert.equal(match.denreiAtk, 2);
  assert.equal(messengersOf(state.team, match).at(-1).id, first.id);
  second.status = '負傷';
  sendMessenger(match, state.team, second.id);
  assert.equal(match.denreiAtk, 2);
  match.messengersUsed = waiting.map(({ id }) => id);
  assert.equal(canSendMessenger(state.team, match), false);
});

test('ボタンで選ぶ画面が開き、選んで走らせると、減って知らせが出る。「やめる」なら減らない', () => {
  const { state, match } = start();
  useMessenger(state, match, 'match-denrei');
  const [picked] = messengersOf(state.team, match);
  assert.match(renderRoyalMatchScreen(state), /攻撃の伝令　残り3回[\s\S]*data-action="mg-send" disabled/);
  useMessenger(state, match, 'mg-close');
  assert.deepEqual([match.messenger, match.denreiAtk], [null, 3]);
  useMessenger(state, match, 'match-denrei');
  useMessenger(state, match, 'mg-pick', picked.id);
  assert.match(renderRoyalMatchScreen(state), new RegExp(`${picked.name}「`));
  useMessenger(state, match, 'mg-send');
  assert.deepEqual([match.messenger, match.denreiAtk], [null, 2]);
  assert.deepEqual([match.notices.at(-1).gloss, match.notices.at(-1).icon], ['伝令', messageIdOf(picked)]);
  assert.match(renderRoyalMatchScreen(state), /伝令\(2\)/);
});

test('伝令は次の打者にも効き、決まった数の打席で消える。投手が代わっても残る', () => {
  const m = sendOf('hirata');
  assert.equal(moveEffects(m, 'だれでも').meet, 8);
  for (let i = 0; i < 3; i += 1) spendMoves(m, 'top');
  assert.equal(moveEffects(m, 'だれでも').meet, 0);
  const defense = sendOf('kuroda', { half: 'bottom' });
  defense.activePitcherName = '次の投手';
  spendMoves(defense, 'top');
  assert.equal(moveEffects(defense, '次の投手').control, 20);
});

test('生還談は、2アウトの打席と、得点圏のピンチだけで効く', () => {
  const attack = sendOf('washio');
  assert.equal(moveEffects(attack, '').meet, 0);
  assert.equal(moveEffects({ ...attack, outs: 2 }, '').meet, 20);
  const defense = sendOf('washio', { half: 'bottom', runners: '1塁' });
  assert.equal(moveEffects(defense, '').control, 0);
  assert.equal(moveEffects({ ...defense, runners: '1・3塁' }, '').control, 20);
});

test('変わった効き目: 早駆ケは減らず、力飯は体力を戻し、耳打チは布陣と奪塁、二ツ返事はカード、誤報は半々', () => {
  assert.equal(sendOf('hayase').denreiAtk, 3);
  assert.equal(sendOf('gaspar', { half: 'bottom' }).stamina.team, 40 + MESSAGES.feast.def.heal);
  assert.equal(sendOf('gaspar', { half: 'bottom', stamina: { team: 95, enemy: 100 } }).stamina.team, 100);
  assert.equal(sendOf('unique_pitcher', { enemyShift: 'infield_in' }).enemyShift, 'normal');
  const warned = sendOf('unique_pitcher', { half: 'bottom', enemyPlan: { tacticId: 'steal' } });
  assert.equal(warned.enemyPlan.tacticId, null);
  assert.equal(readPlan(warned, { tacticId: 'sac_bunt' }, '投手').tacticId, null);
  assert.equal(sendOf('akai_3', {}, { redraw: () => [{ id: 'pull', lv: 3 }] }).tactics[0].lv, 4);
  assert.deepEqual([0.1, 0.9].map((roll) => moveEffects(sendOf('akai_1', {}, { random: () => roll }), '').meet), [25, -5]);
});

test('どの伝令も、攻撃でも守備でも1打席を進められる', () => {
  for (const half of ['top', 'bottom']) {
    for (const [id, { name, atk, def }] of Object.entries(MESSAGES)) {
      const { state, match } = start({ half });
      match.moves = [{ id, name, who: '隊員', half, left: 2, isShared: true, isMessage: true, effect: (half === 'top' ? atk : def).effect ?? {} }];
      applyMatchTactic(state, match, 'auto');
      assert.ok(match.instructedPlay, `${id} ${half}`);
    }
  }
});

test('選んでいる途中で「やめる」のあとも、ほかの操作に残らない', () => {
  const { state, match } = start({ confirm: 'unique', aim: { tacticId: 'sac_bunt' }, isChoosingShift: true });
  handleMessenger('match-denrei', match, state.team);
  assert.deepEqual([match.confirm, match.aim, match.isChoosingShift], [null, null, false]);
});
