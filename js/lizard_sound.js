// 闇競蜥蜴の音。録音は使わず、その場で計算して鳴らす（ファンファーレ・足音・空き缶・念じ・当たり外れ）
const LEVEL = 0.5;
const CAN_PARTIALS = [[1, 0.5], [1.63, 0.34], [2.41, 0.26], [3.77, 0.16]]; // 空き缶らしい、そろわない響き
const FANFARE = [[392, 0, 0.14], [392, 0.16, 0.08], [440, 0.26, 0.14], [523, 0.42, 0.26], [494, 0.72, 0.12], [587, 0.86, 0.12], [523, 1.0, 0.12], [659, 1.16, 0.5]];

export function createLizardSound({ context, output }) {
  const main = context.createGain();
  main.gain.value = LEVEL;
  main.connect(output);
  const createBus = () => { const bus = context.createGain(); bus.connect(main); return bus; };
  let race = null; // レースの音だけの線。鳴らすときに作り、とばしたときに、まとめて切る

  function tone(freq, { at = 0, length = 0.12, type = 'square', gain = 0.12, bus = 'main', bend = 1 } = {}) {
    const start = context.currentTime + at;
    const wave = context.createOscillator();
    const amp = context.createGain();
    wave.type = type;
    wave.frequency.setValueAtTime(freq, start);
    if (bend !== 1) wave.frequency.exponentialRampToValueAtTime(freq * bend, start + length);
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.linearRampToValueAtTime(gain, start + 0.006);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + length);
    wave.connect(amp);
    amp.connect(bus === 'race' ? (race ??= createBus()) : main);
    wave.start(start);
    wave.stop(start + length + 0.03);
  }
  const canHit = (gain = 0.3, base = 860, at = 0) => CAN_PARTIALS.forEach(([ratio, share]) => tone(base * ratio, { at, length: 0.34 / ratio ** 0.4, type: 'triangle', gain: gain * share, bus: 'race' }));
  const sounds = {
    pick: () => { tone(520, { length: 0.05, gain: 0.08 }); tone(780, { at: 0.05, length: 0.07, gain: 0.08 }); },
    talkCan: () => canHit(0.5, 780),
    fanfare: () => FANFARE.forEach(([freq, at, length]) => { tone(freq, { at, length, gain: 0.1, bus: 'race' }); tone(freq / 2, { at, length, gain: 0.08, type: 'triangle', bus: 'race' }); }),
    start: () => { canHit(0.5, 1040); canHit(0.4, 1040, 0.09); },
    step: (n) => tone(n % 2 ? 105 : 88, { length: 0.05, gain: 0.13, type: 'triangle', bend: 0.6, bus: 'race' }),
    marker: (left) => Array.from({ length: left }, (_, n) => canHit(0.55, 900, n * 0.13)),
    cheer: (n) => canHit(0.17, 700 + (n % 3) * 130),
    hush: () => tone(98, { length: 1.5, gain: 0.16, type: 'sine', bus: 'race', bend: 0.8 }),
    hit: () => [523, 659, 784, 1047].forEach((freq, n) => tone(freq, { at: n * 0.07, length: 0.2, gain: 0.09, bus: 'race' })),
    miss: () => tone(300, { length: 0.45, gain: 0.09, bend: 0.4, bus: 'race' }),
    stray: () => [523, 440, 587, 370].forEach((freq, n) => tone(freq, { at: n * 0.1, length: 0.12, gain: 0.09, bus: 'race' })),
    goal: () => { canHit(0.6, 1040); canHit(0.6, 780, 0.12); canHit(0.6, 1040, 0.24); },
    win: () => [[523, 0], [659, 0.1], [784, 0.2], [659, 0.32], [1047, 0.42]].forEach(([freq, at]) => tone(freq, { at, length: 0.22, gain: 0.1 })),
    lose: () => [[330, 0], [294, 0.18], [220, 0.36]].forEach(([freq, at]) => tone(freq, { at, length: 0.26, gain: 0.09, type: 'triangle' })),
  };

  return {
    play(name, value) { sounds[name](value); },
    stop() { race?.disconnect(); race = null; },
  };
}
