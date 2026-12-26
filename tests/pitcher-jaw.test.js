import test from 'node:test';
import assert from 'node:assert/strict';
import { AMAGI_ART } from '../js/amagi_art.js';
import { HIMURO_ART } from '../js/himuro_art.js';
import { decodeAsset } from '../js/pixels.js';
import { RIVAL_ART } from '../js/rival_art.js';

const JAW_ROWS = 10; // 首の付け根から上の、あごが細くなっていく行数

function rightEdge({ w, data }, y) {
  for (let x = w - 1; x >= 0; x -= 1) if (data[(y * w + x) * 4 + 3]) return x;
  return -1;
}

test('相手の投手の後ろ姿に、あごの下から飛び出す線がない', () => {
  const heads = { near_head_back_rival: RIVAL_ART, near_head_back_himuro_rival: HIMURO_ART, near_head_back_amagi_rival: AMAGI_ART };
  Object.entries(heads).forEach(([name, art]) => {
    const head = decodeAsset(art[name]);
    const neck = -head.oy;
    const edges = Array.from({ length: JAW_ROWS }, (_, i) => rightEdge(head, neck - JAW_ROWS + i + 1)).filter((edge) => edge >= 0);
    edges.slice(1).forEach((edge, i) => assert.ok(edge <= edges[i], `${name}: ${edges}`));
  });
});
