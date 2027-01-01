// 試合の音と、曲と、環境音と、爆撃の音と、出撃のラッパを鳴らす。入にしたときに、はじめて音のデータを読む。
// どこかが失敗しても、音が鳴らないだけで、試合は止めない
import { createAmbience } from './ambience.js';
import { createBgm, createJingle } from './bgm.js';
import { createBombSound } from './bomb_sound.js';
import { createBugle } from './bugle.js';
import { createBowlSound } from './bowl_sound.js';
import { createDiceSound } from './dice_sound.js';
import { createStoreSound } from './store_sound.js';
import { createLizardSound } from './lizard_sound.js';
import { createSmokeSound } from './smoke_sound.js';
import { createTalkSound } from './talk_sound.js';

const MASTER_VOLUME = 0.9;
const MURMUR_VOLUME = 0.13;
const FADE_SEC = 0.6;

const toBytes = (base64) => Uint8Array.from(atob(base64), (char) => char.charCodeAt(0)).buffer;
const loadData = async () => (await import('./match_sound_data.js')).MATCH_SOUNDS;

export function createMatchSound({ AudioContextCtor = globalThis.AudioContext ?? globalThis.webkitAudioContext, load = loadData, loadAmbience, loadBgm, loadJingle, loadBomb, loadBugle, loadDice, loadStore, loadSmoke, loadTalk } = {}) {
  let isOn = false;
  let context = null;
  let master = null;
  let murmur = null; // 流しているざわめき
  let wantsMurmur = false;
  let ambience = null;
  let wantedAmbience = null; // 流したい環境音の名前
  let bgm = null;
  let wantedBgm = null; // 流したい曲の名前
  let jingle = null; // 試合が終わったときの短い曲
  let bombSound = null;
  let bugle = null;
  let dice = null;
  let store = null;
  let smoke = null;
  let talk = null;
  let lizard = null; // 闇競蜥蜴の音
  let bowl = null; // 四人の丼勝負の音
  let wantedTalk = null; // いまの会話のページの音（js/talk_sound.js の talkSoundOf）
  let wantsSmoke = false; // 道具袋を開いた（先に読んでおく）
  let wantsStore = false; // 交換所にいる（先に読んでおく）
  let wantsDice = false; // 賭場にいる（先に読んでおく）
  let wantsBugle = false; // 出撃が近い（先に読んでおく）
  let wantedBomb = null; // いまの爆撃の場面（js/bomb_sound.js の update）
  let loading = null;
  const buffers = new Map();

  const loadAll = async () => {
    const sounds = await load();
    await Promise.all(Object.entries(sounds).map(async ([name, base64]) => buffers.set(name, await context.decodeAudioData(toBytes(base64)))));
    updateMurmur();
  };

  const createSource = (name, volume, isLoop = false) => {
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffers.get(name);
    source.loop = isLoop;
    gain.gain.value = volume;
    source.connect(gain);
    gain.connect(master);
    return { source, gain };
  };

  function updateMurmur() {
    const isPlaying = isOn && wantsMurmur && buffers.has('murmur');
    if (isPlaying && !murmur) {
      murmur = createSource('murmur', 0, true);
      murmur.gain.gain.linearRampToValueAtTime(MURMUR_VOLUME, context.currentTime + FADE_SEC);
      murmur.source.start();
    } else if (!isPlaying && murmur) {
      murmur.source.stop();
      murmur = null;
    }
  }

  return {
    isOn: () => isOn,

    // 端末の決まりで、必ず画面を押した操作の中で呼ぶ。戻り値は、準備が終わるのを待つ Promise
    async setOn(next) {
      isOn = next;
      try {
        if (!isOn) {
          updateMurmur();
          bombSound?.update(null);
          jingle?.stop();
          bugle?.stop();
          dice?.stop();
          store?.stop();
          smoke?.stop();
          talk?.update(null);
          lizard?.stop();
          await context?.suspend(); // 鳴っている途中の音も止める
          return;
        }
        if (!context) {
          context = new AudioContextCtor();
          master = context.createGain();
          master.gain.value = MASTER_VOLUME;
          master.connect(context.destination);
          ambience = createAmbience({ context, output: master, load: loadAmbience });
          bgm = createBgm({ context, output: master, load: loadBgm });
          jingle = createJingle({ context, output: master, load: loadJingle });
          bombSound = createBombSound({ context, output: master, load: loadBomb });
          bugle = createBugle({ context, output: master, load: loadBugle });
          dice = createDiceSound({ context, output: master, load: loadDice });
          store = createStoreSound({ context, output: master, load: loadStore });
          smoke = createSmokeSound({ context, output: master, load: loadSmoke });
          talk = createTalkSound({ context, output: master, load: loadTalk });
          lizard = createLizardSound({ context, output: master });
          bowl = createBowlSound({ context, output: master });
        }
        const resumed = context.resume();
        ambience.play(wantedAmbience);
        bgm.play(wantedBgm);
        if (wantedBgm) jingle.prepare();
        bombSound.update(wantedBomb);
        talk.update(wantedTalk);
        if (wantsBugle) bugle.prepare();
        if (wantsDice) dice.prepare();
        if (wantsStore) store.prepare();
        if (wantsSmoke) smoke.prepare();
        loading ??= loadAll();
        await Promise.all([resumed, loading]);
        updateMurmur();
      } catch (error) {
        loading = null; // 次に入にしたとき、もう一度読む
        console.error('試合の音を準備できませんでした', error);
      }
    },

    play(name, volume = 1, delayMs = 0) {
      if (!isOn || !buffers.has(name)) return;
      createSource(name, volume).source.start(context.currentTime + delayMs / 1000);
    },

    setMurmur(next) {
      wantsMurmur = next;
      updateMurmur();
    },

    // 切のあいだは、覚えておくだけにする
    setAmbience(name) {
      wantedAmbience = name;
      if (isOn) ambience?.play(name);
    },

    setBgm(name) {
      wantedBgm = name;
      if (!isOn) return;
      bgm?.play(name);
      if (name) jingle?.prepare(); // 試合が終わった瞬間に鳴らせるよう、先に読んでおく
    },

    // 試合が終わったら、流れている曲を止めて、勝ち・負けの短い曲を鳴らす
    playJingle(name) {
      this.setBgm(null);
      if (isOn) jingle?.play(name);
    },

    stopJingle() {
      jingle?.stop();
    },

    // 勝負どころのあいだ、曲を小さくする
    duckBgm() {
      bgm?.duck();
    },

    unduckBgm() {
      bgm?.unduck();
    },

    setBomb(scene) {
      wantedBomb = scene;
      if (isOn) bombSound?.update(scene);
    },

    setTalk(scene) {
      wantedTalk = scene;
      if (isOn) talk?.update(scene);
    },

    // 拠点の画面で先に読み、選んだときに鳴らす
    prepareBugle() {
      wantsBugle = true;
      if (isOn) bugle?.prepare();
    },

    playBugle(riskId) {
      if (isOn) bugle?.play(riskId);
    },

    stopBugle() {
      bugle?.stop();
    },

    // 道具袋を開いたら先に読み、煙草を使ったときに鳴らす
    prepareSmoke() {
      wantsSmoke = true;
      if (isOn) smoke?.prepare();
    },

    playSmoke() {
      if (isOn) smoke?.play('smoke');
    },

    stopSmoke() {
      smoke?.stop();
    },

    // 賭場に入ったら先に読み、張ったときと、当たり・総取りの演出で鳴らす
    prepareDice() {
      wantsDice = true;
      if (isOn) dice?.prepare();
    },

    playDice(name) {
      if (isOn) dice?.play(name);
    },

    // 交換所に入ったら先に読み、戸が開くときと、交換したときに鳴らす
    prepareStore() {
      wantsStore = true;
      if (isOn) store?.prepare();
    },

    playStore(name) {
      if (isOn) store?.play(name);
    },

    // 闇競蜥蜴の音。value は、足音の番号や、残りの缶の数
    playLizard(name, value) {
      if (isOn) lizard?.play(name, value);
    },

    stopLizard() {
      lizard?.stop();
    },

    // 四人の丼勝負の音。サイコロの音は playDice で鳴らす
    playBowl(name) {
      if (isOn) bowl?.play(name);
    },

    stopDice() {
      dice?.stop();
    },

    // 画面を閉じたり、ほかのアプリに移ったりしたときは止め、戻ったら続ける
    setVisible(isVisible) {
      if (!isOn || !context) return;
      (isVisible ? context.resume() : context.suspend()).catch(() => {});
    },
  };
}
