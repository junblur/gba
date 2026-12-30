// 一服の画面。箱から煙草を出し、ライターで火を付け、煙を吐く（絵は tools/art/smoke_parts.py で img/smoke/ に作る）。
// 動きは style.css の .sm-*、音は tools/sound/smoke.py。3つの時刻は、そろえて直す
import { frontClass, renderStageHero } from './ui_event.js';
import { renderStatusHeader } from './ui_hud.js';

export const SMOKE_MS = 5400; // セリフが出るまで
export const SMOKE_CLOSED = { activeSmoke: null, screen: 'roster', viewTab: 'items' }; // 道具袋へ戻る

const PACKS = { tobacco_bat: 'bat', tobacco_homare: 'homare', tobacco_hikari: 'hikari', tobacco_star: 'star', tobacco_vane: 'vane', tobacco_sakura: 'sakura', tobacco_dune: 'dune', tobacco_vanilla: 'vanilla', tobacco_patch: 'patch' };
const PUFFS = 4;

// 部品を置く。x は画面の真ん中から、y は上からのドット数
const part = (name, x, y, extra = '') => `<i class="sm-part is-${name}${extra}" style="--x:${x};--y:${y}"></i>`;

const renderPackScene = (pack) => `
        <div class="sm-scene sm-box">
          ${part('palm', -6, 66)}${part('pack-back', -24, 38)}${part('stick', -13, 44)}${part(`pack-${pack}`, -24, 38, ' sm-pack')}
          ${part('grip', 10, 76)}${part('fist', 20, 34)}
        </div>`;

const FIRE_SCENE = `
        <div class="sm-scene sm-fire">
          ${part('glow', -88, -36)}${part('palm', -34, 62)}${part('lighter', -24, 36)}${part('grip', -30, 74, ' is-flipped')}${part('thumb', -9, 60)}
          ${part('sparks', -26, 20)}${part('flame', -23, 27)}${part('stick-side', -10, 28)}
        </div>`;

const renderFaceScene = () => `
        <div class="sm-scene sm-face">
          ${renderStageHero('smirk')}${part('stick-small', -24, 96)}${part('ember', -31, 89)}
          ${Array.from({ length: PUFFS }, (_, index) => `<i class="sm-puff" style="--i:${index}"></i>`).join('')}
        </div>`;

export function renderSmokeScreen(state) {
  const { id, name, line, desc } = state.activeSmoke ?? {};
  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      <div class="sm-stage ${frontClass(state)}" data-action="skip-smoke" role="img" aria-label="煙草に火をつけて、一服する">
        <div class="sm-veil"></div>${renderPackScene(PACKS[id] ?? PACKS.tobacco_bat)}${FIRE_SCENE}${renderFaceScene()}
      </div>
      <div class="msg-bar"><div class="msg-inner sm-text" role="status"><b>${name ?? ''}</b><p>${line ?? ''}</p><p class="sm-desc">${desc ?? ''}</p></div></div>
      <div class="cmd-dock">
        <button class="tile-btn tile-wide is-cursor" data-action="skip-smoke"><span class="tile-char">とばす</span></button>
      </div>
    </section>`;
}

// 絵を先に読んでおく。使ってから読むと、箱が出る前に場面が進むことがある
function preloadSmoke(root) {
  if (root.querySelector('.sm-preload')) return;
  const holder = document.createElement('div');
  holder.className = 'sm-preload';
  holder.setAttribute('aria-hidden', 'true');
  root.append(holder);
}

// セリフを出し、「とばす」を「もどる」に替える
function finish(root) {
  root.querySelector('.sm-text')?.classList.add('is-done');
  root.querySelectorAll('[data-action="skip-smoke"]').forEach((element) => {
    if (element.matches('button')) element.dataset.action = 'close-smoke';
    else element.removeAttribute('data-action');
  });
  const label = root.querySelector('[data-action="close-smoke"] .tile-char');
  if (label) label.textContent = 'もどる';
}

export function createSmokeShow({ sound, root = document, isStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches }) {
  let timer = null;
  let isShowing = false;

  const skip = () => {
    clearTimeout(timer);
    sound.stopSmoke();
    root.querySelector('.sm-stage')?.classList.add('is-skipped');
    finish(root);
  };

  return {
    skip,
    // 画面を描くたびに呼ぶ
    sync({ screen, viewTab }) {
      clearTimeout(timer);
      if (isShowing) sound.stopSmoke();
      isShowing = screen === 'smoke_insert';
      if (screen === 'roster' && viewTab === 'items') {
        preloadSmoke(root.body);
        sound.prepareSmoke();
      }
      if (!isShowing) return;
      if (isStill()) {
        skip();
        return;
      }
      sound.playSmoke();
      timer = setTimeout(() => finish(root), SMOKE_MS);
    },
  };
}
