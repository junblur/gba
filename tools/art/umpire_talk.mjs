// 怪異ルートの審判の立ち絵（img/talk/umpire.png）を作る。試合の塁審（js/plate_gear.js の drawUmpire）を、部品も色もそのまま並べる。描き足しはしない
// 使い方: node tools/art/umpire_talk.mjs のあと、python3 tools/stamp_images.py
// 左から、ふだん・ダメ（片手を上げる）・ヨシ（両手を広げる）。並びは js/ui_event.js の POSES と同じ
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';
import { penOf } from '../../js/duel_view.js';
import { drawUmpire } from '../../js/plate_gear.js';

const CELL = { width: 112, height: 102 };
const BOTTOM = 138; // 試合の画面での、足元の下の端
const HOLD_MS = 400; // 手を出しきった時刻
const CALLS = [null, 'out', 'safe'];
const RGBA_HEADER = [8, 6, 0, 0, 0]; // 8ビットのRGBA

function drawCell(call) {
  const img = { w: CELL.width, h: BOTTOM, data: new Uint8ClampedArray(CELL.width * BOTTOM * 4) };
  const pen = { ...penOf(img), shadow: () => {} }; // 会話の人物には、影を付けない
  drawUmpire(pen, CELL.width / 2, 0, call && { call, sinceMs: HOLD_MS }, true);
  return Buffer.from(img.data.buffer);
}

function chunk(type, body) {
  const named = Buffer.concat([Buffer.from(type), body]);
  const [size, check] = [Buffer.alloc(4), Buffer.alloc(4)];
  size.writeUInt32BE(body.length);
  check.writeUInt32BE(crc32(named));
  return Buffer.concat([size, named, check]);
}

const cells = CALLS.map(drawCell);
const rowBytes = CELL.width * 4;
const rows = Array.from({ length: CELL.height }, (_, y) => {
  const from = (y + BOTTOM - CELL.height) * rowBytes;
  return [Buffer.from([0]), ...cells.map((cell) => cell.subarray(from, from + rowBytes))];
});
const header = Buffer.alloc(13);
header.writeUInt32BE(CELL.width * CALLS.length, 0);
header.writeUInt32BE(CELL.height, 4);
header.set(RGBA_HEADER, 8);
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', header), chunk('IDAT', deflateSync(Buffer.concat(rows.flat()), { level: 9 })), chunk('IEND', Buffer.alloc(0)),
]);
writeFileSync(new URL('../../img/talk/umpire.png', import.meta.url), png);
