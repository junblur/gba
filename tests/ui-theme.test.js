// 段階3d2: 画面の部品（カード、ランクバッジ、2列のボタン、色分け、結果の帯）。表示する中身は、今のゲームにあるものだけ。
import test from 'node:test';
import assert from 'node:assert/strict';
import { setupUi, samplePersisted } from './helpers.js';
import { STAT_KEYS, STAT_LABELS } from '../js/config.js';
import { rankIndex, rankLabel } from '../js/rank.js';
import { exportTeam } from '../js/teamio.js';
import { createOwnTeam } from '../js/data.js';

const strip = s => s.replace(/<[^>]*>/g, '');
// <button> を、クラスと文字（タグを除いたもの）の組にして返す。actions の中だけ
const actionButtons = html => {
  const m = html.match(/<div class="actions">([\s\S]*?)<\/div><\/div><\/div>$/);
  assert.ok(m, 'actions がある');
  return [...m[1].matchAll(/<button[^>]*class="([^"]*)"[^>]*>([\s\S]*?)<\/button>/g)]
    .map(b => ({ cls: b[1].split(/\s+/), text: strip(b[2]) }));
};
const tone = b => (b.cls.find(c => c.startsWith('tone-')) || '').slice(5);
const byText = (html, text) => {
  const b = actionButtons(html).find(x => x.text === text);
  assert.ok(b, `ボタン「${text}」がある`);
  return b;
};
// 2列のグリッドでの行の数。全幅（wide）は1行、そのほかは2つで1行、奇数の最後は1行
const rowsOf = list => {
  let rows = 0, pending = 0;
  for (const b of list) {
    if (b.cls.includes('wide')) { if (pending) { rows++; pending = 0; } rows++; } else if (++pending === 2) { rows++; pending = 0; }
  }
  return rows + (pending ? 1 : 0);
};

function screens() {
  const fakeMake = () => ({ start() {}, skip() {}, stop() {}, setSpeed() {}, redraw() {} });
  const list = [];
  list.push(['題名', setupUi()]);
  list.push(['題名（保存あり）', setupUi({ persisted: samplePersisted('training') })]);
  { const c = setupUi({ persisted: samplePersisted('training') }); c.steps('NEW_ASK'); list.push(['入隊し直しの確認', c]); }
  { const c = setupUi(); c.steps('BACKUP'); list.push(['バックアップ', c]); }
  { const c = setupUi(); c.steps('BACKUP', 'ERASE_ASK'); list.push(['消去の確認', c]); }
  { const c = setupUi(); c.steps('START'); list.push(['訓練', c]); }
  { const c = setupUi(); c.steps('START', ['TRAIN', 'batting']); list.push(['訓練結果', c]); }
  { const c = setupUi({ persisted: samplePersisted('match') }); c.steps('CONTINUE'); list.push(['試合結果', c]); }
  { const c = setupUi({ makeReplay: fakeMake }); c.steps('START', ['TRAIN', 'batting'], 'PLAY'); list.push(['再生', c]); }
  return list;
}

test('どの画面も、ボタンの列は2列のグリッドで最大2行（本文の高さの計算の前提）', () => {
  for (const [name, ctx] of screens()) {
    const list = actionButtons(ctx.root.innerHTML);
    assert.ok(list.length >= 1, name);
    assert.ok(rowsOf(list) <= 2, `${name}: ${rowsOf(list)}行`);
  }
});

test('どのボタンも、色（tone-*）を1つ持つ。黒枠だけのボタン（secondary だけ）は残っていない', () => {
  for (const [name, ctx] of screens()) {
    const h = ctx.root.innerHTML;
    for (const b of [...h.matchAll(/<button[^>]*class="([^"]*)"/g)]) {
      const cls = b[1].split(/\s+/);
      assert.equal(cls.filter(c => c.startsWith('tone-')).length, 1, `${name}: ${b[1]}`);
      assert.ok(cls.includes('btn'), `${name}: ${b[1]}`);
    }
  }
});

test('題名: 入隊は金で全幅、バックアップは灰で全幅。版の表示は「GBA風UI版 v1」。本文は1枚のカード', () => {
  const h = setupUi().root.innerHTML;
  assert.deepEqual([tone(byText(h, '入隊')), byText(h, '入隊').cls.includes('wide')], ['gold', true]);
  assert.deepEqual([tone(byText(h, 'バックアップ')), byText(h, 'バックアップ').cls.includes('wide')], ['gray', true]);
  assert.match(h, /<section class="card"><h1>外野戦線異状なし<\/h1><p class="muted">GBA風UI版 v1<\/p>/);
  assert.doesNotMatch(h, /外枠版/);
});

test('題名（保存あり）: 原隊復帰は金で全幅、入隊し直すとバックアップは灰で半分ずつ（2行）', () => {
  const h = setupUi({ persisted: samplePersisted('training') }).root.innerHTML;
  const list = actionButtons(h);
  assert.deepEqual(list.map(b => b.text), ['原隊復帰', '入隊し直す', 'バックアップ']);
  assert.deepEqual(list.map(tone), ['gold', 'gray', 'gray']);
  assert.deepEqual(list.map(b => b.cls.includes('wide')), [true, false, false]);
});

test('確認の画面: 押し間違いを避けるため、2つとも全幅（縦に並ぶ）。やめるは灰、消す・入隊し直すは赤', () => {
  const a = screens().find(([n]) => n === '入隊し直しの確認')[1].root.innerHTML;
  assert.deepEqual(actionButtons(a).map(b => [b.text, tone(b), b.cls.includes('wide')]),
    [['やめる', 'gray', true], ['消して、入隊し直す', 'red', true]]);
  const e = screens().find(([n]) => n === '消去の確認')[1].root.innerHTML;
  assert.deepEqual(actionButtons(e).map(b => [b.text, tone(b), b.cls.includes('wide')]),
    [['やめる', 'gray', true], ['消す', 'red', true]]);
});

test('バックアップ: 戻るは灰。本文の中のボタンは、書き出し・読み込み・コピーが青、保存データを消すが赤。本文はカード', () => {
  const c = setupUi(); c.steps('BACKUP', 'EXPORT');
  const h = c.root.innerHTML;
  assert.equal(tone(byText(h, '戻る')), 'gray');
  const body = h.slice(h.indexOf('<main class="screen">'), h.indexOf('<div class="actions">'));
  assert.match(body, /<section class="card">/);
  const tones = text => {
    const m = body.match(new RegExp(`<button[^>]*class="([^"]*)"[^>]*>[^<]*${text}`));
    assert.ok(m, text);
    return m[1].split(/\s+/).find(x => x.startsWith('tone-'));
  };
  assert.equal(tones('部隊を書き出す'), 'tone-blue');
  assert.equal(tones('コピー'), 'tone-blue');
  assert.equal(tones('読み込む'), 'tone-blue');
  assert.equal(tones('保存データを消す'), 'tone-red');
});

test('訓練: 部隊の帯（部隊名・第1週・戦績）と、能力のカード（6項目を2列。ランクバッジと数値）。表（table）は使わない', () => {
  const h = screens().find(([n]) => n === '訓練')[1].root.innerHTML;
  assert.match(h, /<section class="card unit"><h2 class="name">灰ヶ丘中<\/h2><span class="chip">第1週<\/span><span class="chip">戦績 0勝0敗0分<\/span><\/section>/);
  assert.doesNotMatch(h, /<table/);
  const rows = [...h.matchAll(/<li class="stat"><span class="stat-name">([^<]*)<\/span><span class="rank" data-g="(\d)"[^>]*>([^<]*)<\/span><span class="num">([^<]*)<\/span><\/li>/g)];
  assert.equal(rows.length, 6);
  assert.deepEqual(rows.map(r => r[1]), STAT_KEYS.map(k => STAT_LABELS[k]));
  const want = { contact: 45, power: 45, speed: 45, fielding: 45, stuff: 45, control: 50 };
  rows.forEach((r, i) => {
    const v = want[STAT_KEYS[i]];
    assert.equal(r[4], String(v));
    assert.equal(Number(r[2]), rankIndex(v));
    assert.equal(r[3], rankLabel(v));
  });
  assert.match(h, /<ul class="stats">/);
  assert.match(h, /<p class="card-title">部隊の能力<\/p>/);
  assert.match(h, /<p class="hint">訓練を1つ選ぶと、そのあと試合です。<\/p>/);
});

test('訓練: 第N週は、試合数＋1（勝・敗・分の合計＋1）', () => {
  const p = samplePersisted('training');
  p.state.record = { win: 2, lose: 1, draw: 3 };
  const c = setupUi({ persisted: p }); c.steps('CONTINUE');
  assert.match(c.root.innerHTML, /<span class="chip">第7週<\/span>/);
  assert.match(c.root.innerHTML, /<span class="chip">戦績 2勝1敗3分<\/span>/);
});

test('訓練: ボタンは打撃=橙、走塁・守備=緑、投球=青（絵つき）、営門へ=灰。2列で2行', () => {
  const h = screens().find(([n]) => n === '訓練')[1].root.innerHTML;
  const list = actionButtons(h);
  assert.deepEqual(list.map(b => [b.text, tone(b)]),
    [['打撃訓練', 'orange'], ['走塁・守備訓練', 'green'], ['投球訓練', 'blue'], ['営門へ', 'gray']]);
  assert.ok(list.every(b => !b.cls.includes('wide')));
  assert.equal(rowsOf(list), 2);
  for (const id of ['batting', 'defense', 'pitching']) assert.match(h, new RegExp(`data-icon="${id}"`));
});

test('訓練結果: 結果の帯（会心は金、成果は青、不首尾は灰）と、能力の前後（バッジ＋数値 → バッジ＋数値）。試合へは金', () => {
  const c = screens().find(([n]) => n === '訓練結果')[1];
  const h = c.root.innerHTML;
  const band = h.match(/<p data-w="(great|good|fail)" class="result-label">([^<]*)<\/p>/);
  assert.ok(band, '結果の帯');
  assert.match(band[2], /^(会心！|成果|不首尾)$/);
  const rows = [...h.matchAll(/<li class="stat"><span class="stat-name">([^<]*)<\/span><span class="rank" data-g="(\d)"[^>]*>([^<]*)<\/span><span class="num">([^<]*)<\/span><span class="arrow" aria-hidden="true">→<\/span><span class="rank" data-g="(\d)"[^>]*>([^<]*)<\/span><span class="num">([^<]*)<\/span><\/li>/g)];
  assert.deepEqual(rows.map(r => r[1]), ['ミート', 'パワー']);       // 打撃訓練の対象
  for (const r of rows) {
    assert.equal(r[3], rankLabel(Number(r[4])));
    assert.equal(r[6], rankLabel(Number(r[7])));
    assert.equal(Number(r[5]), rankIndex(Number(r[7])));
  }
  assert.match(h, /<ul class="stats one">/);
  assert.equal(tone(byText(h, '試合へ')), 'gold');
});

test('試合結果: 勝敗の帯（data-w が away/home/draw）、得点表と得点の場面はカード。次の訓練へ=金、営門へ=灰の2列', () => {
  const h = screens().find(([n]) => n === '試合結果')[1].root.innerHTML;
  assert.match(h, /<p data-w="(away|home|draw)" class="result-label">(勝利|敗北|引き分け)<\/p>/);
  assert.match(h, /<section class="card"><h2>[^<]*<\/h2><table class="score">/);
  assert.match(h, /<section class="card"><p class="card-title">得点の場面<\/p>/);
  const list = actionButtons(h);
  assert.deepEqual(list.map(b => [b.text, tone(b)]), [['次の訓練へ', 'gold'], ['営門へ', 'gray']]);
  assert.ok(list.every(b => !b.cls.includes('wide')));
});

test('再生: 状況のカード（回・アウト・走者と、打者と結果）。省略=橙、速度=青の2列。窓の中には何も重ねない', () => {
  const h = screens().find(([n]) => n === '再生')[1].root.innerHTML;
  assert.match(h, /<section class="card"><p class="card-title">戦況<\/p><p class="replay-head" id="replay-head"><\/p><p class="replay-body" id="replay-body"><\/p><\/section>/);
  const list = actionButtons(h);
  assert.deepEqual(list.map(b => [b.text, tone(b)]), [['省略', 'orange'], ['駆け足', 'blue']]);
  const bezel = h.slice(h.indexOf('<header class="bezel">'), h.indexOf('</header>'));
  assert.doesNotMatch(bezel, /class="(rank|chip|card)/);
});

test('再生の速度ボタンの文字は、押すたびに書き換わる（色は変わらない）', () => {
  const fakeMake = () => ({ start() {}, skip() {}, stop() {}, setSpeed() {}, redraw() {} });
  const c = setupUi({ makeReplay: fakeMake }); c.steps('START', ['TRAIN', 'batting'], 'PLAY');
  const btn = c.root.tapUi('speed');
  assert.equal(btn.textContent, '並足');
});

test('読み込みの確認の画面: 能力は同じ部品（バッジ付きの2列）。やめるは灰、置き換えるは橙で、どちらも全幅', () => {
  const c = setupUi();
  c.steps('BACKUP');
  c.root.els['#import-text'].value = exportTeam(createOwnTeam());
  c.steps('IMPORT_CHECK');
  const h = c.root.innerHTML;
  assert.match(h, /この部隊を読み込みますか/);
  assert.equal([...h.matchAll(/<li class="stat">/g)].length, 6);
  assert.match(h, /<span class="rank" data-g="5"[^>]*>E<\/span>/);
  assert.deepEqual(actionButtons(h).map(b => [b.text, tone(b), b.cls.includes('wide')]),
    [['やめる', 'gray', true], ['この内容に置き換える', 'orange', true]]);
});
