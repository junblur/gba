import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { startBoard } from '../js/board_view.js';
import { BAND_H, FINISH_MS, finishOf, renderFinish } from '../js/finish.js';
import { FINISH_SOUNDS } from '../js/finish_data.js';
import { createInserts } from '../js/insert.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url));
const ended = (team, enemy, enemyTeam = '第二遊撃隊') => ({ team: [{ id: 'hero' }, { id: 'hirata' }], royalMatch: { done: true, score: { team, enemy }, enemyTeam } });

test('勝ち・引き分け・負けで変わり、優勝は最終戦に勝ったときだけ', () => {
  assert.equal(finishOf(ended(5, 3)).kind, 'win');
  assert.equal(finishOf(ended(3, 3)).kind, 'draw');
  assert.equal(finishOf(ended(1, 3)).kind, 'lose');
  assert.equal(finishOf(ended(5, 3, '帝国選抜隊')).kind, 'champion');
  assert.equal(finishOf(ended(1, 3, '帝国選抜隊')).kind, 'lose');
});

test('どの結果にも題字と音がある', () => {
  Object.entries({ win: '勝利', champion: '優勝', draw: '引分', lose: '惜敗' }).forEach(([kind, title]) => {
    assert.match(renderFinish({ kind, hasHirata: true }), new RegExp(`fi-title">${title}<`));
    assert.ok(FINISH_MS[kind] > 0);
    const [path, version] = FINISH_SOUNDS[kind].src.split('?v=');
    assert.equal(createHash('md5').update(read(path)).digest('hex').slice(0, 8), version, `${path}: tools/sound/finish.py を実行してください`);
  });
  ['hero', 'hirata', 'cap'].forEach((name) => assert.ok(existsSync(new URL(`../img/finish/${name}.png`, import.meta.url))));
  assert.match(read('style.css').toString(), new RegExp(`\\.fi-band \\{[^}]*height: ${BAND_H}px`));
});

test('平田のいない部隊では、主人公だけが出る', () => {
  const alone = finishOf({ ...ended(2, 1), team: [{ id: 'hero' }] });
  const html = renderFinish(alone);
  assert.ok(!html.includes('is-hirata') && !html.includes('fi-cap'));
  assert.match(html, /is-alone[\s\S]*is-hero/);
});

test('帯が終わるか飛ばされると、1回だけ次へ進む', () => {
  const log = [];
  let running;
  const inserts = createInserts({
    sound: { playBugle: (name) => log.push(`音 ${name}`), stopBugle: () => log.push('音を止める') },
    render: () => log.push('画面'), screenOf: () => null,
    start: (options) => { running = options; return { tap: () => options.onDone(true) }; },
  });
  inserts.finish(ended(1, 3), () => log.push('次へ'));
  assert.equal(running.totalMs, FINISH_MS.lose);
  inserts.tap();
  assert.equal(inserts.tap(), false);
  assert.deepEqual(log, ['音 lose', '音を止める', '次へ']); // 試合の画面は描き直さない
});

test('試合が終わったときは、閉じても得点ボードを奥に残す', () => {
  const removedAfter = (done) => {
    let isRemoved = false;
    const layer = { dataset: {}, querySelector: () => ({}), querySelectorAll: () => [], remove: () => { isRemoved = true; } };
    const side = { score: { team: 1, enemy: 0 }, line: { team: { runs: [1], hits: 1 }, enemy: { runs: [0], hits: 0 } } };
    const match = { ...side, done, half: 'bottom', inningNum: 9, enemyTeam: '第二遊撃隊', resultText: '', recap: { view: { ...side, half: done ? 'bottom' : 'top', inningNum: 9, outs: 0 }, plays: [] } };
    const board = startBoard({ screen: { ownerDocument: { createElement: () => layer }, append() {} }, match, onDone() {}, timer: { setTimeout: () => 1, clearTimeout() {} } });
    board.tap();
    return isRemoved;
  };
  assert.equal(removedAfter(true), false);
  assert.equal(removedAfter(false), true);
});
