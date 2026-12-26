// 任務へ出るときのラッパ。安全・普通・危険で、節が違う
import { BUGLE_SOUNDS } from './bugle_data.js';
import { createEffectPlayer } from './effect_player.js';

export function createBugle({ context, output, load }) {
  const player = createEffectPlayer({ context, output, load, sounds: BUGLE_SOUNDS });
  let turn = 0; // 止めたあとに、読み終わった音が鳴り出さないようにする

  const warn = (error) => console.error('ラッパの音を準備できませんでした', error);

  return {
    prepare: () => player.prepare().catch(warn),

    async play(riskId) {
      turn += 1;
      const current = turn;
      try {
        await player.prepare();
        if (current === turn) await player.play([{ name: riskId }]);
      } catch (error) {
        warn(error);
      }
    },

    stop() {
      turn += 1;
      player.stop();
    },
  };
}
