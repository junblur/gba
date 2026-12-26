import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const [, code] = html.match(/<script>([\s\S]*?)<\/script>/);
const PARTS = { 'js/main.js': "import { a } from './a.js';\nimport {\n  b,\n} from './b.js';", 'js/a.js': "export { b } from './b.js';", 'js/b.js': "import './main.js';", 'style.css': '' };

function boot({ isStarted = false, lastRetry = null, isOffline = false } = {}) {
  const log = { fetched: [], reloads: 0 };
  const store = lastRetry === null ? {} : { 'gaiya.boot-retry': String(lastRetry) };
  const note = { isConnected: !isStarted, textContent: '' };
  const handlers = {};
  vm.runInNewContext(code, {
    document: { querySelector: () => note },
    sessionStorage: { getItem: (key) => store[key] ?? null, setItem: (key, value) => { store[key] = String(value); } },
    location: { reload: () => { log.reloads += 1; } },
    addEventListener: (type, handler) => { handlers[type] = handler; },
    fetch: async (path, { cache }) => {
      if (isOffline) throw new Error('offline');
      assert.equal(cache, 'reload');
      log.fetched.push(path);
      return { text: async () => PARTS[path] };
    },
  });
  return { handlers, log, note };
}

test('ゲームが始まっていれば、何もしない', async () => {
  const { handlers, log } = boot({ isStarted: true });
  await handlers.load();
  await handlers.error();
  assert.deepEqual(log, { fetched: [], reloads: 0 });
});

test('始まらなかったら、部品を1つずつ全部取り直して、1度だけ開き直す', async () => {
  const { handlers, log } = boot();
  await Promise.all([handlers.error(), handlers.load()]);
  assert.deepEqual([...log.fetched].sort(), Object.keys(PARTS).sort());
  assert.equal(log.reloads, 1);
});

test('取り直しても始まらないときや、電波がないときは、くり返さずに知らせる', async () => {
  for (const options of [{ lastRetry: Date.now() - 5000 }, { isOffline: true }]) {
    const { handlers, log, note } = boot(options);
    await handlers.load();
    assert.equal(log.reloads, 0);
    assert.match(note.textContent, /もう一度開いて/);
  }
});
