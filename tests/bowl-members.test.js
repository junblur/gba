import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { ABSENT, candidatesOf, canJoin, deckOf, fighterOf, LOOKS, PARTY, pickStrong } from '../js/bowl_members.js';
import { BOWL_MESSAGES, BOWL_MOVES, BOWL_TOOLS, ownedTools, spendTools } from '../js/bowl_skills.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { MESSAGES } from '../js/messengers.js';
import { MOVES } from '../js/unique_moves.js';

const teamOf = (pos = '遊') => { const { team } = ensureNineMembers({ team: createHeroAndTeam('前田', pos) }); return [...team, { ...team[1], id: ABSENT, name: '赤井男' }]; };

test('試合の固有の技と伝令には、どれも丼勝負の効き目がある', () => {
  assert.deepEqual(Object.keys(MOVES).filter((id) => !BOWL_MOVES[id]), ['hasty']); // 赤井男の技と伝令だけは、仲間にならないので要らない
  assert.deepEqual(Object.keys(MESSAGES).filter((id) => !BOWL_MESSAGES[id]), ['misreport']);
});

test('札は1人4枚。守りを1枚は入れ、残りは強い順に選ぶ。足りなければ、体ひとつの札が入る', () => {
  const all = Object.values(ABILITY_DEFS);
  const sets = [all, [], ...all.map((ability) => [ability])];
  sets.map((abilities) => deckOf({ abilities })).forEach((deck) => {
    assert.deepEqual(deck.map(({ key }) => key), [0, 1, 2, 3]);
    assert.ok(deck.some(({ role }) => role === 'guard') && deck.every(({ num, role, icon }) => num >= 2 && num <= 9 && role && icon >= 0));
  });
  assert.deepEqual(deckOf({ abilities: all }).slice(1).map(({ num }) => num), [9, 9, 9]);
  assert.ok(deckOf({}).every(({ isBasic }) => isBasic));
});

test('弱点は、札にならない', () => {
  const weak = Object.values(ABILITY_DEFS).filter(({ type }) => type === 'red');
  assert.ok(weak.length && deckOf({ abilities: weak }).every(({ isBasic }) => isBasic));
});

test('どの隊員も勝負に出られ、絵がある。主人公と赤井男は、仲間に選べない', () => {
  ['遊', '投'].forEach((pos) => teamOf(pos).map(fighterOf).forEach(({ look, max, arm, lines, deck }) => {
    assert.ok(LOOKS.includes(look) && max >= 23 && max <= 36 && Number.isInteger(arm.lv) && lines.length === 6 && deck.length === 4);
  }));
  LOOKS.filter((look) => look !== ABSENT).forEach((look) => assert.ok(existsSync(new URL(`../img/bowl/back_${look}.png`, import.meta.url)), look));
  const state = { team: teamOf() };
  assert.ok(candidatesOf(state).some(({ id }) => id === ABSENT) && !candidatesOf(state).some(({ id }) => id === 'hero'));
  assert.equal(canJoin({ id: ABSENT }), false);
  const picked = pickStrong(state);
  assert.ok(new Set(picked).size === PARTY && !picked.includes(ABSENT) && !picked.includes('hero'));
});

test('道具は、持っている物だけを選べ、使った分だけ減る', () => {
  const state = { items: [{ id: 'onigiri', qty: 2 }, { id: 'bandage', qty: 1 }] };
  assert.deepEqual(ownedTools(state), ['onigiri', 'bandage']);
  assert.deepEqual(spendTools(state, ['onigiri', 'bandage']), [{ id: 'onigiri', qty: 1 }]);
  assert.deepEqual(state.items[0], { id: 'onigiri', qty: 2 });
  assert.ok(Object.values(BOWL_TOOLS).every(({ icon, ids }) => icon >= 0 && ids.length));
});
