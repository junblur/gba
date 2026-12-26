// 任務へ出るときの差し込み。帯の中を、主人公と平田が行軍する。
// 任務の結果は、始める前に決めて保存してある。ここは見せるだけで、ゲームの計算には触らない
import { frontClass } from './ui_event.js';

export const SORTIE_MS = 2600;
const TAP_GUARD_MS = 350; // 任務のボタンを続けて押してしまっても、すぐには飛ばさない
const STRIDE = 12; // 1コマで、付いた足が動く幅（px）。tools/art/march_parts.py と同じ
const FRAMES = 4;
const DRIFT = 36; // 帯の中で、2人が前へ進む幅（px）
const STRIP_W = 640; // 流れる景色の1周（px）

// 1コマの長さ（秒）。安全はゆっくり、危険は駆け足
const FRAME_SEC = { safe: 0.16, normal: 0.125, danger: 0.08 };

// 足が滑って見えないよう、景色の流れる速さを、足の運びに合わせる
export function marchPace(riskId) {
  const frameSec = FRAME_SEC[riskId] ?? FRAME_SEC.normal;
  const groundSpeed = STRIDE / frameSec - DRIFT / (SORTIE_MS / 1000);
  return { walkSec: frameSec * FRAMES, groundSec: STRIP_W / groundSpeed };
}

const DUST = '<i class="so-dust"></i><i class="so-dust"></i><i class="so-dust"></i>';

const placeClass = (front) => frontClass({ front }).replace('stage-', 'is-');

// 拠点にいるあいだに、行軍の絵を先に読んでおく。出撃してから読むと、間に合わずに空の帯になることがある
export function preloadSortie(root, front) {
  const place = placeClass(front);
  if (root.querySelector(`.so-preload .${place}`)) return;
  root.querySelector('.so-preload')?.remove();
  const holder = document.createElement('div');
  holder.className = 'so-preload';
  holder.setAttribute('aria-hidden', 'true');
  holder.innerHTML = `<span class="so-band ${place}"></span><span class="so-walker is-hirata"><b></b></span><span class="so-walker is-hero"><b></b></span>`;
  root.append(holder);
}

export function renderSortie(front, riskId) {
  const { walkSec, groundSec } = marchPace(riskId);
  const style = `--total:${SORTIE_MS}ms;--walk:${walkSec.toFixed(3)}s;--ground:${groundSec.toFixed(3)}s;--drift:${DRIFT}px`;
  return `
    <button type="button" class="so-insert is-${riskId}" data-action="skip-sortie" aria-label="出撃。押すと先へ進む" style="${style}">
      <span class="so-band ${placeClass(front)}">
        <span class="so-march">
          <span class="so-walker is-hirata">${DUST}<b></b></span>
          <span class="so-walker is-hero">${DUST}<b></b></span>
        </span>
        <strong class="so-title">出撃</strong>
      </span>
    </button>`;
}

export function startSortie({ screen, front, riskId, onDone, now = () => performance.now() }) {
  const holder = document.createElement('div');
  holder.innerHTML = renderSortie(front, riskId);
  const insert = holder.firstElementChild;
  screen.append(insert);
  const startedAt = now();
  const finish = (isSkipped) => {
    clearTimeout(timer);
    insert.remove();
    onDone(isSkipped);
  };
  const timer = setTimeout(() => finish(false), SORTIE_MS);
  return {
    tap() {
      if (now() - startedAt >= TAP_GUARD_MS) finish(true);
    },
  };
}
