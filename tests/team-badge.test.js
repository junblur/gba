import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { boardScenes, renderBoardFace } from '../js/board_view.js';
import { badgeIndex, renderTeamBadge, shortTeamName } from '../js/team_badge.js';
import { OWN_TEAM_NAME, TEAM_NAMES } from '../js/team_colors.js';
import { renderScoreboard } from '../js/ui_scoreboard.js';

const TEAMS = [OWN_TEAM_NAME, ...TEAM_NAMES];
const COMMON_BADGE = TEAMS.length;
const line = { team: { runs: [0], hits: 0 }, enemy: { runs: [], hits: 0 } };
const matchWith = (more) => ({ inningNum: 1, half: 'bottom', score: { team: 0, enemy: 0 }, line, ...more });
const widthOf = (size) => readFileSync(new URL(`../img/faceoff/badges_${size}.png`, import.meta.url)).readUInt32BE(16);

test('部隊ごとに違う部隊章と、3文字の略称がある', () => {
  assert.deepEqual(TEAMS.map((name) => badgeIndex(name)), TEAMS.map((_, i) => i));
  const names = TEAMS.map((name) => shortTeamName(name));
  assert.equal(new Set(names).size, TEAMS.length);
  assert.ok(names.every((name) => [...name].length === 3));
});

test('絵の枚数が、部隊の数と対戦用の1つに合っている', () => {
  for (const size of [16, 24]) assert.equal(widthOf(size), size * (TEAMS.length + 1));
});

test('対戦の相手は、物語の部隊と同じ名前でも共通の部隊章になる', () => {
  assert.equal(badgeIndex('帝国選抜隊', true), COMMON_BADGE);
  assert.equal(badgeIndex('前田隊', true), COMMON_BADGE);
  assert.match(renderTeamBadge('帝国選抜隊', { isGuest: true, isLarge: true }), /is-large" style="--i:10"/);
});

test('対戦の相手の長い名前は、先頭の2文字と「隊」にする', () => {
  assert.equal(shortTeamName('前田隊', true), '前田隊');
  assert.equal(shortTeamName('長久保山部二三四隊', true), '長久隊');
});

test('得点板と得点ボードに、部隊章と略称が出る', () => {
  const story = renderScoreboard(matchWith({ enemyTeam: '鉄甲連隊' }));
  assert.match(story, /--i:0"[^>]*><\/i>補給隊/);
  assert.match(story, /--i:3"[^>]*><\/i>鉄甲隊/);
  const view = { ...matchWith({ half: 'top' }), outs: 0 };
  const plays = [{ half: 'top', inningNum: 1, runs: 0, kind: 'out', outs: 1, bases: [false, false, false], name: '前田', label: '凡打' }];
  const [scene] = boardScenes(matchWith({ enemyTeam: '帝国選抜隊', isGuest: true, half: 'top', recap: { view, plays } }));
  assert.match(renderBoardFace(scene), /is-large" style="--i:10"[^>]*><\/i>帝国隊/);
});
