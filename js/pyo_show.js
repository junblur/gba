// 上の帯のピョーの数を、増えたり減ったりしたときに、1つずつ動かして光らせる
const COUNT_MS = 700;

export function createPyoShow({ raf = (run) => requestAnimationFrame(run), now = () => performance.now() } = {}) {
  let goal = null; // いま見せたい数
  let shown = 0;
  let turn = 0;

  function paint(root, isMoving) {
    const box = root.querySelector('.hud-pyo');
    if (!box) return;
    box.querySelector('b').textContent = shown;
    box.classList.toggle('is-moving', isMoving);
  }

  return {
    // 描き直すたびに呼ぶ。動いている途中なら、途中の数から続ける
    sync(root, { pyo = 0 }) {
      if (goal === null) shown = pyo; // 開いたばかりのときは、動かさない
      if (goal === pyo || goal === null) {
        goal = pyo;
        paint(root, shown !== pyo);
        return;
      }
      goal = pyo;
      turn += 1;
      const current = turn;
      const from = shown;
      const begin = now();
      const step = () => {
        if (current !== turn) return;
        const progress = Math.min(1, (now() - begin) / COUNT_MS);
        shown = Math.round(from + (pyo - from) * progress);
        paint(root, progress < 1);
        if (progress < 1) raf(step);
      };
      step();
    },
  };
}
