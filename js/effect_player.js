// 効果音を、決まった時刻に合わせて鳴らす部品（爆撃の音と、出撃のラッパが使う）。
// sounds は { 名前: { src, volume } }。使う場面が来てから、はじめて読む
import { fetchSound } from './ambience.js';

const FADE_SEC = 0.4;

export function createEffectPlayer({ context, output, sounds, load = fetchSound }) {
  let loading = null;
  let playing = [];

  const readAll = async () => Object.fromEntries(await Promise.all(Object.entries(sounds)
    .map(async ([name, { src }]) => [name, await context.decodeAudioData(await load(src))])));

  // 読めた音。失敗したら、次に呼んだとき、もう一度読む
  const prepare = async () => {
    loading ??= readAll();
    try {
      return await loading;
    } catch (error) {
      loading = null;
      throw error;
    }
  };

  // delay は待つ長さ、offset は音の頭から飛ばす長さ（秒）
  const start = (buffer, { name, volume = 1, delay = 0, offset = 0 }) => {
    if (offset >= buffer.duration) return null; // もう鳴り終わっている
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    gain.gain.value = sounds[name].volume * volume;
    source.connect(gain);
    gain.connect(output);
    source.start(context.currentTime + delay, offset);
    return { source, gain };
  };

  return {
    prepare,

    async play(cues) {
      const buffers = await prepare();
      playing = [...playing, ...cues.map((cue) => start(buffers[cue.name], cue)).filter(Boolean)];
    },

    // 鳴っている音を、短く小さくして止める
    stop() {
      const end = context.currentTime + FADE_SEC;
      playing.forEach(({ source, gain }) => {
        gain.gain.setValueAtTime(gain.gain.value, context.currentTime);
        gain.gain.linearRampToValueAtTime(0, end);
        source.stop(end);
      });
      playing = [];
    },
  };
}
