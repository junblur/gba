import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { RESERVES } from '../js/bench.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { rivalTeam } from '../js/rivals.js';
import { applyMatchTactic, createRoyalMatchState, ROYAL_MATCH_SCHEDULE, useConfirmed } from '../js/royal_match.js';
import { bendOdds, MOVES, moveEffects, moveIdOf, moveOnField, readPlan, spendMoves, useMove } from '../js/unique_moves.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url));
const sides = Object.values(MOVES).flatMap(({ bat, pitch }) => [bat, pitch].filter(Boolean));
const scene = (half, change = {}) => ({ half, activePitcherName: '泉水', uniqueTacticUsed: {}, moves: [], notices: [], enemyShift: 'normal', enemyPlan: null, tactics: [], done: false, ...change });
const man = (id, name) => ({ id, name });

test('名前は4文字までで、ひらがなを使わず、特殊能力や宿敵の技と重ならない。説明は26文字まで', () => {
  const names = Object.values(MOVES).map(({ name }) => name);
  const rivals = ROYAL_MATCH_SCHEDULE.flatMap(({ enemyTeam }) => rivalTeam(enemyTeam).players).map(({ rival }) => rival?.move?.name).filter(Boolean);
  const taken = [...Object.values(ABILITY_DEFS).map(({ name }) => name), ...rivals];
  assert.equal(names.length, 15);
  assert.equal(new Set(names).size, 15);
  assert.deepEqual(names.filter((name) => [...name].length > 4 || /\p{Script=Hiragana}/u.test(name) || taken.includes(name)), []);
  assert.deepEqual(sides.filter(({ desc }) => [...desc].length > 26), []);
});

test('絵は MOVES と同じ順で、全部の分がある', () => {
  const source = read('tools/art/move_icons.py').toString();
  const drawn = [...source.slice(source.indexOf('ICONS = {')).matchAll(/^ {4}'(\w+)':/gm)].map(([, id]) => id);
  assert.deepEqual(drawn, Object.keys(MOVES));
  const png = read('img/moves.png');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [24 * drawn.length, 24]);
});

test('補充兵は全員が同じ技で、固有の隊員は1人ずつ違う技を持つ', () => {
  assert.deepEqual([...new Set([...RESERVES.map(moveIdOf), moveIdOf(man('mob_1', '補充兵1'))])], ['devotion']);
  const ids = ['hero', 'hirata', 'kuroda', 'saeki', 'gaspar', 'unique_shortstop', 'washio', 'hayase', 'akai_1', 'akai_2', 'akai_3', 'unique_pitcher', 'teim', 'touji'].map((id) => moveIdOf({ id }));
  assert.equal(new Set([...ids, 'devotion']).size, 15);
});

test('1人1回だけ。ほかの隊員は、まだ使える', () => {
  const m = scene('top');
  useMove(m, man('gaspar', 'ガスパル'));
  assert.equal(m.moves.length, 1);
  assert.equal(moveOnField(m, man('gaspar', 'ガスパル')).state, 'active');
  spendMoves(m, 'top');
  assert.equal(moveOnField(m, man('gaspar', 'ガスパル')).state, 'used');
  useMove(m, man('gaspar', 'ガスパル'));
  assert.equal(m.moves.length, 0);
  assert.equal(moveOnField(m, man('hirata', '平田')).state, 'ready');
});

test('投手の技は打席では使えず、登板中に3人へ効く。投手が代わると消える', () => {
  const pitcher = man('unique_pitcher', '泉水');
  assert.equal(moveOnField(scene('top'), pitcher).state, 'off');
  const m = scene('bottom');
  useMove(m, pitcher);
  assert.equal(moveEffects(m, '泉水').control, 10);
  spendMoves(m, 'bottom');
  spendMoves(m, 'top'); // 自分の攻撃では減らない
  assert.equal(m.moves[0].left, 2);
  m.activePitcherName = 'テイム';
  assert.equal(moveEffects(m, 'テイム').control, 0);
  spendMoves(m, 'bottom');
  assert.deepEqual(m.moves, []);
});

test('平田の技は次の打者にも効くが、ほかの打者の技は本人だけに効く', () => {
  const m = scene('top');
  useMove(m, man('hirata', '平田'));
  spendMoves(m, 'top');
  assert.equal(moveEffects(m, '黒田').meet, 12);
  const alone = scene('top');
  useMove(alone, man('hero', '前田'));
  assert.equal(moveEffects(alone, '代打').meet, 0);
});

test('空気読ミはバントと奪塁を、凍結は奪塁だけを止める', () => {
  const plan = (tacticId) => ({ tacticId, side: null, hasSign: true, hasRunSign: false });
  const stops = (id, name) => {
    const m = scene('bottom', { activePitcherName: name });
    useMove(m, man(id, name));
    return ['bunt', 'steal', 'hit_and_run'].map((tactic) => readPlan(m, plan(tactic), name).tacticId === null);
  };
  assert.deepEqual(stops('unique_pitcher', '泉水'), [true, true, true]);
  assert.deepEqual(stops('touji', '凍司'), [false, true, true]);
});

test('早合点は半々で当たりはずれが決まり、上ノ空は布陣を戻し、生返事はカードを引き直す', () => {
  const guess = (roll) => { const m = scene('top'); useMove(m, man('akai_1', '赤井男'), { random: () => roll }); return moveEffects(m, '赤井男').power; };
  assert.deepEqual([guess(0.1), guess(0.9)], [40, -10]);
  const shift = scene('top', { enemyShift: 'in' });
  useMove(shift, man('akai_2', '赤井次'));
  assert.equal(shift.enemyShift, 'normal');
  const cards = scene('top');
  useMove(cards, man('akai_3', '赤井三'), { redraw: () => [{ id: 'a', lv: 3 }, { id: 'b', lv: 9 }] });
  assert.deepEqual(cards.tactics.map(({ lv }) => lv), [4, 9]);
});

test('不時着は三振も四球もなくし、号令は併殺をなくす', () => {
  const odds = { dp: 0.1, sac: 0.1, double: 0.2, score: 0.5 };
  const chances = { strikeout: 0.2, hit: 0.25, homer: 0.05, walk: 0.08 };
  const bent = (id) => { const m = scene('top'); useMove(m, man(id, 'x')); return bendOdds(chances, odds, moveEffects(m, 'x')); };
  assert.deepEqual([bent('washio').strikeout, bent('washio').walk], [0, 0]);
  assert.ok(bent('washio').hit > chances.hit);
  assert.equal(bent('kuroda').odds.dp, 0);
  const none = bendOdds(chances, odds, moveEffects(scene('top'), 'x'));
  assert.deepEqual(none, { ...chances, odds });
});

function start(id, change = {}) {
  const state = ensureNineMembers({ week: 16, morale: 50, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
  const m = createRoyalMatchState(state);
  state.royalMatch = m;
  const batterIndex = state.team.findIndex((member) => member.id === id);
  Object.assign(m, {
    half: 'top', inning: '8回表', inningNum: 8, outs: 0, runners: '1塁', runnerNames: ['走者', null, null], done: false, needsIntervention: true, batterIndex, moves: [], notices: [], uniqueTacticUsed: {},
    isSameBatter: false, enemyShift: 'normal', enemyPlan: null, activeBuffs: [], conditions: {}, tactics: [{ id: 'auto_atk', name: 'おまかせ', lv: 4 }], ...change,
  });
  return { state, m };
}

test('実際の試合: 「使う」で技が出て紙で知らせ、打席が終わると消える。結果に技の名前が付く', () => {
  const { state, m } = start('saeki', { confirm: 'unique' });
  useConfirmed(state, m);
  assert.equal(m.confirm, null);
  assert.equal(m.notices.at(-1).title, '一歩譲ル');
  applyMatchTactic(state, m, 'auto_atk');
  assert.ok(m.logs.some((log) => log.includes('【一歩譲ル】')));
  assert.deepEqual(m.moves.filter(({ isShared }) => !isShared), []); // 次の打者が敬遠されると、共有の「意地」が付くことがある
  assert.equal(m.uniqueTacticUsed['佐伯'], true);
});

test('実際の試合: 号令のあとは、打って凡退しても1塁の走者が残らない', () => {
  for (let i = 0; i < 300; i += 1) {
    const { state, m } = start('kuroda', { confirm: 'unique' });
    useConfirmed(state, m);
    applyMatchTactic(state, m, 'auto_atk');
    const { kind, field } = m.instructedPlay;
    if (kind === 'out') assert.deepEqual(field.after, [false, true, false]);
  }
});
