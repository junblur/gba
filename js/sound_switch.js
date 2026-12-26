// 「音」のスイッチの入／切を、次に開いたときのために覚える。ゲームのセーブとは別に持つ
const SOUND_KEY = 'quietfront.sound.v1';
const ON = 'on';

// 読めない端末では、切として始める
export function loadSoundSwitch(getStorage = () => window.localStorage) {
  try {
    return getStorage().getItem(SOUND_KEY) === ON;
  } catch {
    return false;
  }
}

// 覚えられなくても、いまの音はそのまま鳴らす。戻り値は、覚えられたかどうか
export function saveSoundSwitch(isOn, getStorage = () => window.localStorage) {
  try {
    getStorage().setItem(SOUND_KEY, isOn ? ON : 'off');
    return true;
  } catch {
    return false;
  }
}

// 端末の決まりで、画面を押すまで音は鳴らせない。はじめて押したときに1回だけ start を呼ぶ。
// 押したのが音のスイッチなら、切り替えに任せて呼ばない
export function startOnFirstTap(target, start) {
  target.addEventListener('click', (event) => {
    if (!event.target?.closest?.('[data-action="toggle-sound"]')) start();
  }, { capture: true, once: true });
}
