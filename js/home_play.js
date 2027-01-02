// 本塁の勝負。走者が滑りこみ、捕手が受けて触れるまでを、大写しで見せる。試合の計算には影響しない
import { parkOf } from './ballparks.js';
import { drawPerson, REST } from './cheer.js';
import { composePark, penOf } from './duel_view.js';
import { drawHomeGround } from './base_ground.js';
import { drawUmpire } from './plate_gear.js';
import { drawArrow, veil } from './jungle_hunter_view.js';
import { teamStyle } from './team_colors.js';
import { rateText } from './home_rules.js';
import { toRank } from './flow.js';
import { SKILL_WORDS } from './skill_words.js';

export const HOME_MS = 3300;
const T = { slide: 620, catch: 900, touch: 1080, still: 1750, call: 1750 }; // still まで、時間が止まったように見せる
const PLATE_Y = 176;
const DUST = [226, 204, 164];
// 音の名前・大きさ・時刻。isGood は、自軍に良い結果か
export const homeCues = (isGood, isSafe) => [
  ['dash', 0.6, 100], ['swing', 0.6, T.slide], ['mitt', 1, T.catch], ['heart', 1, T.touch],
  [isSafe ? 'strikeout' : 'outcall', isSafe ? 0.5 : 0.8, T.call], [isGood ? 'don' : 'donlow', 0.9, WORD_MS + 60], [isGood ? 'bigcheer' : 'groan', 0.8, WORD_MS + 200],
];
const WORD_MS = 2050; // 筆文字が出る時刻
const clamp01 = (q) => Math.min(1, Math.max(0, q));
const ease = (q) => q * q * (3 - 2 * q);
const between = (ms, from, to) => clamp01((ms - from) / (to - from));
const mix = (a, b, q) => a.map((one, i) => one + (b[i] - one) * q);

// home は { runnerLook, catcherLook, rivalFace, isSafe, enemyTeam }。look が null なら敵。
// isBag なら、二塁か三塁（steal_view.js）。受けるのは内野手で、五角形の本塁の代わりに四角い塁を置き、球は本塁のある手前から来る
// isFree なら、球は来ない（別の塁へ投げたすきに返る）
export function composeHomePlay({ runnerLook, catcherLook, rivalFace, isSafe, enemyTeam, isBag = false, isCoverLeft = false, isFree = false, isHidden = false, isSniped = false }, ms, W = 210) {
  const [runner, catcher] = [runnerLook ?? 'rival', catcherLook ?? 'rival'];
  const mid = Math.round(W / 2);
  const sx = mid - 105; // 210ドットの幅で決めた場所を、真ん中に寄せる
  const img = composePark(W, enemyTeam);
  const pen = { ...penOf(img) };
  const { grass, dirt, dirtEdge } = parkOf(enemyTeam).duel;
  for (let y = 90; y < img.h; y++) pen.rect(0, y, W, y + 1, grass[Math.floor((y - 90) / 9) % 2]);
  pen.ellipse(mid, 178, W / 2 + 11, 42, dirtEdge);
  pen.ellipse(mid, 178, W / 2 + 7, 39, dirt);
  if (isBag) drawBag(pen, sx + 100, PLATE_Y);
  else drawHomeGround(pen, sx + 98, PLATE_Y + 4, W);
  const called = ms >= T.call;
  drawUmpire(pen, sx + 82, 1, called ? { call: isSafe ? 'safe' : 'out', sinceMs: Math.min(300, ms - T.call) } : null, isBag);
  const run = between(ms, 0, T.slide);
  const slide = ease(between(ms, T.slide, T.touch));
  const x = Math.round(sx + 136 + (W - sx - 106) * (1 - run) + 42 * (1 - slide) - (isBag && isSafe ? 8 * slide : 0)); // 奪塁が決まるときは、足が先に塁へ届く
  const reach = isFree ? 0 : ease(between(ms, T.catch, T.touch));
  const joy = called ? ease(between(ms, T.call + 120, T.call + 320)) : 0;
  const rise = isBag && isSafe ? ease(between(ms, T.call + 200, T.call + 480)) : 0; // 勢いのまま立ち上がり、次の塁もねらう
  pen.dyed(teamStyle(enemyTeam), (blit) => {
    pen.blit = blit;
    // 右投げなら左手（画面の右）、左投げなら右手にはめる。左投げの人は、体の前を横切って触れる
    const rest = isCoverLeft ? REST.left : REST.right;
    const glove = mix(mix(rest, [36, 6], reach), isSafe ? [30, 12] : isCoverLeft ? [-26, -34] : [26, -34], joy);
    drawPerson(pen, { // 捕手
      look: catcher, rivalFace, x: sx + 62, ground: 176, gear: !isBag, bend: Math.round(4 + 5 * reach), face: called ? (isSafe ? 'shock' : 'kiai') : 'base',
      hands: isCoverLeft ? { left: glove, right: mix(REST.right, isSafe ? [19, 12] : [24, -30], joy) } : { left: mix(REST.left, isSafe ? [-19, 12] : [-24, -30], joy), right: glove },
    });
    blit(isBag ? `near_glove_${catcher === 'rival' ? 'rival' : 'own'}` : 'mitt', sx + 62 + glove[0] + 2, 176 - 29 + 4 + 5 * reach + glove[1]);
    const before = isHidden ? img.data.slice() : null; // 密林迷彩。足から滑りこむまで、葉にまぎれて見えない
    drawPerson(pen, { // 滑りこむ走者
      look: runner, rivalFace, x, ground: 186, stepMs: slide > 0 ? null : ms * 0.5, bend: Math.round(13 * slide * (1 - rise)), headY: Math.round(2 * slide), face: called ? (isSafe ? 'kiai' : 'shock') : slide > 0 ? 'kiai' : 'base',
      footX: [-24 * slide * (1 - rise * 0.6), -20 * slide * (1 - rise * 0.9)], hands: { left: mix(mix(REST.left, [-13, -20], slide), isSafe ? [-22, -32] : [-16, 16], joy), right: mix(mix(REST.right, [22, -14], slide), isSafe ? [22, -32] : [16, 16], joy) },
    });
    if (before) veil(img, before, 1 - between(ms, T.slide, T.touch), ms);
  });
  // 土けむり
  if (ms > T.slide) for (let i = 0; i < 9; i++) {
    const age = (ms - T.slide - i * 38) / 900;
    if (age > 0 && age < 1) pen.ellipse(Math.round(x + 6 + i * 6 + age * 22), Math.round(184 - age * (14 + (i % 3) * 7)), Math.round((4 + (i % 3) * 2) * (1 - age * 0.6)), Math.round((3 + (i % 3)) * (1 - age * 0.6)), DUST);
  }
  // 返球
  if (ms < T.catch && !isFree) {
    const q = between(ms, 260, T.catch);
    const at = mix(isBag ? [sx + 20, 214] : [-12, 62], [sx + 78, 150], q);
    const tail = isBag ? [-7, 8] : [-8, -8];
    if (q > 0 && isSniped) drawArrow(pen, mix(isBag ? [sx + 20, 214] : [-12, 62], [sx + 78, 150], Math.max(0, q - 0.75)), at); // 精密射撃
    if (q > 0) { for (const k of [3, 2, 1]) pen.ellipse(at[0] + k * tail[0], at[1] + k * tail[1], 2, 2, [250, 240, 200]); pen.ellipse(...at, 4, 4, [58, 24, 18]); pen.ellipse(...at, 3, 3, [255, 255, 250]); }
  }
  // 触れる瞬間の光と、暗がり
  const still = ms >= T.touch && ms < T.still;
  if (still || (called && ms < T.call + 90)) for (let y = 0; y < img.h; y++) for (let i = y * W * 4, px = 0; px < W; px++, i += 4) {
    const far = Math.hypot(px - sx - 98, y - 152);
    const share = called ? 0.7 : Math.min(0.6, Math.max(0, far / 130 - 0.2));
    for (let k = 0; k < 3; k++) img.data[i + k] += ((called ? 255 : 10) - img.data[i + k]) * share;
  }
  if (still && !isFree) for (let i = 0; i < 8; i++) for (let r = 6; r < 15; r++) pen.rect(sx + 98 + Math.cos(i * 0.785) * r, 150 + Math.sin(i * 0.785) * r, sx + 99.5 + Math.cos(i * 0.785) * r, 151.5 + Math.sin(i * 0.785) * r, [255, 236, 150]);
  return img;
}

// 四角い塁。上の面と、手前の厚みを描く
export function drawBag(pen, x, y) {
  for (let i = -4; i <= 4; i++) pen.rect(x - 15 - i * 0.6, y + i, x + 15 + i * 0.6, y + i + 1, [250, 250, 244]);
  pen.rect(x - 17, y + 5, x + 18, y + 8, [206, 200, 184]);
  pen.rect(x - 18, y + 8, x + 19, y + 9, [96, 66, 44]);
}

// 大写しのあいだ、筆文字と走者の名前を重ねる
export function showHomeWord(root, { name, isSafe, place = null }, isGood) {
  const scene = root.querySelector('.rm-scene');
  if (!scene) return;
  const layer = scene.ownerDocument.createElement('div');
  layer.className = `sk-throw hm-layer${isGood ? '' : ' is-bad'}`;
  const { src, width, height, text } = SKILL_WORDS[isSafe ? (place ? 'seized' : 'safe') : 'tagged'];
  layer.innerHTML = `<img class="sk-word" src="${src}" width="${width * 2}" height="${height * 2}" alt="${text}"><b></b>`;
  layer.querySelector('b').textContent = place ? `${name}、${place}${isSafe ? 'を陥れた！' : 'で憤死！'}` : isSafe ? `${name}、本塁へ生還！` : `${name}、本塁で憤死！`; // 名前は、選手が自由に付けられる
  layer.style.setProperty('--sk-slam', `${WORD_MS}ms`);
  scene.append(layer);
}
export const closeHomeWord = (root) => root.querySelector('.hm-layer')?.remove();

// 三塁を回った走者を、突っこませるか。onPick には、突入なら true を渡す。返り値は、下のボタンから答えるときに使う
// kind は、third_runner.js の勝負（fly は外野フライ、ground は守る側の選択）
const STAYS = { second: '一塁', third: '二塁' };
const ASKS = {
  run: { lead: '三塁を回る', text: '本塁へ突っこませるか？', yes: '突入！', no: '止まれ' },
  fly: { lead: '外野フライ！ 三塁の', text: '捕ったら、本塁へ走らせるか？', yes: '突入！', no: '止まれ' },
  ground: { lead: '三塁から本塁へ走る', text: '内野ゴロ！ どこへ投げる？', yes: '本塁へ！', no: '一塁へ' },
  throw: { lead: '三塁を回る', text: 'どこへ投げる？', yes: '本塁へ！', no: '二塁へ！' },
  second: { lead: '一塁を回る', text: '二塁まで行くか？', yes: '二塁へ！', no: '止まれ' },
  third: { lead: '二塁を回る', text: '三塁まで行くか？', yes: '三塁へ！', no: '止まれ' },
};
// 球を追う外野手の、肩と守備。走るかを決める手がかり（extra_base.js）
const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeText = (text) => String(text).replace(/[&<>"']/g, (letter) => ESCAPES[letter]);
const renderGrade = (value) => `<b class="rank-badge rank-${toRank(value)}">${toRank(value)}</b>`;
const FIELD_NAMES = { 左: '左翼', 中: '中堅', 右: '右翼' };
const renderGuard = ({ name, at, arm, defense }, runSpeed) => `<div class="hm-guard"><span>球を追う${FIELD_NAMES[at]}<em>${escapeText(name)}</em></span><i>肩${renderGrade(arm)}</i><i>守${renderGrade(defense)}</i>${runSpeed == null ? '' : `<i class="is-runner">走者の足${renderGrade(runSpeed)}</i>`}</div>`;
export function askHome(root, { name, rate, kind = 'run', guard = null, runSpeed = null }, onPick) {
  const { lead, text, yes, no } = ASKS[kind];
  const isDefense = ['ground', 'throw'].includes(kind);
  const scene = root.querySelector('.rm-scene');
  const layer = scene.ownerDocument.createElement('div');
  layer.className = 'hm-ask';
  layer.innerHTML = `<p>${lead}<b></b>！<br>${text}</p>${guard ? renderGuard(guard, runSpeed) : ''}<div><button type="button" data-action="home-pick">${yes}<small>${kind === 'throw' ? rateText(1 - rate).replace('成功は', '刺せるのは').replace('ほど', '') : rateText(isDefense ? 1 - rate : rate)}</small></button><button type="button" data-action="home-pick">${no}<small>${kind === 'throw' ? '1点はあきらめる' : isDefense ? '1点やって、1死を取る' : `${STAYS[kind] ?? '三塁'}に残る`}</small></button></div>`;
  layer.querySelector('p b').textContent = name;
  const pick = (isGoing) => {
    layer.remove();
    onPick(isGoing);
  };
  layer.querySelectorAll('button').forEach((button, i) => button.addEventListener('click', (event) => {
    event.stopPropagation();
    pick(i === 0);
  }));
  scene.append(layer);
  return pick;
}
