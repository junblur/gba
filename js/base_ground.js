// 塁の大写しの地面。本塁の五角形・打者の枠・白線と、どの塁かを書いた札。どの塁の場面か、ひと目で分かるようにする
const INK = [58, 24, 18];
const CHALK = [250, 248, 236];

// 太さのある線。手前ほど太い
function chalk(pen, [x0, y0], [x1, y1], from = 2, to = from) {
  const steps = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)));
  for (let i = 0; i <= steps; i++) {
    const q = i / steps;
    const [x, y, r] = [x0 + (x1 - x0) * q, y0 + (y1 - y0) * q, (from + (to - from) * q) / 2];
    pen.rect(Math.round(x - r), Math.round(y - r), Math.round(x + r), Math.round(y + r), CHALK);
  }
}

// 本塁。投手の側から見るので、平らな辺が手前、とがった角が奥
export function drawPlate(pen, x, y) {
  for (const [grow, color] of [[2, INK], [0, [255, 255, 250]]]) for (let row = -7 - grow; row <= 6 + grow; row++) {
    const half = row < 0 ? 17 * (1 + row / (7 + grow)) + grow : 17 + row * 0.35 + grow;
    pen.rect(Math.round(x - half), y + row, Math.round(x + half), y + row + 1, color);
  }
}

// 本塁のまわり。左右の打者の枠と、一塁（画面の左）・三塁（右）へのびる白線
export function drawHomeGround(pen, x, y, W) {
  for (const side of [-1, 1]) {
    const at = (dx, dy) => [x + side * dx, y + dy];
    const [near, far] = [16, -17];
    chalk(pen, at(23, far), at(72, far), 2);
    chalk(pen, at(27, near), at(84, near), 3);
    chalk(pen, at(23, far), at(27, near), 2, 3);
    chalk(pen, at(72, far), at(84, near), 2, 3);
    chalk(pen, at(46, near + 1), at(Math.max(110, W / 2 + 20), near + 30), 3, 5); // 白線は、枠の手前から始まる
  }
  drawPlate(pen, x, y);
}

// 一塁を通る白線。投手の側から見ると、本塁（右の手前）から来て、右翼（左の奥）へのびる
export function drawFirstLine(pen, x, y, top) {
  chalk(pen, [x + 74, y + 40], [x, y], 5, 3);
  chalk(pen, [x, y], [x - (y - top) * 3.2, top], 3, 1);
}

// どの塁の場面かを書いた札。parent は、絵の入っている枠。text が空なら消す
export function showBaseTag(parent, text) {
  let tag = parent.querySelector?.('.bs-tag');
  if (!text) return void tag?.remove();
  if (!tag) {
    tag = parent.ownerDocument.createElement('i');
    tag.className = 'bs-tag';
    parent.append(tag);
  }
  if (tag.textContent !== text) tag.textContent = text;
}
