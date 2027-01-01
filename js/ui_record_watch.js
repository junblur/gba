// 大記録への緊張（record_watch.js）の、画面の帯・暗がり・言葉
import { escapeText } from './ui_event.js';
import { RECORD_NAMES, watchOf } from './record_watch.js';

const KANJI = ['', '一', '二', '三'];
const leftText = (left) => (left > 0 ? `あと${left <= 3 ? KANJI[left] : left}人` : '延長へ');

export function renderWatchBar(m, batterName) {
  const watch = watchOf(m, batterName);
  if (!watch || (watch.left === 0 && m.score.team !== m.score.enemy)) return ''; // 27人目で決着したら、もう数えない
  const { id, side, stage, left, missing } = watch;
  const text = id === 'cycle' ? `<b>全塁打達成まで</b><strong>あと${missing}</strong>`
    : side === 'foe' ? `<b>無安打ヲ破レ</b><strong>${leftText(left)}</strong><small>1本打てば、止められる</small>`
    : `<b>${RECORD_NAMES[id]}　継続中</b><strong>${leftText(left)}</strong><small>投手を代えると途切れる</small>`;
  return `<p class="rw-bar is-${side} is-stage${stage}">${text}</p>`;
}
export const watchClass = (m, batterName) => {
  const watch = watchOf(m, batterName);
  return watch ? ` rw-${watch.stage}` : '';
};

// 段が進んだときと、三ノ段の打者ごとの言葉。[大きい字, 小さい字]
export function newsWord({ id, side, name, stage, left, missing }) {
  if (id === 'cycle') return [`あと${missing}`, `${name}、全塁打達成がかかる打席！`];
  if (stage === 3) return [leftText(left), side === 'foe' ? '土壇場だ。一本、打ってくれ！' : `球場の目が、${name}に集まる`];
  if (side === 'foe') return stage === 1 ? ['まだ、無安打', 'そろそろ、一本ほしい'] : ['無安打ヲ破レ', 'ベンチに、あせりが広がる'];
  return stage === 1 ? [`${RECORD_NAMES[id]}、継続中`, '観客が、ざわつき始めた'] : ['……', 'だれも、口をきかない'];
}
export const isEndGood = ({ kind }) => kind === 'broke' || kind === 'done';

export const closeWatchWord = (root) => root.querySelectorAll('.rw-word').forEach((one) => one.remove());
export function showWatchWord(root, [word, text], kind = 'news') {
  const scene = root.querySelector('.rm-scene');
  if (!scene) return;
  closeWatchWord(root);
  const layer = scene.ownerDocument.createElement('p');
  layer.className = `rw-word is-${kind}`;
  layer.innerHTML = `<b>${escapeText(word)}</b><span>${escapeText(text)}</span>`; // 名前は、選手が自由に付けられる
  layer.addEventListener('animationend', () => layer.remove());
  scene.append(layer);
}
