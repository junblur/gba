import assert from 'node:assert/strict';
import test from 'node:test';
import { CARD_ART, CARD_COLORS } from '../js/card_art.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { applyMatchTactic, ATK_TACTICS, createRoyalMatchState, DEF_TACTICS } from '../js/royal_match.js';
import { resolveOut } from '../js/shift.js';
import { renderCardArt } from '../js/ui_card_art.js';

test('おまかせのほかの作戦には、それぞれ違う絵がある。大きさと色も正しい', () => {
  const ids = [...ATK_TACTICS, ...DEF_TACTICS].map(({ id }) => id).filter((id) => !id.startsWith('auto_'));
  assert.equal(new Set(ids.map((id) => CARD_ART[id]?.join('/'))).size, ids.length);
  for (const rows of Object.values(CARD_ART)) {
    assert.ok(rows.every((row) => row.length === rows[0].length && [...row].every((code) => code === '.' || CARD_COLORS[code])));
  }
  for (const id of ids) assert.match(renderCardArt(id), /^<svg/);
  assert.equal(renderCardArt('auto_atk'), renderCardArt('auto_def'));
});

test('ゴロの間に進塁: 走者が1つ進み、3塁の走者は生還する。2アウトなら進まない', () => {
  const odds = { dp: 0, sac: 0, advance: 1 };
  assert.deepEqual(resolveOut([true, false, true], 0, odds), { bases: [false, true, false], outs: 1, runs: 1, label: 'ゴロの間に進塁' });
  assert.equal(resolveOut([true, false, false], 2, odds).label, '');
  assert.equal(resolveOut([true, false, false], 0, { dp: 0, sac: 0 }).label, '');
});

test('守備の作戦の、相手の巧打・長打力を下げる効き目が、試合で働く', () => {
  const origin = ensureNineMembers({ week: 16, morale: 50, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
  const base = createRoyalMatchState(origin);
  const hitRate = (tactic) => {
    let hits = 0;
    for (let i = 0; i < 9000; i += 1) {
      const match = structuredClone(base);
      Object.assign(match, { half: 'bottom', inningNum: 8, enemyBatterIndex: i % 9, enemyPlan: null, activeBuffs: [], conditions: {}, tactics: [{ ...tactic, lv: 4 }] });
      applyMatchTactic({ ...origin, royalMatch: match }, match, tactic.id);
      hits += ['single', 'double', 'homerun'].includes(match.instructedPlay.kind);
    }
    return hits / 9000;
  };
  assert.ok(DEF_TACTICS.find(({ id }) => id === 'pitch_to_contact').contactMod < 0);
  assert.ok(hitRate({ id: 'test', name: '試し', contactMod: -30 }) < hitRate({ id: 'test', name: '試し' }) - 0.03);
});
