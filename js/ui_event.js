// 会話の画面。戦線の景色の前で、立ち絵が近づいたり離れたりしながら話す。中身は events.js
import { eventPage } from './events.js';

const STAGE_FRONTS = ['north', 'west', 'south', 'curse'];
const FACES = ['base', 'smirk', 'kiai', 'shock', 'cry']; // img/talk/ の絵の、左からの並び（tools/art/talk_parts.py の FACES と同じ）
const DOTS_ACROSS = 130; // 画面の幅に入れる大きさの目安
const TYPE_MS = 32;

// tail: 吹き出しのしっぽの位置%、lean: しっぽの傾き。主人公の名前は、選手が付けた名前を使う
const PEOPLE = {
  hirata: { name: '平田', ruby: 'ひらた', tail: 47, lean: 0 },
  washio: { name: '鷲尾', ruby: 'わしお', tail: 78, lean: 14, isRight: true },
  hero: { name: '主人公', tail: 22, lean: -14 },
};

// 立つ場所。[左からの位置%, 高さ, 大きさ]。奥にいるほど小さい
const SPOTS = {
  hero: { off: [-24, -10.5, 1], back: [14, -10.5, 1], stand: [18, -10.5, 1], near: [27, -10.5, 1] },
  hirata: { off: [-28, -10.5, 1], back: [47, -7, 0.8], near: [52, -10.5, 1] },
  washio: { off: [128, -10.5, 1], far: [84, -7, 0.8], stand: [83, -10.5, 1], near: [77, -10.5, 1] },
};

let typing = null; // 文字を1つずつ出している途中の { timer, finish }

const isCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function actorStyle(id, spot = 'off', face = 'base') {
  const [x, y, z] = SPOTS[id][spot];
  return `--x:${x}%;--y:${y};--z:${z};--face:${FACES.indexOf(face)}`;
}

export function renderEventStage(state) {
  const front = STAGE_FRONTS.includes(state.front) ? state.front : 'south';
  const actors = Object.entries(PEOPLE).map(([id, { name }]) => `
      <div class="tk-actor" data-who="${id}" style="${actorStyle(id)}" role="img" aria-label="${name}"><i class="tk-figure" style="background-image:url('img/talk/${id}.png')"></i></div>`).join('');
  return `
    <div class="tk-stage stage-${front}" data-action="event-next">
      <i class="tk-smoke"></i><i class="tk-smoke tk-smoke--2"></i><i class="tk-smoke tk-smoke--3"></i>
      <img class="tk-wreck" src="img/talk/wreck.png" alt="墜落した戦闘機">${actors}
      <div class="tk-bubble is-plain"><div class="tk-name"></div><div class="tk-text" role="status"></div><i class="tk-more" hidden></i></div>
    </div>`;
}

export const eventButton = (state) => (eventPage(state).isLast ? '先へ進む' : '次へ');

// ドットの大きさを、端末の画素の数に合わせる
export function fitTalk(root) {
  const stage = root.querySelector('.tk-stage');
  if (!stage) return;
  const ratio = window.devicePixelRatio || 1;
  stage.style.setProperty('--s', Math.max(1, Math.round((stage.clientWidth / DOTS_ACROSS) * ratio)) / ratio);
}

function moveActors(stage, { who, move, put, face }) {
  stage.querySelectorAll('.tk-actor').forEach((actor) => {
    const id = actor.dataset.who;
    actor.classList.remove('is-hop', 'is-jump');
    void actor.offsetWidth; // 前のページの動きを終わらせ、同じ人が続けて話しても跳ねるようにする
    actor.style.cssText = actorStyle(id, put[id], face[id]);
    if (id === who) actor.classList.add(`is-${move}`);
  });
}

function showName(stage, who, heroName) {
  const bubble = stage.querySelector('.tk-bubble');
  bubble.classList.toggle('is-plain', !who);
  if (!who) return;
  const { name, ruby, tail, lean, isRight = false } = PEOPLE[who];
  const plate = stage.querySelector('.tk-name');
  const label = document.createElement('ruby');
  label.textContent = who === 'hero' ? heroName : name; // 選手が付けた名前なので、文字として入れる
  if (ruby) label.append(Object.assign(document.createElement('rt'), { textContent: ruby }));
  plate.replaceChildren(label);
  plate.classList.toggle('is-right', isRight);
  bubble.style.cssText = `--tail:${tail}%;--lean:${lean}deg`;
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
  textEl.innerHTML = text; // events.js に書いた文だけが入る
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

// いまのページを見せる。同じページで呼ばれても、やり直さない
export function showTalk(root, state) {
  const stage = root.querySelector('.tk-stage');
  const pageKey = `${state.event.step}-${state.event.page}`;
  if (!stage || stage.dataset.page === pageKey) return;
  stage.dataset.page = pageKey;
  finishTalk();
  fitTalk(root);
  const page = eventPage(state);
  moveActors(stage, page);
  showName(stage, page.who, state.team?.[0]?.name ?? PEOPLE.hero.name);
  typeText(stage, page.text);
  root.querySelector('.cmd-dock .tile-char').textContent = eventButton(state);
}
