// 再生の1コマを窓（240×160）に描く composePlay の試験。偽の小さな絵で、置き場所・色・表示の決まりを確かめる。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SCENE_W, SCENE_H, HERO_KEYS, PLAY_STAGE, PLAY_HUD, composePlay, composeScene,
} from '../js/pixels.js';

const solid = color => ({ w: SCENE_W, h: SCENE_H, ox: 0, oy: 0, pal: [color], rows: Array(SCENE_H).fill('0'.repeat(SCENE_W)) });
const sprite = col => ({ w: 4, h: 6, ox: -2, oy: -6, pal: [col], rows: ['.00.', '0000', '0000', '0000', '.00.', '0..0'] });
// 絵の名前ごとに、違う色にする（どの絵がどこに置かれたか、色で分かる）
const COLORS = {
  batter_own_ready: '#ff0000', batter_own_swing: '#ff8000', batter_opp_ready: '#0000ff', batter_opp_swing: '#00ffff',
  pitcher_own_ready: '#00aa00', pitcher_own_throw: '#aaff00', pitcher_opp_ready: '#aa00aa', pitcher_opp_throw: '#ffaaff',
};
function fakeArt() {
  const sprites = { opp_base: sprite('#101010') };
  for (const k of HERO_KEYS) sprites['hero_' + k] = sprite('#202020');
  for (const [n, c] of Object.entries(COLORS)) sprites[n] = sprite(c);
  return { sprites, scenes: { camp: solid('#808080'), field: solid('#a0a0a0') }, icons: {} };
}
const px = (img, x, y) => Array.from(img.data.slice((y * img.w + x) * 4, (y * img.w + x) * 4 + 4));
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const rgb = c => [...hex(c), 255];
const BG = rgb('#a0a0a0');

const frame = (o = {}) => ({
  idx: 0, phase: 'ready', batting: 'away', batterPose: 'ready', pitcherPose: 'ready', ball: null,
  hud: { own: 0, opp: 0, outs: 0, bases: [false, false, false] },
  caption: { head: '', body: '' },
  ...o,
});
// 足元の位置に置かれた4×6の人物の、胴の中央の画素の色
const bodyAt = (img, [fx, fy]) => px(img, fx, fy - 3);

test('composePlay: 240×160 の画像で、背景は球場。入力の絵と frame は書き換えない', () => {
  const art = fakeArt(); const f = frame(); const before = JSON.stringify([art, f]);
  const img = composePlay(art, f);
  assert.equal(img.w, SCENE_W); assert.equal(img.h, SCENE_H);
  assert.equal(img.data.length, SCENE_W * SCENE_H * 4);
  assert.deepEqual(px(img, 5, 100), BG);
  assert.equal(JSON.stringify([art, f]), before);
});

test('composePlay: 自軍が打つとき、自軍の打者は左の打席、投手は他部隊の色でマウンド', () => {
  const img = composePlay(fakeArt(), frame({ batting: 'away' }));
  assert.deepEqual(bodyAt(img, PLAY_STAGE.batter.away), rgb(COLORS.batter_own_ready));
  assert.deepEqual(bodyAt(img, PLAY_STAGE.pitcher), rgb(COLORS.pitcher_opp_ready));
  assert.ok(PLAY_STAGE.batter.away[0] < PLAY_STAGE.pitcher[0] && PLAY_STAGE.pitcher[0] < PLAY_STAGE.batter.home[0]);
});

test('composePlay: 相手が打つとき、他部隊の打者は右の打席、投手は自軍の色', () => {
  const img = composePlay(fakeArt(), frame({ batting: 'home' }));
  assert.deepEqual(bodyAt(img, PLAY_STAGE.batter.home), rgb(COLORS.batter_opp_ready));
  assert.deepEqual(bodyAt(img, PLAY_STAGE.pitcher), rgb(COLORS.pitcher_own_ready));
  // 打たない側の打席には、人物がいない
  assert.deepEqual(bodyAt(img, PLAY_STAGE.batter.away), BG);
});

test('composePlay: 振りと投げの絵に切り替わる', () => {
  const img = composePlay(fakeArt(), frame({ batting: 'away', batterPose: 'swing', pitcherPose: 'throw' }));
  assert.deepEqual(bodyAt(img, PLAY_STAGE.batter.away), rgb(COLORS.batter_own_swing));
  assert.deepEqual(bodyAt(img, PLAY_STAGE.pitcher), rgb(COLORS.pitcher_opp_throw));
  const img2 = composePlay(fakeArt(), frame({ batting: 'home', batterPose: 'swing', pitcherPose: 'throw' }));
  assert.deepEqual(bodyAt(img2, PLAY_STAGE.batter.home), rgb(COLORS.batter_opp_swing));
  assert.deepEqual(bodyAt(img2, PLAY_STAGE.pitcher), rgb(COLORS.pitcher_own_throw));
});

test('composePlay: 足元に影が付く', () => {
  const img = composePlay(fakeArt(), frame());
  const [fx, fy] = PLAY_STAGE.batter.away;
  assert.ok(px(img, fx + 8, fy)[0] < BG[0], '足元の横に影');
  assert.deepEqual(px(img, fx + 30, fy), BG);
});

test('composePlay: ボールは中心 (x, y) に白で描かれる。big は大きい', () => {
  const small = composePlay(fakeArt(), frame({ ball: { x: 30, y: 60, big: false } }));
  const big = composePlay(fakeArt(), frame({ ball: { x: 30, y: 60, big: true } }));
  const W = [255, 255, 255, 255];
  assert.deepEqual(px(small, 30, 60), W);
  assert.deepEqual(px(big, 30, 60), W);
  assert.deepEqual(px(big, 29, 59), W); assert.deepEqual(px(big, 31, 61), W);
  assert.notDeepEqual(px(small, 29, 59), W, '小さいボールは3×3にならない');
  assert.notDeepEqual(px(small, 29, 59), BG, 'まわりに縁取りがある（背景に溶けない）');
  assert.deepEqual(px(small, 40, 60), BG);
  // 小さいボールは2×2（左上が (x, y)）。3×3 より一回り小さい
  assert.deepEqual(px(small, 31, 61), W);
  assert.notDeepEqual(px(small, 32, 61), W); assert.notDeepEqual(px(small, 31, 62), W);
  assert.notDeepEqual(px(big, 32, 61), W, '大きいボールは 29〜31 の3×3');
});

test('composePlay: ボールが窓の端や外にあっても例外にならない（描ける分だけ描く）', () => {
  for (const b of [{ x: 0, y: 0, big: true }, { x: 239, y: 159, big: true }, { x: -5, y: 300, big: false }]) {
    assert.doesNotThrow(() => composePlay(fakeArt(), frame({ ball: b })));
  }
});

test('composePlay: 走者は、いる塁だけ金色の四角。いない塁は暗い', () => {
  const gold = rgb('#f8d848');
  const at = (img, i) => px(img, PLAY_HUD.bases[i][0] + 3, PLAY_HUD.bases[i][1] + 3);
  const none = composePlay(fakeArt(), frame());
  for (let i = 0; i < 3; i++) assert.notDeepEqual(at(none, i), gold);
  for (const bases of [[true, false, false], [false, true, false], [false, false, true], [true, true, true]]) {
    const img = composePlay(fakeArt(), frame({ hud: { own: 0, opp: 0, outs: 0, bases } }));
    for (let i = 0; i < 3; i++) assert.equal(at(img, i).join() === gold.join(), bases[i], `塁${i + 1}: ${bases}`);
  }
  // 一塁は右、二塁は上、三塁は左（ひし形）
  const [b1, b2, b3] = PLAY_HUD.bases;
  assert.ok(b1[0] > b2[0] && b2[0] > b3[0] && b2[1] < b1[1] && b1[1] === b3[1]);
});

test('composePlay: アウトのランプは、アウトの数だけ赤く点く。範囲外は 0〜3 に丸める', () => {
  const red = rgb('#f04040');
  const lit = (img, i) => px(img, PLAY_HUD.outs[i][0] + 2, PLAY_HUD.outs[i][1] + 2).join() === red.join();
  const count = outs => {
    const img = composePlay(fakeArt(), frame({ hud: { own: 0, opp: 0, outs, bases: [false, false, false] } }));
    return [0, 1, 2].filter(i => lit(img, i));
  };
  assert.deepEqual(count(0), []);
  assert.deepEqual(count(1), [0]);
  assert.deepEqual(count(2), [0, 1]);
  assert.deepEqual(count(3), [0, 1, 2]);
  assert.deepEqual(count(9), [0, 1, 2]);
  assert.deepEqual(count(-1), []);
  assert.deepEqual(count(NaN), []);
  assert.deepEqual(count(1.9), [0]);
});

test('composePlay: 得点板は、3aの場面と同じ絵（得点が2桁でも枠の中）', () => {
  const art = fakeArt();
  for (const [own, opp] of [[0, 0], [3, 12], [12, 10], [99, 99]]) {
    const play = composePlay(art, frame({ hud: { own, opp, outs: 0, bases: [false, false, false] } }));
    const scene = composeScene(art, { scene: 'field', hero: null, opp: false, score: { own, opp } });
    for (let y = 6; y <= 30; y++) for (let x = 80; x <= 159; x++) {
      assert.deepEqual(px(play, x, y), px(scene, x, y), `${own}-${opp} (${x},${y})`);
    }
  }
});

test('composePlay: 走者・アウトの表示の枠が、得点板に重ならず、窓の中に収まる', () => {
  const xs = [...PLAY_HUD.bases.map(([x]) => [x, x + 6]), ...PLAY_HUD.outs.map(([x]) => [x, x + 5])];
  for (const [a, b] of xs) assert.ok(a >= 164 && b <= 239, `${a}-${b}`);
  const ys = [...PLAY_HUD.bases.map(([, y]) => [y, y + 6]), ...PLAY_HUD.outs.map(([, y]) => [y, y + 5])];
  for (const [a, b] of ys) assert.ok(a >= 6 && b <= 30, `${a}-${b}`);
});

test('composePlay: 壊れた frame は Error。描く前に検査するので、半端な画像は返らない', () => {
  const art = fakeArt();
  const bad = {
    'null': null,
    '不明な phase': frame({ phase: 'x' }),
    '不明な batting': frame({ batting: 'both' }),
    '不明な打者の姿勢': frame({ batterPose: 'jump' }),
    '不明な投手の姿勢': frame({ pitcherPose: 'jump' }),
    'hud なし': frame({ hud: null }),
    'bases が2つ': frame({ hud: { own: 0, opp: 0, outs: 0, bases: [true, false] } }),
    'bases が配列でない': frame({ hud: { own: 0, opp: 0, outs: 0, bases: 'abc' } }),
    'ball の x が文字': frame({ ball: { x: 'a', y: 1, big: false } }),
    'ball の y が NaN': frame({ ball: { x: 1, y: NaN, big: false } }),
  };
  for (const [name, f] of Object.entries(bad)) assert.throws(() => composePlay(art, f), Error, name);
  assert.throws(() => composePlay(null, frame()), Error, 'art なし');
  const lacking = fakeArt(); delete lacking.sprites.batter_own_swing;
  assert.throws(() => composePlay(lacking, frame({ batterPose: 'swing' })), Error, '絵がない');
  const noField = fakeArt(); delete noField.scenes.field;
  assert.throws(() => composePlay(noField, frame()), Error, '背景がない');
});

test('composePlay: 得点が壊れた値（100以上・負・小数・数でない）でも、板の枠の外に出さず例外にならない', () => {
  assert.doesNotThrow(() => composePlay(fakeArt(), frame({ hud: { own: 1000, opp: -3, outs: 0, bases: [false, false, false] } })));
  assert.doesNotThrow(() => composePlay(fakeArt(), frame({ hud: { own: 'a', opp: 2.5, outs: 0, bases: [false, false, false] } })));
});
