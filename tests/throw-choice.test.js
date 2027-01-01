import assert from 'node:assert/strict';
import test from 'node:test';
import { planField } from '../js/fielding.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { playHit } from '../js/hit_play.js';
import { createTacticPlay } from '../js/home_order.js';
import { askHome } from '../js/home_play.js';
import { describeEffect } from '../js/match_effects.js';
import { createRoyalMatchState } from '../js/royal_match.js';
import { advanceTrailer, decideThrow, guardFor } from '../js/throw_choice.js';

const POSITIONS = ['投', '捕', '内', '内', '内', '内', '外', '外', '外'];
const nine = (arms = [50, 50, 50]) => POSITIONS.map((pos, i) => ({ id: `m${i}`, name: `隊員${i}`, pos, arm: i >= 6 ? arms[i - 6] : 50, defense: 50 }));
const DEFEND = { half: 'bottom', inningNum: 3, outs: 0, score: { team: 2, enemy: 0 }, enemyTeam: '第三歩兵大隊' };
// 足の速い走者が2塁にいる、敵の単打。乱数は、全部 roll
const hitBy = (m, over = {}, roll = 0.5) => playHit(m, {
  bases: [false, true, false], names: [null, '鬼頭', null], odds: { double: 0, triple: 1, score: 0.2 }, homerRate: 0, fielders: nine(), speed: 50, runSpeed: 70, batterName: '打者', ids: ['x'], shift: 'normal', advances: false, ...over,
}, () => roll);

test('肩の良い外野手が追うほど、刺しやすい。攻撃のときは使わない', () => {
  const edge = (side) => guardFor(DEFEND, { fielders: nine([80, 50, 20]), sides: side }, () => 0.5).edge;
  assert.ok(edge([1, 0, 0]) > edge([0, 1, 0]) && edge([0, 1, 0]) > edge([0, 0, 1]));
  assert.equal(guardFor({ ...DEFEND, half: 'top' }, { fielders: nine() }, () => 0.5), null);
});

test('二塁へ投げると、1点入るが、打者は一塁に止まる', () => {
  const play = hitBy({ ...DEFEND, homeChoice: false });
  assert.deepEqual([play.runs, play.outs, play.runners, play.home.isShown, play.home.isConceded], [1, 0, '1塁', false, true]);
  assert.match(play.text, /二塁へ返球.*打者を止めた/);
});

test('本塁へ投げて間に合わないと、1点入り、打者は二塁へ進む', () => {
  const play = hitBy({ ...DEFEND, homeChoice: true });
  assert.deepEqual([play.runs, play.outs, play.runners, play.home.isShown], [1, 0, '2塁', true]);
  const first = hitBy({ ...DEFEND, homeChoice: true }, { bases: [true, true, false], names: ['甲', '鬼頭', null] });
  assert.equal(first.runners, '1・3塁');
});

test('本塁で刺せば、点が入らず1死。3つ目のアウトなら、だれも進まない', () => {
  const shot = (outs) => playHit({ ...DEFEND, outs, homeChoice: true }, {
    bases: [false, true, false], names: [null, '鬼頭', null], odds: { double: 0, triple: 1, score: 0.1 }, homerRate: 0, fielders: nine(), speed: 50, runSpeed: 75, batterName: '打者', ids: ['x'], shift: 'normal', advances: false,
  }, (() => { const queue = [0.9, 0.9, 0.5, 0.9, 0.97]; return () => queue.shift() ?? 0.99; })());
  const play = shot(0);
  assert.deepEqual([play.label, play.runs, play.outs, play.runners], ['本塁憤死', 0, 1, '2塁']);
  assert.equal(shot(2).runners, '1塁');
});

test('敵は、大きくリードしているか、刺せそうにないときだけ、本塁をあきらめる', () => {
  const decide = (over, rate, will = 0.1) => decideThrow({ half: 'top', score: { team: 0, enemy: 0 }, ...over }, { isGoing: true, isSafe: false, rate }, { guard: null, will });
  assert.equal(decide({}, 0.6).isConceded, false);
  assert.equal(decide({ score: { team: 0, enemy: 3 } }, 0.6).isConceded, true);
  const gone = decide({}, 0.9);
  assert.deepEqual([gone.isConceded, gone.home.isSafe, gone.home.isShown], [true, true, false]);
  assert.equal(decide({}, 0.9, 0.9).isConceded, false);
});

test('先の塁がうまっていれば、うしろの走者は進めない', () => {
  const next = [true, true, true];
  assert.equal(advanceTrailer(next, true), false);
  const open = [true, false, false];
  assert.ok(advanceTrailer(open, false) && open[1] && !open[0]);
});

test('本当の試合で、きかれてから答えると、同じ打球の続きになる。きくのは、投げる前', () => {
  let asked = 0;
  for (let i = 0; i < 4000 && asked < 10; i++) {
    const state = ensureNineMembers({ week: 40, morale: 50, luck: 4, food: 50, stamina: 80, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
    const m = createRoyalMatchState(state);
    state.royalMatch = Object.assign(m, { half: 'bottom', inning: '4回裏', inningNum: 4, outs: 0, score: { team: 2, enemy: 2 }, runners: '2塁', runnerNames: [null, '鬼頭', null], needsIntervention: true });
    let preview = null;
    const player = createTacticPlay({ getState: () => state, ask: (play) => { preview = play; } });
    if (player.start({ tacticId: 'auto_def' }) || preview?.home?.kind !== 'throw') continue;
    asked += 1;
    const isHome = asked % 2 === 0;
    const play = player.answer(isHome);
    assert.deepEqual([play.field.roll, play.home?.guard ?? preview.home.guard, play.field.chaseAt], [preview.field.roll, preview.home.guard, preview.home.guard.at]);
    const [a, b] = [planField(preview), planField(play)];
    assert.deepEqual([a.ball[0], a.homeAskMs], [b.ball[0], b.homeAskMs]);
    if (!isHome) assert.ok(play.runs >= 1 && !play.home.isShown);
    assert.equal(m.homeChoice, undefined);
  }
  assert.ok(asked >= 5, `${asked}回`);
});

test('きく画面に、外野手の肩・守備と、走者の足が出る', () => {
  let html = '';
  const layer = { set innerHTML(text) { html = text; }, get innerHTML() { return html; }, querySelector: () => ({}), querySelectorAll: () => [], remove() {} };
  askHome({ querySelector: () => ({ ownerDocument: { createElement: () => layer }, append() {} }) }, { name: '鬼頭', rate: 0.7, kind: 'throw', guard: { name: '平田', at: '中', arm: 65, defense: 55 }, runSpeed: 72 }, () => {});
  for (const word of ['本塁へ！', '二塁へ！', '刺せるのは三割', '平田', 'rank-C', '走者の足', 'rank-B', '1点はあきらめる']) assert.ok(html.includes(word), word);
  assert.equal(describeEffect({ kind: 'single', runs: 1, isOwnBatting: false, batterName: '打者', home: { isConceded: true, isShown: false } }).gloss, '二塁へ返球');
});
