// 試合の操作のしかた（作戦式・自操作式）と、打つときの「目印の輪」。次に開いたときのために覚える。セーブとは別に持つ
const CONTROL_KEY = 'quietfront.control.v1';
const DEFAULT = { isManual: false, hasRing: true };

function load() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(CONTROL_KEY));
    return { isManual: saved?.isManual === true, hasRing: saved?.hasRing !== false };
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

// 作戦のカードの上に出す、切り替えのボタン
export function renderControlSwitch() {
  const { isManual, hasRing } = getControl();
  const mode = (value, label) => `<button type="button" class="ct-mode" data-action="match-control" data-manual="${value}" aria-pressed="${isManual === value}">${label}</button>`;
  return `
    <div class="ct-bar">${mode(false, '作戦式')}${mode(true, '自操作式')}
      ${isManual ? `<button type="button" class="ct-ring" data-action="match-ring" aria-pressed="${hasRing}">目印の輪 ${hasRing ? '有' : '無'}</button>` : ''}
    </div>`;
}
