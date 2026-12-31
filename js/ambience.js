// 環境音。いまの場面に合う音を選び、くり返し流す。場面が変わったら、ゆっくり入れ替える
import { eventPage, placeOf } from './events.js';
import { AMBIENCE_SOUNDS, LOOP } from './ambience_data.js';
import { isAtSea, isHomeward } from './homeward.js';
import { nightOf } from './kaii.js';
import { GOLD_MEDAL } from './medal_defs.js';

const FADE_SEC = 1;

// 開いても、前の音をそのまま続ける画面
const KEEPING_SCREENS = ['roster', 'member_detail', 'upgrade', 'smoke_insert', 'forms', 'match_intro'];
// いまいる戦線の音を流す画面
const FRONT_SCREENS = ['base', 'mission_select'];
// 戦線に関係なく、決まった音を流す画面。戦線を選ぶ地図は司令本部で見ていて、帰還の画面は天幕の中
const SCREEN_PLACES = { command: 'hq', exchange: 'hq', clinic: 'karakuri', den: 'den', medal: 'hq', mission_result: 'tent', bomb: 'bomb', bomb_fall: 'bomb', gameover: 'rain' };

// 景色と違う音を流す会話。大空襲の直前は、空襲警報
const EVENT_SOUNDS = { siren: 'siren' };

const PLACE_SOUNDS = { hq_dusk: 'homeward', pier: 'south', pier_day: 'south' }; // ほかの景色と同じ音を流す景色。日没の司令本部は、結末の道と同じひぐらし。海王団と話す桟橋は、南方の波

const soundOf = (place) => PLACE_SOUNDS[place] ?? (Object.hasOwn(AMBIENCE_SOUNDS, place) ? place : null);

// 流す音の名前。試合や途中帰還の終幕などでは null（無音）。previous は、いま流している音
export function ambienceFor(state, previous = null) {
  if (nightOf(state) && state.screen !== 'event') return null; // 夜の鬼哭島。風が止んでいる
  if (KEEPING_SCREENS.includes(state.screen)) return previous;
  if (isAtSea(state)) return 'south'; // 故郷の沖。波の音だけ
  if (isHomeward(state)) return 'homeward'; // 結末の、夕焼けの道
  if (state.screen === 'royal_match' && state.royalMatch?.weather?.sky === 'rain') return 'rain'; // 雨の試合
  if (state.screen === 'medal' && state.citation === GOLD_MEDAL) return PLACE_SOUNDS.hq_dusk; // 日没の点呼と、結末の道のあいだ
  if (state.screen === 'lizard') return state.lizard?.bet ? null : soundOf(state.front); // 走っている間は、波の音を止めて、足音と缶を聞かせる
  if (state.screen === 'event' && eventPage(state).isHushed) return null;
  if (state.screen === 'event') return EVENT_SOUNDS[state.event.id] ?? soundOf(placeOf(state) ?? state.front);
  return soundOf(FRONT_SCREENS.includes(state.screen) ? state.front : SCREEN_PLACES[state.screen]);
}

export const fetchSound = async (src) => {
  const response = await fetch(src);
  if (!response.ok) throw new Error(`音を読めませんでした: ${src}（${response.status}）`);
  return response.arrayBuffer();
};

// 使う音だけを、はじめて流すときに読む
export function createAmbience({ context, output, load = fetchSound }) {
  let wanted = null;
  let playing = null;
  const buffers = new Map();

  const bufferOf = (name) => {
    if (!buffers.has(name)) buffers.set(name, load(AMBIENCE_SOUNDS[name].src).then((bytes) => context.decodeAudioData(bytes)));
    return buffers.get(name);
  };

  const fadeOut = ({ source, gain }) => {
    const now = context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(0, now + FADE_SEC);
    source.stop(now + FADE_SEC);
  };

  const fadeIn = (name, buffer) => {
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = LOOP.startSec;
    source.loopEnd = LOOP.endSec;
    gain.gain.setValueAtTime(0, context.currentTime);
    gain.gain.linearRampToValueAtTime(AMBIENCE_SOUNDS[name].volume, context.currentTime + FADE_SEC);
    source.connect(gain);
    gain.connect(output);
    source.start(0, LOOP.startSec);
    return { name, source, gain };
  };

  return {
    // name の音に替える。null なら止める。読めなくても、音が鳴らないだけで、ゲームは止めない
    async play(name) {
      wanted = name;
      if (playing && playing.name !== name) {
        fadeOut(playing);
        playing = null;
      }
      if (!name || playing) return;
      try {
        const buffer = await bufferOf(name);
        if (wanted === name && !playing) playing = fadeIn(name, buffer); // 読むあいだに場面が変わったら、鳴らさない
      } catch (error) {
        buffers.delete(name); // 次に流すとき、もう一度読む
        console.error('環境音を準備できませんでした', error);
      }
    },
  };
}
