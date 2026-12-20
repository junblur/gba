// 効果音を鳴らす部品。Web Audio の AudioContext は、画面のタップの中で作る（iPhoneの制約）。
// 音の中身は sound.js。ここは「入／切の設定」「作る・再開する」「音符を予約する」「止める」だけを持つ。
// どこかが失敗しても、例外を外に出さない（音が鳴らないだけで、画面と操作は止めない）。
//
// createAudio({ AudioContextCtor, storage, storageKey, maxVoices, minGapMs, now })
//   isOn()         入なら true。保存値がなければ、または壊れていれば切
//   setOn(on)      入／切を変えて保存する。入にするときは unlock も行う（タップの中で呼ぶこと）。切にすると鳴っている音を止める
//   unlock()       入のとき、AudioContext を（なければ）作り、止まっていれば再開する。タップの中で呼ぶ。使える状態なら true
//   play(name)     効果音を鳴らす。予約した音符の数を返す（切・未知の名前・連打・上限超え・失敗なら 0）
//   stop()         予約済みの音をすべて切る
//   suspend()      止める＋ AudioContext も止める（アプリが裏に回ったとき）。戻っても、再生の合図などでは鳴らさず、次の unlock／setOn（タップ）で再開する
import { SE } from './sound.js';

const ON = '1', OFF = '0';
const LEAD = 0.01;            // 予約の先頭の、わずかな余裕（秒）
const MASTER_VOLUME = 0.8;

export function createAudio({
  AudioContextCtor = null, storage = null, storageKey = 'haiiro.sound',
  maxVoices = 24, minGapMs = 60, now = () => Date.now(),
} = {}) {
  let on = false;
  try { on = !!storage && storage.getItem(storageKey) === ON; } catch { on = false; }

  let ctx = null, master = null, noiseBuf = null, failed = false, needResume = false, suspended = false;
  let voices = [];                    // 予約した音符の、終わる時刻（AudioContext の時計）
  const lastPlayed = new Map();       // 音の名前 → 最後に鳴らした時刻（now の時計）

  const save = () => { try { if (storage) storage.setItem(storageKey, on ? ON : OFF); } catch { /* 保存できなくても動く */ } };
  const tryResume = () => {
    try {
      if (ctx && ctx.state !== 'closed' && (needResume || ctx.state !== 'running')) {
        needResume = false;
        const p = ctx.resume();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }
    } catch { /* 再開できなくても続ける */ }
  };

  const makeMaster = () => {
    master = ctx.createGain();
    master.gain.value = MASTER_VOLUME;
    master.connect(ctx.destination);
  };

  // 入のときだけ、AudioContext を作る。作れなければ、以後は作り直さない（毎回の例外を避ける）
  function ensure() {
    if (!on || failed) return false;
    if (!ctx) {
      try {
        const Ctor = AudioContextCtor || (typeof globalThis !== 'undefined' ? (globalThis.AudioContext || globalThis.webkitAudioContext) : null);
        if (!Ctor) { failed = true; return false; }
        ctx = new Ctor();
        makeMaster();
        // iPhone で出力を目覚めさせる、無音の1サンプル
        const b = ctx.createBuffer(1, 1, 22050);
        const s = ctx.createBufferSource();
        s.buffer = b; s.connect(ctx.destination); s.start(0);
      } catch {
        ctx = null; master = null; failed = true;
        return false;
      }
    }
    tryResume();
    return true;
  }

  function noiseBuffer() {
    if (!noiseBuf) {
      const len = Math.floor(ctx.sampleRate * 0.5);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      let x = 12345;                                  // 自前の乱数（試験で毎回同じ音になるように）
      for (let i = 0; i < len; i++) { x = (x * 1664525 + 1013904223) >>> 0; d[i] = (x / 4294967296) * 2 - 1; }
    }
    return noiseBuf;
  }

  function schedule(note, t0) {
    const t = t0 + note.at, end = t + note.dur;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(note.vol, t + Math.min(0.005, note.dur / 2));
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    g.connect(master);
    const f1 = note.f1 === undefined ? note.f0 : note.f1;
    if (note.wave === 'noise') {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer(); src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass'; filter.Q.value = 1.2;
      filter.frequency.setValueAtTime(note.f0, t);
      if (f1 !== note.f0) filter.frequency.exponentialRampToValueAtTime(f1, end);
      src.connect(filter); filter.connect(g);
      src.start(t); src.stop(end + 0.02);
    } else {
      const osc = ctx.createOscillator();
      osc.type = note.wave;
      osc.frequency.setValueAtTime(note.f0, t);
      if (f1 !== note.f0) osc.frequency.exponentialRampToValueAtTime(f1, end);
      osc.connect(g);
      osc.start(t); osc.stop(end + 0.02);
    }
    return end;
  }

  const api = {
    isOn: () => on,

    setOn(next) {
      on = !!next;
      save();
      if (on) { suspended = false; ensure(); } else api.stop();
    },

    // タップの中で呼ぶ。裏に回って止めた状態を解いて、再開する
    unlock() { suspended = false; return ensure(); },

    play(name) {
      if (typeof name !== 'string' || !Object.prototype.hasOwnProperty.call(SE, name)) return 0;
      if (suspended) return 0;          // 裏に回ったあとは、次のタップ（unlock）まで鳴らさない
      if (!ensure()) return 0;
      const nowMs = now();
      const last = lastPlayed.get(name);
      if (last !== undefined && nowMs - last < minGapMs) return 0;
      const notes = SE[name];
      const clock = ctx.currentTime;
      voices = voices.filter(end => end > clock);
      if (voices.length + notes.length > maxVoices) return 0;
      try {
        const t0 = clock + LEAD;
        const ends = notes.map(n => schedule(n, t0));
        voices.push(...ends);
        lastPlayed.set(name, nowMs);
        return notes.length;
      } catch {
        return 0;
      }
    },

    stop() {
      voices = [];
      if (!ctx || !master) return;
      try {
        master.disconnect();
        makeMaster();
      } catch { /* 止められなくても続ける */ }
    },

    suspend() {
      suspended = true;
      api.stop();
      try {
        if (ctx && ctx.state === 'running') {
          needResume = true;                      // suspend の完了を待たずに、次のタップで再開する
          const p = ctx.suspend();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        }
      } catch { /* 止められなくても続ける */ }
    },
  };
  return api;
}
