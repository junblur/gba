// 試合の操作のしかた（作戦式・自操作式）と、打つときの「目印の輪」「狙い打ち」、進め方（全打席・山場）。次に開いたときのために覚える。セーブとは別に持つ
import { BUNTS } from './shift.js';
import { isSmallBall } from './small_ball.js';

const CONTROL_KEY = 'quietfront.control.v1';
const DEFAULT = { isManual: false, hasRing: true, hasAim: true, hasDive: true, hasPlan: true, isPeakOnly: false };

function load() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(CONTROL_KEY));
    return { isManual: saved?.isManual === true, hasRing: saved?.hasRing !== false, hasAim: saved?.hasAim !== false, hasDive: saved?.hasDive !== false, hasPlan: saved?.hasPlan !== false, isPeakOnly: saved?.isPeakOnly === true };
  } catch {
    return { ...DEFAULT }; // 読めない端末では、作戦式で始める
  }
}

let control = null;
export const getControl = () => (control ??= load());

export function setControl(change) {
  control = { ...getControl(), ...change };
  try {
    window.localStorage.setItem(CONTROL_KEY, JSON.stringify(control));
  } catch {
    // 覚えられなくても、今回の試合では使える
  }
}

// 九分割で狙える作戦の札に付ける、小さな九マスの印。切り替えのボタンにも、同じ印を付ける
const AIM_MARK = '<i class="ct-grid" aria-hidden="true"></i>';
export function renderAimMark(tacticId) {
  const { isManual, hasAim } = getControl();
  return isManual && hasAim && !isSmallBall(tacticId) && !(tacticId in BUNTS) ? AIM_MARK : '';
}

// 作戦のカードの上に出す、切り替えのボタン
export function renderControlSwitch(isAtk = true) {
  const { isManual, hasRing, hasAim, hasDive, hasPlan, isPeakOnly } = getControl();
  const mode = (value, label) => `<button type="button" class="ct-mode" data-action="match-control" data-manual="${value}" aria-pressed="${isManual === value}">${label}</button>`;
  const option = (action, isOn, label) => `<button type="button" class="ct-ring" data-action="${action}" aria-pressed="${isOn}">${label} ${isOn ? '有' : '無'}</button>`;
  const aimButtons = `${option('match-ring', hasRing, '輪')}${option('match-aimmode', hasAim, `${AIM_MARK}狙い`)}`; // 打つ番
  const pitchButtons = `${option('match-planmode', hasPlan, '配球')}${option('match-divemode', hasDive, '好捕')}`; // 守る番
  const pace = (value, label) => `<button type="button" class="ct-mode" data-action="match-pace" data-peak="${value}" aria-pressed="${isPeakOnly === value}">${label}</button>`;
  return `
    <div class="ct-bar">${mode(false, '作戦式')}${mode(true, '自操作式')}
      ${isManual ? (isAtk ? aimButtons : pitchButtons) : ''}
    </div>
    <div class="ct-bar ct-pace"><span>進め方</span>${pace(false, '全打席')}${pace(true, '山場')}
      <button type="button" class="ct-rush" data-action="match-rush">一気 ▶▶</button>
    </div>`;
}
