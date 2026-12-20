// 起動。保存を読んでから、画面を出す。シードは起動時刻から作る（試験のときは固定のシードを渡す）。
import { createFlow } from './flow.js';
import { mount } from './ui.js';
import { createSaveStore, createMemoryBackend, persistAfter } from './persist.js';
import { openIdbBackend, getPersistState, requestPersist } from './idb.js';
import { withTimeout, orFallback } from './timeout.js';
import { ART } from './art.js';
import { paintAll, paintImage } from './scene.js';
import { composePlay } from './pixels.js';
import { createReplay } from './replay.js';
import { createAudio } from './audio.js';

// 保存先が応答しないとき（iPhoneで、まれに起きる）に、画面が出ないままになるのを防ぐ
const BOOT_TIMEOUT_MS = 4000;
// 保存の保護の確認は、表示のためだけ。応答がなければ「不明」で先へ進む
const PERSIST_TIMEOUT_MS = 1500;

async function boot() {
  const makeSeed = () => Date.now() >>> 0;
  let store, loaded = { status: 'none' }, notice = null;
  try {
    const backend = await withTimeout(openIdbBackend(), BOOT_TIMEOUT_MS);
    store = createSaveStore(backend);
    loaded = await withTimeout(store.load(), BOOT_TIMEOUT_MS);
  } catch {
    // 保存先が使えない: 今回は端末に残らない。バックアップを勧める
    store = createSaveStore(createMemoryBackend());
    loaded = { status: 'none' };
    notice = 'この端末では、進行を保存できません。バックアップでチームを書き出しておくと安心です。';
  }

  let flow;
  if (loaded.status === 'ok') {
    flow = createFlow(makeSeed, loaded.persisted);
  } else if (loaded.status === 'failed') {
    flow = createFlow(makeSeed, null, { notice: `${loaded.message}元のデータは念のため控えを残し、新しく始めます。` });
  } else {
    flow = createFlow(makeSeed, null, { notice });
  }

  const env = {
    persist: await orFallback(async () => { await requestPersist(); return getPersistState(); }, PERSIST_TIMEOUT_MS, 'unknown'),
  };
  // 画面の幅と端末の画素は、描くたびに読む（向きや大きさが変わっても合うように）
  const screenEnv = () => ({
    viewportWidth: document.documentElement.clientWidth || window.innerWidth,
    dpr: window.devicePixelRatio || 1,
  });
  // 場面の窓の絵を、画面の幅と端末の画素に合わせて貼る
  const paint = root => paintAll(root, { art: ART, ...screenEnv() });
  // 試合直後の再生。1コマずつ composePlay で絵にして、再生用の canvas に貼る
  const makeReplay = ({ canvas, log, names, onCaption, onDone, onCue }) => createReplay({
    log, names, onCaption, onDone, onCue,
    render: frame => paintImage(canvas, composePlay(ART, frame), screenEnv()),
    requestFrame: cb => window.requestAnimationFrame(cb),
    cancelFrame: id => window.cancelAnimationFrame(id),
    now: () => performance.now(),
  });
  // 効果音。入／切はこの端末の localStorage に残す（進行の保存データには入れない）。使えなくても、音が出ないだけで動く
  const soundStorage = {
    getItem: k => { try { return window.localStorage.getItem(k); } catch { return null; } },
    setItem: (k, v) => { try { window.localStorage.setItem(k, v); } catch { /* 保存できなくても続ける */ } },
  };
  const sound = createAudio({
    AudioContextCtor: window.AudioContext || window.webkitAudioContext || null,
    storage: soundStorage,
    storageKey: 'haiiro.sound',
  });
  // 「視差効果を減らす」設定の人には、動く再生を見せず、結果の画面を出す
  const reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const ui = mount(document.getElementById('app'), flow, {
    onChange: (view, action) => persistAfter(store, flow.getPersisted(), action),
    env,
    paint,
    makeReplay,
    reduceMotion,
    sound,
  });
  // アプリが裏に回ったら音を止め、AudioContext も止める。戻っても勝手には鳴らさず、次のタップで再開する
  document.addEventListener('visibilitychange', () => { if (document.hidden) sound.suspend(); });
  window.addEventListener('pagehide', () => sound.suspend());
  // 画面の向きや大きさが変わったら、絵だけを描き直す
  window.addEventListener('resize', ui.repaint);
  window.addEventListener('orientationchange', ui.repaint);
}

boot().catch(() => {
  document.getElementById('app').textContent = '起動できませんでした。ページを再読み込みしてください。';
});
