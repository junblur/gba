// 表紙。ゲームを開いたときに、物語と対戦を選ぶ。どちらも途中からなら、続きから始める
import { loadVersus, openVersus } from './versus.js';
import { renderStageHero } from './ui_event.js';

const WEEK_WORDS = { ending: '生還', gameover: '戦死' };
function storyNote({ screen, week, team }) {
  if (!team?.length || screen === 'create_hero') return '入隊届を書くところから';
  return `続きから（${WEEK_WORDS[screen] ?? `${week}週`}）`;
}

export function renderTitleScreen(story, { isVersusOpen = false, cursorIndex = 0 } = {}) {
  const tile = (index, action, label, note) => `<button class="tile-btn tile-wide ti-choice${index === cursorIndex ? ' is-cursor' : ''}" data-action="${action}"><span class="tile-char">${label}</span><span class="tile-sub">${note}</span></button>`;
  return `
    <section class="game-screen">
      <div class="rw-stage ti-stage">
        <div class="en-paper ti-paper">
          <h2>外野戦線<br>異状なし</h2>
          <p class="ti-sub">第一補給隊　野球記</p>
        </div>
        ${renderStageHero('smirk')}
      </div>
      <div class="msg-bar"><div class="msg-inner" role="status">物語を進めるか、すぐに試合をするか。</div></div>
      <div class="cmd-dock">
        ${tile(0, 'title-story', '物語', storyNote(story))}
        ${tile(1, 'title-versus', '対戦', isVersusOpen ? '試合の途中から' : 'すぐに試合ができる')}
      </div>
    </section>`;
}

// 表紙が開いているあいだは、ほかの操作より先に受け取る
export function createTitleDesk({ setState, loadState, render }) {
  let isOpen = true;
  let cursorIndex = 0;
  const leave = (state) => {
    isOpen = false;
    setState(state);
  };
  const ACTIONS = {
    'title-story': () => leave(loadState()),
    'title-versus': () => leave(loadVersus() ?? openVersus(loadState(), window.localStorage, true)),
    'pad-dir': () => { cursorIndex = 1 - cursorIndex; render(); },
    'pad-a': () => ACTIONS[['title-story', 'title-versus'][cursorIndex]](),
  };
  return {
    isOpen: () => isOpen,
    open() { isOpen = true; cursorIndex = 0; render(); },
    render: () => renderTitleScreen(loadState(), { isVersusOpen: Boolean(loadVersus()?.royalMatch), cursorIndex }),
    // 表紙のあいだは、いつも true（ほかの画面の操作をしない）
    handle(action) {
      if (!isOpen) return false;
      ACTIONS[action]?.();
      return true;
    },
  };
}
