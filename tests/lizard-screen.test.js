// 闇競蜥蜴の画面と操作。レースを流す部品だけは、止まったままの物に替える
import assert from 'node:assert/strict';
import test from 'node:test';
import { createHeroAndTeam } from '../js/flow.js';
import { createBlankState } from '../js/save_store.js';
import { renderBaseScreen } from '../js/ui.js';
import { createLizardDesk } from '../js/ui_lizard.js';

function setup(extra = {}) {
  let state = { ...createBlankState(), screen: 'base', front: 'south', tourWeeksLeft: 4, week: 10, pyo: 9, team: createHeroAndTeam('<b>前田', '遊'), eventFlags: { hasMetLizard: true }, ...extra };
  let time = 0;
  let saved = '';
  let canRush = true;
  let bout = null;
  const createDesk = () => createLizardDesk({
    getState: () => state, now: () => time, sound: { playLizard() {} },
    commit() { saved = JSON.stringify(state); desk.sync(state); },
    createPlayer: () => ({ play(next) { bout = next; }, stop() { bout = null; }, isPlaying: () => bout !== null, canRush: () => canRush }),
  });
  let desk = createDesk();
  return {
    get state() { return state; }, get bout() { return bout; },
    html: () => desk.render(state),
    press: (action, dataset = {}) => desk.handle(action, { dataset }),
    wait: () => { time += 1000; },
    lockRush: (isLocked) => { canRush = !isLocked; },
    reload() { state = JSON.parse(saved); bout = null; desk = createDesk(); desk.sync(state); },
  };
}
const bet = (game, { stake = '1', nen = 'late' } = {}) => {
  game.press('lizard-open');
  game.press('lizard-pick', { id: '2' });
  game.press('lizard-nen-open');
  game.press('lizard-stake', { id: stake });
  game.press('lizard-nen', { id: nen });
  game.press('lizard-go');
};

test('「競」のボタンは南方の拠点だけに出て、3レースを終えると押せない', () => {
  const { state } = setup();
  assert.match(renderBaseScreen(state), /tile-lizard[^>]*data-action="lizard-enter"/);
  assert.doesNotMatch(renderBaseScreen({ ...state, front: 'west' }), /lizard-enter/);
  assert.match(renderBaseScreen({ ...state, lizard: { seed: 1, race: 3, winners: [], bet: null } }), /data-action="lizard-enter"[^>]*disabled/);
});

test('はじめては会話から。主人公の名前は、そのまま文字として出る。最後まで読むと番組へ', () => {
  const game = setup({ eventFlags: {} });
  game.press('lizard-enter');
  assert.match(game.html(), /飯は食ったのか/);
  for (let n = 0; n < 7; n += 1) game.press('lizard-next');
  assert.match(game.html(), /&lt;b&gt;前田/);
  assert.doesNotMatch(game.html(), /<b>前田/);
  game.press('lizard-skip');
  assert.match(game.html(), /番組/);
  assert.equal(game.state.eventFlags.hasMetLizard, true);
});

test('賭けて走り、とばすと着順が出る。直後の連打では進まない', () => {
  const game = setup();
  game.press('lizard-enter');
  bet(game, { stake: '4' });
  assert.deepEqual([game.state.pyo, game.state.lizard.bet.stake, Boolean(game.bout)], [5, 4, true]);
  game.lockRush(true);
  game.press('pad-a');
  assert.ok(game.state.lizard.bet, '発走の2度押しでは、とばさない');
  game.lockRush(false);
  game.press('lizard-rush');
  assert.match(game.html(), /着順確定/);
  game.press('lizard-open');
  assert.match(game.html(), /着順確定/);
  game.wait();
  game.press('lizard-open');
  assert.match(game.html(), /不眠記念/);
});

test('レースの途中で閉じても、賭けは残り、同じレースを始めから見直す', () => {
  const game = setup();
  game.press('lizard-enter');
  bet(game, { stake: '5' });
  const { order } = game.bout.run;
  game.reload();
  assert.deepEqual(game.bout.run.order, order);
  assert.equal(game.state.pyo, 4);
  game.press('lizard-rush');
  assert.equal(game.state.lizard.race, 1);
  game.reload();
  assert.match(game.html(), /番組/);
});

test('掛け金は手持ちまで。0ピョーなら見物だけ', () => {
  const poor = setup({ pyo: 2 });
  poor.press('lizard-enter');
  bet(poor, { stake: '5' });
  assert.deepEqual([poor.state.pyo, poor.state.lizard.bet.stake], [0, 2]);
  const none = setup({ pyo: 0, pyoPending: 8 });
  none.press('lizard-enter');
  none.press('lizard-open');
  none.press('lizard-pick', { id: '1' });
  assert.doesNotMatch(none.html(), /is-picked/);
  none.press('lizard-watch');
  none.press('lizard-rush');
  assert.match(none.html(), /見物/);
  assert.equal(none.state.pyo, 0);
});

test('十字キーとA・Bだけで、賭けて帰れる', () => {
  const game = setup();
  const pad = (...dirs) => dirs.forEach((dir) => (dir === 'a' || dir === 'b' ? game.press(`pad-${dir}`) : game.press('pad-dir', { dir })));
  game.press('lizard-enter');
  pad('a', 'up', 'a'); // 出走表を見る → 六枠を選ぶ
  assert.match(game.html(), /is-picked is-cursor/);
  pad('down', 'a'); // 念じへ
  assert.match(game.html(), /念じ方を、1つ選べ/);
  pad('up', 'right', 'a', 'down', 'a'); // 無心 → 発走
  assert.deepEqual(game.state.lizard.bet, { type: 'win', picks: [5], stake: 1, nen: 'none' });
  pad('b');
  game.wait();
  pad('b'); // 帰る → 途中で帰る会話
  assert.match(game.html(), /待つのも競走/);
  pad('b');
  assert.equal(game.state.screen, 'base');
});

test('三レースを終えると島崎が我に返り、拠点へ戻る', () => {
  const game = setup();
  game.press('lizard-enter');
  for (let n = 0; n < 3; n += 1) { bet(game); game.press('lizard-rush'); game.wait(); }
  assert.match(game.html(), /三レース終わり/);
  game.press('lizard-leave');
  assert.match(game.html(), /空き缶が鳴った/);
  game.press('lizard-skip');
  assert.equal(game.state.screen, 'base');
  game.press('lizard-enter');
  assert.equal(game.state.screen, 'base');
});
