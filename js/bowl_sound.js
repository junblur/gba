// 四人の丼勝負の音。録音は使わず、その場で計算して鳴らす。サイコロの音だけは、賭場と同じもの（dice_sound.js）
const MIN = 0.0001;

export function createBowlSound({ context, output }) {
  const main = context.createGain();
  main.connect(output);

  // freq から to へ、ms かけて動く音。delay は、鳴らすまでのミリ秒
  function tone(freq, to, ms, volume, type = 'sine', delay = 0) {
    const [wave, amp] = [context.createOscillator(), context.createGain()];
    const at = context.currentTime + delay / 1000;
    const end = at + ms / 1000;
    wave.type = type;
    wave.frequency.setValueAtTime(freq, at);
    wave.frequency.exponentialRampToValueAtTime(to, end);
    amp.gain.setValueAtTime(MIN, at);
    amp.gain.exponentialRampToValueAtTime(volume, at + 0.008);
    amp.gain.exponentialRampToValueAtTime(MIN, end);
    wave.connect(amp);
    amp.connect(main);
    wave.start(at);
    wave.stop(end);
  }
  // ざらざらした音。cut から to へ、高い音を削っていく
  function noise(ms, volume, cut, to = cut) {
    const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * ms / 1000), context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let n = 0; n < data.length; n += 1) data[n] = (Math.random() * 2 - 1) * (1 - n / data.length) ** 2;
    const [source, filter, amp] = [context.createBufferSource(), context.createBiquadFilter(), context.createGain()];
    source.buffer = buffer;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cut, context.currentTime);
    filter.frequency.exponentialRampToValueAtTime(to, context.currentTime + ms / 1000);
    amp.gain.value = volume;
    source.connect(filter);
    filter.connect(amp);
    amp.connect(main);
    source.start();
  }

  const BELL = [[523, 1900, 0.16], [1046, 1400, 0.09], [1445, 900, 0.06], [2800, 420, 0.03]];
  const sounds = {
    bell: () => BELL.forEach(([freq, ms, volume]) => tone(freq, freq * 0.995, ms, volume)),
    fox: () => { tone(880, 1320, 260, 0.07, 'triangle'); tone(1320, 880, 500, 0.07, 'triangle', 200); },
    drum: () => { tone(92, 34, 1100, 0.5); tone(70, 30, 1300, 0.4, 'sine', 420); },
    beat0: () => tone(330, 320, 90, 0.08, 'triangle'),
    beat1: () => tone(440, 430, 110, 0.1, 'triangle'),
    beat2: () => { noise(120, 0.2, 2400, 300); tone(660, 640, 220, 0.14, 'triangle'); },
    beat3: () => tone(880, 860, 160, 0.09, 'triangle'),
    throw: () => noise(260, 0.12, 2600, 500),
    bat: () => { noise(70, 0.35, 5200); tone(760, 380, 90, 0.16, 'triangle'); },
    hit: () => { noise(200, 0.3, 1800, 200); tone(180, 60, 200, 0.24); },
    crush: () => { noise(700, 0.42, 2600, 90); tone(130, 32, 800, 0.45); },
    bolt: () => noise(180, 0.22, 4200, 700),
    thunder: () => { noise(1100, 0.42, 3200, 70); tone(64, 28, 1000, 0.36); },
    heal: () => [660, 880, 1100].forEach((freq, n) => tone(freq, freq, 260, 0.06, 'triangle', n * 90)),
    swish: () => noise(320, 0.1, 1400, 300),
    tap: () => tone(420, 360, 60, 0.05, 'triangle'),
  };
  return { play: (name) => sounds[name]() };
}
