import assert from 'node:assert/strict';
import test from 'node:test';
import { FATED, fatedLine, fatedOf, playFated, settleFated } from '../js/fated.js';
import { duelLineOf, notePlay } from '../js/player_record.js';
import { enemyBatterOf } from '../js/rivals.js';
import { moveEffects, spendMoves } from '../js/unique_moves.js';

const [A, B] = [{ name: '鬼頭' }, { name: '泉水' }];
const meet = (m, ...kinds) => { kinds.forEach((kind) => notePlay(m, { isOwnBatting: false, kind, outs: Number(kind === 'out'), pitcher: B.name, foe: A.name })); return m; };
const start = () => ({ half: 'bottom' });

test('打者と投手の組ごとに、対戦を数える。四球は打数に入れない', () => {
  const m = meet(start(), 'single', 'walk', 'strikeout', 'homerun');
  assert.deepEqual(duelLineOf(m.box, '鬼頭', '泉水'), { atBats: 3, hits: 2, homers: 1, strikeouts: 1 });
  assert.equal(duelLineOf(m.box, '鬼頭', '別の人').atBats, 0);
  notePlay(m, { isOwnBatting: true, kind: 'single', batter: '前田', foe: '黒田' });
  assert.equal(duelLineOf(m.box, '前田', '黒田').hits, 1);
  notePlay(m, { isOwnBatting: false, keepsBatter: true, kind: 'out', pitcher: '泉水', foe: '鬼頭' });
  assert.equal(duelLineOf(m.box, '鬼頭', '泉水').atBats, 3); // 奪塁などで終わった分は、数えない
});

test('片方が大きく勝っているときだけ、因縁になる。1試合に1回だけ', () => {
  assert.equal(fatedOf(start(), A, B), null);
  assert.equal(fatedOf(meet(start(), 'single'), A, B), null);
  assert.equal(fatedOf(meet(start(), 'single', 'double'), A, B).leader, 'batter');
  assert.equal(fatedOf(meet(start(), 'single', 'double', 'out', 'out'), A, B), null);
  assert.equal(fatedOf(meet(start(), 'strikeout', 'strikeout'), A, B).leader, 'pitcher');
  assert.equal(fatedOf(meet(start(), 'out', 'out', 'out'), A, B), null);
  assert.equal(fatedOf({ ...meet(start(), 'single', 'double'), hasFated: true }, A, B), null);
  assert.equal(fatedOf({ ...meet(start(), 'single', 'double'), done: true }, A, B), null);
});

test('ここまでの対戦が、漢字で出る', () => {
  assert.equal(fatedLine(fatedOf(meet(start(), 'single', 'homerun'), A, B)), '今日ノ対戦　二打数二安打　一本塁打');
  assert.equal(fatedLine(fatedOf(meet(start(), 'strikeout', 'strikeout'), A, B)), '今日ノ対戦　二打数無安打　二三振');
});

test('打席のあと、負けていたほうが勝てば雪辱、また負ければ返り討ち。四球や失策では決着しない', () => {
  const settle = (before, kind) => { const m = meet(start(), ...before); const fated = fatedOf(m, A, B); meet(m, kind); return settleFated(fated, m.box, kind)?.word ?? null; };
  assert.deepEqual(settle(['single', 'single'], 'out'), ['雪辱！', '泉水が、やり返した！']);
  assert.deepEqual(settle(['single', 'single'], 'double'), ['返リ討チ！', '鬼頭、またも勝つ！']);
  assert.deepEqual(settle(['strikeout', 'strikeout'], 'homerun'), ['雪辱！', '鬼頭が、やり返した！']);
  assert.deepEqual(settle(['strikeout', 'strikeout'], 'strikeout'), ['返リ討チ！', '泉水、またも勝つ！']);
  for (const kind of ['walk', 'error']) assert.equal(settle(['single', 'single'], kind), null);
});

test('決着がつくと、勝ったチームが、攻めと守りを1つずつ（1イニング）勢いづく', () => {
  const ready = (more = {}) => {
    const m = { half: 'bottom', inningNum: 5, isHome: false, outs: 0, batterIndex: 0, enemyBatterIndex: 0, enemyTeam: '鉄甲連隊', runners: 'なし', score: { team: 1, enemy: 1 }, logs: [], moves: [], activePitcherName: '泉水', ...more };
    ['single', 'single'].forEach((kind) => notePlay(m, { isOwnBatting: false, kind, pitcher: '泉水', foe: enemyBatterOf(m).name }));
    return m;
  };
  const play = (m, kind) => playFated(m, B, () => { notePlay(m, { isOwnBatting: false, kind, pitcher: '泉水', foe: enemyBatterOf(m).name }); m.enemyBatterIndex += 1; return { kind }; });
  const won = ready();
  assert.deepEqual(play(won, 'out').fated, ['雪辱！', '泉水が、やり返した！']);
  assert.equal(moveEffects(won, '').enemyMeet, -FATED.gain); // この回の残りの守り
  spendMoves(won, 'bottom');
  Object.assign(won, { half: 'top', inningNum: 6 });
  assert.equal(moveEffects(won, '').meet, FATED.gain); // 次の攻め
  spendMoves(won, 'top');
  Object.assign(won, { half: 'bottom', inningNum: 6 });
  assert.equal(moveEffects(won, '').enemyMeet, 0); // そこで終わり
  const lost = ready();
  play(lost, 'single');
  assert.equal(moveEffects(lost, '').enemyMeet, FATED.gain);
  assert.equal(play(lost, 'single').fated, undefined); // 1試合に1回だけ
  const walked = ready();
  assert.equal(play(walked, 'walk').fated, undefined);
  assert.equal(walked.moves.length, 0);
  const waiting = ready();
  playFated(waiting, B, () => ({ kind: 'out' })); // 打席が終わらないとき（奪塁など）は、次に持ちこす
  assert.ok(!waiting.hasFated);
});
