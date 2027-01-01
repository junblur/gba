import assert from 'node:assert/strict';
import test from 'node:test';
import { boardScenes, renderBoardFace, sceneTimes, startBoard } from '../js/board_view.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { beforeRecap, hasBoard } from '../js/recap.js';
import { applyMatchTactic, createRoyalMatchState } from '../js/royal_match.js';
import { describeChange } from '../js/scoreboard.js';

const newState = () => ensureNineMembers({ week: 16, morale: 50, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });

// 1試合を最後まで進め、進むたびに check を呼ぶ
function playMatch(check) {
  const state = newState();
  const match = createRoyalMatchState(state);
  state.royalMatch = match;
  check(match, match.inningNum);
  for (let i = 0; i < 300 && !match.done; i++) {
    const { inningNum } = match;
    const isSettling = Boolean(match.rundown || match.foeDouble || match.foeHome); // 挟殺・重盗・敵の本盗の決着。場面をもう見せたので、記録は決着のあとの回から始まる
    applyMatchTactic(state, match, match.tactics[0]?.id ?? 'auto_atk');
    check(match, isSettling ? match.recap.sinceInning : inningNum);
  }
  assert.equal(match.done, true);
}

test('ボードを最後まで進めると、点・安打・回ごとの得点が、試合の本当の数字と同じになる', () => {
  let count = 0;
  for (let i = 0; i < 20; i++) {
    playMatch((match) => {
      if (match.recap.plays.length === 0 && !match.done) return;
      const last = boardScenes(match).at(-1);
      assert.deepEqual([last.score, last.line], [match.score, match.line]);
      if (!match.done) assert.deepEqual([last.half, last.inningNum, last.outs], [match.half, match.inningNum, match.outs]);
      count += 1;
    });
  }
  assert.ok(count > 40);
});

test('打席の記録にない点（敵の重盗でのサヨナラ）で終わっても、終わりの札は本当の点数になる', () => {
  const line = { team: { runs: [2], hits: 5 }, enemy: { runs: [3], hits: 4 } };
  const match = { enemyTeam: '第二遊撃隊', half: 'bottom', inningNum: 10, outs: 1, done: true, resultText: '', score: { team: 2, enemy: 3 }, line, recap: { sinceInning: 10, view: { half: 'bottom', inningNum: 10, outs: 1, score: { team: 2, enemy: 2 }, line: { team: { runs: [2], hits: 5 }, enemy: { runs: [2], hits: 4 } } }, plays: [] } };
  const last = boardScenes(match).at(-1);
  assert.deepEqual([last.kind, last.score, last.line, last.scoredSide], ['end', match.score, line, 'enemy']);
});

test('ボードは、点が入ったか、回が進んだか、試合が終わったときだけ出る', () => {
  for (let i = 0; i < 20; i++) {
    playMatch((match, inningNum) => {
      const { plays } = match.recap;
      const isExpected = match.done || (plays.length > 0 && (match.inningNum !== inningNum || plays.some(({ runs }) => runs > 0)));
      assert.equal(hasBoard(match), isExpected);
    });
  }
  assert.equal(hasBoard({ inningNum: 1 }), false); // 前のセーブ
});

test('ボードを出す前の試合画面には、先の点数や記録を見せない', () => {
  playMatch((match) => {
    const before = beforeRecap(match);
    const gained = (half) => match.recap.plays.filter((play) => play.half === half).reduce((sum, { runs }) => sum + runs, 0);
    assert.equal(before.score.team + gained('top'), match.score.team);
    assert.equal(before.score.enemy + gained('bottom'), match.score.enemy);
    assert.equal(before.done, false);
    assert.ok(!before.logs.some((log) => log.includes('試合終了')));
    assert.ok(before.logs.length <= match.logs.length - match.recap.plays.length);
  });
});

const sample = () => ({
  enemyTeam: '第二遊撃隊', half: 'top', inningNum: 3, outs: 0, done: false,
  recap: {
    sinceInning: 2,
    view: { half: 'bottom', inningNum: 2, outs: 1, score: { team: 1, enemy: 0 }, line: { team: { runs: [1, 0], hits: 2 }, enemy: { runs: [0], hits: 1 } } },
    plays: [
      { half: 'bottom', inningNum: 2, name: '早瀬', kind: 'homerun', label: '本塁打', runs: 1, outs: 1, bases: [false, false, false] },
      { half: 'bottom', inningNum: 2, name: '小暮', kind: 'out', label: '併殺打', runs: 0, outs: 3, bases: [false, false, false] },
    ],
  },
});

test('場面の順番と時間。点が入ったところは長く見せ、打席が多くても8秒ほどに収める', () => {
  const scenes = boardScenes(sample());
  assert.deepEqual(scenes.map(({ kind }) => kind), ['start', 'run', 'play', 'turn']);
  const times = sceneTimes(scenes);
  assert.ok(times[1] > times[2]);
  const long = sample();
  long.recap.plays = Array.from({ length: 40 }, () => long.recap.plays[0]);
  assert.ok(sceneTimes(boardScenes(long)).reduce((a, b) => a + b, 0) <= 8100);
});

test('得点した札だけがめくれ、相手の得点は悪い知らせの色で出る', () => {
  const [start, run] = boardScenes(sample());
  assert.doesNotMatch(renderBoardFace(start), /is-turned/);
  const html = renderBoardFace(run, start);
  assert.equal(html.match(/is-turned/g).length, 3); // 回の点・計・安打
  assert.match(html, /二回裏/);
  assert.match(html, /is-bad is-new"><span>早瀬<\/span><b>本塁打<\/b><em>1点/);
  assert.match(renderBoardFace({ ...run, done: true, resultText: '勝利！ 1 - 1' }, run), /試合終了[\s\S]*勝利！/);
});

test('1回押すと最後の場面へ飛び、もう1回押すと閉じる。放っておいても最後まで進む', () => {
  const open = () => {
    const queue = [];
    const canvas = (side) => ({ dataset: { side }, classList: { toggle() {} } });
    const face = {};
    const layer = { dataset: {}, isRemoved: false, querySelector: () => face, querySelectorAll: () => [canvas('team'), canvas('enemy')], remove() { this.isRemoved = true; } };
    const log = { done: 0 };
    const timer = { setTimeout: (fn) => queue.push(fn), clearTimeout: () => { queue.length = 0; } };
    const board = startBoard({ screen: { ownerDocument: { createElement: () => layer }, append() {} }, match: sample(), onDone: () => { log.done += 1; }, timer });
    return { board, face, layer, log, queue };
  };
  const tapped = open();
  tapped.board.tap();
  assert.match(tapped.face.innerHTML, /三回表/);
  assert.equal(tapped.log.done, 0);
  tapped.board.tap();
  assert.deepEqual([tapped.log.done, tapped.layer.isRemoved, tapped.queue.length], [1, true, 0]);

  const waiting = open();
  for (let i = 0; i < 10 && waiting.log.done === 0; i++) waiting.queue.shift()();
  assert.equal(waiting.log.done, 1);
});

test('回の呼び方は、攻守交代の知らせと同じ', () => {
  const play = { inningNum: 2, isOwnBatting: false };
  assert.equal(describeChange(play, { half: 'top', inningNum: 3 }).title, '三回表');
});
