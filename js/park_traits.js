// 球場ごとの、柵の形・高さ・材料と、地面のくせ。敵にも味方にも同じだけ効く。景色の色は ballparks.js、風と雨は weather.js。数字はすべてここで調整する。
// 座標は fielding.js と同じ（横 0〜112、本塁は [56, 87]、上ほど小さい）。左・中・右の並びは、打つ側から見た左翼・中堅・右翼
const HOME = [56, 87];
const lerp = (points, x) => {
  const next = points.findIndex(([at]) => at >= x);
  if (next <= 0) return points[next === 0 ? 0 : points.length - 1][1];
  const [[ax, ay], [bx, by]] = [points[next - 1], points[next]];
  return ay + ((by - ay) * (x - ax)) / (bx - ax || 1);
};
// near は、柵がどれだけ手前にあるか（横の位置ごと）。wall は柵の材料、high は画面での高さ。tall は、高くて跳びつけない側。
// homer・long は、左・中・右ごとの、本塁打と長打の出やすさ（倍）。triple は三塁打、error は失策、leap は塀際で跳ぶ割合（倍）。
// offWall は、長打が柵に当たる割合と向き（isStuck なら、うまって跳ね返らない）。mud（ぬかるみ）・hole（穴）・ice（凍った地面）・lost（白い球を見失う）は、打ち取った打球が安打に変わる割合
// offWall の at は、柵でなく、その場所の物（帆柱）に当たるとき。sway は、船の揺れでゴロが曲がって安打になる割合。overSea は、本塁打が柵の先のどれだけ遠く（海）へ落ちるか
const PLAIN = { near: [[0, 0]], wall: 'plank', high: [[0, 8]], tall: [], homer: [1, 1, 1], long: [1, 1, 1], triple: 1, error: 1, leap: 1, offWall: null, mud: 0, hole: 0, ice: 0, lost: 0, bough: 0, dust: 0, sway: 0, overSea: 0 };
const HQ = {
  ...PLAIN, near: [[0, 0], [56, -3], [112, 0]], high: [[0, 9]], homer: [0.92, 0.85, 0.92], triple: 1.3, error: 0.7, offWall: { share: 0.2, sides: [0, 1, 2], word: '柵に当たる' },
  name: '整ッタ芝', gloss: '広くてクセがない', note: '左右が同じ形で、広い。よく手入れされ、失策が少ない',
};
export const MAST_AT = [56, -4]; // 甲板の球場の、中堅の奥に立つ帆柱の根元
const TRAITS = {
  第二遊撃隊: {
    ...PLAIN, near: [[0, 6], [56, 8], [112, 6]], wall: 'sandbag', high: [[0, 7]], homer: [1.35, 1.35, 1.35], long: [0.9, 0.9, 0.9], triple: 0.6, leap: 1.7,
    name: '土嚢ノ柵', gloss: 'せまくて柵が低い', note: '本塁打が出やすい。外野手が、柵ぎわで跳びつくことも多い',
  },
  北嶺守備隊: {
    ...PLAIN, near: [[0, 1], [30, -1], [56, -2], [82, -1], [112, 1]], wall: 'snow', high: [[0, 15]], homer: [0.7, 0.7, 0.7], long: [1.2, 1.2, 1.2], triple: 1.5, error: 1.3, ice: 0.02, lost: 0.014, offWall: { share: 0.55, sides: [0, 1, 2], isStuck: true, word: 'エンタイトルツーベース' },
    name: '雪ノ壁', gloss: '高い雪の壁', note: '球が雪にうまると規定二塁打で、走者も2つ進む。すべって失策が増え、ゴロは速い。白い球を見失うこともある',
  },
  鉄甲連隊: {
    ...PLAIN, near: [[0, 0], [70, 0], [71, 11], [112, 7]], wall: 'plank', high: [[70, 8], [71, 24]], iron: [71, 130], tall: ['右'], homer: [1.1, 1, 0.6], long: [1, 1, 1.45], triple: 0.9, offWall: { share: 0.35, sides: [2], word: '鉄の壁に当たる' }, mud: 0.028,
    name: '鉄ノ壁', gloss: '右翼だけ高い壁', note: '右翼への大きな当たりは、壁に当たって二塁打に。ぬかるみでゴロが止まり、内野安打も出る',
  },
  近衛独立隊: HQ,
  黒鉄大隊: {
    ...PLAIN, near: [[0, 9], [34, 8], [52, -3], [112, 1]], homer: [1.4, 0.75, 1], long: [0.9, 1.25, 1], triple: 1.4, offWall: { share: 0.2, sides: [1, 2], word: '継ぎ板に当たる' }, hole: 0.028,
    name: '爆弾ノ穴', gloss: '左が近く、中が深い', note: '左翼へは本塁打が出やすい。穴でゴロが急にはね、安打になることがある',
  },
  海王団: {
    ...PLAIN, near: [[0, 12], [30, 7], [56, -4], [82, 7], [112, 12]], wall: 'rail', high: [[0, 7]], homer: [1.4, 0.7, 1.4], long: [0.9, 1.25, 0.9], triple: 1.2, leap: 1.4, offWall: { share: 0.25, sides: [1], at: MAST_AT, word: '帆柱に当たる' }, sway: 0.026, overSea: 27,
    name: '揺レル甲板', gloss: '左右が近く、中が深い', note: '船の形。左右は本塁打が出やすく、球は海へ落ちる。船が揺れると、ゴロが曲がって安打になる。中堅の帆柱に当たることもある',
  },
  密林義勇団: {
    ...PLAIN, near: [[0, 4], [56, 1], [112, 4]], wall: 'ivy', high: [[0, 13]], homer: [0.75, 0.75, 0.75], bough: 0.022,
    name: '密林ノ奥', gloss: '枝が空をおおう', note: '外野の上に枝が張り出し、高く上がった球は、当たって落ちることがある',
  },
  帝国選抜隊: {
    ...HQ, homer: [0.5, 0.45, 0.5], long: [0.85, 0.85, 0.85],
    name: '統制球', gloss: '飛ばない球', note: '物資不足で、球が飛ばない。本塁打は半分ほど。足や小技がものを言う',
  },
};

// 柵のない球場「前線飛行場」。勝ち抜き戦（gauntlet.js）で、たまに、どの相手とも、ここで戦う。near が負なら、球も人も、それだけ奥まで行ける。
// 柵ごえの当たりは、外野の奥へどこまでも転がる（hit_play.js の playOpen）。run は、走って本塁まで返る割合
export const OPEN = {
  ...PLAIN, isOpen: true, homer: [1.15, 1.15, 1.15], near: [[0, -34], [56, -38], [112, -34]], wall: 'none', high: [[0, 0]], long: [1.15, 1.15, 1.15], triple: 2, leap: 0, run: { base: 0.5, speed: 0.012, average: 50, min: 0.1, max: 0.85 },
  name: '前線飛行場', gloss: '柵のない草原', note: '柵がなく、外野を抜けた球はどこまでも転がる。柵ごえの本塁打はなく、足が速ければ、走って本塁まで返れる',
};
// 前線飛行場を本拠地にする部隊。ここに名前を書くと、その部隊との試合は、いつでも飛行場になる。
// 景色（ballparks.js）・風（weather.js）・試合の前の画面・手引書の「球場の形」も、いっしょに変わる
export const OPEN_HOMES = ['灰燼特攻飛行隊'];
export const PARK_TEAMS = Object.keys(TRAITS); // 柵のある球場の部隊
let isOpenField = false; // いまの試合が、飛行場で行われているか
export const setOpenField = (isOpen) => { isOpenField = Boolean(isOpen); };
export const isOnOpenField = () => isOpenField;
export const hasOpenHome = (team) => OPEN_HOMES.includes(team);
export const isOpenAt = (team) => isOpenField || team === OPEN.name || hasOpenHome(team); // その部隊（か球場）の名前で、飛行場になるか
export const traitsOf = (team) => (isOpenAt(team) ? OPEN : Object.hasOwn(TRAITS, team ?? '') ? TRAITS[team] : PLAIN);

// ---- 形 ----
export const nearAt = (team, x) => lerp(traitsOf(team).near, x);
export const highAt = (team, x) => Math.round(lerp(traitsOf(team).high, x));
// 柵の内側のふち。球も人も、これより奥へは行けない
export const fenceY = (team, x) => -4 + 43 * ((x - HOME[0]) / 57) ** 2 + nearAt(team, x);
export const insideFence = (team, [x, y]) => [x, Math.max(y, fenceY(team, x))];
export const wallAt = (team, x) => { // 柵の材料
  const { wall, iron } = traitsOf(team);
  return iron && x >= iron[0] && x <= iron[1] ? 'iron' : wall;
};

// ---- 試合への効き目 ----
// 打球の傾向ごとの、左・中・右への行きやすさ（右打ちの場合）
const SIDE_WEIGHTS = { normal: [4, 3, 3], pull: [7, 2, 1], slugger: [5, 3, 2], contact: [3, 4, 3], opposite: [1, 3, 6], ground: [5, 2, 3] };
export const sideWeights = (tendency, isLeft) => (isLeft ? [...SIDE_WEIGHTS[tendency]].reverse() : SIDE_WEIGHTS[tendency]); // 左打ちは、左右が逆になる
const average = (weights, rates) => weights.reduce((sum, weight, i) => sum + weight * rates[i], 0) / weights.reduce((sum, weight) => sum + weight, 0);

// 打つ人の飛ぶ向きに合わせて、本塁打と長打の確率を変える
export function parkOdds(odds, team, { tendency = 'normal', isLeft = false }) {
  const { homer, long, triple } = traitsOf(team);
  const weights = sideWeights(tendency, isLeft);
  return { ...odds, homer: odds.homer * average(weights, homer), double: odds.double * average(weights, long), triple };
}

// 長打が柵に当たるか。当たれば、その向き（0〜2）
export function rollOffWall(team, random = Math.random, isFirst = false) {
  const { offWall, ...own } = traitsOf(team);
  const isRaised = isFirst && !offWall?.isStuck && Object.keys(GROUNDS).some((id) => own[id]); // 地面のくせがある球場だけ
  return offWall && random() < (isRaised ? FIRST.wall : offWall.share) ? offWall.sides[Math.floor(random() * offWall.sides.length)] : null;
}

// 本編では、どの球場でも1試合しか戦わない。そこで、作戦を指示した打席（映像が出る）では、その試合で球場のくせを1度見るまで、この割合に上げる（isFirst）。見たあとは、ふだんの割合
// wall は、長打が壁や帆柱に当たる割合。雪の壁は、もとから多いので上げない
export const FIRST = { bough: 0.18, mud: 0.06, hole: 0.07, sway: 0.07, ice: 0.06, wall: 0.5 };

export const DUST_LOST = 0.025; // 砂塵の日に、外野へのフライを見失う割合（weather.js の isDusty）
// look は、守備の映像（fielding.js）での動き
const GROUNDS = {
  mud: { label: '内野安打', gloss: 'ぬかるみで止まる', text: 'の打球が、ぬかるみで止まった！ 内野安打！' },
  hole: { label: '跳ネ球', gloss: '穴で急にはねる', text: 'の打球が、埋めた穴で大きくはねた！ 安打！' },
  ice: { label: '滑リ球', gloss: '凍った地面で速い', text: 'の打球が、凍った地面をすべって抜けた！ 安打！' },
  sway: { label: '揺レ球', gloss: '船が揺れて曲がる', text: 'のゴロが、船の揺れで曲がった！ 安打！' },
  dust: { label: '見失ウ', gloss: '砂ぼこりで見えない', text: 'の打球を、砂ぼこりで見失った！ 安打！' },
  bough: { label: '枝ニ当ル', gloss: '枝に当たって落ちる', text: 'の高い打球が、張り出した枝に当たって落ちた！ 安打！' },
  lost: { label: '見失ウ', gloss: '白い球が雪にまぎれる', text: 'の打球を、雪にまぎれて見失った！ 安打！' },
};
// 枝に当たるはずの球を、たまにオランウータンが受けて、ぽいっと落とす。場面は bough_view.js
// 最初の1回（FIRST）は、必ずオランウータンにする
const APE_SHARE = 0.3;
const APE = { gloss: '森の人が受けて落とす', text: 'の高い打球を、枝の上のオランウータンが受けて、ぽいっと落とした！ 安打！', wall: { isBough: true, isApe: true } };

// 打ち取ったはずの打球が、地面のせいで安打になるか。legHit は、固有の技で内野安打になる割合
export function rollGround(team, legHit = 0, random = Math.random, isDusty = false, isFirst = false) {
  const own = traitsOf(team);
  const raised = isFirst ? Object.fromEntries(Object.keys(FIRST).filter((id) => own[id]).map((id) => [id, FIRST[id]])) : {};
  const traits = { ...own, ...raised, ...(isDusty ? { dust: DUST_LOST } : {}) };
  let rest = random() - legHit;
  if (rest < 0) return { label: '内野安打', text: ' 内野安打！' };
  const kind = Object.keys(GROUNDS).find((id) => (rest -= traits[id]) < 0);
  if (kind === 'bough') return { ...GROUNDS.bough, look: kind, wall: { isBough: true }, ...(random() < APE_SHARE || isFirst ? APE : {}) };
  return kind ? { ...GROUNDS[kind], look: kind } : null;
}
