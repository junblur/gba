import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { renderCommandScreen } from '../js/ui.js';
import { frontIndex } from '../js/ui_map.js';

const state = (extra = {}) => ({ week: 5, stamina: 60, luck: 2, front: 'south', message: '', team: [], ...extra });
const selected = (html) => html.match(/map-pin is-selected[^>]*data-front="(\w+)"/)[1];
const ALL_VISITED = { visitedFronts: ['north', 'west', 'south'] };

test('選んでいるボタンに合わせて、主人公の場所と写真が替わる', () => {
  ['north', 'west', 'south'].forEach((front, cursor) => {
    const html = renderCommandScreen(state(), cursor);
    assert.equal(selected(html), front);
    assert.match(html, new RegExp(`war-map-photo photo-${front}`));
    assert.equal([...html.matchAll(/class="stage-hero"/g)].length, 1);
  });
});

test('戦線ごとに、主人公の表情が違う', () => {
  const faces = [0, 1, 2, 3].map((cursor) => renderCommandScreen(state(ALL_VISITED), cursor).match(/--face:(\d)/)[1]);
  assert.equal(new Set(faces).size, 4);
});

test('戦線ではないボタンを選んでいる間は、今の戦線を見せる', () => {
  assert.equal(selected(renderCommandScreen(state({ front: 'west' }), 3)), 'west');
});

test('戦線の番号は、下のボタンの並びと同じ', () => {
  const html = renderCommandScreen(state(ALL_VISITED), 0);
  const dock = [...html.slice(html.indexOf('cmd-dock')).matchAll(/data-front="(\w+)"/g)].map((m) => m[1]);
  dock.forEach((id, index) => assert.equal(frontIndex(id), index));
  assert.equal(dock.length, 4);
});

test('鬼哭島は、行けるようになるまで地図に出ない', () => {
  assert.doesNotMatch(renderCommandScreen(state(), 0), /data-front="curse"/);
  const html = renderCommandScreen(state(ALL_VISITED), 3);
  assert.equal(selected(html), 'curse');
  assert.match(html, /photo-curse/);
});

test('司令本部は、押せない印として地図に出る', () => {
  const html = renderCommandScreen(state(), 0);
  assert.match(html, /class="map-base"[^]*?司令本部/);
  assert.doesNotMatch(html, /<button[^>]*map-base/);
});

test('地図の絵がある', () => {
  assert.ok(existsSync(new URL('../img/map/war_map.png', import.meta.url)));
});
