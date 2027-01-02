import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { faceoffKind, FACEOFFS, renderFaceoff } from '../js/faceoff.js';
import { FACEOFF_SOUNDS } from '../js/faceoff_data.js';
import { createInserts } from '../js/insert.js';
import { ROYAL_MATCH_SCHEDULE } from '../js/royal_match.js';
import { OWN_TEAM_NAME, teamStyle } from '../js/team_colors.js';

const url = (path) => new URL(`../${path}`, import.meta.url);
const read = (path) => readFileSync(url(path));
const badges = (html) => [...html.matchAll(/--n:(-?\d+)/g)].map(([, n]) => Number(n));
const pngWidth = (path) => read(path).readUInt32BE(16);

function setup() {
  const log = [];
  const inserts = createInserts({
    sound: { playBugle: (name) => log.push(name), stopBugle: () => log.push('音を止める') },
    render: () => {}, screenOf: () => null,
    start: ({ totalMs, onDone }) => { log.push(totalMs); return { tap: () => onDone(true) }; },
  });
  return { log, inserts };
}

test('6試合とも、左に自軍、右に相手の部隊章・名前・色と、試合の名前が出る', () => {
  const seen = ROYAL_MATCH_SCHEDULE.map((match) => {
    const html = renderFaceoff(match);
    for (const word of [OWN_TEAM_NAME, match.enemyTeam, match.title, teamStyle(match.enemyTeam).main]) assert.ok(html.includes(word), word);
    const [own, foe] = badges(html);
    assert.equal(own, 0);
    return foe;
  });
  assert.deepEqual([...seen].sort(), [1, 2, 3, 4, 5, 6]);
});

test('最終戦だけが「決戦」で長い。対戦では、相手の名前が何でも「対陣」と共通の部隊章になる', () => {
  assert.deepEqual(ROYAL_MATCH_SCHEDULE.map(faceoffKind), ['match', 'match', 'match', 'match', 'match', 'final']);
  const guest = { enemyTeam: '帝国選抜隊', title: '対戦', isGuest: true };
  assert.equal(faceoffKind(guest), 'match');
  assert.deepEqual(badges(renderFaceoff(guest)), [0, 10]);
  assert.equal(pngWidth('img/faceoff/badges.png'), 11 * 48);
});

test('相手の名前は、そのままHTMLにしない', () => {
  assert.ok(!renderFaceoff({ enemyTeam: '<b>隊', title: '対戦', isGuest: true }).includes('<b>隊'));
});

test('終わるか、押して飛ばすと、試合の画面へ進む。飛ばしたら音も止まる', () => {
  const { log, inserts } = setup();
  inserts.faceoff(ROYAL_MATCH_SCHEDULE[5], () => log.push('試合'));
  inserts.tap();
  assert.deepEqual(log, ['faceoff_final', FACEOFFS.final.totalMs, '音を止める', '試合']);
  assert.equal(inserts.tap(), false);
});

test('音は新しく、ぶつかる時刻と字が出る時刻が、絵とそろっている', () => {
  const tool = read('tools/sound/faceoff.py').toString();
  for (const [kind, { totalMs, hitMs, wordMs }] of Object.entries(FACEOFFS)) {
    const [path, version] = FACEOFF_SOUNDS[`faceoff_${kind}`].src.split('?v=');
    assert.ok(existsSync(url(path)));
    assert.equal(createHash('md5').update(read(path)).digest('hex').slice(0, 8), version, 'tools/sound/faceoff.py を実行してください');
    const [, length, hit, word] = tool.match(new RegExp(`'${kind}': \\{'length': ([\\d.]+), 'hit': ([\\d.]+), 'word': ([\\d.]+)`));
    assert.deepEqual([length, hit, word].map((sec) => Math.round(sec * 1000)), [totalMs, hitMs, wordMs]);
  }
});
