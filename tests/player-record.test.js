import assert from 'node:assert/strict';
import test from 'node:test';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { giveMatchReward } from '../js/match_reward.js';
import { averageText, eraText, keepRecords, notePlay, totalOf } from '../js/player_record.js';
import { applyMatchTactic, createRoyalMatchState } from '../js/royal_match.js';
import { renderBattleReport, renderRecordBox, renderRecordStrip } from '../js/ui_record.js';

const bat = (m, over) => notePlay(m, { isOwnBatting: true, batter: '甲', ...over });
const pitch = (m, over) => notePlay(m, { isOwnBatting: false, pitcher: '乙', ...over });
const sum = (lines, key) => Object.values(lines).reduce((total, line) => total + line[key], 0);
const campaign = () => ensureNineMembers({ week: 40, morale: 50, luck: 4, food: 50, stamina: 80, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
const playOut = (state) => {
  state.royalMatch = createRoyalMatchState(state);
  for (let turn = 0; turn < 400 && !state.royalMatch.done; turn++) applyMatchTactic(state, state.royalMatch, state.royalMatch.tactics[turn % 4]?.id ?? 'auto_atk');
  return state.royalMatch;
};

test('四球・犠牲飛球・送り軽打は打数に入れず、失策と併殺打の点は打点にしない', () => {
  const m = {};
  bat(m, { kind: 'single', runs: 1 });
  bat(m, { kind: 'walk' });
  bat(m, { kind: 'out', label: '犠牲飛球', runs: 1, outs: 1 });
  bat(m, { kind: 'out', label: '送り軽打成功！', outs: 1 });
  bat(m, { kind: 'error', runs: 1 });
  bat(m, { kind: 'out', label: '併殺打', runs: 1, outs: 2 });
  bat(m, { kind: 'out', keepsBatter: true, label: '奪塁失敗…', outs: 1 });
  assert.deepEqual(m.box.batting.甲, { atBats: 3, hits: 1, doubles: 0, triples: 0, homers: 0, runs: 2, walks: 1, slams: 0 });
  assert.equal(averageText(m.box.batting.甲), '.333');
});

test('投手は、とったアウトを全部数え、失策で入った点は自責点にしない', () => {
  const m = {};
  pitch(m, { kind: 'strikeout', outs: 1 });
  pitch(m, { kind: 'out', keepsBatter: true, outs: 1 });
  pitch(m, { kind: 'error', runs: 1 });
  pitch(m, { kind: 'homerun', runs: 1 });
  assert.deepEqual(m.box.pitching.乙, { outs: 2, strikeouts: 1, walks: 0, hits: 1, errors: 1, lost: 2, earned: 1 });
  assert.equal(eraText(m.box.pitching.乙), '13.50');
  assert.deepEqual([averageText({ atBats: 0, hits: 0 }), averageText({ atBats: 2, hits: 2 }), eraText({ outs: 0, earned: 3 })], ['－', '1.000', '－']);
});

test('本当の試合で、安打・得点・アウトの数が、得点板と合う', () => {
  for (let i = 0; i < 25; i++) {
    const state = campaign();
    const m = playOut(state);
    assert.equal(sum(m.box.batting, 'hits'), m.line.team.hits);
    assert.equal(sum(m.box.pitching, 'lost'), m.score.enemy);
    assert.ok(sum(m.box.batting, 'runs') <= m.score.team);
    const innings = m.line.enemy.runs.length;
    if (m.score.enemy <= m.score.team) assert.equal(sum(m.box.pitching, 'outs'), innings * 3);
  }
});

test('成績は、試合を片づけるときに1回だけ、隊員の合計に足される', () => {
  const state = campaign();
  const first = playOut(state);
  const { hits } = first.box.batting.前田;
  giveMatchReward(state, first);
  assert.deepEqual([state.team[0].record.games, state.team[0].record.batting.hits], [1, hits]);
  const second = playOut(state);
  assert.equal(totalOf(state.team[0], second.box).batting.hits, hits + second.box.batting.前田.hits);
  keepRecords(state, second);
  assert.equal(state.team[0].record.games, 2);
});

test('画面には、名前を安全な文字にして出し、抜けた言葉がない', () => {
  const state = campaign();
  assert.match(renderRecordBox(state.team[0]), /まだ試合に出ていない/);
  const m = playOut(state);
  const html = [renderBattleReport(state), ...state.team.map((member) => renderRecordBox({ ...member, record: totalOf(member, m.box) })),
    ...['top', 'bottom'].flatMap((half) => state.team.map((member) => renderRecordStrip({ ...m, done: false, half }, member)))].join('');
  assert.doesNotMatch(html, /undefined|NaN|null|\[object/);
  state.team[0].name = '<b>';
  m.box.batting = { '<b>': m.box.batting.前田 };
  assert.ok(renderBattleReport(state).includes('&lt;b&gt;'));
});
