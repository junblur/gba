import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { DICE_SOUNDS } from '../js/dice_data.js';
import { createHeroAndTeam } from '../js/flow.js';
import { createDenHandler, FIRST_MS, renderDenScreen, ROLL_MS, tagsOf } from '../js/ui_den.js';
import { showMs } from '../js/ui_den_show.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url));

function setup() {
  const state = { week: 60, front: 'curse', screen: 'base', luck: 9, stamina: 50, food: 50, morale: 50, eventCounts: { well: 1, island: 1 }, eventFlags: {}, team: createHeroAndTeam('前田', '遊') };
  const log = [];
  const sound = { prepareDice: () => log.push('prepare'), playDice: (name) => log.push(name), stopDice: () => log.push('stop') };
  return { state, log, handle: createDenHandler({ getState: () => state, commit() {}, sound }) };
}
const button = (dataset = {}) => ({ dataset });

test('出目の札は、偶数なら丁、奇数なら半。もう1枚は、以下・以上・総取りになる', () => {
  assert.deepEqual([2, 5, 7, 9, 12].map((total) => tagsOf(total)), [['chou', 'low'], ['han', 'low'], ['han', 'house'], ['han', 'high'], ['chou', 'high']]);
  assert.deepEqual(tagsOf(4, true), ['pair', 'low']);
});

// 出目を決めて張る。目は1つずつ順に使う
function betWith(t, handle, side, dice, ...rest) {
  const values = [...dice.map((face) => (face - 0.5) / 6), ...rest];
  t.mock.method(Math, 'random', () => values.shift() ?? 0.3);
  handle('den-bet', button({ side }));
  t.mock.restoreAll();
}

test('1つ目が止まると、まだ出る目だけが光る。2つ目が止まると演出が出て、終わると札が落ちてくる', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { state, log, handle } = setup();
  handle('den-enter', button());
  betWith(t, handle, 'high', [5, 6]);
  assert.doesNotMatch(renderDenScreen(state), /is-live|dn-tags|dn-fx/);

  t.mock.timers.tick(FIRST_MS);
  const totals = (look) => [...renderDenScreen(state).matchAll(new RegExp(`dn-cell [^"]*${look}[^>]*data-total="(\\d+)"`, 'g'))].map(([, total]) => Number(total));
  assert.deepEqual([totals('is-live'), totals('is-off')], [[6, 8, 9, 10, 11], [2, 3, 4, 5, 12]]);

  t.mock.timers.tick(60000); // 選ぶまで、進まない
  assert.match(renderDenScreen(state), /どうする？[\s\S]*is-2 is-unknown" style="--die:0"[\s\S]*平田の勘/);
  handle('den-stay', button());
  t.mock.timers.tick(ROLL_MS - FIRST_MS);
  assert.match(renderDenScreen(state), /dn-fx is-kou from-high/);
  assert.doesNotMatch(renderDenScreen(state), /dn-tags|dn-slot/); // 雑嚢へ入るのは、演出のあと
  handle('den-peek', button({ total: '3' }));
  assert.equal(state.den.peek, null); // 演出の間は、描き直さない

  t.mock.timers.tick(showMs(state.den.game));
  assert.match(renderDenScreen(state), /dn-tags is-falling/);
  assert.match(renderDenScreen(state), /class="dn-slot"/);
  assert.match(renderDenScreen(state), /1つ持ち帰る/);
  handle('den-peek', button({ total: '3' }));
  assert.doesNotMatch(renderDenScreen(state), /is-falling/); // 説明を見ても、札は落ち直さない
  assert.deepEqual(log, ['prepare', 'roll', 'stop', 'settle', 'grand']);
});

test('途中で押すと、音を止めて先へ進む。七なら、雑嚢の中身が消えて見える', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { state, log, handle } = setup();
  handle('den-enter', button());
  betWith(t, handle, 'low', [1, 1]);
  handle('den-half', button());
  handle('den-stay', button());
  handle('den-open', button());
  handle('den-done', button());
  handle('den-done', button());
  handle('den-next', button());
  assert.match(renderDenScreen(state), /1つ没収/);
  betWith(t, handle, 'low', [3, 4]);
  t.mock.timers.tick(FIRST_MS);
  handle('den-stay', button());
  t.mock.timers.tick(ROLL_MS - FIRST_MS);
  assert.match(renderDenScreen(state), /dn-bag is-seized[\s\S]*dn-lost/);
  t.mock.timers.tick(showMs(state.den.game));
  assert.match(renderDenScreen(state), /雑嚢の1つを、没収された/);
  assert.doesNotMatch(renderDenScreen(state), /dn-slot/);
  assert.deepEqual(log, ['prepare', 'roll', 'stop', 'stop', 'settle', 'stop', 'pair', 'stop', 'grand', 'stop', 'roll', 'stop', 'settle', 'seize']);
});

test('引き揚げると、覚えた能力を紙に並べてから、拠点へ戻る', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { state, handle } = setup();
  handle('den-enter', button());
  betWith(t, handle, 'low', [1, 1]);
  handle('den-half', button());
  handle('den-stay', button());
  handle('den-open', button());
  handle('den-done', button());
  handle('den-done', button());
  handle('den-leave', button());
  assert.match(renderDenScreen(state), /雑嚢ヲ改メル[\s\S]*を覚えた！/);
  handle('den-leave', button());
  assert.equal(state.screen, 'base');
});

test('サイコロの音の長さは、絵が止まるまでと同じで、音のファイルは番号と合っている', () => {
  const source = read('tools/sound/dice.py').toString();
  const secOf = (name) => Number(source.match(new RegExp(`^${name} = ([\\d.]+)`, 'm'))[1]) * 1000;
  assert.deepEqual([secOf('FIRST_SEC'), secOf('ROLL_SEC')], [FIRST_MS, ROLL_MS]);
  assert.deepEqual(Object.keys(DICE_SOUNDS), ['roll', 'settle', 'hit', 'grand', 'weak', 'seize', 'pair', 'spill', 'snack']);
  for (const { src } of Object.values(DICE_SOUNDS)) {
    const [path, version] = src.split('?v=');
    assert.equal(createHash('md5').update(read(path)).digest('hex').slice(0, 8), version);
  }
});

test('降りると、総取りの演出も音もなく、助かったと出る。張り替えは、1度使うとボタンが消える', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { state, log, handle } = setup();
  handle('den-enter', button());
  betWith(t, handle, 'low', [3, 4]);
  t.mock.timers.tick(FIRST_MS);
  assert.match(renderDenScreen(state), /den-stay[\s\S]*den-fold[\s\S]*den-switch/);
  handle('den-fold', button());
  t.mock.timers.tick(ROLL_MS - FIRST_MS);
  assert.match(renderDenScreen(state), /降りた[\s\S]*助かった/);
  assert.doesNotMatch(renderDenScreen(state), /dn-fx/);
  assert.equal(log.at(-1), 'settle');
  handle('den-next', button());
  betWith(t, handle, 'low', [5, 6]);
  t.mock.timers.tick(FIRST_MS);
  handle('den-switch', button());
  assert.match(renderDenScreen(state), /dn-row is-high is-bet/);
  t.mock.timers.tick(ROLL_MS);
  handle('den-done', button());
  handle('den-next', button());
  betWith(t, handle, 'low', [5, 6]);
  t.mock.timers.tick(FIRST_MS);
  assert.doesNotMatch(renderDenScreen(state), /den-switch/);
});

test('ゾロ目は、胴元の掛け声のあとに、能力の演出と「揃」の札が続く', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { state, log, handle } = setup();
  handle('den-enter', button());
  betWith(t, handle, 'low', [2, 2]);
  t.mock.timers.tick(FIRST_MS);
  handle('den-stay', button());
  t.mock.timers.tick(ROLL_MS - FIRST_MS);
  assert.match(renderDenScreen(state), /is-call is-pair[\s\S]*揃ったか/);
  t.mock.timers.tick(showMs(state.den.game));
  assert.match(renderDenScreen(state), /dn-fx is-otsu/);
  t.mock.timers.tick(showMs(state.den.game));
  assert.match(renderDenScreen(state), /ゾロ目！[\s\S]*aria-label="揃い、以下"[\s\S]*ツキ\+1/);
  assert.deepEqual(log.slice(-2), ['pair', 'hit']);
});

test('こぼれると、サイコロが丼の外へ出て、出目の札も総取りの演出も出ず、やり直せる', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { state, log, handle } = setup();
  handle('den-enter', button());
  betWith(t, handle, 'low', [3, 4], 0, 0.99);
  t.mock.timers.tick(FIRST_MS);
  assert.doesNotMatch(renderDenScreen(state), /こぼれた|is-spill/); // 選ぶ前には、わからない
  handle('den-stay', button());
  t.mock.timers.tick(ROLL_MS - FIRST_MS);
  assert.match(renderDenScreen(state), /is-spilling[\s\S]*ションベン[\s\S]*拾え/);
  t.mock.timers.tick(showMs(state.den.game));
  assert.match(renderDenScreen(state), /やり直し[\s\S]*士気-2[\s\S]*やり直す/);
  assert.doesNotMatch(renderDenScreen(state), /is-spilling|dn-tags|is-rolled|dn-fx/);
  assert.equal(log.at(-1), 'spill');
});

test('外れは「目なし」。ピンゾロを逆に張ったときは、胴元が惜しいと笑う', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const missWith = (dice) => {
    const { state, handle } = setup();
    handle('den-enter', button());
    betWith(t, handle, 'high', dice);
    ['den-half', 'den-stay', 'den-open'].forEach((action) => handle(action, button()));
    return renderDenScreen(state);
  };
  assert.match(missWith([1, 3]), /目なし<\/b>[\s\S]*目なしだ。次/);
  assert.match(missWith([1, 1]), /惜しいな/);
});

test('雑嚢が空の7は、総取りのあとに狐がつまみ食いし、食べた物を知らせる。2度目は満腹で断る', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { state, log, handle } = setup();
  state.items = [{ id: 'onigiri', qty: 1 }];
  const playSeven = () => {
    betWith(t, handle, 'low', [3, 4]);
    ['den-half', 'den-stay', 'den-open'].forEach((action) => handle(action, button()));
  };
  handle('den-enter', button());
  playSeven();
  assert.match(renderDenScreen(state), /総取リ/);
  assert.doesNotMatch(renderDenScreen(state), /握り飯|塩が/); // 総取りの間は、まだ言わない
  t.mock.timers.tick(showMs(state.den.game));
  assert.match(renderDenScreen(state), /is-snack[\s\S]*塩が、きいておる[\s\S]*自分の握り飯ッス/);
  assert.equal(log.at(-1), 'snack');
  t.mock.timers.tick(showMs(state.den.game));
  assert.match(renderDenScreen(state), /「平田の握り飯」を1つ、食べられた/);
  assert.doesNotMatch(renderDenScreen(state), /塩が/);
  handle('den-next', button());
  playSeven();
  t.mock.timers.tick(showMs(state.den.game));
  assert.match(renderDenScreen(state), /腹いっぱいだ/);
  assert.doesNotMatch(renderDenScreen(state), /is-snack|食べられた/);
});

test('トカゲやネズミしかなければ、狐は断って、隊の食糧を食べる', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { state, handle } = setup();
  state.items = [{ id: 'rat', qty: 1 }];
  handle('den-enter', button());
  betWith(t, handle, 'low', [3, 4]);
  ['den-half', 'den-stay', 'den-open', 'den-done'].forEach((action) => handle(action, button()));
  assert.match(renderDenScreen(state), /dn-ration[\s\S]*それは、いらぬ/);
  handle('den-done', button());
  assert.match(renderDenScreen(state), /隊の食糧-3/);
  assert.deepEqual([state.food, state.items], [47, [{ id: 'rat', qty: 1 }]]);
});

// 雑嚢に能力を持って、5番目に進んだ画面
function atLast(handle, state, bag) {
  handle('den-enter', button());
  state.den = { ...state.den, played: 4, bag, game: { side: 'low', dice: [5, 4], total: 9, isHit: false, abilityId: null, seized: [], isChosen: true, isOpen: true } };
  handle('den-next', button());
}

test('5番目は、狐が大勝負に誘う。賭ける能力を選び、当たると札がめくれて変わる', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { state, log, handle } = setup();
  atLast(handle, state, ['kitsunetsuki', 'free_pass']);
  assert.match(renderDenScreen(state), /狐の大勝負[\s\S]*dn-dare[\s\S]*ひとつ賭けぬか[\s\S]*den-big[\s\S]*den-plain[\s\S]*den-leave/);
  assert.equal(log.at(-1), 'seize');
  handle('den-big', button());
  assert.match(renderDenScreen(state), /data-action="den-stake" data-id="free_pass"/);
  assert.doesNotMatch(renderDenScreen(state), /den-stake" data-id="kitsunetsuki/);
  handle('den-stake', button({ id: 'free_pass' }));
  assert.match(renderDenScreen(state), /is-stake[\s\S]*大勝負！[\s\S]*甲の能力に化ける/);
  betWith(t, handle, 'low', [1, 3]);
  ['den-half', 'den-stay', 'den-open'].forEach((action) => handle(action, button()));
  assert.match(renderDenScreen(state), /is-raise[\s\S]*化かされたわ/);
  assert.equal(log.at(-1), 'grand');
  t.mock.timers.tick(showMs(state.den.game));
  assert.match(renderDenScreen(state), /「木戸御免」が「[^」]+」に化けた！/);
});

test('大勝負に外れると、狐が賭けた能力を食べる', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { state, log, handle } = setup();
  atLast(handle, state, ['free_pass']);
  handle('den-big', button());
  handle('den-stake', button({ id: 'free_pass' }));
  betWith(t, handle, 'high', [1, 1]);
  ['den-half', 'den-stay', 'den-open'].forEach((action) => handle(action, button()));
  assert.match(renderDenScreen(state), /イタダキ[\s\S]*よい味の技だ/);
  assert.equal(log.at(-1), 'snack');
  t.mock.timers.tick(showMs(state.den.game));
  assert.match(renderDenScreen(state), /「木戸御免」を、狐に食べられた[\s\S]*井戸を出る/);
});
