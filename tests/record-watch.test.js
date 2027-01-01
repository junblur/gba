import assert from 'node:assert/strict';
import test from 'node:test';
import { bgmFor } from '../js/bgm.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { heatOf } from '../js/heat.js';
import { cycleWatch, endWord, foeWatch, isHushed, isWatchStop, noteWatchEnd, ownWatch, takeSilence, takeWatchNews, watchEnd, watchOf } from '../js/record_watch.js';
import { composeSilence, SILENCE_MS, silenceLine } from '../js/record_watch_view.js';
import { applyMatchTactic, createRoyalMatchState } from '../js/royal_match.js';
import { renderRoyalMatchScreen } from '../js/ui.js';
import { isEndGood, newsWord, renderWatchBar, watchClass } from '../js/ui_record_watch.js';

const LINE = { outs: 15, hits: 0, walks: 1, errors: 0, lost: 0, strikeouts: 4 };
const defense = (line = {}, over = {}) => ({ half: 'bottom', inningNum: 6, outs: 0, runners: 'なし', score: { team: 1, enemy: 0 }, line: { team: { hits: 3 }, enemy: { hits: 0 } }, box: { pitching: { 泉水: { ...LINE, ...line } }, batting: {} }, ...over });
const attack = (over = {}) => ({ half: 'top', inningNum: 6, outs: 0, runners: 'なし', score: { team: 0, enemy: 0 }, line: { team: { hits: 0 }, enemy: { hits: 2 } }, box: { pitching: {}, batting: {} }, ...over });

test('5回を終えてから始まり、7回・8回を終えると段が進む', () => {
  assert.deepEqual([14, 15, 20, 21, 23, 24, 26].map((outs) => ownWatch(defense({ outs }))?.stage ?? 0), [0, 1, 1, 2, 2, 3, 3]);
  assert.equal(ownWatch(defense({ outs: 24 })).left, 3);
  assert.deepEqual([ownWatch(defense({ walks: 0 })).id, ownWatch(defense()).id], ['perfect', 'noHit']);
  for (const over of [{ hits: 1 }, { lost: 1 }]) assert.equal(ownWatch(defense(over)), null);
  const relief = defense(); relief.box.pitching.平田 = { ...LINE, outs: 0 };
  assert.equal(ownWatch(relief), null, '投手を代えると、1人で達成する記録は終わる');
});

test('打つ番は、全塁打達成がかかる打者が先で、次が敵の無安打', () => {
  const three = { hits: 3, doubles: 1, triples: 0, homers: 1 };
  const m = attack({ box: { pitching: {}, batting: { 前田: three } } });
  assert.deepEqual([cycleWatch(m, '前田').missing, watchOf(m, '前田').id, watchOf(m, '平田').id], ['三塁打', 'cycle', 'foeNoHit']);
  assert.equal(cycleWatch(attack({ box: { batting: { 前田: { ...three, homers: 0, hits: 2 } } } }), '前田'), null);
  assert.equal(foeWatch(attack({ inningNum: 5 })), null);
  assert.deepEqual([6, 8, 9].map((inningNum) => foeWatch(attack({ inningNum })).stage), [1, 2, 3]);
  assert.equal(foeWatch(attack({ line: { team: { hits: 1 }, enemy: { hits: 0 } } })), null);
});

test('一ノ段は回の先頭だけ、二ノ段からは全部の打席を見せる', () => {
  assert.equal(isWatchStop(defense(), null), true);
  assert.equal(isWatchStop(defense({ outs: 16 }, { outs: 1 }), null), false);
  assert.equal(isWatchStop(defense({ outs: 22 }, { outs: 1 }), null), true);
  assert.equal(isWatchStop(defense({ hits: 1 }), null), false);
});

test('終わり方は4つ。見ていない打席で途切れたら、紙で知らせる', () => {
  const before = (over) => ownWatch(defense(over));
  assert.equal(watchEnd(before(), defense({ hits: 1 })).kind, 'broken');
  assert.equal(watchEnd(before({ walks: 0 }), defense({ walks: 1 })).kind, 'slipped');
  assert.equal(watchEnd(before(), defense({ outs: 16 })), null);
  assert.equal(watchEnd(before({ outs: 26 }), defense({ outs: 27 }, { done: true })).kind, 'done');
  assert.equal(watchEnd(before({ outs: 26 }), defense({ outs: 27 }, { done: true, score: { team: 0, enemy: 0 } })), null, '勝たないと、達成にならない');
  const broke = watchEnd(foeWatch(attack()), attack({ line: { team: { hits: 1 }, enemy: { hits: 2 } } }));
  assert.ok(broke.kind === 'broke' && isEndGood(broke));
  const m = defense({ hits: 1 });
  noteWatchEnd(before(), m, false, '打者');
  assert.match(m.notices[0].text, /泉水に、拍手/);
  const seen = defense({ hits: 1 });
  noteWatchEnd(before(), seen, true, '打者');
  assert.equal(seen.notices, undefined);
  for (const kind of ['broken', 'slipped', 'broke', 'done']) assert.equal(endWord({ kind, id: 'noHit', name: '泉水' }).length, 2);
});

test('知らせは段ごとに1回。三ノ段は打者ごと。ベンチの沈黙は、二ノ段に入ったときの1回だけ', () => {
  const m = defense();
  assert.deepEqual([takeWatchNews(m, ownWatch(m)), takeWatchNews(m, ownWatch(m)), takeSilence(m)], [true, false, null]);
  m.box.pitching.泉水.outs = 21;
  assert.equal(takeSilence(m).name, '泉水');
  assert.equal(takeSilence(m), null);
  const words = [24, 25, 26].map((outs) => { m.box.pitching.泉水.outs = outs; assert.equal(takeWatchNews(m, ownWatch(m)), true); return newsWord(ownWatch(m))[0]; });
  assert.deepEqual(words, ['あと三人', 'あと二人', 'あと一人']);
});

test('二ノ段から曲が止まり、投手が汗をかく。守りが終わると曲はもどる', () => {
  const week = { week: 40, screen: 'royal_match' };
  const quiet = { ...defense({ outs: 21 }, { inningNum: 8, score: { team: 5, enemy: 0 } }), enemyTeam: '第二遊撃隊' };
  assert.equal(isHushed(quiet), true);
  assert.equal(bgmFor({ ...week, royalMatch: quiet }), null);
  assert.ok(bgmFor({ ...week, royalMatch: { ...quiet, half: 'top' } }));
  assert.equal(heatOf(quiet).pitcher.sweat, 1);
  assert.equal(heatOf({ ...quiet, box: {} }), null);
});

test('帯に残りの人数が出て、段で見た目が変わる。画面にも出る', () => {
  assert.match(renderWatchBar(defense()), /無安打　継続中.*あと12人/s);
  assert.match(renderWatchBar(defense({ outs: 26, walks: 0 })), /is-stage3.*完全試合.*あと一人/s);
  assert.match(renderWatchBar(attack()), /無安打ヲ破レ/);
  assert.equal(renderWatchBar(defense({ hits: 1 })), '');
  assert.deepEqual([watchClass(defense({ outs: 21 })), watchClass(defense({ hits: 1 }))], [' rw-2', '']);
  const state = ensureNineMembers({ week: 40, morale: 50, luck: 4, food: 50, stamina: 80, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
  const m = state.royalMatch = createRoyalMatchState(state);
  Object.assign(m, { half: 'bottom', inning: '8回裏', inningNum: 8, needsIntervention: true, tactics: [{ id: 'auto_def', name: 'おまかせ', lv: 4 }], box: { batting: {}, pitching: { [m.activePitcherName]: { ...LINE, outs: 21 } } } });
  assert.match(renderRoyalMatchScreen(state), /rw-bar is-own is-stage2/);
  for (let i = 0; i < 200 && !m.instructedPlay?.ended; i++) { m.needsIntervention = true; applyMatchTactic(state, m, 'auto_def'); if (m.half !== 'bottom') break; }
  assert.ok(m.instructedPlay, '試合の中で、動く');
});

test('ベンチの沈黙は、最初から最後まで描ける', () => {
  for (let ms = 0; ms < SILENCE_MS; ms += 400) {
    const image = composeSilence({ look: 'own', mates: ['own', 'own', 'own'] }, ms);
    assert.equal(image.data.length, image.w * image.h * 4);
    assert.ok(silenceLine('泉水', ms));
  }
});
