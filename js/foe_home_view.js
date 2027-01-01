// 敵の本盗で、守る側が選ぶ画面。三塁の走者が前へ出てくる → 気配を見て選ぶ。選んだあとの場面は、home_steal_view.js と pickoff_view.js が見せる。決まりは foe_home.js
import { showBaseTag } from './base_ground.js';
import { FOE_HOME_CHOICES, FOE_HOME_SIGNS, readFoeHome } from './foe_home.js';
import { composeStart } from './steal_start.js';

const W = 230;
const [CROP_W, CROP_H] = [214, 143]; // 下のボタンに重ならないよう、横長に切り取る
const STEP_MS = 440; // その場で足ぶみする長さ
const LEAN_MS = 540; // 本塁へ体を傾けた所
const WATCH_MS = 1500; // 気配が出るまで

// 気配が「走る」なら、体を本塁へ傾けたまま揺れる
export function composeFoeHome({ rivalFace, enemyTeam }, { isAsking, seen }, ms) {
  const at = isAsking && seen === 'go' ? LEAN_MS + Math.sin(ms / 130) * 12 : ms % STEP_MS;
  const image = composeStart({ look: 'rival', rivalFace, enemyTeam }, at, W);
  const data = new Uint8ClampedArray(CROP_W * CROP_H * 4);
  const [left, top] = [(image.w - CROP_W) / 2, image.h - CROP_H];
  for (let y = 0; y < CROP_H; y++) data.set(image.data.subarray(((top + y) * image.w + left) * 4, ((top + y) * image.w + left + CROP_W) * 4), y * CROP_W * 4);
  return { w: CROP_W, h: CROP_H, data };
}

// 試合の絵の上に重ねて選ばせる。選んだら onEnd(選んだ手)。返り値は { close, finish, pick }
export function showFoeHome(stage, scene, foe, { onSound, onEnd }) {
  const doc = stage.ownerDocument;
  const layer = doc.createElement('div');
  layer.className = 'ch-layer rd-layer fd-layer fh-layer';
  layer.innerHTML = '<canvas></canvas><p class="rd-sign"><b></b><span></span></p><div class="rd-pick"></div><p class="rd-tip">本気か、おどかしか。ただし、まれに見せかけもある</p>';
  const [canvas, sign, picks] = ['canvas', '.rd-sign', '.rd-pick'].map((name) => layer.querySelector(name));
  const context = canvas.getContext('2d');
  const { seen } = readFoeHome(foe);
  const startMs = performance.now();
  let [frameId, isAsking, isDone] = [null, false, false];
  const say = (title, note) => {
    sign.querySelector('b').textContent = title; // 名前は、ほかの人が付けることもある
    sign.querySelector('span').textContent = note;
  };
  const close = () => {
    cancelAnimationFrame(frameId);
    layer.remove();
  };
  function pick(id) {
    if (!isAsking || isDone) return;
    isDone = true;
    close();
    onEnd(id);
  }
  const ask = () => {
    isAsking = true;
    onSound('heart', 0.9);
    say(...FOE_HOME_SIGNS[seen]);
    picks.replaceChildren(...FOE_HOME_CHOICES.map(({ id, name, note }) => {
      const button = doc.createElement('button');
      Object.assign(button, { type: 'button', textContent: name });
      button.dataset.action = 'foe-home-pick';
      button.insertAdjacentHTML('beforeend', `<small>${note}</small>`);
      button.addEventListener('click', (event) => {
        event.stopPropagation();
        pick(id);
      });
      return button;
    }));
  };
  const tick = () => {
    const ms = performance.now() - startMs;
    if (!isAsking && ms >= WATCH_MS) ask();
    const image = composeFoeHome(scene, { isAsking, seen }, ms);
    if (canvas.width !== image.w) Object.assign(canvas, { width: image.w, height: image.h });
    context.putImageData(new ImageData(image.data, image.w, image.h), 0, 0);
    frameId = requestAnimationFrame(tick);
  };
  layer.addEventListener('click', (event) => event.stopPropagation());
  say('三塁の走者が、前へ出てくる！', `${foe.name}が、本塁をねらっている`);
  onSound('dash', 0.5);
  stage.append(layer);
  showBaseTag(layer, '三塁');
  layer.scrollIntoView?.({ block: 'nearest' });
  tick();
  return { close, finish: () => null, pick: (i) => FOE_HOME_CHOICES[i] && pick(FOE_HOME_CHOICES[i].id) };
}
