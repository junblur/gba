// 曲。場面に合う曲をくり返し流し、変わったらゆっくり入れ替える。勝負どころでは、小さくして鼓動と太鼓を引き立てる
import { fetchSound } from './ambience.js';
import { BGM, JINGLES } from './bgm_data.js';
import { clutchTuneOf } from './chance_tunes.js';
import { createSingleSound } from './effect_player.js';
import { isAtSea, isHomeward } from './homeward.js';
import { isHushed } from './record_watch.js';
import { MATCH_REWARDS } from './match_reward.js';

const LATE_INNING = 7; // 終盤の曲は、ここから
const FADE_SEC = 0.8;
// 拠点の曲を流す画面。名簿や強化を開いても、とぎれない
const CAMP_SCREENS = ['base', 'mission_select', 'roster', 'member_detail', 'forms', 'upgrade', 'smoke_insert'];
// 1つの画面だけで流す曲。入隊届「門出」と、試合前のオーダー「作戦会議」
const SCREEN_TUNES = { create_hero: 'enlist', match_intro: 'order' };
const QUIET_FRONT = 'curse'; // 鬼哭島では曲を流さず、風の音だけを聞かせる
const DUCK = { volume: 0.1, downSec: 0.25, upSec: 1.2 };

// 流す曲の名前。入隊届・拠点・試合前・試合中・結末の帰り道で流し、ほかは null。isEndHidden は、得点ボードなどで結果をまだ見せている途中（「試合終了」が出るまで曲を続ける）。自軍の好機ではチャンステーマ、窮地では太鼓の曲
export function bgmFor(state, isEndHidden = false) {
  if (isAtSea(state)) return null; // 故郷の沖では、曲を止めて波の音だけにする
  if (isHomeward(state)) return 'homeward';
  const { screen, royalMatch, front } = state;
  if (Object.hasOwn(SCREEN_TUNES, screen ?? '')) return SCREEN_TUNES[screen];
  if (CAMP_SCREENS.includes(screen)) return front === QUIET_FRONT ? null : 'camp';
  if (screen !== 'royal_match' || !royalMatch || (royalMatch.done && !isEndHidden)) return null;
  if (!isEndHidden && isHushed(royalMatch)) return null; // 味方の大記録が近づくと、球場が静まりかえる
  const clutch = isEndHidden ? null : clutchTuneOf(state); // 得点ボードを見せているあいだは、まだ次の好機や窮地を知らせない
  if (clutch) return clutch;
  const isLate = royalMatch.inningNum >= LATE_INNING;
  if (MATCH_REWARDS[royalMatch.enemyTeam]?.isFinal) return isLate ? 'finalLate' : 'final'; // 最終戦だけの曲
  return isLate ? 'late' : 'match';
}

// 試合が終わったときの短い曲の名前。引き分けは「次こそ」なので、負けと同じ曲
export const jingleFor = ({ team, enemy }) => (team > enemy ? 'win' : 'lose');

// 試合が終わったときの短い曲
export const createJingle = (options) => createSingleSound({ label: '試合終了の曲', sounds: JINGLES, ...options });

// いまの大きさから、sec 秒かけて volume にする。startSec は始める時刻
function ramp({ gain }, volume, sec, startSec) {
  const now = gain.value; // 予約を消す前の大きさ
  gain.cancelScheduledValues(startSec);
  gain.setValueAtTime(now, startSec);
  gain.linearRampToValueAtTime(volume, startSec + sec);
}

// 使う曲だけを、はじめて流すときに読む
export function createBgm({ context, output, load = fetchSound }) {
  let wanted = null;
  let playing = null;
  const buffers = new Map();
  const stoppedAt = new Map(); // 続きから鳴らす曲の、止めた所（曲の頭からの秒）
  const bus = context.createGain(); // 小さくするときは、曲ごとでなく、ここで変える
  bus.connect(output);

  const bufferOf = (name) => {
    if (!buffers.has(name)) buffers.set(name, load(BGM[name].src).then((bytes) => context.decodeAudioData(bytes)));
    return buffers.get(name);
  };

  const start = (name, buffer) => {
    const { volume, startSec, endSec, fadeSec = FADE_SEC } = BGM[name];
    const fromSec = stoppedAt.get(name) ?? startSec;
    const source = context.createBufferSource();
    const gain = context.createGain();
    Object.assign(source, { buffer, loop: true, loopStart: startSec, loopEnd: endSec });
    gain.gain.value = 0;
    ramp(gain, volume, fadeSec, context.currentTime);
    source.connect(gain);
    gain.connect(bus);
    source.start(0, fromSec);
    return { name, source, gain, fromSec, startedAt: context.currentTime };
  };

  const stop = ({ name, source, gain, fromSec, startedAt }) => {
    const { startSec, endSec, isResumed } = BGM[name];
    if (isResumed) stoppedAt.set(name, startSec + ((fromSec - startSec + context.currentTime - startedAt) % (endSec - startSec)));
    ramp(gain, 0, FADE_SEC, context.currentTime);
    source.stop(context.currentTime + FADE_SEC);
  };

  return {
    // name の曲に替える。null なら止める。読めなくても、曲が鳴らないだけで、ゲームは止めない
    async play(name) {
      wanted = name;
      if (playing && playing.name !== name) {
        stop(playing);
        playing = null;
      }
      if (!name || playing) return;
      try {
        const buffer = await bufferOf(name);
        if (wanted === name && !playing) playing = start(name, buffer); // 読むあいだに場面が変わったら、鳴らさない
      } catch (error) {
        buffers.delete(name); // 次に流すとき、もう一度読む
        console.error('曲を準備できませんでした', error);
      }
    },

    duck() {
      ramp(bus, DUCK.volume, DUCK.downSec, context.currentTime);
    },

    unduck() {
      ramp(bus, 1, DUCK.upSec, context.currentTime);
    },
  };
}
