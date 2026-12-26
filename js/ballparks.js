// 球場の景色。対戦相手のチーム名で決まる。snow は北嶺守備隊の球場で、内野だけ雪かきしてある
// 白い球が見えるよう、足元の雪（snow の grass）は少し青くする
const PARKS = {
  palm: {
    name: 'palm',
    duel: {
      grass: [[88, 178, 68], [76, 164, 60]],
      mound: [222, 180, 118], dirt: [214, 168, 104], dirtEdge: [196, 148, 88], dirtMark: [180, 134, 78],
      fence: [150, 108, 62], fenceDark: [112, 76, 44],
    },
    field: {
      grass: [[88, 178, 68], [76, 164, 60]], woods: [[40, 98, 52], [52, 116, 58]],
      dirt: [214, 168, 104], dirtEdge: [196, 148, 88], mound: [222, 180, 118],
      fence: [150, 108, 62], fenceTop: [226, 190, 120],
    },
  },
  snow: {
    name: 'snow',
    snow: { light: [246, 250, 252], base: [226, 236, 243], shade: [186, 204, 220] },
    duel: {
      grass: [[222, 233, 241], [211, 224, 235]], bare: [160, 174, 138],
      mound: [190, 150, 110], dirt: [178, 137, 98], dirtEdge: [154, 116, 82], dirtMark: [142, 105, 74],
      fence: [134, 104, 74], fenceDark: [100, 74, 54],
    },
    field: {
      grass: [[222, 233, 241], [211, 224, 235]], infield: [160, 176, 134], bare: [166, 180, 146], groove: [122, 150, 182],
      dirt: [178, 137, 98], dirtEdge: [154, 116, 82], mound: [190, 150, 110],
      fence: [134, 104, 74], fenceTop: [246, 250, 252],
      tree: { k: [84, 118, 124], g: [122, 158, 156], s: [240, 247, 248] },
    },
  },
};
const PARK_OF = { 北嶺守備隊: PARKS.snow };

// 雪から草がのぞく所。ふちを波打たせる。塁や本塁と見まちがえないよう、丸くそろえない
export function barePatch(put, cx, cy, rx, ry, color) {
  for (let x = Math.round(cx - rx); x <= cx + rx; x++) {
    const wave = 0.8 + 0.25 * Math.sin(x / 3 + cy) + 0.2 * Math.sin(x / 7 + cx);
    const half = Math.round(ry * wave * Math.min(1, 1.9 * Math.sqrt(1 - ((x - cx) / (rx + 1)) ** 2)));
    const mid = Math.round(cy + Math.sin(x / 9 + cx));
    for (let y = mid - half; y <= mid + half; y++) put(x, y, color);
  }
}

export const parkOf = (enemyTeam) => (Object.hasOwn(PARK_OF, enemyTeam ?? '') ? PARK_OF[enemyTeam] : PARKS.palm);
