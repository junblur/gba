// 全打席の効果音の合図を、本物の audio.js に流して、1倍速・2倍速でも落ちずに鳴るか確かめる。
// 同時に鳴る音符の上限（maxVoices）や、同じ音の最小間隔（minGapMs）に当たって、音が抜けないことを見る。
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTimeline } from '../js/timeline.js';
import { createAudio } from '../js/audio.js';
import { createGame, stepPlateAppearance } from '../js/match.js';
import { createRng } from '../js/rng.js';
import { createOwnTeam, createOpponentTeam } from '../js/data.js';

function fullLog(seed) {
  const g = createGame(createOwnTeam(), createOpponentTeam());
  const rng = createRng(seed);
  while (!g.done) stepPlateAppearance(g, rng);
  return g.log;
}

// 時計つきの偽の AudioContext。時刻は試験が動かす（秒）
function clockedCtx() {
  const clock = { t: 0 };
  const param = () => ({ setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, value: 0 });
  class Ctx {
    constructor() { this.destination = {}; this.sampleRate = 22050; this.state = 'running'; }
    get currentTime() { return clock.t; }
    resume() { return Promise.resolve(); }
    suspend() { return Promise.resolve(); }
    createGain() { return { gain: param(), connect() {}, disconnect() {} }; }
    createOscillator() { return { type: '', frequency: param(), connect() {}, start() {}, stop() {} }; }
    createBuffer(c, len) { return { getChannelData: () => new Float32Array(len) }; }
    createBufferSource() { return { connect() {}, start() {}, stop() {} }; }
    createBiquadFilter() { return { type: '', frequency: param(), Q: { value: 0 }, connect() {} }; }
  }
  return { Ctx, clock };
}

for (const speed of [1, 2]) {
  test(`${speed}倍速: 全打席の合図が、1つも落ちずに鳴る（20試合分）`, () => {
    for (let seed = 1; seed <= 20; seed++) {
      const tl = buildTimeline(fullLog(seed), { away: '自軍', home: '相手' });
      const { Ctx, clock } = clockedCtx();
      const store = {};
      const audio = createAudio({
        AudioContextCtor: Ctx, storage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } },
        now: () => clock.t * 1000,
      });
      audio.setOn(true);
      const dropped = [];
      for (const c of tl.cues) {
        clock.t = c.t / speed;                      // 実際の時間（速くすると、合図の間隔が縮む）
        if (audio.play(c.name) === 0) dropped.push(`${c.name}@${(c.t / speed).toFixed(2)}`);
      }
      assert.deepEqual(dropped, [], `seed ${seed}`);
    }
  });
}
