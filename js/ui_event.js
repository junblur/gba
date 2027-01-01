// 会話の画面。戦線の景色の前で、立ち絵が近づいたり離れたりしながら話す。中身は events.js
import { iconIndex } from './item_icon.js';
import { canSkipEvent, castOf, eventPage, hasCurtain, hasPhoto, hasPuffs, hasTank, hasWreck, looksIn, placeOf } from './events.js';
import { abilityIconIndex } from './ui_ability.js';
import { TALK_VERSIONS } from './talk_versions.js';

const STAGE_FRONTS = ['north', 'west', 'south', 'curse'];
export const FACES = ['base', 'smirk', 'kiai', 'shock', 'cry']; // img/talk/ の絵の、左からの並び（tools/art/talk_parts.py の FACES と同じ）
const POSES = { umpire: ['base', 'out', 'safe'], fox: ['base', 'smirk', 'shock'] }; // ふつうの表情とは、並びの違う絵（審判は tools/art/umpire_talk.mjs の CALLS と、狐の面は tools/art/den_parts.py と同じ）
const FADERS = ['umpire', 'fox', 'tag', 'bowl', 'ghost']; // 歩かずに、その場で現れて消える人。名前が off で終わる場所では、見えない
const DOTS_ACROSS = 130; // 画面の幅に入れる大きさの目安
const TYPE_MS = 32;
const CHOICE_WAIT_MS = 600; // 「次へ」を続けて押したとき、うっかり選ばないように、選ぶボタンが押せるようになるまで待つ

// lean: 吹き出しのしっぽの傾き。at: 声の出る所が、ほかの人の絵の中にあるとき、その人。主人公の名前は、選手が付けた名前を使う
const PEOPLE = {
  hirata: { name: '平田', ruby: 'ひらた', lean: 0 },
  kuroda: { name: '黒田', ruby: 'くろだ', lean: 14, isRight: true },
  saeki: { name: '佐伯', ruby: 'さえき', lean: 14, isRight: true },
  gaspar: { name: 'ガスパル', lean: 14, isRight: true },
  recruit: { name: '補充兵', lean: 14, isRight: true },
  cook: { name: '炊飯係', lean: 14, isRight: true, image: 'recruit' }, // 赤井男と入れ替わる補充兵（bench.js）
  ghost: { name: '炊飯係', lean: 14, isRight: true, image: 'recruit' }, // 怪異ルートの生還で、透けて見える魂
  signaler: { name: '通信兵', lean: 14, isRight: true, image: 'recruit' },
  radio: { name: 'ラジオ', lean: 0 },
  plane_1: { name: '敵機', lean: 0, image: 'plane' },
  plane_2: { name: '敵機', lean: 0, image: 'plane_far' },
  plane_3: { name: '敵機', lean: 0, image: 'plane_far' },
  hayase_own: { name: '早瀬', ruby: 'はやせ', lean: 14, isRight: true },
  hayase: { name: '早瀬', ruby: 'はやせ', lean: 14, isRight: true },
  yukimura: { name: '雪村', ruby: 'ゆきむら', lean: 14, isRight: true },
  todoroki: { name: '轟', ruby: 'とどろき', lean: 14, isRight: true },
  kitou: { name: '鬼頭', ruby: 'きとう', lean: 14, isRight: true },
  mikage: { name: '御影', ruby: 'みかげ', lean: 14, isRight: true },
  himuro: { name: '氷室', ruby: 'ひむろ', lean: 14, isRight: true },
  shishidou: { name: '獅子堂', ruby: 'ししどう', lean: 14, isRight: true },
  amagi: { name: '天城', ruby: 'あまぎ', lean: 14, isRight: true },
  officer: { name: '？？？', lean: 14, isRight: true, image: 'amagi' }, // 名乗る前の天城
  washio: { name: '鷲尾', ruby: 'わしお', lean: 14, isRight: true },
  teim: { name: 'テイム', lean: 14, isRight: true },
  touji: { name: '凍司', lean: 14, isRight: true },
  stranger: { name: '？', lean: 14, isRight: true, image: 'touji' }, // 名前を明かす前の凍司
  scorpion: { name: '黒サソリ', lean: 14, isRight: true },
  shark: { name: 'シャーク', lean: 14, isRight: true },
  ball: { name: '球', lean: 0 },
  target: { name: '的', lean: 0 },
  letter: { name: '黒い封筒', lean: 0 },
  akai_1: { name: '赤井男', lean: 14, isRight: true },
  akai_2: { name: '赤井次', lean: 14, isRight: true },
  akai_3: { name: '赤井三', lean: 14, isRight: true },
  marco: { name: 'マルコ', lean: 14, isRight: true },
  kujo_gozo: { name: '九条剛', lean: 14, isRight: true },
  shimazaki: { name: '島崎', lean: 14, isRight: true },
  kujo_tsukasa: { name: '九条司', lean: 14, isRight: true },
  kabayama: { name: '樺山', lean: 14, isRight: true },
  matsushita: { name: '松下', lean: 14, isRight: true },
  kiritani: { name: '桐谷', lean: 14, isRight: true },
  bonfire: { name: '焚き火', lean: 0 },
  cat: { name: '猫', lean: 0 },
  taicho: { name: 'タイチョー', lean: 0 },
  pot: { name: '鍋', lean: 0 },
  noodles: { name: '干した麺', lean: 0 },
  hole: { name: '抜け穴', lean: 0 },
  sheep: { name: '晩飯', lean: 0 },
  herd_1: { name: '羊', lean: 0, image: 'sheep_pack' },
  herd_2: { name: '羊', lean: 0, image: 'sheep_pack' },
  herd_3: { name: '羊', lean: 0, image: 'sheep_pack' },
  tin: { name: '飯盒', lean: 0 },
  boot: { name: '靴', lean: 0 },
  cloth: { name: '白い落下傘', lean: 0, image: 'parachute' },
  cloth_flat: { name: '白い落下傘', lean: 0, image: 'parachute_flat' },
  toe: { name: '軍靴', lean: 0, image: 'boot_up' },
  cloth_alive: { name: '白い落下傘', lean: 0, image: 'parachute' }, // 息をするように動く
  umpire: { name: '審判', lean: 0 },
  fox: { name: '狐', lean: 0 }, // 賭場の狐の面
  bowl: { name: '丼', lean: 0 }, // 賭場の丼。四人の勝負の前に出る
  tag: { name: '三〇七札', lean: 0 }, // 投げ込む札
  tin_man: { name: '飯盒の男', lean: 14, isRight: true },
  tin_voice: { name: '飯盒', lean: 14, isRight: true, at: 'tin_man' }, // 飯盒の男が抱えている飯盒の声
  tin_rice: { name: '飯盒', lean: 0 },
  voice: { name: '？？？', lean: 0 }, // 闇からの声。絵はない
  unique_pitcher: { name: '泉水', lean: 0 },
  unique_shortstop: { name: '堰口', lean: 14, isRight: true },
  karakuri: { name: 'カラクリ', lean: 14, isRight: true },
  doll: { name: 'からくり人形', lean: 0 },
  doll_2: { name: 'からくり人形', lean: 0, image: 'doll' },
  doll_3: { name: 'からくり人形', lean: 0, image: 'doll' },
  snowman_1: { name: '雪だるま', lean: 0, image: 'snowman' },
  snowman_2: { name: '雪だるま', lean: 0, image: 'snowman' },
  snowman_3: { name: '雪だるま', lean: 0, image: 'snowman' },
  snowball: { name: '雪玉', lean: 0 },
  hero: { name: '主人公', lean: -14 },
};

const TRIO = { trio_left: [56, 14], trio_middle: [73, 14], trio_right: [90, 14] };

// 立つ場所。[左からの位置%, 足元の高さpx, 向き（-1 で左右を返す。書かなければ、絵のまま）]。大きさは変えず、奥にいるほど上に立たせる
// 4人のときは、左から hero の back・泉水の side・ほかの隊員の mid・堰口の edge に並べる
// duck は、伏せた所。体は描き足さず、画面の下へ沈める
export const SPOTS = {
  hero: { off: [-14, 16], duck: [13, -16], back: [13, 24], leaving: [11, 26, -1], fallen: [13, -10], stand: [21, 16], near: [31, 10], reach: [35, 18], line: [10, 20], down: [10, -20], forest: [24, 20] }, // reach は、赤井男の腕をつかむ所。line は、怪異ルートの最後で4人が並ぶ所、down は、倒れて立てない所（どの人も同じ名前）
  hirata: { off: [-14, 20], duck: [37, -16], back: [46, 34], side: [37, 30], leaving: [34, 32, -1], fallen: [30, -6, -1], near: [45, 16], away: [114, 18], meet: [58, 16], close: [52, 12], mid: [62, 14], edge: [87, 24], crouch: [30, 12], low: [40, -8], first: [12, 24], behind: [13, 26], line: [29, 28], down: [29, -14] }, // low は、座りこんだ所。first は、主人公がいないときの左の端
  kuroda: { off: [114, 18], duck: [37, -16, -1], cover: [85, -16], edge: [87, 24], side: [37, 30, -1], far: [86, 38], stand: [79, 18], near: [70, 12], mid: [62, 14], facing: [61, 14, -1], beside: [34, 30, -1], line: [48, 18], down: [48, -22] }, // facing は、右の相手と向き合う。beside は、赤井三兄弟が並ぶときの隣
  saeki: { off: [114, 18], duck: [60, -16], side: [37, 30], stand: [79, 18], near: [72, 12], mid: [62, 14], edge: [87, 24] },
  gaspar: { off: [116, 18], duck: [79, -16], side: [38, 26], far: [84, 36], stand: [79, 18], near: [70, 12], mid: [62, 14], edge: [85, 24], behind_off: [-14, 58], behind: [19.5, 58] }, // behind は、怪異ルートの最後で、並んだ4人のうしろに立つ所（堰口と泉水も同じ）
  recruit: { off: [114, 18], stand: [79, 18], edge: [88, 24] },
  cook: { off: [114, 18], edge: [88, 24] },
  ghost: { off: [86, 20], mist: [86, 20], mist_off: [86, 20] },
  signaler: { off: [114, 18], stand: [80, 18], edge: [88, 24], corner: [90, 24] }, // corner は、佐伯の near と並ぶとき
  radio: { off: [55, -70], ground: [55, 4], aside: [35, 4] },
  // 敵機は右から来て、左へ飛び去る。吹き出しと頭のすき間に見せる
  plane_1: { off: [118, 98], over: [60, 98], gone: [-30, 98] },
  plane_2: { off: [132, 114], over: [13, 114], gone: [-30, 114] },
  plane_3: { off: [148, 114], over: [90, 114], gone: [-30, 114] },
  hayase_own: { off: [114, 18], stand: [79, 18], near: [70, 12] },
  hayase: { off: [114, 18], stand: [69, 18], near: [67, 10] }, // 右の端は看板の場所
  yukimura: { off: [114, 18], edge: [87, 20] },
  todoroki: { off: [114, 18], far: [85, 38], stand: [78, 18], near: [67, 12], edge: [87, 24] },
  kitou: { off: [114, 18], mid: [62, 14] },
  mikage: { off: [114, 18], near: [59, 12], edge: [87, 20] },
  // 雪だるまは奥に並べる。雪玉は、場所の名前の人の手や帽子のあたりを飛ぶ
  snowman_1: { off: [114, 46], left: [26, 50] },
  snowman_2: { off: [114, 46], middle: [49, 54] },
  snowman_3: { off: [114, 46], right: [72, 50] },
  snowball: { off: [114, 70], under: [21, -40], tree: [92, 104], gone: [92, -40], hirata: [50, 58], yukimura: [76, 74], hero: [21, 66], away: [114, 30], fallen: [22, 8], over: [-12, 96] },
  himuro: { off: [114, 18], edge: [87, 20] },
  shishidou: { off: [114, 18], duck: [62, -16], mid: [62, 14] },
  amagi: { off: [114, 18], duck: [87, -16], edge: [87, 20] },
  officer: { off: [114, 18], edge: [87, 20] },
  washio: { off: [114, 18], far: [87, 40], stand: [78, 18], near: [67, 12], mid: [62, 14], facing: [61, 14, -1], edge: [87, 24] },
  teim: { off: [116, 18], stand: [78, 18], edge: [87, 24], duel: [54, 12, -1], fallen: [57, -8], meet: [37, 26, -1] }, // duel は、右の奥の黒サソリと向き合う
  shark: { off: [116, 20], edge: [87, 20] },
  touji: { off: [116, 18], far: [64, 48], mid: [62, 14], facing: [61, 14, -1], edge: [87, 24] }, // far は、焚き火の奥
  stranger: { off: [116, 18], far: [84, 44], stand: [79, 18], edge: [88, 22] },
  scorpion: { mid: [62, 12], off: [124, 46], far: [86, 44], duel: [83, 30], stand: [80, 18] },
  // テイムが手に持つときの場所は、ここではなく heldSpot で決める
  ball: { off: [116, 60], over: [-12, 100], target: [46, 32], fallen: [57, 6], passed: [114, 76], glove: [77, 41], pitched: [58, 44], air: [50, 74], mitt: [73, 40] },
  target: { off: [46, -40], hirata: [46, 24] },
  letter: { off: [116, 40], ground: [66, 10] },
  // 赤井三兄弟。away と lost は、話し相手に背を向けて右を見る。trio_ は、だれがどこに立ってもよい、同じ高さの並び
  akai_1: { off: [116, 18], far: [87, 38], stand: [79, 18], near: [67, 12], away: [84, 28, -1], left: [54, 20], front: [54, 12], lost: [54, 20, -1], side: [58, 30], lured: [60, 26], held: [56, 20], sea: [63, 28, -1], line: [67, 26], turned: [67, 26, -1], down: [67, -16], ...TRIO },
  akai_2: { off: [116, 18], far: [87, 38], stand: [79, 18], near: [67, 12], middle: [71, 12], ...TRIO },
  akai_3: { off: [116, 18], far: [87, 38], stand: [79, 18], near: [67, 12], away: [84, 28, -1], right: [88, 22], ...TRIO },
  karakuri: { off: [114, 18], stand: [80, 18], near: [66, 12], edge: [87, 20] },
  doll: { off: [114, 26], stand: [62, 24], serve: [57, 8], left: [52, 36] },
  doll_2: { off: [114, 26], middle: [62, 30] },
  doll_3: { off: [114, 26], right: [72, 36] },
  marco: { off: [114, 18], middle: [62, 14], stand: [79, 18], edge: [87, 24], hole: [84, 22] }, // hole は、抜け穴の中
  kujo_gozo: { off: [114, 18], stand: [79, 18], near: [66, 12], edge: [87, 22], sunk: [79, -22], low: [79, 2], flat: [79, -26] }, // sunk は沼の中、low と flat は腕立て伏せ
  shimazaki: { off: [114, 18], stand: [79, 18], near: [66, 12], edge: [87, 24] },
  kujo_tsukasa: { off: [114, 18], stand: [79, 18], near: [66, 12], edge: [87, 24] },
  kabayama: { off: [118, 18], edge: [85, 22] },
  matsushita: { off: [118, 14], mid: [62, 14], hide: [64, 32] }, // hide は、物かげから氷室をのぞく所
  kiritani: { off: [114, 24], edge: [87, 24], hide: [45, 40] },
  bonfire: { off: [50, -70], ground: [50, 2] },
  cat: { off: [114, 8], ground: [73, 6] },
  taicho: { off: [114, 6], front: [62, 6], low: [74, 4], right: [84, 4] },
  pot: { off: [114, 8], stove: [59, 8], fire: [71, 6] },
  noodles: { off: [50, -90], rope: [50, 74] },
  hole: { off: [84, -50], ground: [84, 8] },
  // 晩飯と、荷を背負った羊。leaving は、右を向いて村へ行く
  sheep: { off: [118, 4], side: [56, 4], pull: [57, 4], leaving: [66, 6, -1] },
  herd_1: { off: [118, 4], left: [50, 4] },
  herd_2: { off: [118, 8], middle: [66, 8], right: [78, 8] },
  herd_3: { off: [118, 2], right: [92, 2] },
  tin: { off: [62, -40], ground: [55, 16], close: [44, 6] },
  boot: { off: [76, -40], ground: [69, 28] },
  // 白い落下傘と、その端から出た軍靴。軍靴は、布の左端に合わせて style.css でずらす
  cloth: { off: [150, 6], ground: [68, 6] },
  cloth_flat: { off: [150, 6], ground: [68, 6], right: [94, 8] },
  toe: { off: [150, 9], ground: [68, 9], alive: [81, 11], right: [94, 7] }, // alive と right は、息をする布（cloth_alive）の端
  cloth_alive: { off: [150, 8], ground: [81, 8], right: [94, 4] },
  umpire: { off: [68, 30], stand: [68, 30], wall: [82, 30], wall_off: [82, 30], right: [87, 32], right_off: [87, 32] },
  bowl: { off: [66, 46], front: [66, 6] }, // 闇から、手前へ出てくる
  fox: { off: [38.5, 95], air: [38.5, 95], air_off: [38.5, 95] }, // 4人の頭の上に浮かぶ
  tag: { off: [19, 26], grip: [19, 26], grip_off: [19, 26], hit: [87, 42], hit_off: [87, 42] }, // 主人公の手から、審判擬キへ
  tin_man: { off: [130, 18], stand: [77, 16], right: [83, 16], edge: [86, 16] },
  tin_rice: { off: [68, -40], ground: [68, 14] },
  unique_pitcher: { off: [114, 30], duck: [60, -16, -1], facing: [61, 14, -1], drink: [79, 18, -1], stand: [53, 32], side: [37, 30], behind_off: [-14, 58], behind: [57.5, 58] },
  unique_shortstop: { off: [114, 18], duck: [60, -16], stand: [82, 18], edge: [87, 24], between: [62, 14], leaving: [60, 30, -1], behind_off: [-14, 62], behind: [38.5, 62] },
};
// 佐伯の写真がある所。[左からの位置%, そこからのずれpx, 下からの高さpx]。持っているときは、その人の手の上
const PHOTO_SPOTS = { ground: [62, 0, 8], hero: [SPOTS.hero.near[0], 25, 26], saeki: [SPOTS.saeki.near[0], -26, 28] };
const TANKS = { whole: { image: 'tank', label: '轟の戦車' }, mud: { image: 'tank', label: '泥に沈んだ戦車' }, wreck: { image: 'tank_wreck', label: '壊れた戦車' }, wing: { image: 'tank_wing', label: '翼を付けた戦車' }, fly: { image: 'tank_wing', label: '宙に浮いた戦車' }, pond: { image: 'tank_wing', label: '池に落ちた戦車' }, boat: { image: 'boat', label: '一人乗りの舟' }, offing: { image: 'ship_far', label: '沖に見える、黒い旗の帆船' }, dock: { image: 'ship', label: '桟橋に着く、大きな帆船' }, ship: { image: 'ship', label: '桟橋に泊まった、大きな帆船' }, leave: { image: 'ship_sail', label: '桟橋を離れる、大きな帆船' }, gone: { image: 'ship_far', label: '沖へ帰っていく帆船' } }; // events.js の tank に書く名前と、その絵
const FRONT_LAYER = 50; // 手前の人ほど上に重ねる
const BACK_LAYER = 1; // いちばん奥の人。0以下だと、夜の色の下に隠れる

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeText = (text) => String(text ?? '').replace(/[&<>"']/g, (letter) => ESCAPES[letter]); // 名前は、選手が自由に付けられる

let typing = null; // 文字を1つずつ出している途中の { timer, finish }

const isCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// 手に持つ物。場所に 'hand' と書くと、テイムの手（画面の左側の手）に付いて動く
const HOLDER = 'teim';
const HAND = { low: [-18, 20], kiai: [-20, 27], shock: [-23, 31] }; // 体の中心と足の裏から、手の中心まで（px）。手の高さは表情で変わる
const HELD = { ball: [-4, -4], letter: [-8, -8] };                  // 手の中心から、持つ物の中心と下の端まで（px）
const isHeld = (id, put) => put[id] === 'hand';

function heldStyle(id, put, face) {
  const [x, y, turn = 1] = SPOTS[HOLDER][put[HOLDER]];
  const [handX, handY] = HAND[face[HOLDER]] ?? HAND.low;
  const [shiftX, shiftY] = HELD[id];
  return `--x:calc(${x}% + ${(handX + shiftX) * turn}px);--y:${y + handY + shiftY}px;--face:0`;
}

function actorStyle(id, spot = 'off', face = 'base') {
  const [x, y, turn = 1] = SPOTS[id][spot];
  const isFaded = FADERS.includes(id) && spot.endsWith('off');
  return `--x:${x}%;--y:${y}px;--turn:${turn};--face:${(POSES[id] ?? FACES).indexOf(face)};z-index:${Math.max(BACK_LAYER, FRONT_LAYER - y)}${isFaded ? ';opacity:0' : ''}`;
}

// 戦線の景色を出すクラス名
export const frontClass = ({ front }) => `stage-${STAGE_FRONTS.includes(front) ? front : 'south'}`;

// 番号は、描き直したときに、ブラウザに残った古い絵を使わせないため
export const talkImage = (name) => `img/talk/${name}.png?v=${TALK_VERSIONS[name]}`;

// 立ち絵1人分。表情は、外側の要素の --face で決める
const renderFigure = (id) => `<i class="tk-figure" style="background-image:url('${talkImage(PEOPLE[id].image ?? id)}')"></i>`;

// 拠点や爆撃の画面で、手前に立つ主人公。軍医の孤島では、博士も同じ大きさで出す
export const renderStageHero = (face = 'base', id = 'hero') => `<div class="stage-hero${id === 'hero' ? '' : ` is-${id}`}" style="--face:${FACES.indexOf(face)}" role="img" aria-label="${PEOPLE[id].name}">${renderFigure(id)}</div>`;

// 北方では、奥と手前に雪を降らせ、全員に白い息をはかせる（style.css の .tk-snow と .tk-breath）
const isColdStage = (stageClass) => ['stage-north', 'stage-north_night'].includes(stageClass);

// 賭場の紅い幕。人の手前にかけるので、開くまでは、中の人が見えない
const curtainClass = ({ curtain }) => `tk-curtain${curtain ? ` is-${curtain}` : ''}`;
function showCurtain(stage, page) {
  const curtain = stage.querySelector('.tk-curtain');
  if (curtain) curtain.className = curtainClass(page);
}

// いまのページの景色
function sceneryClass(state) {
  const place = placeOf(state);
  return place ? `stage-${place}` : frontClass(state);
}

export function renderEventStage(state) {
  const stageClass = sceneryClass(state);
  const night = eventPage(state).isNight ? ' is-night' : ''; // 開いた瞬間に、昼の景色を見せない
  const isCold = isColdStage(stageClass);
  const curtain = hasCurtain(state) ? `<i class="${curtainClass(eventPage(state))}"><i></i><i></i></i>` : '';
  const actors = castOf(state).map((id) => `
      <div class="tk-actor" data-who="${id}" style="${actorStyle(id)}" role="img" aria-label="${PEOPLE[id].name}">${renderFigure(id)}<i class="tk-cig${id === 'hero' ? ' is-right' : ''}"></i>${isCold ? '<i class="tk-breath"></i>' : ''}</div>`).join('');
  const wreck = hasWreck(state) ? `
      <i class="tk-smoke"></i><i class="tk-smoke tk-smoke--2"></i><i class="tk-smoke tk-smoke--3"></i>
      <i class="tk-trail"></i><img class="tk-wreck" src="${talkImage('wreck')}" alt="墜落した戦闘機"><i class="tk-crash"></i>` : '';
  const tank = hasTank(state) ? Object.entries(TANKS).map(([look, { image, label }]) => `
      <img class="tk-tank is-${look}" data-tank="${look}" src="${talkImage(image)}" alt="${label}" hidden>${['mud', 'pond'].includes(look) ? '<i class="tk-mud"></i>' : ''}`).join('') : '';
  const photo = hasPhoto(state) ? `
      <img class="tk-photo" src="${talkImage('photo')}" alt="母と子の写真" hidden>` : '';
  const spares = looksIn(state).map((name) => `<img src="${talkImage(name)}" alt="" hidden>`).join(''); // 途中で替わる絵。先に読み込んで、替わる瞬間に消えないようにする
  const puffs = hasPuffs(state) ? '<i class="tk-puff"></i><i class="tk-puff tk-puff--2"></i><i class="tk-puff tk-puff--3"></i>' : '';
  const rain = stageClass === 'stage-west_rain' ? '<i class="go-rain"></i><i class="go-rain go-rain--near"></i>' : '';
  const snow = isCold ? '<i class="tk-snow"></i><i class="tk-snow tk-snow--near"></i>' : '';
  return `
    <div class="tk-stage ${stageClass}${night}" data-action="event-next">${snow}${rain}${puffs}${wreck}${tank}${actors}${curtain}${photo}${spares}
      <div class="tk-sign" hidden></div>
      <div class="tk-bubble is-plain"><div class="tk-name"></div><div class="tk-text" role="status"></div><i class="item-icon tk-gift" aria-hidden="true" hidden></i><i class="item-icon tk-gift is-second" aria-hidden="true" hidden></i><i class="tk-more" hidden></i></div>
    </div>`;
}

export const eventButton = (state) => (eventPage(state).isLast ? '先へ進む' : '次へ');

const renderChoices = (choices) => `
      <div class="cmd-dock tk-choice">${choices.map((label, index) => `
        <button class="tile-btn tile-wide" data-action="event-choose" data-choice="${index}" disabled><span class="tile-char">${label}</span></button>`).join('')}
      </div>`;

// 会話を進めるボタン。飛ばせる間は、右に「飛ばす」を並べる。選ぶページでは、選ぶボタンに替える
export const renderEventDock = (state) => (eventPage(state).choices ? renderChoices(eventPage(state).choices) : `
      <div class="cmd-dock">
        <button class="tile-btn tile-wide is-cursor" data-action="event-next"><span class="tile-char">${eventButton(state)}</span></button>${canSkipEvent(state) ? `
        <button class="tile-btn tk-skip" data-action="event-skip"><span class="tile-char">飛ばす</span></button>` : ''}
      </div>`);

// 会話の途中は画面を作り直さないので、ボタンだけを合わせる
function updateDock(root, state, cursorIndex) {
  const { choices } = eventPage(state);
  const dock = root.querySelector('.cmd-dock');
  if (dock.classList.contains('tk-choice') !== Boolean(choices)) dock.outerHTML = renderEventDock(state);
  if (!canSkipEvent(state)) root.querySelector('.tk-skip')?.remove();
  if (!choices) root.querySelector('.cmd-dock .tile-char').textContent = eventButton(state);
  root.querySelectorAll('.cmd-dock .tile-btn').forEach((button, index) => button.classList.toggle('is-cursor', index === cursorIndex));
}

// ドットの大きさを、端末の画素の数に合わせる
export function fitTalk(root) {
  const stage = root.querySelector('.tk-stage, .nt-room, .hw-sea');
  if (!stage) return;
  const ratio = window.devicePixelRatio || 1;
  stage.style.setProperty('--s', Math.max(1, Math.round((stage.clientWidth / DOTS_ACROSS) * ratio)) / ratio);
}

// 選ぶボタンは、少し待ってから押せるようにする
function openChoices(root, { choices }) {
  if (!choices) return;
  setTimeout(() => root.querySelectorAll('.tk-choice .tile-btn').forEach((button) => { button.disabled = false; }), CHOICE_WAIT_MS);
}

function moveActors(stage, { who, move, cheers, shivers, put, face, lit, looks, marks }) {
  stage.querySelectorAll('.tk-actor').forEach((actor) => {
    const id = actor.dataset.who;
    actor.classList.remove('is-hop', 'is-jump', 'is-shiver');
    void actor.offsetWidth; // 前のページの動きを終わらせ、同じ人が続けて話しても跳ねるようにする
    const isInHand = isHeld(id, put);
    actor.style.cssText = isInHand ? heldStyle(id, put, face) : actorStyle(id, put[id], face[id]);
    if (looks[id]) actor.querySelector('.tk-figure').style.backgroundImage = `url('${talkImage(looks[id])}')`;
    actor.classList.toggle('is-lit', lit.includes(id));
    actor.dataset.mark = marks[id] ?? ''; // うすれる・割れるなどの印（style.css の data-mark）
    actor.classList.toggle('is-talking', id === who);
    if (id === who || (isInHand && who === HOLDER)) actor.classList.add(`is-${move}`); // 持つ人が跳ねたら、手の物も一緒に跳ねる
    else if (cheers.includes(id)) actor.classList.add('is-jump');
    else if (shivers.includes(id)) actor.classList.add('is-shiver');
  });
}

// 話の途中で景色が替わるとき、背景を替える
function showPlace(stage, state) {
  const wanted = sceneryClass(state);
  if (!stage.classList.contains(wanted)) stage.className = `tk-stage ${wanted}`;
}

// 部隊の看板。出たあとは、会話が終わるまで立てておく
function showSign(stage, { sign }) {
  const board = stage.querySelector('.tk-sign');
  board.hidden = !sign;
  board.textContent = sign ?? '';
}

// 船が桟橋に着いた瞬間の、画面の揺れ。動きを減らす設定では、船が動かないので揺れない
const DOCK_JOLT = [0, 4, -3, 2, 0].map((y) => ({ transform: `translateY(${y}px)` }));
const DOCK_JOLT_MS = 360;

// 轟の戦車や、海王団の船。無事な絵と壊れた絵などを、入れ替えて見せる
function showTank(stage, { tank }) {
  stage.querySelectorAll('.tk-tank').forEach((picture) => {
    picture.hidden = picture.dataset.tank !== tank;
    if (picture.dataset.tank === 'dock') picture.onanimationend = () => stage.animate(DOCK_JOLT, DOCK_JOLT_MS);
  });
}

// 墜落した戦闘機。目の前に落ちてくるページだけ、空から落とす
const showFall = (stage, { falls }) => stage.classList.toggle('is-falling', falls);

// 佐伯の写真
function showPhoto(stage, { photo }) {
  const picture = stage.querySelector('.tk-photo');
  if (!picture) return;
  picture.hidden = !photo;
  if (!photo) return;
  const [x, shift, y] = PHOTO_SPOTS[photo];
  picture.style.cssText = `left:calc(${x}% + ${shift}px);bottom:${y}px`;
}

// 見つけた物・もらった物の絵。吹き出しの右に、2つまで出す
function showGift(stage, { gift }) {
  const shown = [gift ?? []].flat().reverse(); // 右の端から置く
  stage.querySelectorAll('.tk-gift').forEach((picture, index) => {
    picture.hidden = !shown[index];
    if (shown[index]) picture.style.setProperty('--item', iconIndex(shown[index]));
  });
}

function showName(stage, { who, named, put }, heroName) {
  const bubble = stage.querySelector('.tk-bubble');
  bubble.classList.toggle('is-plain', !who);
  if (!who) return;
  const { name, ruby, lean, isRight = false, at = who } = PEOPLE[who];
  const spot = SPOTS[at]?.[put[at]];
  bubble.classList.toggle('is-voice', !spot); // 姿のない声には、しっぽを付けない
  const plate = stage.querySelector('.tk-name');
  const label = document.createElement('ruby');
  label.textContent = who === 'hero' ? heroName : named ?? name; // 選手が付けた名前なので、文字として入れる
  if (ruby) label.append(Object.assign(document.createElement('rt'), { textContent: ruby }));
  plate.replaceChildren(label);
  plate.classList.toggle('is-right', isRight);
  bubble.style.cssText = `--tail:${spot?.[0] ?? 50}%;--lean:${lean}deg`;
}

// 1文字ずつ span に分ける。先に全部の場所を取っておくので、途中で折り返しが動かない
function splitLetters(textEl) {
  const walker = document.createTreeWalker(textEl, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach((node) => node.replaceWith(...[...node.data].map((letter) => (
    Object.assign(document.createElement('span'), { className: 'is-wait', textContent: letter })
  ))));
  return [...textEl.querySelectorAll('.is-wait')];
}

function typeText(stage, text) {
  const textEl = stage.querySelector('.tk-text');
  const more = stage.querySelector('.tk-more');
  textEl.innerHTML = text; // events.js に書いた文と、文字に直した主人公の名前だけが入る
  more.hidden = true;
  const letters = splitLetters(textEl);
  let count = 0;
  const finish = () => {
    clearInterval(typing?.timer);
    typing = null;
    letters.forEach((letter) => letter.classList.remove('is-wait'));
    more.hidden = false;
  };
  typing = { finish };
  if (isCalm()) {
    finish();
    return;
  }
  typing.timer = setInterval(() => {
    letters[count++]?.classList.remove('is-wait');
    if (count >= letters.length) finish();
  }, TYPE_MS);
}

// 文字が出ている途中なら、最後まで出して true を返す
export function finishTalk() {
  if (!typing) return false;
  typing.finish();
  return true;
}

const talkKey = ({ id, step }) => `${id}-${step}-`;

// いまの話の画面が、もう出ているか
export const isSameTalk = (root, { event }) => Boolean(root.querySelector('.tk-stage')?.dataset.page?.startsWith(talkKey(event)));

// いまのページを見せる。同じページで呼ばれても、やり直さない
export function showTalk(root, state, cursorIndex = 0) {
  updateDock(root, state, cursorIndex);
  const stage = root.querySelector('.tk-stage');
  const pageKey = `${talkKey(state.event)}${state.event.page}`;
  if (!stage || stage.dataset.page === pageKey) return;
  stage.dataset.page = pageKey;
  finishTalk();
  fitTalk(root);
  const page = eventPage(state);
  moveActors(stage, page);
  showPlace(stage, state);
  showSign(stage, page);
  showTank(stage, page);
  showFall(stage, page);
  stage.classList.toggle('is-shaking', page.shakes);
  stage.classList.toggle('is-puffing', page.puffs);
  stage.classList.toggle('is-night', page.isNight);
  stage.classList.toggle('is-red', page.isRed);
  stage.classList.toggle('is-dark', page.isDark);
  stage.classList.toggle('has-fox', page.put.fox === 'air');
  showCurtain(stage, page);
  stage.classList.toggle('is-choosing', Boolean(page.choices));
  openChoices(root, page);
  showPhoto(stage, page);
  showGift(stage, page);
  showName(stage, page, state.team?.[0]?.name ?? PEOPLE.hero.name);
  const badge = page.badge ? `<i class="ability-icon is-inline" style="--ability:${abilityIconIndex(page.badge)}" aria-hidden="true"></i>` : '';
  typeText(stage, badge + page.text.replaceAll('{hero}', () => escapeText(state.team?.[0]?.name ?? PEOPLE.hero.name)));
}
