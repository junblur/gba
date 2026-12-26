// 爆撃の効果音。落ちる画面（js/ui_bomb.js）の絵の時刻に合わせて、敵機の通過と、爆弾の落下・爆発を鳴らす
import { fetchSound } from './ambience.js';
import { BOMB_SOUNDS } from './bomb_sound_data.js';
import { FALL_TIME, bombTimes } from './ui_bomb.js';

const FADE_SEC = 0.5;
const FAR_VOLUME = 0.7; // 別の壕に落ちたときは、少し遠い

// 鳴らす音と、画面が始まってからの時刻（秒）。skip は、音の頭から飛ばす長さ。
// 動きを減らす設定の端末では、はじめから結果が出ているので、爆発だけをすぐ鳴らす
export function bombCues({ choice, hit }, isStill = false) {
  const { fly, drop } = bombTimes(hit);
  const blast = { name: 'blast', volume: choice === hit ? 1 : FAR_VOLUME };
  if (isStill) return [{ ...blast, at: 0, skip: FALL_TIME }];
  return [{ name: 'flyby', volume: 1, at: fly, skip: 0 }, { ...blast, at: drop, skip: 0 }];
}

// いま鳴らし始める音の、待つ長さと、頭から飛ばす長さ（秒）。遅れて始めたときは、絵に追いつく所から鳴らす
export function cueStart({ at, skip }, elapsedSec) {
  const late = elapsedSec - at;
  return { delay: Math.max(0, -late), offset: skip + Math.max(0, late) };
}

const isStillDevice = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

export function createBombSound({ context, output, load = fetchSound, now = Date.now, isStill = isStillDevice }) {
  let playedAt = null; // いま鳴らしている爆撃の始まり。同じ爆撃を、2回鳴らさない
  let playing = [];
  let loading = null;

  const loadAll = async () => Object.fromEntries(await Promise.all(Object.entries(BOMB_SOUNDS)
    .map(async ([name, { src }]) => [name, await context.decodeAudioData(await load(src))])));

  const start = (buffer, cue, elapsedSec) => {
    const { delay, offset } = cueStart(cue, elapsedSec);
    if (offset >= buffer.duration) return null; // もう鳴り終わっている
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    gain.gain.value = BOMB_SOUNDS[cue.name].volume * cue.volume;
    source.connect(gain);
    gain.connect(output);
    source.start(context.currentTime + delay, offset);
    return { source, gain };
  };

  const stop = () => {
    const end = context.currentTime + FADE_SEC;
    playing.forEach(({ source, gain }) => {
      gain.gain.setValueAtTime(gain.gain.value, context.currentTime);
      gain.gain.linearRampToValueAtTime(0, end);
      source.stop(end);
    });
    playing = [];
    playedAt = null;
  };

  return {
    // scene は、爆撃の画面でなければ null、壕を選ぶ画面なら {}、落ちる画面なら state.bomb（choice・hit・at）
    async update(scene) {
      if (!scene) {
        stop();
        return;
      }
      try {
        loading ??= loadAll(); // 選んでいるあいだに読んでおく
        if (scene.at === undefined || scene.at === playedAt) return;
        stop();
        playedAt = scene.at;
        const buffers = await loading;
        if (playedAt !== scene.at) return; // 読むあいだに、画面が変わった
        const elapsedSec = Math.max(0, now() - scene.at) / 1000;
        playing = bombCues(scene, isStill()).map((cue) => start(buffers[cue.name], cue, elapsedSec)).filter(Boolean);
      } catch (error) {
        loading = null; // 次の爆撃で、もう一度読む
        console.error('爆撃の音を準備できませんでした', error);
      }
    },
  };
}
