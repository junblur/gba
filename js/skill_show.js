// 特殊能力の、大きな見せ場。切リ札（代打）・火消シ（救援）は、打席や登板の前に、曳光弾は、外野から本塁へ返球するときに見せる。
// 試合の計算には影響しない
import { parkOf } from './ballparks.js';
import { drawPerson, REST } from './cheer.js';
import { idlePose } from './duel_motion.js';
import { composeDuel, composePark, penOf } from './duel_view.js';
import { mirror } from './mirror.js';
import { ABILITY_DEFS } from './abilities.js';
import { PINCH_HIT } from './ability_moments.js';
import { abilitiesOf } from './match_abilities.js';
import { SKILL_WORDS } from './skill_words.js';

const VIEW_W = 230;
const CALL_MS = 1000; // 場内に響く呼び出しを見せる時間
const TRUMP_SLAM_MS = 4300; // 打席に着いてから、筆文字を出す
export const TRUMP_MS = 6300;
export const RELIEF_SLAM_MS = 4300; // マウンドに着いて、帽子を直すとき（mound_walk.js）
export const RELIEF_EXTRA_MS = 1000; // 筆文字を読むために、登板の場面をのばす時間
const SPARKS = 18;

const hasSkill = (member, id) => abilitiesOf(member).some((ability) => ability.id === id);
// これから見せる能力。walk は、登板の場面の種類（mound_walk.js）
export function entranceSkill(match, own, walk) {
  if (match.done) return null;
  if (match.half === 'top') return match.pinch?.[own?.id] === PINCH_HIT && hasSkill(own, 'trump') ? 'trump' : null;
  return walk === 'relief' && hasSkill(own, 'fire_brigade') ? 'fire_brigade' : null;
}
export const ENTRANCE_CUES = { // 音の名前・大きさ・時刻
  trump: [['donlow', 0.55, 50], ['murmur', 0.45, 250], ['don', 1, TRUMP_SLAM_MS + 150], ['strikeout', 0.5, TRUMP_SLAM_MS + 200], ['bigcheer', 0.7, TRUMP_SLAM_MS + 600]],
  fire_brigade: [['don', 1, RELIEF_SLAM_MS + 150], ['strikeout', 0.5, RELIEF_SLAM_MS + 200], ['bigcheer', 0.7, RELIEF_SLAM_MS + 600]],
};

const wordImage = ({ src, width, height, text }) => `<img class="sk-word" src="${src}" width="${width * 2}" height="${height * 2}" alt="${text}">`;

// 場面の上に、暗がり・火の粉・筆文字・効き目の説明を重ねる。sinceMs は、場面が始まってからの時間
export function dressLayer(layer, id, slamMs, sinceMs = 0) {
  const doc = layer.ownerDocument;
  const dress = doc.createElement('div');
  dress.className = `sk-dress is-${id}`;
  dress.style.setProperty('--sk-slam', `${slamMs - sinceMs}ms`);
  dress.style.setProperty('--sk-start', `${(id === 'trump' ? CALL_MS : 1500) - sinceMs}ms`);
  dress.innerHTML = `<i class="sk-dark"></i>${Array.from({ length: SPARKS }, (_, i) => `<i class="sk-spark" style="--x:${(i * 37) % 100}%;--t:${1.3 + (i % 5) * 0.3}s;--d:${-(i * 0.41) % 2}s;--s:${4 + (i % 3) * 2}px"></i>`).join('')}
    ${wordImage(SKILL_WORDS[id])}<small></small>`;
  dress.querySelector('small').textContent = ABILITY_DEFS[id].desc;
  layer.append(dress);
}

// 切リ札。呼び出しのあと、代打が打席まで歩いてくる
export function showTrump(stage, { name, forms, ids, enemyTeam }, sinceMs, onEnd) {
  const layer = stage.ownerDocument.createElement('div');
  layer.className = 'ch-layer sk-layer';
  layer.innerHTML = '<canvas></canvas><p class="sk-call"><span></span></p><b></b>';
  layer.querySelector('span').textContent = `代打、${name}`; // 名前は、選手が自由に付けられる
  layer.querySelector('b').textContent = `代打　${name}`;
  layer.style.setProperty('--sk-call', `${-sinceMs}ms`);
  layer.style.setProperty('--mw-wait', `${TRUMP_SLAM_MS + 400 - sinceMs}ms`);
  dressLayer(layer, 'trump', TRUMP_SLAM_MS, sinceMs);
  const canvas = layer.querySelector('canvas');
  const context = canvas.getContext('2d');
  const walking = { ...forms, batter: { ...forms.batter, routine: 'none', entrance: { deck: null, arrive: null, isPan: true } } };
  const startMs = performance.now() - sinceMs;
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
    const ms = Math.max(0, performance.now() - startMs);
    if (ms >= TRUMP_MS) return void finish();
    const image = composeDuel({ ...idlePose(true, Math.max(0, ms - CALL_MS), walking), ...ids }, VIEW_W, enemyTeam);
    if (canvas.width !== image.w) Object.assign(canvas, { width: image.w, height: image.h });
    context.putImageData(new ImageData(image.data, image.w, image.h), 0, 0);
    frameId = requestAnimationFrame(tick);
  };
  layer.addEventListener('click', (event) => {
    event.stopPropagation();
    finish();
  });
  stage.append(layer);
  tick();
  return { close, finish };
}

// ---- 曳光弾 ----
export const THROW_MS = 1500; // 投げる人の大写しの長さ
export const THROW_CUES = [['swing', 0.6, 0], ['don', 0.7, 60], ['dash', 1, 700], ['swing', 0.9, 720]];
const RELEASE_MS = 700; // 大写しで、手から球が離れる時刻
const FLASH_MS = 90;
const THROW_GROUND = 160; // 下の名前の帯に隠れないように、少し上に立つ
const GOLD = [255, 214, 90];
const WHITE = [255, 255, 240];
const clamp01 = (q) => Math.min(1, Math.max(0, q));
const ease = (q) => q * q * (3 - 2 * q);
const mix = (a, b, q) => a.map((one, i) => one + (b[i] - one) * q);
const tint = (img, x, y, color, share) => {
  if (x < 0 || y < 0 || x >= img.w || y >= img.h) return;
  const at = (y * img.w + x) * 4;
  for (let k = 0; k < 3; k++) img.data[at + k] += (color[k] - img.data[at + k]) * share;
};
const glow = (img, cx, cy, radius, color, share) => {
  for (let y = Math.floor(cy - radius); y <= cy + radius; y++) {
    for (let x = Math.floor(cx - radius); x <= cx + radius; x++) if (Math.hypot(x - cx, y - cy) <= radius) tint(img, x, y, color, share);
  }
};

// まわりを暗くし、集中線を走らせる
function drawLines(img, ms) {
  const [cx, cy] = [img.w / 2, 122];
  const turn = Math.floor(ms / 50) * 2.1;
  for (let y = 0; y < img.h; y++) {
    for (let x = 0; x < img.w; x++) {
      const far = Math.hypot(x - cx, y - cy);
      const isLine = far > 62 && Math.sin(Math.atan2(y - cy, x - cx) * 46 + turn) > 0.72;
      if (isLine) tint(img, x, y, [255, 226, 130], 0.5);
      else tint(img, x, y, [10, 8, 14], Math.min(0.62, Math.max(0, (far / 138) ** 2 - 0.12)));
    }
  }
}

// 外野手が振りかぶり、手の中の球が光って、画面の下へ飛び出す
// 絵は左投げの形で描き、右投げなら左右を裏返す
export function composeThrow({ look, ms, isLeft = false }, width, enemyTeam) {
  const img = drawLeftThrow({ look, ms }, width, enemyTeam);
  return isLeft ? img : mirror(img);
}
function drawLeftThrow({ look, ms }, width, enemyTeam) {
  const img = composePark(width, enemyTeam);
  const pen = { ...penOf(img) };
  const { grass } = parkOf(enemyTeam).duel;
  for (let y = 90; y < img.h; y++) pen.rect(0, y, width, y + 1, grass[Math.floor((y - 90) / 9) % 2]);
  const x = Math.round(width / 2);
  const wind = ease(clamp01(ms / 420));
  const release = clamp01((ms - RELEASE_MS) / 110);
  const right = mix(mix(REST.right, [30, -34], wind), [-24, 6], release);
  const left = mix(mix(REST.left, [-28, -4], wind), [-16, 14], release);
  drawLines(img, ms);
  pen.dyed(null, (blit) => {
    pen.blit = blit;
    drawPerson(pen, {
      ground: THROW_GROUND, look, x: x + Math.round(-6 * release), face: release > 0 ? 'kiai' : 'base', bend: Math.round(3 * wind), headY: Math.round(-2 * wind + 4 * release),
      footX: [Math.round(-10 * wind), Math.round(6 * wind)], hands: { left, right },
    });
  });
  const hand = [x + right[0], THROW_GROUND - 29 + 3 * wind + right[1] - 3];
  if (release === 0) {
    const size = clamp01(ms / 650) * (1 + 0.12 * Math.sin(ms / 30));
    [[17, 0.25], [11, 0.35], [7, 0.6]].forEach(([radius, share]) => glow(img, ...hand, radius * size, GOLD, share));
    glow(img, ...hand, 3, WHITE, 1);
  } else {
    const q = clamp01((ms - RELEASE_MS) / 100);
    const fade = 1 - clamp01((ms - RELEASE_MS) / 320);
    const steps = 150;
    for (let i = 0; i <= steps * q; i++) {
      const [px, py] = [x + 26 - (i / steps) * (x + 40), 86 + (i / steps) * 120];
      if (fade > 0 && i % 2 === 0) glow(img, px, py, 5 * fade, GOLD, 0.45);
      if (fade > 0) glow(img, px, py, 2 * fade, WHITE, 0.8);
    }
  }
  const flash = ms >= RELEASE_MS && ms < RELEASE_MS + FLASH_MS ? 0.65 : 0;
  if (flash) for (let i = 0; i < img.data.length; i += 4) for (let k = 0; k < 3; k++) img.data[i + k] += (255 - img.data[i + k]) * flash;
  return img;
}

// 大写しのあいだ、筆文字と名前を重ねる。次の場面で closeThrow する
export function showThrow(root, name) {
  const scene = root.querySelector('.rm-scene');
  if (!scene) return;
  const layer = scene.ownerDocument.createElement('div');
  layer.className = 'sk-throw';
  layer.innerHTML = `${wordImage(SKILL_WORDS.tracer)}<b></b>`;
  layer.querySelector('b').textContent = `${name}、本塁へ返球！`;
  scene.append(layer);
}
export const closeThrow = (root) => root.querySelector('.sk-throw')?.remove();
