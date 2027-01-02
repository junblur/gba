// 球場の景色。対戦相手のチーム名で決まる。snow は北嶺守備隊の球場で、内野だけ雪かきしてある。
// west は鉄甲連隊の球場で、夕焼けの密林を切り開いた、雨あがりのぬかるんだ球場。stageClass は試合画面の地の色（style.css）
// hq は近衛独立隊と帝国選抜隊（最終戦）の球場で、司令本部の前庭。芝は縦の縞に刈りそろえ（isMown）、砂には箒の掃き目を入れる（isRaked）
// bridge は黒鉄大隊の球場で、大空襲のあとの南方。柵は継ぎ板で直し（fencePatch）、爆弾の穴は色の違う土で埋めてある（filled）
// airfield は、柵のない飛行場（park_traits.js の OPEN）。地面の絵は airfield_view.js
// 白い球が見えるよう、足元の雪（snow の grass）は少し青くする
import { isOpenAt } from './park_traits.js';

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
    name: 'snow', stageClass: 'is-snow',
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
  west: {
    name: 'west', stageClass: 'is-west',
    puddle: { edge: [116, 94, 78], base: [206, 158, 136], light: [240, 200, 158] },
    duel: {
      grass: [[112, 146, 72], [101, 134, 66]],
      mound: [184, 142, 98], dirt: [170, 128, 86], dirtEdge: [140, 102, 70], dirtMark: [128, 92, 62],
      fence: [172, 144, 84], fenceDark: [116, 92, 54],
    },
    field: {
      grass: [[112, 146, 72], [101, 134, 66]],
      dirt: [170, 128, 86], dirtEdge: [140, 102, 70], mound: [184, 142, 98],
      fence: [172, 144, 84], fenceTop: [222, 194, 122],
      ground: { base: [52, 74, 48], shade: [44, 64, 44] },
      tree: { k: [40, 58, 42], g: [66, 94, 52], m: [92, 118, 60], s: [142, 144, 76] },
    },
  },
  jungle: {
    name: 'jungle', stageClass: 'is-jungle',
    dapple: [[126, 172, 78], [160, 196, 96]],
    duel: {
      grass: [[74, 130, 66], [64, 118, 60]],
      mound: [196, 116, 76], dirt: [180, 98, 62], dirtEdge: [138, 70, 46], dirtMark: [146, 74, 48],
      fence: [112, 84, 54], fenceDark: [68, 52, 38],
    },
    field: {
      grass: [[74, 130, 66], [64, 118, 60]],
      dirt: [180, 98, 62], dirtEdge: [138, 70, 46], mound: [196, 116, 76],
      fence: [112, 84, 54], fenceTop: [164, 130, 82],
      ground: { base: [22, 54, 42], shade: [16, 42, 34] },
      tree: { k: [14, 42, 34], g: [30, 78, 48], m: [48, 108, 56], s: [96, 156, 70] },
    },
  },
  hq: {
    name: 'hq', stageClass: 'is-hq', isMown: true, isRaked: true,
    duel: {
      grass: [[112, 168, 88], [97, 152, 78]],
      mound: [206, 190, 152], dirt: [198, 181, 142], dirtEdge: [168, 150, 114], dirtMark: [184, 167, 128],
      fence: [122, 140, 126], fenceDark: [84, 102, 92],
    },
    field: {
      grass: [[112, 168, 88], [97, 152, 78]],
      dirt: [198, 181, 142], dirtEdge: [168, 150, 114], mound: [206, 190, 152],
      fence: [122, 140, 126], fenceTop: [186, 200, 182],
      ground: { base: [190, 176, 140], shade: [176, 161, 124] },
      tree: { k: [47, 82, 64], g: [79, 129, 89], m: [105, 154, 98], s: [141, 181, 116] },
    },
  },
  bridge: {
    name: 'bridge', stageClass: 'is-bridge',
    filled: { edge: [112, 100, 62], base: [152, 120, 80] },
    duel: {
      grass: [[108, 158, 80], [97, 146, 72]],
      mound: [206, 170, 118], dirt: [194, 156, 104], dirtEdge: [160, 124, 82], dirtMark: [158, 122, 80],
      fence: [134, 104, 70], fenceDark: [94, 70, 48], fencePatch: [186, 152, 102],
    },
    field: {
      grass: [[108, 158, 80], [97, 146, 72]],
      dirt: [194, 156, 104], dirtEdge: [160, 124, 82], mound: [206, 170, 118],
      fence: [134, 104, 70], fenceTop: [198, 168, 118], fencePatch: [186, 152, 102],
      ground: { base: [86, 116, 70], shade: [76, 103, 63] },
      tree: { k: [44, 76, 54], g: [70, 112, 68], m: [100, 142, 80], s: [140, 172, 98], b: [92, 74, 52], w: [207, 168, 105] },
    },
  },
  deck: {
    name: 'deck', stageClass: 'is-deck', isDeck: true,
    duel: {
      grass: [[190, 146, 98], [180, 136, 90], [198, 155, 106]], seam: [134, 96, 62], nail: [112, 80, 54],
      mound: [236, 214, 166], dirt: [228, 204, 154], dirtEdge: [198, 168, 116], dirtMark: [208, 180, 128],
      fence: [76, 86, 114], fenceDark: [52, 59, 82], rail: [138, 150, 180], trim: [25, 167, 184], water: [[63, 151, 182], [124, 200, 214]],
    },
    field: {
      grass: [[190, 146, 98], [180, 136, 90], [198, 155, 106]], seam: [152, 112, 74],
      dirt: [228, 204, 154], dirtEdge: [198, 168, 116], mound: [236, 214, 166],
      fence: [76, 86, 114], fenceTop: [138, 150, 180], trim: [25, 167, 184],
      sea: { base: [56, 140, 176], shade: [44, 122, 160], light: [150, 214, 226] },
    },
  },
};
const AIRFIELD = {
  name: 'airfield', isOpen: true,
  duel: {
    grass: [[132, 178, 84], [120, 166, 76]], far: [150, 190, 104], strip: [204, 188, 146], stripMark: [240, 234, 210],
    mound: [214, 180, 124], dirt: [204, 168, 112], dirtEdge: [172, 138, 88], dirtMark: [176, 142, 90],
    fence: [134, 104, 70], fenceDark: [94, 70, 48],
  },
  field: {
    grass: [[132, 178, 84], [120, 166, 76]], long: [104, 148, 66], strip: [204, 188, 146], stripEdge: [180, 164, 120], stripMark: [240, 234, 210],
    plane: [[124, 146, 104], [90, 110, 80], [169, 211, 220], [119, 87, 55], [168, 188, 142]], shade: [92, 130, 60],
    dirt: [204, 168, 112], dirtEdge: [172, 138, 88], mound: [214, 180, 124], fence: [134, 104, 70], fenceTop: [198, 168, 118],
  },
};
const PARK_OF = { 海王団: PARKS.deck, 北嶺守備隊: PARKS.snow, 鉄甲連隊: PARKS.west, 近衛独立隊: PARKS.hq, 帝国選抜隊: PARKS.hq, 黒鉄大隊: PARKS.bridge, 密林義勇団: PARKS.jungle };

// 雪から草がのぞく所。ふちを波打たせる。塁や本塁と見まちがえないよう、丸くそろえない
export function barePatch(put, cx, cy, rx, ry, color) {
  for (let x = Math.round(cx - rx); x <= cx + rx; x++) {
    const wave = 0.8 + 0.25 * Math.sin(x / 3 + cy) + 0.2 * Math.sin(x / 7 + cx);
    const half = Math.round(ry * wave * Math.min(1, 1.9 * Math.sqrt(1 - ((x - cx) / (rx + 1)) ** 2)));
    const mid = Math.round(cy + Math.sin(x / 9 + cx));
    for (let y = mid - half; y <= mid + half; y++) put(x, y, color);
  }
}

// 水たまり。白い塁や球と見まちがえないよう、平たくして、夕空の色を映す
export function puddle(put, cx, cy, rx, ry, { edge, base, light }) {
  const fill = (x0, y0, a, b, color) => {
    for (let y = Math.ceil(y0 - b); y <= y0 + b; y++) {
      const half = Math.round(a * Math.sqrt(Math.max(0, 1 - ((y - y0) / (b + 0.5)) ** 2)));
      for (let x = Math.round(x0) - half; x <= Math.round(x0) + half; x++) put(x, y, color);
    }
  };
  fill(cx, cy, rx + 1, ry + 1, edge);
  fill(cx, cy, rx, ry, base);
  fill(cx - rx * 0.2, cy, rx * 0.5, Math.max(0, ry - 2), light);
}

// 埋めた爆弾の穴。塁や水たまりと見まちがえないよう、土の色にして、ふちを少しくずす
export function filledHole(put, cx, cy, rx, ry, { edge, base }) {
  const fill = (a, b, color) => {
    for (let x = Math.round(cx - a); x <= cx + a; x++) {
      const round = b * Math.sqrt(Math.max(0, 1 - ((x - cx) / (a + 0.5)) ** 2));
      const top = Math.round(cy - round + 0.6 * Math.sin(x * 1.3));
      const bottom = Math.round(cy + round + 0.6 * Math.sin(x * 0.9 + 2));
      for (let y = top; y <= bottom; y++) put(x, y, color);
    }
  };
  fill(rx + 1, ry + 1, edge);
  fill(rx, ry, base);
}

// 木漏れ日。枝のすき間からさす光の丸い跡。塁や球と見まちがえないよう、草の色のまま明るくする
export function sunSpot(put, cx, cy, rx, ry, [edge, light]) {
  for (const [a, b, color] of [[rx, ry, edge], [rx * 0.62, ry * 0.55, light]]) {
    for (let y = Math.ceil(cy - b); y <= cy + b; y++) {
      const half = a * Math.sqrt(Math.max(0, 1 - ((y - cy) / (b + 0.3)) ** 2));
      for (let x = Math.round(cx - half); x <= cx + half; x++) if ((x + y) % 2 || a !== rx || Math.abs(x - cx) < half - 2) put(x, y, color);
    }
  }
}

export const parkOf = (enemyTeam) => (isOpenAt(enemyTeam) ? AIRFIELD : Object.hasOwn(PARK_OF, enemyTeam ?? '') ? PARK_OF[enemyTeam] : PARKS.palm);

// 試合画面の枠に付けるクラス。ヤシの球場では付けない
export const stageClassOf = (enemyTeam) => {
  const { stageClass } = parkOf(enemyTeam);
  return stageClass ? ` ${stageClass}` : '';
};
