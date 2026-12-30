// 円陣の場面。仲間が駆け寄って輪になり、中央に手を重ね、一度しずんでから、いっせいに手を突き上げる。規則は huddle.js
import { parkOf } from './ballparks.js';
import { drawPerson, REST } from './cheer.js';
import { composePark, penOf } from './duel_view.js';
import { lookOf } from './player_looks.js';
import { SKILL_WORDS } from './skill_words.js';

export const HUDDLE_MS = 5300;
const TIMES = { gather: 900, stack: 1300, sink: 2150, burst: 2500, word: 3250 }; // 輪になる・手を重ねる・しずむ・突き上げる・筆文字
const VIEW_W = 210;
const CENTER = 105;
const PILE = 137; // 重ねた手の高さ
// 輪の場所。奥から順に描く。from は駆けてくる側
const RING = [{ x: 105, ground: 148, from: 105, up: 60 }, { x: 66, ground: 155, from: -40 }, { x: 144, ground: 155, from: 250 }, { x: 34, ground: 170, from: -70 }, { x: 176, ground: 170, from: 280 }];
const BURST = [[-22, -30], [22, -30]];
export const HUDDLE_CUES = [['dash', 0.4, 0], ['mitt', 0.5, TIMES.stack + 150], ['heart', 0.8, 1650], ['swing', 0.6, TIMES.burst - 60], ['don', 1, TIMES.burst], ['bigcheer', 0.6, TIMES.burst + 150], ['don', 0.8, TIMES.word + 60]]; // 音の名前・大きさ・時刻

const clamp01 = (q) => Math.min(1, Math.max(0, q));
const ease = (q) => q * q * (3 - 2 * q);
const span = (ms, from, length) => ease(clamp01((ms - from) / length));
const mix = (a, b, q) => a.map((one, i) => one + (b[i] - one) * q);

// 先頭（主人公か、いまの打者）を奥の真ん中に置く
export function huddleCast(team, leaderId) {
  const leader = team.find(({ id }) => id === 'hero') ?? team.find(({ id }) => id === leaderId) ?? team[0];
  return { leader, looks: [leader, ...team.filter((member) => member !== leader)].slice(0, RING.length).map(({ id }) => lookOf(id)) };
}

// 突き上げた瞬間、まん中から光がひろがる
function drawBurst(img, share) {
  if (share <= 0) return;
  for (let y = 0; y < img.h; y++) {
    for (let x = 0; x < img.w; x++) {
      const angle = Math.atan2(y - PILE, x - CENTER) / Math.PI;
      if (((angle * 11 + 22) % 2) >= 1) continue;
      const i = (y * img.w + x) * 4;
      [255, 226, 110].forEach((color, k) => { img.data[i + k] += (color - img.data[i + k]) * share; });
    }
  }
}

export function composeHuddle({ looks, enemyTeam }, ms) {
  const img = composePark(VIEW_W, enemyTeam);
  const pen = { ...penOf(img) };
  const { duel } = parkOf(enemyTeam);
  for (let y = 90; y < img.h; y++) pen.rect(0, y, VIEW_W, y + 1, duel.grass[Math.floor((y - 90) / 9) % 2]);
  pen.ellipse(CENTER, 166, 118, 34, duel.dirtEdge);
  pen.ellipse(CENTER, 166, 114, 31, duel.dirt);
  const burst = span(ms, TIMES.burst, 130);
  const sink = span(ms, TIMES.sink, 260) * (1 - burst);
  const reach = span(ms, TIMES.stack, 260);
  drawBurst(img, 0.42 * burst);
  pen.dyed(null, (blit) => {
    pen.blit = blit;
    looks.forEach((look, i) => {
      const { x: to, ground, from, up = 0 } = RING[i];
      const near = clamp01((ms - i * 60) / TIMES.gather);
      const x = Math.round(from + (to - from) * near);
      const floor = Math.round(ground - up * (1 - near) * 0.4);
      const bend = Math.round(6 * sink);
      const pile = [CENTER - x, PILE - i * 1.5 - (floor - 29 + bend) + 4 * sink]; // 重ねた手
      const [inner, outer] = to <= CENTER ? ['right', 'left'] : ['left', 'right'];
      const rest = { left: near < 1 ? [-19, 4] : REST.left, right: near < 1 ? [19, 4] : REST.right };
      const at = (side) => mix(side === inner ? mix(rest[side], pile, reach) : rest[side], BURST[side === 'left' ? 0 : 1], side === inner || burst > 0 ? burst : 0);
      const hop = burst > 0 && ms < TIMES.burst + 1900 ? Math.round(Math.abs(Math.sin((ms - TIMES.burst) / 135)) * 9) : 0;
      drawPerson(pen, { look, x, ground: floor, bend, hop, headY: Math.round(3 * sink), stepMs: near < 1 ? ms + i * 40 : null, face: burst > 0 || (i === 0 && ms > TIMES.stack && ms < TIMES.sink) ? 'kiai' : 'base', hands: { [inner]: at(inner), [outer]: at(outer) } });
    });
  });
  return img;
}

// 試合の絵の上に重ねて見せる。押すか、時間が来たら onEnd。戻り値の close は消すだけ、finish は先へ進む
export function showHuddle(stage, { leader, looks, enemyTeam, gain, line }, onEnd) {
  const { src, width, height, text } = SKILL_WORDS.huddle;
  const layer = stage.ownerDocument.createElement('div');
  layer.className = 'ch-layer hd-layer';
  layer.style.setProperty('--sk-slam', `${TIMES.word}ms`);
  layer.innerHTML = `<canvas></canvas><p class="hd-say"></p><p class="hd-shout">応！</p><div class="sk-dress"><img class="sk-word" src="${src}" width="${width * 2}" height="${height * 2}" alt="${text}"><small>この回の攻撃が終わるまで、全員の打力+${gain}</small></div>`;
  layer.querySelector('.hd-say').textContent = `${leader.name}「${line}」`; // 名前は、選手が自由に付けられる
  const canvas = layer.querySelector('canvas');
  const context = canvas.getContext('2d');
  const startMs = performance.now();
  let frameId = null;
  const close = () => {
    cancelAnimationFrame(frameId);
    layer.remove();
  };
  const finish = () => {
    close();
    onEnd();
  };
  const tick = () => {
    const ms = performance.now() - startMs;
    if (ms >= HUDDLE_MS) return void finish();
    const image = composeHuddle({ looks, enemyTeam }, ms);
    if (canvas.width !== image.w) Object.assign(canvas, { width: image.w, height: image.h });
    context.putImageData(new ImageData(image.data, image.w, image.h), 0, 0);
    frameId = requestAnimationFrame(tick);
  };
  layer.addEventListener('click', (event) => {
    event.stopPropagation();
    finish();
  });
  stage.append(layer);
  layer.scrollIntoView?.({ block: 'nearest' }); // 下のボタンを押したあとでも、場面が切れずに見えるように
  tick();
  return { close, finish };
}
