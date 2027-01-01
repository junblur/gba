// 怪異ルートの5段目「四人の丼勝負」の画面の入れ物。仲間選び・一面・二面を、state.kaii.bowl の段に合わせて出す
// 勝負の途中の画面は、まわりが描き直されても作り直さず、同じものを入れ直す。勝負の途中は、セーブに残さない
import { fighterOf } from './bowl_members.js';
import { newFight, toStageTwo } from './bowl_rules.js';
import { bowlOf, closeStage, startBowl } from './kaii_end.js';
import { nightOf } from './kaii.js';
import { createFight } from './ui_bowl_fight.js';
import { createPick } from './ui_bowl_pick.js';

const DICE = ['roll', 'settle']; // 賭場と同じ音
export const renderBowlScreen = () => '<section class="game-screen"><div class="bw-host"></div></section>';
const isBowlOpen = (state) => state.screen === 'base' && nightOf(state) === 'battle';

function fightOf(state) {
  const { step, mates, tools, fight } = bowlOf(state);
  if (step === 'two') return toStageTwo(fight, Math.random);
  const team = [state.team.find(({ id }) => id === 'hero'), ...mates.map((id) => state.team.find((member) => member.id === id))].map(fighterOf);
  return newFight({ team, tools, luck: state.luck }, Math.random);
}

export function createBowlDesk({ getState, commit, sound }) {
  const play = (name) => (DICE.includes(name) ? sound.playDice(name) : sound.playBowl(name));
  let shown = null; // { step, root, player, focused }

  const leave = (change) => { change(getState()); commit(); };
  function close() { shown?.player?.stop(); shown = null; }

  async function openFight(view, state) {
    try {
      const player = await createFight({ root: view.root, fight: fightOf(state), play, onEnd: (result) => leave((current) => closeStage(current, result)) });
      if (shown === view) view.player = player;
      else player.stop();
    } catch (error) {
      console.error('丼勝負の画面を作れませんでした', error);
      view.root.innerHTML = '<div class="bw-choose"><p>画面を、読み込めませんでした。</p><footer><button type="button" class="bw-plate bw-go">もう一度</button></footer></div>';
      view.root.querySelector('button').onclick = () => openFight(view, getState());
    }
  }
  function open(state) {
    const { step } = bowlOf(state);
    const root = Object.assign(document.createElement('div'), { className: 'bw-game' });
    const view = { step, root, player: null, focused: null };
    shown = view;
    root.addEventListener('focusin', ({ target }) => { view.focused = target; });
    sound.prepareDice();
    if (step === 'pick') view.player = createPick({ root, state, play, onDone: (picked) => leave((current) => startBowl(current, picked)) });
    else openFight(view, state);
  }

  // 十字・A・B のボタン。押せるボタンだけを、順に回る
  const buttonsIn = (root) => {
    const again = root.querySelector('.bw-again:not([hidden])'); // 勝ったあとは、「先へ」だけ
    if (again) return [again];
    const sheet = root.querySelector('.bw-sheet:not([hidden])');
    return [...(sheet ?? root).querySelectorAll('button:not(:disabled)')].filter((button) => button.offsetParent && getComputedStyle(button).visibility !== 'hidden');
  };
  function moveFocus({ root, focused }, dir) {
    const buttons = buttonsIn(root);
    const at = buttons.indexOf(focused);
    const next = at < 0 ? 0 : (at + (['right', 'down'].includes(dir) ? 1 : buttons.length - 1)) % buttons.length;
    buttons[next]?.focus();
  }
  function press(view) {
    if (view.player?.skip()) return;
    const buttons = buttonsIn(view.root);
    const first = buttons.find((button) => button.matches('.bw-card')) ?? buttons[0]; // 選ぶ前は、最初の札から
    (buttons.includes(view.focused) ? view.focused : first)?.click();
  }
  const PADS = { 'pad-dir': (view, target) => moveFocus(view, target?.dataset.dir), 'pad-a': press, 'pad-b': (view) => view.player?.back() };

  return {
    // 描き直しのたびに呼ぶ
    sync(app, state) {
      if (!isBowlOpen(state)) { close(); return; }
      if (shown?.step !== bowlOf(state).step) { close(); open(state); }
      app.querySelector('.bw-host').replaceChildren(shown.root);
    },
    handle(action, target) {
      if (!shown || !PADS[action]) return false;
      PADS[action](shown, target);
      return true;
    },
  };
}
