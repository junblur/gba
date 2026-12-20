// 保存データの総当たり試験。
// 1つ目: 保存データのあらゆる位置を1つずつ壊しても、読めるものは落ちずに描画・操作でき、読めないものは断る。
// 2つ目: 操作を無作為に流し、1手ごとに「保存して読み直すと同じ」になる。
import test from 'node:test';
import assert from 'node:assert/strict';
import { toSaveText, parseSave } from '../js/persist.js';
import { createFlow } from '../js/flow.js';
import { createRng } from '../js/rng.js';
import { exportTeam } from '../js/teamio.js';
import { createOwnTeam } from '../js/data.js';
import { samplePersisted, setupUi } from './helpers.js';

const DEL = Symbol('削除');
const MUTATIONS = [DEL, null, 'x', -1, 1e12, 1.5, [], {}, true];

// JSON のすべての位置（葉も入れ物も）を、先頭から順に列挙する
function* allPaths(node, prefix = []) {
  yield prefix;
  if (node !== null && typeof node === 'object') {
    for (const k of Object.keys(node)) yield* allPaths(node[k], [...prefix, k]);
  }
}

function mutateAt(root, path, value) {
  const copy = JSON.parse(JSON.stringify(root));
  let o = copy;
  for (let i = 0; i < path.length - 1; i++) o = o[path[i]];
  const key = path[path.length - 1];
  if (value === DEL) {
    if (Array.isArray(o)) o.splice(Number(key), 1); else delete o[key];
  } else {
    o[key] = value;
  }
  return copy;
}

// 復元した内容で、実際に画面を出して、そのまま次の操作まで進められること
function assertUsable(persisted, label) {
  const ctx = setupUi({ persisted });
  ctx.steps('CONTINUE');
  assert.ok(ctx.root.innerHTML.length > 0, label);
  const next = { training: [['TRAIN', 'batting']], trained: ['PLAY'], match: ['NEXT'] }[persisted.resume];
  ctx.steps(...next);                                                   // 続きの操作で、復元した状態を使う
  // 保存し直したものが、また読める
  const again = parseSave(toSaveText(ctx.flow.getPersisted()));
  assert.equal(again.ok, true, label);
}

test('保存データの項目を1つずつ壊しても、読めたものは落ちずに使え、読めないものは断る', () => {
  let okCount = 0, ngCount = 0, degraded = 0;
  for (const resume of ['training', 'trained', 'match']) {
    const envelope = JSON.parse(toSaveText(samplePersisted(resume)));
    for (const path of allPaths(envelope)) {
      for (const value of MUTATIONS) {
        if (path.length === 0) continue;                                // 全体を置き換えるのは、別の試験（壊れた入力）で扱う
        const label = `${resume} ${path.join('.')} → ${value === DEL ? '削除' : JSON.stringify(value)}`;
        const r = parseSave(JSON.stringify(mutateAt(envelope, path, value)));
        if (!r.ok) { ngCount++; assert.ok(['corrupt', 'newer'].includes(r.code), label); continue; }
        okCount++;
        if (r.persisted.resume !== resume) degraded++;
        assertUsable(r.persisted, label);
      }
    }
  }
  // 総当たりが形だけにならないよう、読めた・断った・訓練選択に落ちた、のすべてが起きていること
  assert.ok(okCount > 1000 && ngCount > 1000 && degraded > 50, `読めた${okCount} 断った${ngCount} 落ちた${degraded}`);
});

test('操作を無作為に流し、1手ごとに「保存して読み直すと、同じ」になる', () => {
  const VALID = exportTeam(createOwnTeam());
  const ALL = [
    ...['START', 'CONTINUE', 'NEW_ASK', 'NEW_NO', 'NEW_YES', 'BACKUP', 'BACK', 'EXPORT', 'IMPORT_NO', 'IMPORT_YES',
      'ERASE_ASK', 'ERASE_NO', 'ERASE_YES', 'PLAY', 'NEXT', 'TITLE'].map(type => ({ type })),
    { type: 'IMPORT_CHECK', text: VALID }, { type: 'IMPORT_CHECK', text: 'garbage' },
    { type: 'TRAIN', menuId: 'batting' }, { type: 'TRAIN', menuId: 'defense' }, { type: 'TRAIN', menuId: 'pitching' },
  ];
  const dice = createRng(99);
  let checked = 0;
  for (let s = 0; s < 80; s++) {
    let seed = 1000 + s;
    const f = createFlow(() => ++seed);
    for (let step = 0; step < 40; step++) {
      f.dispatch(ALL[Math.floor(dice.next() * ALL.length)]);
      const p = f.getPersisted();
      if (p === null) continue;
      const r = parseSave(toSaveText(p));
      assert.equal(r.ok, true);
      assert.deepEqual(r.persisted, p);
      checked++;
    }
  }
  assert.ok(checked > 1000, `確かめた回数 ${checked}`);
});
