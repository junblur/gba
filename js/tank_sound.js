// 轟の戦車の音。会話のページに合わせて1回だけ鳴らし（noise）、戦車が動ける間はエンジンを小さくくり返す（engine）。
// 壊れた瞬間にエンジンが止まるので、静かになった所で「全員いるか」が聞こえる
import { fetchSound } from './ambience.js';
import { createEffectPlayer } from './effect_player.js';
import { eventPage, hasNoise } from './events.js';
import { IDLE_LOOP, TANK_SOUNDS } from './tank_data.js';

const ENGINE_IN_SEC = 1.2; // やって来る音に重ねて、だんだん聞こえるようにする
const ENGINE_OUT_SEC = 0.12;

// いまのページの音。戦車の音がない話では null。key は、同じページを描き直しても鳴らし直さないための印
export function tankSoundOf(state) {
  if (state.screen !== 'event' || !hasNoise(state)) return null;
  const { id, step, page } = state.event;
  const { noise, hasEngine } = eventPage(state);
  return { key: `${id}:${step}:${page}`, noise, hasEngine };
}

export function createTankSound({ context, output, load = fetchSound }) {
  const player = createEffectPlayer({ context, output, sounds: TANK_SOUNDS, load });
  let current = null;
  let engine = null;

  const startEngine = (buffer) => {
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = IDLE_LOOP.startSec;
    source.loopEnd = IDLE_LOOP.endSec;
    gain.gain.setValueAtTime(0, context.currentTime);
    gain.gain.linearRampToValueAtTime(TANK_SOUNDS.idle.volume, context.currentTime + ENGINE_IN_SEC);
    source.connect(gain);
    gain.connect(output);
    source.start(0, IDLE_LOOP.startSec);
    return { source, gain };
  };

  const stopEngine = () => {
    if (!engine) return;
    const { source, gain } = engine;
    const now = context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(0, now + ENGINE_OUT_SEC);
    source.stop(now + ENGINE_OUT_SEC);
    engine = null;
  };

  return {
    // ページが替わったら、前の音を消して、新しい音を鳴らす。読めなくても、音が鳴らないだけで、会話は止めない
    async update(scene) {
      if (scene?.key === current?.key) return;
      current = scene;
      player.stop();
      if (!scene?.hasEngine) stopEngine();
      if (!scene) return;
      try {
        const buffers = await player.prepare();
        if (current !== scene) return; // 読む間に、次のページへ進んだ
        if (scene.noise) await player.play([{ name: scene.noise }]);
        if (current === scene && scene.hasEngine && !engine) engine = startEngine(buffers.idle);
      } catch (error) {
        console.error('戦車の音を準備できませんでした', error);
      }
    },
  };
}
