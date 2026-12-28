import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const [, code] = html.match(/<script>([\s\S]*?)<\/script>/);
const PARTS = {
  'js/main.js': "import { a } from './a.js';\nimport {\n  b,\n} from './b.js';\nconst load = () => import('./late.js');",
  'js/a.js': "export { b } from './b.js';", 'js/b.js': "import './main.js';", 'js/late.js': '',
};
const settle = () => new Promise((resolve) => { setTimeout(resolve, 5); });

// tries は、これまでに失敗した回数
function boot({ tries = 0, isOffline = false, hasStorage = true } = {}) {
  const log = { fetched: [], waits: [], added: [] };
  const store = { 'gaiya.boot-tries': String(tries) };
  const note = { isConnected: true, textContent: '', append(text) { this.textContent += text; } };
  const style = { href: 'style.css' };
  const handlers = {};
  const storage = { getItem: (key) => store[key] ?? null, setItem: (key, value) => { store[key] = String(value); } };
  const append = (element) => log.added.push(element);
  vm.runInNewContext(code, {
    document: {
      querySelector: (selector) => (selector === '.boot' ? note : style), createElement: () => ({}), body: { append }, head: { append },
    },
    get sessionStorage() {
      if (!hasStorage) throw new Error('denied');
      return storage;
    },
    location: { reload() {} },
    setTimeout: (_, ms) => log.waits.push(ms),
    addEventListener: (type, handler) => { handlers[type] = handler; },
    fetch: async (path) => {
      log.fetched.push(path);
      return { ok: !isOffline, text: async () => PARTS[path.split('?')[0]] };
    },
  });
  return { handlers, log, note, style, game: () => log.added.at(-1), tries: () => Number(store['gaiya.boot-tries']) };
}

test('ふだんは、部品をそのまま読む。始まったあとのエラーでは、開き直さない', () => {
  const { handlers, log, note, game, tries } = boot();
  assert.deepEqual([game().type, game().src, log.fetched.length], ['module', 'js/main.js', 0]);
  note.isConnected = false;
  game().onload();
  handlers.error();
  assert.deepEqual([log.waits, tries()], [[], 0]);
});

test('始まらなかったら、すぐに1度だけ開き直す', () => {
  const { handlers, log, game, tries } = boot();
  handlers.error();
  game().onload();
  game().onerror();
  assert.deepEqual([log.waits, tries()], [[0], 1]);
});

test('開き直したあとは、あとから読む物も含めて全部の部品を、同じ時刻の付いた名前で読む', async () => {
  const { log, note, style, game, tries } = boot({ tries: 1 });
  await settle();
  const [map] = log.added;
  const { imports } = JSON.parse(map.textContent);
  const [, stamp] = game().src.match(/^js\/main\.js\?b=(\d+)$/);
  assert.equal(map.type, 'importmap');
  assert.deepEqual(imports, Object.fromEntries(Object.keys(PARTS).map((path) => [`./${path}`, `./${path}?b=${stamp}`])));
  assert.equal(style.href, `style.css?b=${stamp}`);
  note.isConnected = false;
  game().onload();
  assert.equal(tries(), 0, '始まったら、次に開くときは、ふだんどおり');
});

test('まだ届いていなければ、少しずつ長く待つ。使い切ったら、くり返さずに知らせる', async () => {
  const waits = [];
  for (const tries of [1, 2, 3]) {
    const { log, note } = boot({ tries, isOffline: true });
    await settle();
    waits.push(log.waits);
    assert.match(note.textContent, tries < 3 ? /お待ちください/ : /もう一度開いて/);
  }
  assert.deepEqual(waits, [[15000], [30000], []]);
});

test('回数を覚えられない端末では、くり返さない', async () => {
  const { log, note } = boot({ hasStorage: false, isOffline: true });
  await settle();
  assert.deepEqual(log.waits, []);
  assert.match(note.textContent, /もう一度開いて/);
});

test('あきらめるときは、原因も添える', () => {
  const { handlers, note } = boot({ tries: 3 });
  handlers.error({ message: 'x is undefined' });
  assert.match(note.textContent, /もう一度開いて.*（x is undefined）$/);
});
