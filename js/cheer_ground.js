// 喜びと悔しさの場面（cheer.js）の地面。一塁・二塁・三塁・マウンドを、いつもの球場の絵の上に描く。本塁は、いつもの絵のまま
import { parkOf } from './ballparks.js';

const GRASS_TOP = 90;
const CHALK = [250, 250, 244];
const INK = [58, 24, 18];

function drawGrass(pen, { duel: { grass } }, width, height) {
  for (let y = GRASS_TOP; y < height; y += 1) pen.rect(0, y, width, y + 1, grass[Math.floor((y - GRASS_TOP) / 9) % 2]);
}

// 土の上の、小さな石や足あと
function drawMarks(pen, color, width, from, to) {
  for (let i = 0; i < 34; i++) {
    const [x, y] = [(i * 67) % width, from + ((i * 37) % (to - from))];
    pen.rect(x, y, x + 2 + (y > 170), y + 1, color);
  }
}

function drawBag(pen, x, y) {
  pen.rect(x - 22, y - 6, x + 22, y + 6, INK);
  pen.rect(x - 21, y - 5, x + 21, y + 1, CHALK);
  pen.rect(x - 21, y + 1, x + 21, y + 5, [206, 204, 192]);
}

const PLACES = {
  // 一塁の先へ、白い線がのびる
  first(pen, { duel }, width, ground) {
    pen.ellipse(70, 214, 232, 78, duel.dirtEdge);
    pen.ellipse(70, 216, 230, 76, duel.dirt);
    drawMarks(pen, duel.dirtMark, width, 150, 198);
    for (let y = GRASS_TOP; y < 200; y++) {
      const x = 127 + (ground - y) * 0.95;
      pen.rect(x, y, x + 2 + (y > 140), y + 1, CHALK);
    }
  },
  second(pen, { duel }, width) {
    pen.ellipse(width / 2, 206, 190, 72, duel.dirtEdge);
    pen.ellipse(width / 2, 208, 188, 70, duel.dirt);
    drawMarks(pen, duel.dirtMark, width, 148, 198);
  },
  // 三塁の横から、本塁へ白い線がのびる
  third(pen, park, width, ground) {
    PLACES.first({ ...pen, rect: (left, top, right, bottom, color) => pen.rect(width - right, top, width - left, bottom, color), ellipse: (x, ...rest) => pen.ellipse(width - x, ...rest) }, park, width, ground);
  },
  mound(pen, { duel }, width) {
    pen.ellipse(width / 2, 180, 112, 34, duel.dirtEdge);
    pen.ellipse(width / 2, 180, 108, 31, duel.dirt);
    pen.ellipse(width / 2, 174, 84, 20, duel.mound);
    drawMarks(pen, duel.dirtEdge, width, 168, 196);
    pen.rect(width / 2 - 20, 171, width / 2 + 20, 177, INK);
    pen.rect(width / 2 - 19, 172, width / 2 + 19, 176, CHALK);
  },
};

export function drawPlace(pen, place, enemyTeam, { width, height, ground, bagX }) {
  if (!Object.hasOwn(PLACES, place)) return;
  const park = parkOf(enemyTeam);
  drawGrass(pen, park, width, height);
  PLACES[place](pen, park, width, ground);
  if (place !== 'mound') drawBag(pen, bagX, ground);
}
