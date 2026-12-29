import assert from 'node:assert/strict';
import test from 'node:test';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { applyMatchTactic, createRoyalMatchState, EXTRA_LEVEL, extraTactics } from '../js/royal_match.js';
import { DEF_TACTICS } from '../js/tactics.js';
import { renderRoyalMatchScreen } from '../js/ui.js';

function start() {
  const state = ensureNineMembers({ week: 16, morale: 50, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
  state.royalMatch = createRoyalMatchState(state);
  return { state, match: state.royalMatch };
}

test('全作戦には、引いた4枚のほかの、いま使える作戦が、低いレベルで並ぶ', () => {
  for (let i = 0; i < 40; i += 1) {
    const { match } = start();
    if (match.done) continue;
    const extras = extraTactics(match);
    const ids = [...match.tactics, ...extras].map(({ id }) => id);
    assert.equal(match.tactics.length, 4);
    assert.equal(new Set(ids).size, ids.length);
    assert.ok(extras.every(({ lv }) => lv === EXTRA_LEVEL));
    if (match.half === 'bottom') assert.equal(ids.length, DEF_TACTICS.length);
    else if (match.runners === 'なし') assert.ok(!ids.includes('steal') && !ids.includes('bunt') && !ids.includes('squeeze'));
  }
});

test('4枚のほかの作戦を選んでも、その作戦で打席が進む。選んだら、一覧は閉じる', () => {
  const { state, match } = start();
  const cardsIn = (html) => html.match(/class="rm-tactic-card/g).length;
  assert.equal(cardsIn(renderRoyalMatchScreen(state)), 4);
  assert.match(renderRoyalMatchScreen(state), /data-action="match-all-open"/);
  match.isShowingAll = true;
  assert.equal(cardsIn(renderRoyalMatchScreen(state)), 4 + extraTactics(match).length);
  assert.match(renderRoyalMatchScreen(state), /data-action="match-all-close"/);
  const extra = extraTactics(match).find(({ id }) => !['steal', 'hit_and_run', 'bunt', 'squeeze', 'safety'].includes(id));
  applyMatchTactic(state, match, extra.id);
  assert.ok(match.logs.includes(`【指示】${extra.name}（Lv.${EXTRA_LEVEL}）`));
  assert.equal(match.isShowingAll, false);
  assert.deepEqual(extraTactics({ tactics: [] }), []);
});

test('札のレベルは9まで。士気が高いほど上がり、おまかせだけは6まで', () => {
  const levels = (morale) => Array.from({ length: 700 }, () => {
    const state = ensureNineMembers({ week: 16, morale, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
    return createRoyalMatchState(state).tactics;
  }).flat();
  const [usual, high] = [levels(50), levels(100)];
  const top = (cards, isIn = () => true) => Math.max(...cards.filter(isIn).map(({ lv }) => lv));
  const isAuto = ({ id }) => id.startsWith('auto_');
  assert.ok(top(high, (card) => !isAuto(card)) === 9 && top(high, isAuto) <= 6);
  assert.ok(top(usual) <= 7);
  const average = (cards) => cards.reduce((sum, { lv }) => sum + lv, 0) / cards.length;
  assert.ok(average(high) > average(usual) + 1);
});
