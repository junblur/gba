// 起動。保存を読んでから、画面を出す。シードは起動時刻から作る（試験のときは固定のシードを渡す）。
import { createFlow } from './flow.js';
import { mount } from './ui.js';
import { createSaveStore, createMemoryBackend, persistAfter } from './persist.js';
import { openIdbBackend, getPersistState, requestPersist } from './idb.js';
import { withTimeout, orFallback } from './timeout.js';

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
  mount(document.getElementById('app'), flow, {
    onChange: (view, action) => persistAfter(store, flow.getPersisted(), action),
    env,
  });
}

boot().catch(() => {
  document.getElementById('app').textContent = '起動できませんでした。ページを再読み込みしてください。';
});
