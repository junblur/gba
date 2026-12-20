// 鳴らす部品（audio.js）の試験。偽の AudioContext で、作るタイミング・音の予約・止め方・失敗時の扱いを確かめる。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAudio } from '../js/audio.js';
import { SE } from '../js/sound.js';

// 偽の AudioContext。作られた部品と、呼ばれた操作を記録する。
function makeFake(opts = {}) {
  const log = { created: 0, resumed: 0, suspended: 0, osc: [], noise: [], gains: [], filters: [], masterDisconnects: 0 };
  const param = () => {
    const p = { value: 0, calls: [] };
    p.setValueAtTime = (v, t) => { p.calls.push(['set', v, t]); };
    p.linearRampToValueAtTime = (v, t) => { p.calls.push(['lin', v, t]); };
    p.exponentialRampToValueAtTime = (v, t) => { p.calls.push(['exp', v, t]); };
    return p;
  };
  class Ctx {
    constructor() {
      if (opts.ctorThrows) throw new Error('作れない');
      log.created++; log.ctx = this;
      this.currentTime = 0; this.sampleRate = 22050; this.state = opts.state || 'running';
      this.destination = { id: 'dest' };
    }
    resume() { log.resumed++; if (opts.resumeRejects) return Promise.reject(new Error('x')); this.state = 'running'; return Promise.resolve(); }
    suspend() { log.suspended++; return Promise.resolve(); }
    createGain() {
      const g = { gain: param(), connected: [], disconnect() { if (this === log.master) log.masterDisconnects++; }, connect(n) { this.connected.push(n); } };
      log.gains.push(g);
      if (!log.master && log.gains.length === 1) log.master = g;
      return g;
    }
    createOscillator() {
      if (opts.oscThrows) throw new Error('鳴らせない');
      const o = { type: '', frequency: param(), connect() {}, start(t) { this.started = t; }, stop(t) { this.stopped = t; } };
      log.osc.push(o); return o;
    }
    createBuffer(ch, len, rate) { return { ch, len, rate, getChannelData: () => new Float32Array(len) }; }
    createBufferSource() {
      const s = { buffer: null, loop: false, connect() {}, start(t) { this.started = t; }, stop(t) { this.stopped = t; } };
      log.noise.push(s); return s;
    }
    createBiquadFilter() { const f = { type: '', frequency: param(), Q: { value: 0 }, connect() {} }; log.filters.push(f); return f; }
  }
  return { Ctx, log };
}
function memStorage(initial = {}) {
  const m = { ...initial };
  return { m, getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); } };
}
const KEY = 'haiiro.sound';
const setup = (o = {}, f = {}) => {
  const fake = makeFake(f);
  let ms = 1000;
  const storage = o.storage === undefined ? memStorage() : o.storage;
  const audio = createAudio({ AudioContextCtor: fake.Ctx, storage, storageKey: KEY, now: () => ms, ...o, ...(o.storage === undefined ? { storage } : {}) });
  return { audio, fake, storage, advance: d => { ms += d; } };
};
const noteCount = name => SE[name].length;
const scheduled = log => log.osc.length + log.noise.length;

test('初期状態: 保存値がなければ切。切のうちは AudioContext を作らず、鳴らさない', () => {
  const { audio, fake } = setup();
  assert.equal(audio.isOn(), false);
  assert.equal(audio.unlock(), false);
  assert.equal(audio.play('tap'), 0);
  assert.equal(fake.log.created, 0);
});

test('初期状態: 壊れた保存値は切として扱う。保存値が入ならそのまま入', () => {
  for (const v of ['', 'yes', '2', 'null', '{}']) {
    assert.equal(setup({ storage: memStorage({ [KEY]: v }) }).audio.isOn(), false, `値 ${JSON.stringify(v)}`);
  }
  assert.equal(setup({ storage: memStorage({ [KEY]: '1' }) }).audio.isOn(), true);
});

test('入にする: そのタップの中で AudioContext を作って再開し、保存する。再び入にしても作り直さない', () => {
  const { audio, fake, storage } = setup({}, { state: 'suspended' });
  audio.setOn(true);
  assert.equal(audio.isOn(), true);
  assert.equal(fake.log.created, 1);
  assert.equal(fake.log.resumed, 1, '止まっている状態から再開');
  assert.equal(storage.m[KEY], '1');
  audio.unlock(); audio.setOn(true);
  assert.equal(fake.log.created, 1);
});

test('鳴らす: 音符の数だけ、発振器（またはノイズ）を予約する。名前が未知なら 0 で、何も作らない', () => {
  const { audio, fake } = setup();
  audio.setOn(true);
  const before = scheduled(fake.log);
  assert.equal(audio.play('decide'), noteCount('decide'));
  assert.equal(scheduled(fake.log) - before, noteCount('decide'));
  const n0 = scheduled(fake.log);
  assert.equal(audio.play('nonexistent'), 0);
  assert.equal(audio.play('toString'), 0);
  assert.equal(audio.play(undefined), 0);
  assert.equal(scheduled(fake.log), n0);
});

test('鳴らす: 波形・高さ・開始と終わりの時刻を、音符どおりに設定する。ノイズは帯域フィルタを通す', () => {
  const { audio, fake } = setup();
  audio.setOn(true);
  audio.play('train_fail');             // triangle 330→150, 0.40秒
  const o = fake.log.osc[fake.log.osc.length - 1];
  assert.equal(o.type, 'triangle');
  assert.deepEqual(o.frequency.calls[0].slice(0, 2), ['set', 330]);
  assert.deepEqual(o.frequency.calls[1].slice(0, 2), ['exp', 150]);
  assert.ok(o.stopped > o.started + 0.39);
  audio.play('whiff');                  // noise 1600→300
  const f = fake.log.filters[fake.log.filters.length - 1];
  assert.equal(f.type, 'bandpass');
  assert.deepEqual(f.frequency.calls[0].slice(0, 2), ['set', 1600]);
  assert.deepEqual(f.frequency.calls[1].slice(0, 2), ['exp', 300]);
  const s = fake.log.noise[fake.log.noise.length - 1];
  assert.ok(s.buffer && s.loop === true);
});

test('連打: 同じ音は、短い間隔では重ねない。間隔をあければ鳴る。別の音は重ねられる', () => {
  const { audio, advance } = setup({ minGapMs: 60 });
  audio.setOn(true);
  assert.equal(audio.play('tap'), 1);
  assert.equal(audio.play('tap'), 0, '同時');
  advance(30);
  assert.equal(audio.play('tap'), 0, '30ms後');
  assert.equal(audio.play('decide'), 2, '別の音');
  advance(100);
  assert.equal(audio.play('tap'), 1, '100ms後');
});

test('連打: 同時に鳴る音符の数に上限があり、溜まり続けない。時間がたてば、また鳴る', () => {
  const { audio, fake } = setup({ maxVoices: 6, minGapMs: 0 });
  audio.setOn(true);
  let total = 0;
  for (let i = 0; i < 50; i++) total += audio.play('decide');     // 同じ時刻（currentTime は 0 のまま）
  assert.ok(total <= 6, `予約された音符 ${total}`);
  assert.ok(scheduled(fake.log) <= 6 + 1);
  fake.log.ctx.currentTime = 10;           // AudioContext の時計を進める（予約した音が鳴り終わる）
  assert.ok(audio.play('decide') > 0, '時間がたてば、また鳴る');
});

test('止める: stop() で、予約済みの音をすべて切る（出力をつなぎ直す）。そのあとも、新しい音は鳴る', () => {
  const { audio, fake } = setup({ minGapMs: 0 });
  audio.setOn(true);
  audio.play('win');
  const oldMaster = fake.log.master;
  audio.stop();
  assert.equal(fake.log.masterDisconnects, 1, '古い出力を切り離した');
  assert.equal(audio.play('tap'), 1, '止めたあとも鳴る');
  const lastGain = fake.log.gains[fake.log.gains.length - 1];
  assert.notEqual(lastGain.connected[0], oldMaster, '新しい音は、新しい出力につながる');
});

test('切にする: 鳴っている音を止め、保存する。切のあとは鳴らない', () => {
  const { audio, fake, storage } = setup({ minGapMs: 0 });
  audio.setOn(true); audio.play('win');
  audio.setOn(false);
  assert.equal(audio.isOn(), false);
  assert.equal(storage.m[KEY], '0');
  assert.equal(fake.log.masterDisconnects, 1);
  assert.equal(audio.play('tap'), 0);
});

test('裏に回る: suspend() で AudioContext を止め、音も切る。戻っても勝手には鳴らさず（再生の合図でも再開しない）、次の unlock() で再開', () => {
  const { audio, fake } = setup({ minGapMs: 0 });
  audio.setOn(true); audio.play('tap');
  audio.suspend();
  assert.equal(fake.log.suspended, 1);
  assert.equal(fake.log.masterDisconnects, 1, '予約済みの音も切った');
  const resumed = fake.log.resumed, before = scheduled(fake.log);
  assert.equal(audio.play('tap'), 0, 'タップなしでは鳴らさない');
  assert.equal(audio.play('homerun'), 0);
  assert.equal(scheduled(fake.log), before);
  assert.equal(fake.log.resumed, resumed, 'play では再開しない');
  assert.equal(audio.isOn(), true, '設定は入のまま');
  audio.unlock();
  assert.equal(fake.log.resumed, resumed + 1, '次のタップで再開');
  assert.equal(audio.play('tap'), 1, '再開後は鳴る');
});

test('裏に回る: まだ AudioContext を作っていなくても、suspend() のあとは、タップ（unlock・setOn）まで鳴らさない', () => {
  const { audio, fake } = setup({ storage: memStorage({ [KEY]: '1' }) });
  audio.suspend();
  assert.equal(audio.play('tap'), 0);
  assert.equal(fake.log.created, 0);
  audio.setOn(true);                       // 音のボタン（タップ）
  assert.equal(audio.play('tap'), 1);
});

test('失敗しても止まらない: AudioContext を作れない／発振器が作れない／再開が拒否される／保存先が例外', () => {
  const a = setup({}, { ctorThrows: true }).audio;
  assert.doesNotThrow(() => a.setOn(true));
  assert.equal(a.play('tap'), 0);
  assert.equal(a.isOn(), true, '設定は入のまま（鳴らせないだけ）');

  const b = setup({}, { oscThrows: true }).audio;
  b.setOn(true);
  assert.doesNotThrow(() => b.play('tap'));
  assert.equal(b.play('tap'), 0);

  const c = setup({}, { state: 'suspended', resumeRejects: true }).audio;
  assert.doesNotThrow(() => { c.setOn(true); c.play('tap'); });

  const bad = { getItem() { throw new Error('読めない'); }, setItem() { throw new Error('書けない'); } };
  const d = setup({ storage: bad }).audio;
  assert.equal(d.isOn(), false);
  assert.doesNotThrow(() => d.setOn(true));
  assert.equal(d.isOn(), true);
  assert.doesNotThrow(() => d.setOn(false));

  const e = createAudio({ AudioContextCtor: null, storage: null });
  assert.doesNotThrow(() => { e.setOn(true); e.play('tap'); e.stop(); e.suspend(); });
  assert.equal(e.play('tap'), 0);
});

test('止まっている／割り込まれた AudioContext（iPhoneの interrupted）は、鳴らす前に再開を試みる', () => {
  const { audio, fake } = setup({}, { state: 'interrupted' });
  audio.setOn(true);
  const r = fake.log.resumed;
  audio.play('tap');
  assert.ok(fake.log.resumed >= r, '再開を試みた');
  assert.ok(fake.log.resumed >= 1);
});
