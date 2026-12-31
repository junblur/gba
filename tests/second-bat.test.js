import assert from 'node:assert/strict';
import test from 'node:test';
import { cheerOf } from '../js/cheer.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { advanceHalf, endIfSettled, halfWord, orderWord } from '../js/innings.js';
import { newsOf } from '../js/match_report.js';
import { beforeRecap } from '../js/recap.js';
import { boardScenes, renderBoardFace } from '../js/board_view.js';
import { applyMatchTactic, createRoyalMatchState, ROYAL_MATCH_SCHEDULE } from '../js/royal_match.js';
import { cellOf } from '../js/scoreboard.js';
import { turningPointOf } from '../js/turning_point.js';
import { TURN_WORDS } from '../js/turn_words.js';
import { renderShiftPanel } from '../js/ui_shift.js';
import { renderScoreboard } from '../js/ui_scoreboard.js';

const home = (over = {}) => ({ isHome: true, half: 'bottom', inningNum: 9, outs: 3, score: { team: 2, enemy: 1 }, logs: [], denreiAtk: 0, denreiDef: 0, ...over });
const campaign = (week) => ensureNineMembers({ week, morale: 50, luck: 4, food: 50, stamina: 80, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });

test('後攻は、第2戦・第4戦・最終戦', () => {
  assert.deepEqual(ROYAL_MATCH_SCHEDULE.map(orderWord), ['先攻', '後攻', '先攻', '後攻', '先攻', '後攻']);
});

test('後攻の試合は、表に守り、裏に攻める', () => {
  const m = home({ inningNum: 1, outs: 0 });
  assert.equal(halfWord(m), '表');
  advanceHalf(m);
  assert.deepEqual([m.half, m.inning], ['top', '1回裏']);
  advanceHalf(m);
  assert.deepEqual([m.half, m.inning], ['bottom', '2回表']);
  const away = { half: 'top', inningNum: 1, score: { team: 0, enemy: 0 }, logs: [] };
  advanceHalf(away);
  assert.deepEqual([away.half, away.inning], ['bottom', '1回裏']);
});

test('9回表を守り切れば勝ち。裏で勝ち越せばサヨナラ。同点なら延長、負けたままなら敗戦', () => {
  const ended = (over) => { const m = home(over); return [endIfSettled(m), m.resultText]; };
  assert.deepEqual(ended(), [true, '勝利！ 2 - 1']);
  assert.deepEqual(ended({ outs: 2 }), [false, undefined]); // 守りの途中
  assert.deepEqual(ended({ half: 'top', outs: 1 }), [true, 'サヨナラ勝ち！ 2 - 1']);
  assert.deepEqual(ended({ half: 'top', outs: 1, score: { team: 1, enemy: 1 } }), [false, undefined]);
  assert.deepEqual(ended({ inningNum: 8 }), [false, undefined]);
  const lost = home({ half: 'top', score: { team: 0, enemy: 1 } });
  advanceHalf(lost);
  assert.deepEqual([lost.done, lost.resultText], [true, '敗戦… 0 - 1']);
  const tied = home({ half: 'top', score: { team: 1, enemy: 1 } });
  advanceHalf(tied);
  assert.deepEqual([tied.done, tied.inningNum, tied.half, tied.denreiAtk], [undefined, 10, 'bottom', 1]);
});

test('先攻の試合の終わり方は、今までと同じ', () => {
  const m = { half: 'bottom', inningNum: 9, outs: 1, score: { team: 1, enemy: 2 }, logs: [] };
  assert.ok(endIfSettled(m));
  assert.equal(m.resultText, '無念の幕切れ… 1 - 2');
  const early = { half: 'top', inningNum: 9, outs: 3, score: { team: 1, enemy: 2 }, logs: [] };
  assert.ok(endIfSettled(early));
  assert.equal(early.resultText, '敗戦… 1 - 2');
});

test('サヨナラ勝ちは、金色の筆文字と、仲間が集まる場面になる', () => {
  const play = { isOwnBatting: true, isHome: true, inningNum: 9, leadBefore: 0, runs: 1, kind: 'single', outsAfter: 1 };
  const turn = turningPointOf(play);
  assert.deepEqual(turn, { id: 'sayonara', tone: 'good' });
  assert.match(TURN_WORDS.sayonara.good, /^data:image\/png/);
  assert.deepEqual(cheerOf(play, turn), { kind: 'hero', place: 'first', isOver: true });
  assert.equal(turningPointOf({ ...play, isHome: false }).id, 'kesshou'); // 先攻なら、まだ裏がある
  assert.notEqual(turningPointOf({ ...play, isOwnBatting: false })?.id, 'sayonara'); // 後攻の試合では、相手のサヨナラはない
  assert.equal(cheerOf({ ...play, runs: 0, leadBefore: -1, outsAfter: 3, kind: 'out' }, null).isOver, true); // 負けて終わった
});

test('本当の試合を回して、回の数・得点板・記事・得点ボードが正しい', () => {
  const results = new Set();
  for (let i = 0; i < 90 || (i < 500 && !(results.has('敗戦…') && results.has('勝利！'))); i++) {
    const state = campaign([40, 104, 200][i % 3]);
    const m = createRoyalMatchState(state);
    state.royalMatch = m;
    assert.ok(m.isHome && m.half === 'bottom' || m.inning !== '1回表');
    for (let turn = 0; turn < 400 && !m.done; turn++) {
      applyMatchTactic(state, m, m.tactics[turn % 4]?.id ?? 'auto_def');
      const scenes = boardScenes(m);
      for (const scene of scenes) assert.doesNotMatch(renderBoardFace(scene), /undefined|NaN/);
      assert.equal(beforeRecap(m).done, false);
    }
    const { team, enemy } = m.line;
    assert.equal(enemy.runs.length, m.inningNum);
    const isSkipped = team.runs.length === m.inningNum - 1; // 裏の攻撃をしなかった
    assert.equal(isSkipped, m.resultText.startsWith('勝利！') && cellOf(m, 'team', m.inningNum) === '×');
    if (m.resultText.startsWith('サヨナラ')) assert.ok(m.score.team > m.score.enemy); // 決勝点のあと、別の走者が本塁で憤死して3死になることもある
    const html = renderScoreboard(m);
    assert.ok(html.indexOf('補給隊') > html.indexOf('</th>'));
    const news = newsOf(m, state.team);
    if (news) assert.doesNotMatch(`${news.headline}${news.subline}${news.article}`, /undefined|NaN/);
    results.add(m.resultText.split(' ')[0]);
  }
  assert.ok(results.has('敗戦…') && results.has('勝利！'), [...results].join());
});

test('攻撃のときだけ、相手投手の持ち球が出る。継投なら、代わった投手の球になる', () => {
  const state = campaign(40);
  const m = createRoyalMatchState(state);
  const own = state.team[1];
  const panel = (over) => renderShiftPanel({ ...m, ...over }, own);
  assert.match(panel({ half: 'top', enemyRelief: false }), /134粁[\s\S]*is-special/);
  assert.match(panel({ half: 'top', enemyRelief: true }), /129粁[\s\S]*フォーク/);
  assert.doesNotMatch(panel({ half: 'bottom' }), /sh-balls/);
});
