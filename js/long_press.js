// 長押し。selector に当たる部品を押し続けると onHold を呼ぶ。指がずれたり離れたりしたら数えない
const HOLD_MS = 450;
const MOVE_LIMIT_PX = 10;
const CLICK_GUARD_MS = 400; // 長押しのあと指を離したときの「押した」を、取り消す時間

export function listenLongPress(root, selector, onHold) {
  let timerId = null;
  let start = null;
  let isHeld = false;
  let ignoreClickUntil = 0;

  const cancel = () => {
    clearTimeout(timerId);
    timerId = null;
  };

  root.addEventListener('pointerdown', (event) => {
    cancel();
    isHeld = false;
    const element = event.target.closest(selector);
    if (!element || event.button > 0) return;
    start = { x: event.clientX, y: event.clientY };
    timerId = setTimeout(() => {
      isHeld = true;
      onHold(element);
    }, HOLD_MS);
  });
  root.addEventListener('pointermove', (event) => {
    if (timerId && Math.hypot(event.clientX - start.x, event.clientY - start.y) > MOVE_LIMIT_PX) cancel();
  });
  for (const name of ['pointerup', 'pointercancel']) {
    root.addEventListener(name, () => {
      cancel();
      if (isHeld) ignoreClickUntil = performance.now() + CLICK_GUARD_MS;
      isHeld = false;
    });
  }
  root.addEventListener('click', (event) => {
    if (performance.now() >= ignoreClickUntil) return;
    ignoreClickUntil = 0;
    event.stopImmediatePropagation();
    event.preventDefault();
  }, true);
  // 長押しで出る、端末のメニューを止める
  root.addEventListener('contextmenu', (event) => {
    if (event.target.closest(selector)) event.preventDefault();
  });
}
