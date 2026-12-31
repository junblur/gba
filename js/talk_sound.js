// 会話の場面の音（轟の戦車・鷲尾の戦闘機の墜落・北方の銃声・羊の声・南方のラジオ）。会話のページに合わせて1回だけ鳴らす音（noise）と、
// 続いている間くり返す音（戦車のエンジン・残り火）がある。くり返す音が止まった静けさも、せりふを聞かせるために使う
import { ALARM_SOUNDS } from './alarm_data.js';
import { fetchSound } from './ambience.js';
import { CRASH_SOUNDS, EMBERS_LOOP } from './crash_data.js';
import { createEffectPlayer } from './effect_player.js';
import { AMBUSH, AWARD, RADIO, ROLLCALL, SHEEP, eventPage, hasNoise, hasWreck } from './events.js';
import { GUNFIRE_SOUNDS } from './gunfire_data.js';
import { OMEN_RADIO } from './kaii.js';
import { RADIO_SOUNDS } from './radio_data.js';
import { SHEEP_SOUNDS } from './sheep_data.js';
import { IDLE_LOOP, TANK_SOUNDS } from './tank_data.js';

const LATE_SEC = 0.15; // これより遅れて読み終わったら、絵に追いつく所から鳴らす

// くり返す音の、鳴り始めと鳴り終わりの長さ。エンジンは、壊れた瞬間に止める
const SETS = {
  tank: { sounds: TANK_SOUNDS, loop: 'idle', range: IDLE_LOOP, inSec: 1.2, outSec: 0.12 },
  siren: { sounds: { siren: ALARM_SOUNDS.bomb } }, // 勲章授与の正午の知らせと、戦いの終わりの知らせ。くり返す音はない
  gun: { sounds: GUNFIRE_SOUNDS }, // 北方の「吹雪の銃声」。くり返す音はない
  sheep: { sounds: SHEEP_SOUNDS }, // 羊の声と、わき水。くり返す音はない
  radio: { sounds: RADIO_SOUNDS }, // 南方の「大本営発表のラジオ」。くり返す音はない
  crash: { sounds: CRASH_SOUNDS, loop: 'embers', range: EMBERS_LOOP, inSec: 2, outSec: 0.8 },
};

const TALK_SETS = { [AWARD]: 'siren', [ROLLCALL]: 'siren', [AMBUSH]: 'gun', [SHEEP]: 'sheep', [RADIO]: 'radio', [OMEN_RADIO]: 'radio' };
const setOf = (state) => TALK_SETS[state.event.id] ?? (hasWreck(state) ? 'crash' : 'tank');

// いまのページの音。音のない話では null。key は、同じページを描き直しても鳴らし直さないための印。
// 帰還の画面では、次に墜落の話が始まるかもしれないので、先に読むだけにする
export function talkSoundOf(state) {
  if (state.screen === 'mission_result' && !state.eventCounts?.washio) return { key: 'ready', set: 'crash', noise: null, hasLoop: false };
  if (state.screen !== 'event' || !hasNoise(state)) return null;
  const { id, step, page } = state.event;
  const { noise, hasLoop } = eventPage(state);
  return { key: `${id}:${step}:${page}`, set: setOf(state), noise, hasLoop };
}

function createSetSound({ context, output, load, now, set: { sounds, loop, range, inSec, outSec } }) {
  const player = createEffectPlayer({ context, output, sounds, load });
  let current = null;
  let looping = null;

  const startLoop = (buffer) => {
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = range.startSec;
    source.loopEnd = range.endSec;
    gain.gain.setValueAtTime(0, context.currentTime);
    gain.gain.linearRampToValueAtTime(sounds[loop].volume, context.currentTime + inSec);
    source.connect(gain);
    gain.connect(output);
    source.start(0, range.startSec);
    return { source, gain };
  };

  const stopLoop = () => {
    if (!looping) return;
    const { source, gain } = looping;
    const at = context.currentTime;
    gain.gain.cancelScheduledValues(at);
    gain.gain.setValueAtTime(gain.gain.value, at);
    gain.gain.linearRampToValueAtTime(0, at + outSec);
    source.stop(at + outSec);
    looping = null;
  };

  // ページが替わったら、前の音を消して、新しい音を鳴らす。読めなくても、音が鳴らないだけで、会話は止めない
  return async (scene) => {
    if (scene?.key === current?.key) return;
    current = scene;
    const shownAt = now();
    player.stop();
    if (!scene?.hasLoop) stopLoop();
    if (!scene) return;
    try {
      const buffers = await player.prepare();
      if (current !== scene) return; // 読む間に、次のページへ進んだ
      const late = (now() - shownAt) / 1000;
      if (scene.noise) await player.play([{ name: scene.noise, offset: late > LATE_SEC ? late : 0 }]);
      if (current === scene && scene.hasLoop && !looping) looping = startLoop(buffers[loop]);
    } catch (error) {
      console.error('会話の音を準備できませんでした', error);
    }
  };
}

export function createTalkSound({ context, output, load = fetchSound, now = () => performance.now() }) {
  const updates = Object.entries(SETS).map(([name, set]) => [name, createSetSound({ context, output, load, now, set })]);
  return {
    update: (scene) => Promise.all(updates.map(([name, update]) => update(scene?.set === name ? scene : null))),
  };
}
