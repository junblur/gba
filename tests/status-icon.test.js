import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ILLNESSES } from '../js/illness.js';
import { renderBaseScreen } from '../js/ui.js';
import { renderResultStage } from '../js/ui_result.js';
import { renderStatusBadge, renderStatusMark, STATUS_ORDER } from '../js/ui_status.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url));

test('すべての病気と負傷に絵があり、並びは絵を作る道具と同じ', () => {
  const source = read('tools/art/status_icons.py').toString();
  const drawn = [...source.slice(source.indexOf('ICONS = {')).matchAll(/^ {4}'([^']+)':/gm)].map(([, name]) => name);
  assert.deepEqual(drawn, STATUS_ORDER);
  assert.deepEqual([...Object.keys(ILLNESSES), '負傷'].filter((name) => !STATUS_ORDER.includes(name)), []);
  const png = read('img/status.png');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [16 * drawn.length, 16]);
});

test('名簿の札は絵と病名、打順の一覧は絵だけ。元気な人には絵を出さない', () => {
  assert.match(renderStatusBadge({ status: '赤痢' }), /badge-warn"><i class="status-icon" style="--status:3"[^>]*><\/i>赤痢/);
  assert.doesNotMatch(renderStatusBadge({}), /status-icon/);
  assert.match(renderStatusMark({ status: '負傷' }), /^<i class="status-icon"[^>]*aria-label="負傷"><\/i>$/);
  assert.equal(renderStatusMark({ status: '元気' }), '');
});

test('任務の結果では、かかった病気とケガの行に絵が付く', () => {
  const html = renderResultStage({ logs: ['平田 が負傷した…', '前田 がマラリアにかかった……。', '任務に成功した。'] });
  assert.deepEqual([...html.matchAll(/--status:(\d)/g)].map(([, index]) => index), ['0', '2']);
});

test('拠点の上の札は、戦線・残りの週・次の試合・経験点を短く書く', () => {
  const html = renderBaseScreen({ week: 33, front: 'north', tourWeeksLeft: 1, points: 18, stamina: 60, team: [], items: [] });
  assert.match(html, /aria-label="北方 残1週"[\s\S]*aria-label="試合 7週後"[\s\S]*aria-label="経験 18"/);
});
