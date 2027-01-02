// 奪塁の走り出し。投手の側から走者を見る。次の塁は画面の左。描く場所と時刻だけを決め、場面の順番は steal_view.js が決める
import { parkOf } from './ballparks.js';
import { batterHead, composePark, handName, partName, penOf } from './duel_view.js';
import { drawBag } from './home_play.js';
import { veil } from './jungle_hunter_view.js';
import { teamStyle } from './team_colors.js';

const T = { go: 460, cross: 640, second: 800, third: 960 }; // 体を倒す・左足を交差して着く・2歩目・3歩目
export const START_MS = 1200;
export const START_CUES = [['swing', 0.4, T.go], ['dash', 0.8, T.go + 60]];
const GROUND = 178;
const NECK = 20; // 腰を落とした高さ。走り出しても変えない
const DUST = [226, 204, 164];

const clamp01 = (q) => Math.min(1, Math.max(0, q));
const ease = (q) => q * q * (3 - 2 * q);
const between = (ms, from, to) => clamp01((ms - from) / (to - from));
const mix = (a, b, q) => a.map((one, i) => one + (b[i] - one) * q);

// 体は時刻の3乗で進む（だんだん速く）。right・left は右足と左足（体の真ん中から）、hands は画面の左の手と右の手（首から）
function poseAt(ms) {
  if (ms < T.go) { // 両足の親指の付け根に、小さく体重を移しながら待つ
    const sway = Math.sin((ms / 230) * Math.PI) * 1.6;
    return { dx: 0, hipX: sway, lean: 0, right: [-14, 0], left: [14, 0], hands: [[-15 + sway, 13], [15 + sway, 13]], chest: 'front', dust: [] };
  }
  const tip = ease(between(ms, T.go, T.go + 110)); // 足より先に、重心を次の塁へ倒す
  const run = Math.max(0, ms - T.go - 60);
  const dx = -((run / 100) ** 2) * 2.5 - run * 0.03;
  const cross = ease(between(ms, T.go + 50, T.cross));
  if (ms < T.cross) { // 左足が、右足の前を通って大きく踏み出す
    const hop = Math.sin(cross * Math.PI) * 5;
    return {
      dx, hipX: -4 * tip, lean: 0.2 * tip, right: mix([-14, 0], [-5 - dx * 0.2, 0], tip), left: mix([14, 0], [-19, 2], cross).map((one, i) => one - (i ? hop : 0)),
      hands: [mix([-15, 13], [-4, 15], tip), mix([15, 13], [-14, 2], tip)], chest: tip > 0.5 ? 'side' : 'front', dust: [],
    };
  }
  const phase = ((ms - T.cross) / (T.second - T.cross)) * Math.PI; // 1歩ごとに足が入れかわる
  const swing = Math.cos(phase);
  return {
    dx, hipX: -4, lean: 0.22, right: [-2 + 17 * swing, -Math.max(0, Math.sin(phase)) * 6], left: [-2 - 17 * swing, -Math.max(0, -Math.sin(phase)) * 6],
    hands: [[-4 - 15 * swing, 9 - 5 * Math.abs(swing)], [2 + 15 * swing, 9 - 5 * Math.abs(swing)]], chest: 'side', dust: [T.cross, T.second, T.third],
  };
}

// 蹴った所の土ぼこり
function drawKicks(pen, middle, ms) {
  [T.go + 60, T.cross, T.second, T.third].forEach((at) => {
    const age = (ms - at) / 420;
    if (age <= 0 || age >= 1) return;
    const x = middle + poseAt(at).dx + 6;
    for (let i = 0; i < 4; i++) pen.ellipse(Math.round(x + (6 + i * 5) * age + i * 2), Math.round(GROUND - 2 - age * (4 + i * 3)), Math.max(1, Math.round(4 * (1 - age))), Math.max(1, Math.round(3 * (1 - age))), DUST);
  });
}

export function composeStart({ look, rivalFace, enemyTeam, isHidden = false }, ms, W) {
  const img = composePark(W, enemyTeam);
  const pen = { ...penOf(img) };
  const { grass, dirt, dirtEdge } = parkOf(enemyTeam).duel;
  for (let y = 90; y < img.h; y++) pen.rect(0, y, W, y + 1, grass[Math.floor((y - 90) / 9) % 2]);
  pen.rect(0, 156, W, 157, dirtEdge); // 塁と塁を結ぶ、土の道
  pen.rect(0, 157, W, img.h, dirt);
  const middle = Math.round(W / 2) + 17;
  drawBag(pen, middle + 54, 172);
  const { dx, hipX, lean, right, left, hands, chest } = poseAt(ms);
  const x = middle + dx;
  const neck = GROUND - NECK;
  // 速さの線
  const speed = between(ms, T.cross, START_MS);
  if (speed > 0) for (let i = 0; i < 7; i++) {
    const [y, from] = [118 + i * 9, x + 22 + ((i * 37) % 17)];
    pen.rect(from, y, from + 34 * speed, y + 1, [255, 255, 250]);
  }
  drawKicks(pen, middle, ms);
  const isRunning = ms >= T.go + 60;
  const before = isHidden ? img.data.slice() : null;
  pen.dyed(teamStyle(enemyTeam), (blit) => {
    pen.shadow(Math.round(x), GROUND - 1, 32);
    blit(`foot_left_${look}`, x + right[0], GROUND + right[1] - 1);
    if (isRunning) blit(handName('right', look, rivalFace), x + hands[1][0], neck + hands[1][1]); // 奥の腕は、体に隠れる
    blit(partName(`core_${chest}`, look), x + hipX, neck, lean, GROUND - 6);
    blit(`foot_${isRunning ? 'left' : 'right'}_${look}`, x + left[0], GROUND + left[1]);
    blit(batterHead(look, isRunning ? 'kiai' : 'base', isRunning, rivalFace), x + hipX - lean * 26, neck);
    if (!isRunning) blit(handName('right', look, rivalFace), x + hands[1][0], neck + hands[1][1]);
    blit(handName('left', look, rivalFace), x + hands[0][0], neck + hands[0][1]);
  });
  if (before) veil(img, before, between(ms, T.go - 240, T.go + 60), ms); // 走り出すと、葉にまぎれて消える
  return img;
}
