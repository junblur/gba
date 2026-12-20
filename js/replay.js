// 試合の再生の時間管理。時計と描画は外から渡す（試験では偽物、本番は requestAnimationFrame と canvas）。
// 画面（DOM）には触らない。コマの中身は timeline.js、絵にするのは render（main.js が composePlay と scene.js をつなぐ）。
//
// createReplay({ log, names, render(frame), onCaption({head, body}), onDone(), onCue(name)?, requestFrame(cb), cancelFrame(id), now() })
//   → { start, skip, setSpeed, stop, redraw }
//   start()      最初のコマを描いて、再生を始める。記録が空、または最初の描画が失敗したら、すぐ onDone。
//   skip()       すぐ onDone（まだ終わっていなければ）。
//   setSpeed(n)  1 か 2 だけ。ほかは無視。
//   stop()       onDone を呼ばずにやめる（画面を離れるとき）。
//   redraw()     いまのコマを描き直す（画面の大きさが変わったとき）。失敗しても例外にしない。
// onDone は、どの終わり方でも、ちょうど1回だけ呼ぶ。
// onCue(name) は、効果音の合図（timeline.js の cues）の時刻になったら、順番に1回ずつ呼ぶ。コマが飛んでも落とさない。
//   skip・stop のあとは呼ばない。onCue が例外でも、再生は続ける。省略できる。
import { buildTimeline } from './timeline.js';
import { REPLAY } from './config.js';

export function createReplay({ log, names, render, onCaption, onDone, onCue = null, requestFrame, cancelFrame, now }) {
  const tl = buildTimeline(log, names);    // 記録が配列でなければ、ここで Error
  let state = 'idle';                      // idle → running → done
  let t = 0, speed = 1, lastMs = null, frameId = null;
  let key = -1, current = null, captionKey = null, cueIdx = 0;

  const cancel = () => {
    if (frameId !== null) { cancelFrame(frameId); frameId = null; }
  };

  // 終わらせて、onDone を1回だけ呼ぶ。onDone が例外を投げても、状態は「終わり」のまま。
  const finish = () => {
    if (state === 'done') return;
    state = 'done';
    cancel();
    onDone();
  };

  // 文字は、変わったときだけ渡す。文字の更新に失敗しても、再生は続ける。
  const caption = c => {
    const k = `${c.head}\n${c.body}`;
    if (k === captionKey) return;
    captionKey = k;
    try { onCaption(c); } catch { /* 文字は補助。絵の再生は止めない */ }
  };

  // 時刻 t のコマを描く。描画に失敗したら false。
  const show = time => {
    const f = tl.frameAt(time);
    try { render(f); } catch { return false; }
    current = f;
    caption(f.caption);
    return true;
  };

  // 時刻 t までに来た合図を、まだ出していないぶん、順番に出す
  const emitCues = () => {
    while (cueIdx < tl.cues.length && tl.cues[cueIdx].t <= t + 1e-9) {
      const c = tl.cues[cueIdx++];
      if (onCue) { try { onCue(c.name); } catch { /* 音は補助。再生は止めない */ } }
    }
  };

  const schedule = () => { frameId = requestFrame(tick); };

  function tick(ts) {
    frameId = null;
    if (state !== 'running') return;
    const ms = typeof ts === 'number' && Number.isFinite(ts) ? ts : now();
    // 間隔が極端に長いとき（アプリを離れて戻ったなど）は、一気に進めない
    const dt = lastMs === null ? 0 : Math.min(Math.max(0, (ms - lastMs) / 1000), REPLAY.maxStep);
    lastMs = ms;
    t = Math.min(tl.duration, t + dt * speed);
    emitCues();
    const k = Math.floor(t * REPLAY.fps + 1e-9);
    if (k !== key) {
      key = k;
      if (!show(Math.min(tl.duration, k / REPLAY.fps))) { finish(); return; }
    }
    if (t >= tl.duration) { finish(); return; }
    schedule();
  }

  return {
    start() {
      if (state !== 'idle') return;
      state = 'running';
      if (!(tl.duration > 0)) { finish(); return; }
      key = 0;
      if (!show(0)) { finish(); return; }
      lastMs = null;
      schedule();
    },
    skip() { finish(); },
    setSpeed(n) { if (n === 1 || n === 2) speed = n; },
    stop() { state = 'done'; cancel(); },
    redraw() {
      if (state !== 'running' || !current) return;
      try { render(current); } catch { /* 描き直しの失敗では終わらせない */ }
    },
  };
}
