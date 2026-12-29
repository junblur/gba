// 天王山のにらみ合いの試験
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { climaxLine, isClimax } from '../js/climax.js';
import { composeFace } from '../js/duel_view.js';
import { OWN_LOOK } from '../js/player_looks.js';
import { RIVAL_FACES } from '../js/rival_faces.js';

const at = (change = {}) => ({ inningNum: 9, half: 'top', runners: '2塁', outs: 0, score: { team: 2, enemy: 3 }, ...change });

test('終盤の、1点差以内で得点圏の、大事な場面だけ', () => {
  assert.ok(isClimax(at()));
  assert.ok(isClimax(at({ inningNum: 7, runners: '満塁', score: { team: 2, enemy: 2 } })));
  assert.ok(isClimax(at({ half: 'bottom', score: { team: 3, enemy: 2 } })), '守る側でも、相手に追われていれば');
  assert.ok(!isClimax(at({ inningNum: 6, runners: '満塁', outs: 2 })), '7回より前');
  assert.ok(!isClimax(at({ runners: '1塁' })), '得点圏でない');
  assert.ok(!isClimax(at({ score: { team: 1, enemy: 3 } })), '2点差');
  assert.ok(!isClimax(at({ inningNum: 7 })), 'まだ早く、走者も少ない');
});

test('1試合に1回だけ', () => {
  assert.ok(!isClimax(at({ climaxKey: '16/9/top' })));
});

test('場面の説明が、漢字で出る', () => {
  assert.equal(climaxLine(at({ runners: '満塁', outs: 2 })), '九回表　二死満塁　一点を追う');
  assert.equal(climaxLine(at({ inningNum: 12, half: 'bottom', runners: '2・3塁', outs: 1, score: { team: 3, enemy: 3 } })), '十二回裏　一死二・三塁　同点');
  assert.equal(climaxLine(at({ half: 'bottom', score: { team: 3, enemy: 2 } })), '九回裏　無死二塁　一点を守る');
});

test('どの人の顔も描ける', () => {
  const size = { width: 64, height: 66 };
  const looks = [OWN_LOOK, 'hirata', 'kuroda', 'saeki', 'gaspar', 'unique_pitcher', 'unique_shortstop', 'washio', 'teim', 'touji'].map((look) => [look, null]);
  const rivals = [...RIVAL_FACES, 'hayase', 'yukimura', 'kitou', 'todoroki', 'mikage', 'himuro', 'shishidou', 'amagi'].map((face) => [null, face]);
  [...looks, ...rivals].forEach(([look, face]) => {
    const { data } = composeFace(look, face, '第二遊撃隊', size);
    const filled = data.filter((_, i) => i % 4 === 3).filter(Boolean).length;
    assert.ok(filled > 1000, `${look}${face}`);
  });
});
