// 効果音の画面への組み込み（ui.js）の試験。偽の sound（呼ばれた操作を記録する）と偽の makeReplay を使う。
import test from 'node:test';
import assert from 'node:assert/strict';
import { setupUi, samplePersisted } from './helpers.js';

// 偽の sound。audio.js と同じ口（isOn / setOn / unlock / play / stop / suspend）。呼ばれた順を calls に残す。
function fakeSound({ on = false, throwOn = null } = {}) {
  const calls = [];
  const s = {
    calls, on,
    isOn: () => s.on,
    setOn(v) { calls.push(['setOn', v]); if (throwOn === 'setOn') throw new Error('x'); s.on = !!v; },
    unlock() { calls.push(['unlock']); if (throwOn === 'unlock') throw new Error('x'); return s.on; },
    play(n) { calls.push(['play', n]); if (throwOn === 'play') throw new Error('x'); return 1; },
    stop() { calls.push(['stop']); if (throwOn === 'stop') throw new Error('x'); },
    suspend() { calls.push(['suspend']); },
  };
  s.names = () => calls.filter(c => c[0] === 'play').map(c => c[1]);
  s.reset = () => { calls.length = 0; };
  return s;
}
function fakeMaker({ throwOnStart = false } = {}) {
  const made = [];
  const make = args => {
    const r = { args, skipped: 0, speeds: [] };
    r.start = () => { if (throwOnStart) throw new Error('始められない'); };
    r.skip = () => { r.skipped++; args.onDone(); };
    r.stop = () => {};
    r.setSpeed = n => { r.speeds.push(n); };
    r.redraw = () => {};
    made.push(r);
    return r;
  };
  return { make, made };
}
const TRAIN_SE = { great: 'train_great', good: 'train_ok', fail: 'train_fail' };
const JINGLE = { away: 'win', home: 'lose', draw: 'draw' };

test('音の部品を渡さないときは、音のボタンを出さない（これまでの画面のまま）', () => {
  const ctx = setupUi();
  assert.doesNotMatch(ctx.root.innerHTML, /data-ui="sound"/);
  ctx.steps('START');
  assert.doesNotMatch(ctx.root.innerHTML, /data-ui="sound"/);
});

test('音のボタン: どの画面にも出る。切のときは「音：切」、入のときは「音：入」', () => {
  for (const on of [false, true]) {
    const sound = fakeSound({ on });
    const { make } = fakeMaker();
    const ctx = setupUi({ sound, makeReplay: make });
    const label = on ? '音：入' : '音：切';
    const check = where => {
      const html = ctx.root.innerHTML;
      assert.match(html, /data-ui="sound"/, `${where}にボタン`);
      assert.ok(html.includes(`>${label}</button>`), `${where}の文字 ${label}`);
    };
    check('タイトル');
    ctx.steps('START'); check('練習');
    ctx.steps(['TRAIN', 'batting']); check('練習の結果');
    ctx.steps('PLAY'); check('再生');
    ctx.root.tapUi('skip'); check('試合の結果');
  }
});

test('音のボタンの位置: 場面の窓より後ろ、保存の失敗を出す場所より前（窓は画面の端まで広げるので、先頭には置かない）', () => {
  const ctx = setupUi({ sound: fakeSound(), makeReplay: fakeMaker().make });
  ctx.steps('START');
  const h = ctx.root.innerHTML;
  const at = s => h.indexOf(s);
  assert.ok(at('class="scene-wrap"') >= 0 && at('class="scene-wrap"') < at('data-ui="sound"'));
  assert.ok(at('data-ui="sound"') < at('id="save-status"'));
  assert.ok(at('data-ui="sound"') < at('class="actions"'), 'ボタン群（下に固定）の外');
  assert.equal((h.match(/data-ui="sound"/g) || []).length, 1);
});

test('音のボタン: 押すと入／切が変わり、文字が変わる。入にするときは、そのタップの中で setOn(true) を呼ぶ', () => {
  const sound = fakeSound();
  const ctx = setupUi({ sound });
  ctx.advance(500);
  const b1 = ctx.root.tapUi('sound');
  assert.deepEqual(sound.calls.slice(0, 2), [['setOn', true], ['play', 'tap']], '入にして、確認の音を鳴らす');
  assert.equal(sound.isOn(), true);
  assert.equal(b1.textContent, '音：入');
  sound.reset(); ctx.advance(500);
  const b2 = ctx.root.tapUi('sound');
  assert.deepEqual(sound.calls, [['setOn', false]], '切にするときは、鳴らさない');
  assert.equal(b2.textContent, '音：切');
});

test('音のボタン: 画面は描き直さない。再生中に押しても、再生は作り直されず、画面もそのまま', () => {
  const sound = fakeSound();
  const { make, made } = fakeMaker();
  const ctx = setupUi({ sound, makeReplay: make });
  ctx.steps('START', ['TRAIN', 'batting'], 'PLAY');
  const html = ctx.root.innerHTML;
  ctx.root.tapUi('sound');
  assert.equal(ctx.root.innerHTML, html);
  assert.equal(made.length, 1);
  assert.equal(sound.isOn(), true);
});

test('操作の音: はじめる・つづきから・試合へは「決定」、そのほかのボタンは「タップ」', () => {
  const sound = fakeSound({ on: true });
  const ctx = setupUi({ sound });
  ctx.steps('START');
  assert.deepEqual(sound.names(), ['decide']);
  sound.reset(); ctx.steps('TITLE');
  assert.deepEqual(sound.names(), ['tap']);
  sound.reset(); ctx.steps('CONTINUE');
  assert.deepEqual(sound.names(), ['decide'], 'つづきから');
  sound.reset(); ctx.steps(['TRAIN', 'batting'], 'PLAY');
  sound.reset(); ctx.steps('NEXT');
  assert.deepEqual(sound.names(), ['tap']);
});

test('つづきから: 結果の画面に戻っても、結果の音は鳴らさない（開いた直後に勝敗の音が鳴らないように）', () => {
  const sound = fakeSound({ on: true });
  const ctx = setupUi({ sound, persisted: samplePersisted('match') });
  ctx.steps('CONTINUE');
  assert.equal(ctx.flow.getView().screen, 'match');
  assert.deepEqual(sound.names(), ['decide']);
});

test('練習の結果: 練習の結果に合う音を1つだけ鳴らす（決定の音は重ねない）', () => {
  const seen = new Set();
  for (let seed = 1; seed < 80 && seen.size < 3; seed++) {
    const sound = fakeSound({ on: true });
    const ctx = setupUi({ sound, seed });
    ctx.steps('START'); sound.reset();
    ctx.steps(['TRAIN', 'batting']);
    const id = ctx.flow.getView().trained.resultId;
    assert.deepEqual(sound.names(), [TRAIN_SE[id]], `seed ${seed} ${id}`);
    seen.add(id);
  }
  assert.equal(seen.size, 3, 'great・good・fail の3通りとも確かめた');
});

test('試合の結果（再生なし）: 勝ち・負け・引き分けに合う音を、結果の画面に変わったときに1つ鳴らす', () => {
  const seen = new Set();
  for (let seed = 1; seed < 300 && seen.size < 3; seed++) {
    const sound = fakeSound({ on: true });
    const ctx = setupUi({ sound, seed });                  // makeReplay なし → 再生を飛ばして結果の画面
    ctx.steps('START', ['TRAIN', 'batting']); sound.reset();
    ctx.steps('PLAY');
    const w = ctx.flow.getView().match.winner;
    assert.deepEqual(sound.names(), [JINGLE[w]], `seed ${seed} ${w}`);
    seen.add(w);
  }
  assert.ok(seen.has('away') && seen.has('home'), '勝ちと負けは確かめた');
});

test('動きを減らす設定: 再生を飛ばして結果の画面になるので、結果の音を鳴らす', () => {
  const sound = fakeSound({ on: true });
  const { make, made } = fakeMaker();
  const ctx = setupUi({ sound, makeReplay: make, reduceMotion: true });
  ctx.steps('START', ['TRAIN', 'batting']); sound.reset();
  ctx.steps('PLAY');
  assert.equal(made.length, 0);
  assert.deepEqual(sound.names(), [JINGLE[ctx.flow.getView().match.winner]]);
});

test('再生中: 試合へのタップは「決定」だけ。再生の合図（onCue）の音を、その場で鳴らす', () => {
  const sound = fakeSound({ on: true });
  const { make, made } = fakeMaker();
  const ctx = setupUi({ sound, makeReplay: make });
  ctx.steps('START', ['TRAIN', 'batting']); sound.reset();
  ctx.steps('PLAY');
  assert.deepEqual(sound.names(), ['decide']);
  assert.equal(typeof made[0].args.onCue, 'function');
  sound.reset();
  made[0].args.onCue('pitch'); made[0].args.onCue('hit'); made[0].args.onCue('score');
  assert.deepEqual(sound.names(), ['pitch', 'hit', 'score']);
});

test('再生が終わる: 結果の音を鳴らす。そのあとに遅れて来る合図は、鳴らさない', () => {
  const sound = fakeSound({ on: true });
  const { make, made } = fakeMaker();
  const ctx = setupUi({ sound, makeReplay: make });
  ctx.steps('START', ['TRAIN', 'batting'], 'PLAY'); sound.reset();
  made[0].args.onDone();
  assert.equal(ctx.flow.getView().replayPending, false);
  assert.deepEqual(sound.names(), [JINGLE[ctx.flow.getView().match.winner]]);
  sound.reset();
  made[0].args.onCue('hit'); made[0].args.onCue('homerun');
  made[0].args.onDone();
  assert.deepEqual(sound.names(), [], '終わった再生からの合図・終了は無視');
});

test('とばす: タップで再開してから、鳴っている音を止める。そのあとで結果の音を1つ鳴らす（残った音は出さない）', () => {
  const sound = fakeSound({ on: true });
  const { make, made } = fakeMaker();
  const ctx = setupUi({ sound, makeReplay: make });
  ctx.steps('START', ['TRAIN', 'batting'], 'PLAY');
  made[0].args.onCue('pitch');
  sound.reset(); ctx.advance(500);
  ctx.root.tapUi('skip');
  const order = sound.calls.map(c => c[0] === 'play' ? c[1] : c[0]);
  assert.deepEqual(order, ['unlock', 'stop', JINGLE[ctx.flow.getView().match.winner]]);
  sound.reset();
  made[0].args.onCue('hit');
  assert.deepEqual(sound.calls, [], 'とばしたあとに来た合図は鳴らさない');
});

test('再生を始められなかったとき: 結果の画面になり、結果の音を（二重にせず）1つだけ鳴らす', () => {
  const sound = fakeSound({ on: true });
  const { make } = fakeMaker({ throwOnStart: true });
  const ctx = setupUi({ sound, makeReplay: make });
  ctx.steps('START', ['TRAIN', 'batting']); sound.reset();
  ctx.steps('PLAY');
  assert.equal(ctx.flow.getView().replayPending, false);
  assert.deepEqual(sound.names(), [JINGLE[ctx.flow.getView().match.winner]]);
});

test('2倍速のボタン: タップの音だけ。再生のコマの進みには関わらない', () => {
  const sound = fakeSound({ on: true });
  const { make, made } = fakeMaker();
  const ctx = setupUi({ sound, makeReplay: make });
  ctx.steps('START', ['TRAIN', 'batting'], 'PLAY'); sound.reset(); ctx.advance(500);
  ctx.root.tapUi('speed');
  assert.deepEqual(made[0].speeds, [2]);
  assert.deepEqual(sound.names(), ['tap']);
});

test('タップで再開: 受け付けたタップは、音を鳴らす前に unlock を呼ぶ。再生の合図（onCue）は呼ばない（裏に回ったあと、勝手に再開しない）', () => {
  const sound = fakeSound({ on: true });
  const { make, made } = fakeMaker();
  const ctx = setupUi({ sound, makeReplay: make });
  ctx.steps('START');
  assert.deepEqual(sound.calls.slice(0, 2), [['unlock'], ['play', 'decide']]);
  ctx.steps(['TRAIN', 'batting'], 'PLAY'); sound.reset();
  made[0].args.onCue('pitch'); made[0].args.onCue('hit');
  assert.deepEqual(sound.calls, [['play', 'pitch'], ['play', 'hit']], '合図では unlock しない');
  ctx.advance(500); sound.reset();
  ctx.root.tapUi('speed');
  assert.deepEqual(sound.calls, [['unlock'], ['play', 'tap']], '2倍速のタップ');
  ctx.advance(500); sound.reset();
  ctx.root.tapUi('skip');
  assert.deepEqual(sound.calls[0], ['unlock'], 'とばすのタップ');
});

test('受け付けなかったタップ（連打ロック中）では、鳴らさない', () => {
  const sound = fakeSound({ on: true });
  const ctx = setupUi({ sound });
  ctx.root.tap('START');             // 受け付けられ、400ms は次のタップを受け付けない
  sound.reset();
  ctx.root.tap('TITLE');             // 同じ時刻のタップ → ロック中
  assert.deepEqual(sound.calls, []);
  assert.equal(ctx.flow.getView().screen, 'training');
});

test('音の部品が例外を出しても、画面と操作は止まらない', () => {
  for (const throwOn of ['play', 'setOn', 'stop']) {
    const sound = fakeSound({ on: true, throwOn });
    const { make, made } = fakeMaker();
    const ctx = setupUi({ sound, makeReplay: make });
    assert.doesNotThrow(() => ctx.steps('START', ['TRAIN', 'batting'], 'PLAY'), `操作 ${throwOn}`);
    assert.doesNotThrow(() => made[0].args.onCue('hit'), `合図 ${throwOn}`);
    ctx.advance(500);
    assert.doesNotThrow(() => ctx.root.tapUi('sound'), `ボタン ${throwOn}`);
    ctx.advance(500);
    assert.doesNotThrow(() => ctx.root.tapUi('skip'), `とばす ${throwOn}`);
    assert.equal(ctx.flow.getView().screen, 'match');
    assert.equal(ctx.flow.getView().replayPending, false);
  }
});
