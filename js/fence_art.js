// 柵の絵。材料（park_traits.js の wall）ごとに、1ドットの色を返す。守備の映像（fielding_view.js）と、塀際の大写し（wall_view.js）で使う
const INK = [58, 24, 18];
const shade = (color, rate) => color.map((value) => Math.min(255, Math.round(value * rate)));
const SAND = [[206, 178, 122], [190, 160, 104], [150, 120, 74]]; // 明るい面・ふつう・ぬい目
const DRUM = [[164, 84, 52], [128, 62, 42], [196, 122, 82]];
const SNOW = [[250, 253, 255], [226, 237, 246], [190, 209, 226], [150, 176, 202]];
const IRON = [[112, 116, 126], [92, 96, 106], [70, 73, 82], [146, 150, 158]];
const IVY = [[18, 51, 42], [30, 80, 52], [56, 118, 60], [104, 166, 76]];
const PATCH_EVERY = 5; // 柵の板の、何枚に1枚が継ぎ板か
const wave = (x) => Math.sin(x / 7) + 0.6 * Math.sin(x / 3.1 + 1);

// down は柵のてっぺんからの深さ、high は柵の高さ、size は1つの大きさ（大写しは大きく描く）
const PAINT = {
  plank(x, down, high, { fence, fenceTop, fencePatch }) {
    if (down === 1) return fenceTop;
    return x % 18 < 2 ? INK : fencePatch && Math.floor(x / 18) % PATCH_EVERY === 1 ? fencePatch : fence;
  },
  // 土嚢を互いちがいに積み、ところどころに、さびたドラム缶を置く
  sandbag(x, down, high, _colors, size = 1) {
    const [w, h] = [10 * size, 4 * size];
    const drum = ((x % (w * 7)) + w * 7) % (w * 7);
    if (drum < 8 * size) return drum < size || drum >= 7 * size ? INK : down % (4 * size) < size ? DRUM[1] : drum < 3 * size ? DRUM[2] : DRUM[0];
    const row = Math.floor((high - down) / h);
    const along = (x + (row % 2) * (w / 2)) % w;
    const deep = (high - down) % h;
    if (along < size || deep < size * 0.8) return SAND[2];
    return deep > h - size * 1.5 ? SAND[0] : SAND[1];
  },
  // 船べりの手すり。青緑の線を1本通す
  rail(x, down, high, { fence, fenceTop, trim }, size = 1) {
    if (down <= 2 * size) return fenceTop;
    if (down > high - 3 * size) return trim;
    return ((x % (6 * size)) + 6 * size) % (6 * size) < size ? INK : fence;
  },
  // 雪かきした雪を積み上げた壁。てっぺんは波打ち、下ほど青い影になる
  snow(x, down, high, _colors, size = 1) {
    const share = (down + wave(x / size) * size) / high;
    if (share < 0.22) return SNOW[0];
    if ((x * 7 + down * 13) % (31 * size) < size) return SNOW[2];
    return share < 0.6 ? SNOW[1] : share < 0.86 ? SNOW[2] : SNOW[3];
  },
  // つるとツタにうもれた板。葉のかたまりの上の側が明るい。ところどころに、大きな赤い花
  ivy(x, down, high, { fence }, size = 1) {
    const at = x / size;
    const [deep, tall] = [down / size, high / size];
    const spot = ((Math.floor(at) % 53) + 53) % 53;
    const far = Math.hypot((spot - 30) * 0.75, deep - tall + 4);
    if (far < 3.4) return far < 1.2 ? [44, 24, 20] : [206, 66, 46];
    const [cell, row] = [Math.floor((at + (Math.floor(deep / 4) % 2) * 3) / 6), Math.floor(deep / 4)];
    const roll = Math.abs(Math.sin(cell * 12.9 + row * 78.2) * 43758.5) % 1;
    if (roll < 0.1 && deep > 3) return fence;
    const lit = deep % 4 + Math.sin(at * 1.7 + row * 2) * 1.2;
    return lit < 0.9 ? IVY[3] : lit < 2 ? IVY[2] : lit < 3.2 ? IVY[1] : IVY[0];
  },
  // 戦車の倉庫の、鉄の壁。びょうを打った板を並べる
  iron(x, down, high, _colors, size = 1) {
    const [w, h] = [14 * size, 12 * size];
    const [along, deep] = [((x % w) + w) % w, down % h];
    if (down < 2 * size) return IRON[3];
    if (along < size || deep < size) return IRON[2];
    if ((along < 3 * size || along >= w - 2 * size) && deep % (5 * size) < size + 1) return IRON[3];
    return Math.floor(x / w) % 2 ? IRON[0] : IRON[1];
  },
};
export const fenceColor = (wall, x, down, high, colors, size) => (down === 0 || down === high ? (wall === 'snow' ? SNOW[down ? 3 : 2] : INK) : PAINT[wall](x, down, high, colors, size));
export const ironShade = shade(IRON[2], 0.8); // 高い壁が、低い柵とつながる角
