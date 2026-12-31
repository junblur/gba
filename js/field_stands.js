// 打球を追う映像（fielding_view.js）の、外野席と得点板。柵の弓なりに沿って段を重ね、観客を1人ずつ並べる
const INK = [58, 24, 18];
const ROWS = 5;
const ROW_H = 7;
const SEAT_W = 7;
const STAND_H = ROWS * ROW_H + 3;
const RAIL = [226, 218, 190];
const BOARD = { w: 74, h: 30, top: 5, face: [24, 62, 46], line: [84, 124, 98], chalk: [226, 232, 214], frame: [205, 170, 92], screen: [22, 48, 38] };
const SKINS = [[255, 204, 156], [238, 184, 136], [246, 196, 148]];
const HAIR = [61, 43, 31];
// 正面を向いた、小さな観客。c 帽子, r つば, f 顔, b 服, k 目
const FAN = ['.ccc.', 'ccccc', 'rrrrr', 'fkfkf', '.fff.', 'bbbbb', 'bbbbb'];
const FAN_UP = ['.ccc.', 'ccccc', 'rrrrr', 'fkfkf', 'bfffb', 'bbbbb', '.bbb.']; // 両手を上げた人
const EMPTY_SHARE = 0.1;

const shade = (color, rate) => color.map((value) => Math.round(value * rate));
const rollOf = (a, b) => Math.abs(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1;

function drawBoard(put, cx, bottom, isLit) {
  const left = Math.round(cx - BOARD.w / 2);
  const end = BOARD.top + BOARD.h;
  // 板の下は、球を見やすくする暗い幕。人は座らない
  for (let y = end; y <= bottom; y++) for (let x = left; x < left + BOARD.w; x++) put(x, y, x === left || x === left + BOARD.w - 1 ? INK : BOARD.screen);
  for (let y = BOARD.top; y < end; y++) for (let x = left - 3; x < left + BOARD.w + 3; x++) {
    const [dx, dy] = [Math.min(x - left + 3, left + BOARD.w + 2 - x), Math.min(y - BOARD.top, end - 1 - y)];
    const edge = Math.min(dx, dy);
    put(x, y, edge === 0 ? INK : edge < 3 ? BOARD.frame : BOARD.face);
  }
  // 罫線と、白墨の数字のあと。本当の得点は、画面の上の得点板に出る
  for (const y of [BOARD.top + 9, BOARD.top + 18]) for (let x = left + 1; x < left + BOARD.w - 1; x++) put(x, y, BOARD.line);
  for (let i = 0; i < 11; i++) {
    const x = left + 16 + i * 5;
    for (let y = BOARD.top + 3; y < end - 3; y++) put(x, y, BOARD.line);
    for (const y of [BOARD.top + 12, BOARD.top + 21]) for (let j = 0; j < 4; j++) if (isLit || i < 6) put(x + 2 + (rollOf(i, y) > 0.5 && j % 2 ? 1 : 0), y + j, BOARD.chalk);
  }
  for (const y of [BOARD.top + 13, BOARD.top + 22]) for (let x = left + 3; x < left + 13; x++) if (x % 4) for (let j = 0; j < 3; j++) put(x, y + j, BOARD.chalk);
}

// fenceTop は、画面の横の位置ごとの柵のてっぺん。fans は { left, right } で、左右の応援席の帽子と服の色。beat は、手を上げる人の入れかわり
export function drawStands(put, width, fenceTop, { wood, isSnowy }, fans, beat = 0) {
  const steps = [shade(wood, 0.74), shade(wood, 0.62)];
  fenceTop.forEach((top, x) => {
    for (let i = 1; i <= STAND_H; i++) put(x, top - i, i % ROW_H === 0 ? shade(wood, 0.42) : steps[Math.floor(i / ROW_H) % 2]);
    put(x, top - STAND_H - 1, INK);
    put(x, top - STAND_H - 2, isSnowy ? [246, 250, 252] : RAIL);
    put(x, top - STAND_H - 3, isSnowy ? [246, 250, 252] : RAIL);
    put(x, top - STAND_H - 4, INK);
  });
  for (let row = ROWS - 1; row >= 0; row--) for (let seat = -1; seat * SEAT_W < width + SEAT_W; seat++) {
    const roll = rollOf(seat, row);
    if (roll < EMPTY_SHARE) continue;
    const left = seat * SEAT_W + (row % 2 ? 3 : 0);
    const middle = Math.min(width - 1, Math.max(0, left + 2));
    const isUp = Math.floor(roll * 1000) % 3 === beat;
    const top = fenceTop[middle] - (row + 1) * ROW_H - 1 - (isUp ? 1 : 0) + (Math.floor(roll * 100) % 2);
    const { cap, capShade, cloth, clothShade } = middle < width / 2 ? fans.left : fans.right;
    const isBare = roll > 0.86; // 帽子をかぶっていない人も、少しいる
    const palette = { c: isBare ? HAIR : cap, r: isBare ? HAIR : capShade, f: SKINS[Math.floor(roll * 50) % 3], k: INK, b: Math.floor(roll * 200) % 2 ? cloth : clothShade };
    (isUp ? FAN_UP : FAN).forEach((line, y) => [...line].forEach((code, x) => { if (code !== '.') put(left + x, top + y, palette[code]); }));
  }
  drawBoard(put, width / 2, Math.min(...fenceTop) - 1);
}
