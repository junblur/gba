// 敵の重盗の場面と、守る側が選ぶボタン。走り出し → 捕手が構える → 選ぶ → 結果。決まりは foe_double.js、絵は double_view.js と同じ部品
import { showBaseTag } from './base_ground.js';
import { createCallPaper } from './call_paper.js';
import { baseAt, composeDouble, resultPhases } from './double_view.js';
import { FOE_CHOICES, FOE_SIGNS, foeLine, playFoe, readFoe } from './foe_double.js';
import { composeStart, START_CUES, START_MS } from './steal_start.js';
import { composeCatcherThrow, THROW_HOLD_MS } from './steal_view.js';

const [W, H] = [230, 154]; // 見せる大きさ。下のボタンに重ならないよう、横長に切り取る
const LEAN_MS = 540; // 3塁の走者が、本塁へ体を傾けた所
const END_MS = 1700; // 結果を読む時間

// 下の真ん中を、同じ縦横の割合で切り取る。crop は、大写しにする幅
function frame(image, crop = image.w) {
  const [w, h] = [crop, Math.round((crop * H) / W)];
  const [left, top] = [Math.round((image.w - w) / 2), image.h - h];
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) data.set(image.data.subarray(((top + y) * image.w + left) * 4, ((top + y) * image.w + left + w) * 4), y * w * 4);
  return { w, h, data };
}

// view は { phase: 'start'・'catch'・'ask'・'end', seen, end }
export function composeFoe(scene, { phase, seen, end }, ms) {
  const { firstFace, thirdFace, catcherLook, enemyTeam } = scene;
  if (phase === 'start') return frame(composeStart({ look: 'rival', rivalFace: firstFace, enemyTeam }, ms, W), 170);
  if (phase === 'catch') return frame(composeCatcherThrow({ catcherLook, enemyTeam }, Math.min(ms, THROW_HOLD_MS), W));
  if (phase === 'ask') return frame(composeStart({ look: 'rival', rivalFace: thirdFace, enemyTeam }, seen === 'go' ? LEAN_MS + Math.sin(ms / 130) * 12 : ms % 440, W), 170);
  const image = composeDouble({ ...scene, ...end }, ms, resultPhases(end));
  return image.w === W && resultPhases(end)[1]?.[0] === 'both' && ms >= resultPhases(end)[0][1] ? image : frame(image); // 上下に分けた絵は、切らずに見せる
}

export const isFoeStopped = ({ isHomeSafe }) => isHomeSafe !== true;
export function foePaper({ first, third }, { kind, isSecondSafe, isHomeSafe }) {
  if (isHomeSafe) return { title: '重盗', gloss: '二人同時の盗塁', detail: third };
  if (!isSecondSafe && isHomeSafe === false) return { title: '重盗併殺', gloss: '二人ともアウト', detail: '見事な守り' };
  if (isHomeSafe === false) return { title: '重盗阻止', gloss: '本塁でアウト', detail: third };
  if (!isSecondSafe) return { title: '重盗阻止', gloss: '二塁でアウト', detail: first };
  return { title: kind === 'hold' ? '本塁死守' : '奪塁', gloss: '二・三塁', detail: first };
}

// 試合の絵の上に重ね、選ばせながら進める。終わったら onEnd(結果)。返り値は { close, finish, pick }
export function showFoeDouble(stage, scene, { foe, rates, outs }, { onSound, onEnd }) {
  const doc = stage.ownerDocument;
  const layer = doc.createElement('div');
  layer.className = 'ch-layer rd-layer fd-layer';
  layer.innerHTML = '<canvas></canvas><p class="rd-sign"><b></b><span></span></p><span class="fx-layer fx-change"></span><strong class="rd-line"></strong><div class="rd-pick"></div><p class="rd-tip">気配を見て選べ。ただし、まれに見せかけもある</p>';
  const [canvas, sign, papers, line, picks] = ['canvas', '.rd-sign', '.fx-layer', '.rd-line', '.rd-pick'].map((name) => layer.querySelector(name));
  const context = canvas.getContext('2d');
  const { seen } = readFoe(foe);
  let view = { phase: 'start', seen, end: null };
  let startMs = performance.now();
  let [frameId, cues, isShown] = [null, [...START_CUES], false];
  const go = (next, sounds = []) => {
    view = { ...view, ...next };
    startMs = performance.now();
    cues = [...sounds];
  };
  const say = (title, note = '') => {
    sign.querySelector('b').textContent = title;
    sign.querySelector('span').textContent = note;
  };
  function pick(id) {
    if (view.phase !== 'ask') return;
    picks.replaceChildren();
    say('');
    const end = playFoe(foe, id, rates, outs);
    layer.classList.toggle('is-both', resultPhases(end).some(([name]) => name === 'both'));
    go({ phase: 'end', end }, [['swing', 0.7, 60], ...(id === 'hold' ? [] : [['mitt', 1, 560]])]);
  }
  const ask = () => {
    go({ phase: 'ask' }, [['heart', 0.8, 0]]);
    say(...FOE_SIGNS[seen]);
    picks.replaceChildren(...FOE_CHOICES.map(({ id, name, note }) => {
      const button = doc.createElement('button');
      Object.assign(button, { type: 'button', textContent: name });
      button.dataset.action = 'foe-double-pick';
      button.insertAdjacentHTML('beforeend', `<small>${note}</small>`);
      button.addEventListener('click', (event) => {
        event.stopPropagation();
        pick(id);
      });
      return button;
    }));
  };
  const settle = () => {
    isShown = true;
    const isGood = isFoeStopped(view.end);
    layer.classList.add(isGood ? 'is-good' : 'is-bad');
    papers.append(createCallPaper(doc, foePaper(foe, view.end)));
    line.textContent = foeLine(foe, view.end);
    const hasOut = !view.end.isSecondSafe || view.end.isHomeSafe === false;
    onSound(hasOut ? 'outcall' : 'strikeout', 0.7);
    onSound(hasOut && isGood ? 'bigcheer' : isGood ? 'cheer' : 'groan', 0.7);
  };
  const close = () => {
    cancelAnimationFrame(frameId);
    layer.remove();
  };
  const done = () => {
    close();
    onEnd(view.end);
  };
  const tick = () => {
    const ms = performance.now() - startMs;
    while (cues.length && ms >= cues[0][2]) onSound(...cues.shift());
    if (view.phase === 'start' && ms >= START_MS) go({ phase: 'catch' }, [['mitt', 0.8, 420]]);
    else if (view.phase === 'catch' && ms >= THROW_HOLD_MS + 160) ask();
    else if (view.phase === 'end') {
      const total = resultPhases(view.end).reduce((sum, [, length]) => sum + length, 0);
      if (!isShown && ms >= total - 520) settle();
      if (ms >= total + END_MS - 520) return void done();
    }
    const image = composeFoe(scene, view, performance.now() - startMs);
    if (canvas.width !== image.w || canvas.height !== image.h) Object.assign(canvas, { width: image.w, height: image.h });
    showBaseTag(layer, isShown ? '' : view.phase === 'end' ? baseAt(resultPhases(view.end), ms) : { start: '一塁', catch: '本塁', ask: '三塁' }[view.phase]);
    context.putImageData(new ImageData(image.data, image.w, image.h), 0, 0);
    frameId = requestAnimationFrame(tick);
  };
  layer.addEventListener('click', (event) => {
    event.stopPropagation();
    if (isShown) done(); // 結果を見たあとは、押せば進む
  });
  say('敵の重盗だ！', '一塁の走者が走った！');
  stage.append(layer);
  layer.scrollIntoView?.({ block: 'nearest' });
  tick();
  return { close, finish: () => (isShown ? done() : null), pick: (i) => FOE_CHOICES[i] && pick(FOE_CHOICES[i].id) };
}
