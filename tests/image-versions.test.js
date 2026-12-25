import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { TALK_VERSIONS } from '../js/talk_versions.js';
import { renderEventScreen } from '../js/ui.js';

const HOW_TO_FIX = '絵の番号が古い。python3 tools/stamp_images.py を実行する';
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url));
const versionOf = (path) => createHash('sha256').update(read(path)).digest('hex').slice(0, 8);
const imagesIn = (text) => [...text.matchAll(/(img\/[\w/]+\.png)(?:\?v=(\w+))?/g)];

test('style.css の絵には、中身と合った番号が付いている', () => {
  const images = imagesIn(read('style.css').toString());
  assert.ok(images.length > 0);
  images.forEach(([, path, version]) => assert.equal(version, versionOf(path), `${path}: ${HOW_TO_FIX}`));
});

test('会話の絵には、中身と合った番号が付いている', () => {
  const names = readdirSync(new URL('../img/talk/', import.meta.url)).filter((file) => file.endsWith('.png')).map((file) => file.slice(0, -4));
  assert.deepEqual(TALK_VERSIONS, Object.fromEntries(names.map((name) => [name, versionOf(`img/talk/${name}.png`)])), HOW_TO_FIX);
  const html = renderEventScreen({ week: 4, luck: 2, stamina: 100, front: 'south', event: { id: 'washio', step: 0, page: 0 } });
  const images = imagesIn(html);
  assert.equal(images.length, 4); // 主人公・平田・鷲尾・墜落した戦闘機
  images.forEach(([, path, version]) => assert.equal(version, versionOf(path), path));
});
