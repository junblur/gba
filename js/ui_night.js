// 夜の鬼哭島の画面（怪異ルートの4段目）。「異」の印から、だれもいない賭場に入り、奥の紅い幕をくぐる。進む順は kaii_end.js
import { nightOf, isTagPlaced, senseOf } from './kaii.js';
import { goBeyond, leaveIsland, lookAtNight, settleBattle } from './kaii_end.js';
import { renderStageHero } from './ui_event.js';
import { renderStatusHeader } from './ui_hud.js';
import { shelfTile } from './ui_shelf.js';

const LOCK_MS = 450; // 画面が替わった直後の、続けて押した分は数えない
const LAST_FRAME = 6; // 幕の絵は7コマ。0が閉、1が少し、3が開
const FRAME_MS = 110;
const THROUGH_MS = 1700; // 幕が開き、近づいて、暗くなるまで
const ACTION = /^night-/;

// 「気配」が強いほど、幕が開いている
const HINTS = [
  { from: 80, open: 3, mark: 'open', text: '賭場には、だれもいない。奥の<em>紅い幕</em>が、開いていた。……風が、<em>温かい</em>。', tin: '『……。』<br>飯盒の男「<em>帰れ</em>。舟があるうちに、<em>帰るんじゃ</em>。」' },
  { from: 70, open: 1, mark: 'closed', text: '賭場には、だれもいない。奥の<em>紅い幕</em>の中で、{hero}の<em>笑い声</em>がした。', tin: '『カタ、カタ……。』<br>飯盒の男「<em>急げ</em>。席が、埋まりかけておる。」' },
  { from: 0, open: 0, mark: 'closed', text: '賭場には、だれもいない。奥の<em>紅い幕</em>が、閉まっていた。炊きたての飯の匂いがする。', tin: '『カタカタ……。』<br>飯盒の男「<em>まだ、間に合う</em>。……と、言うておる。」' },
];
const hintOf = (state) => HINTS.find(({ from }) => senseOf(state) >= from);

const char = (label) => `<span class="tile-char">${label}</span>`;
const wide = (label, action) => ({ html: char(label), action, cls: 'tile-wide' });
const baseTiles = (state) => {
  const shelf = shelfTile(state);
  return [
    { html: `<i class="nt-ball is-${hintOf(state).mark}"></i>`, action: 'night-den', cls: 'tile-ikai', name: '異' }, // 印だけを見せ、文字は書かない（作者の指定）
    { html: char(shelf.label), sub: shelf.sub, action: shelf.action, cls: shelf.cls },
    { html: char('見'), sub: '名簿', action: 'goto-roster' },
    { html: char('保'), sub: 'セーブ', action: 'manual-save' },
    { html: char('帰'), sub: '舟', action: 'night-boat', cls: 'tile-rest' },
  ];
};
const TILES = {
  base: baseTiles,
  boat: () => [wide('舟に戻る', 'night-home'), wide('まだ残る', 'night-base')],
  den: () => [wide('幕をくぐる', 'night-sure'), wide('戻る', 'night-base')],
  sure: () => [wide('くぐる', 'night-through'), wide('やめる', 'night-den')],
  battle: () => [wide('勝った', 'night-win'), wide('負けた', 'night-lose')],
};
const renderTile = ({ html, sub, action, cls = '', name }, index, cursorIndex) => `
      <button class="tile-btn ${cls} ${index === cursorIndex ? 'is-cursor' : ''}" data-action="${action}"${name ? ` aria-label="${name}"` : ''}>${html}${sub ? `<span class="tile-sub">${sub}</span>` : ''}</button>`;

const renderIsland = () => `<div class="game-stage stage-curse">${renderStageHero('base')}</div>`;
const renderRoom = (state) => `<div class="nt-room"><div class="nt-den" style="--open:${hintOf(state).open}"><i></i></div></div>`;
const STAGES = {
  base: renderIsland, boat: renderIsland, den: renderRoom, sure: renderRoom,
  battle: () => '<div class="tk-stage stage-south is-night"></div>', // 5段目で、サイコロ勝負の画面に替える
};

const sureText = (state) => `${isTagPlaced(state) ? '棚の<em>三〇七札</em>を、懐に入れた。' : '懐の<em>三〇七札</em>が、冷たい。'}<br>幕をくぐったら、<em>勝負が終わるまで、戻れない</em>。`;
const MESSAGES = {
  base: (state) => state.message,
  boat: () => '舟に戻って、みんなと帰るか？',
  den: (state) => `${hintOf(state).text}<small>${hintOf(state).tin}</small>`,
  sure: sureText,
  battle: () => 'ここに、<em>サイコロ勝負</em>が入る（作成中）。<br>いまは、結果を選んで進む。',
};

export function renderNightScreen(state, cursorIndex, escapeName) {
  const view = nightOf(state);
  const text = MESSAGES[view](state).replaceAll('{hero}', () => escapeName(state.team?.[0]?.name ?? '主人公'));
  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      ${STAGES[view](state)}
      <div class="msg-bar"><div class="msg-inner nt-msg${['den', 'sure'].includes(view) ? ' is-tall' : ''}" role="status">${text}</div></div>
      <div class="cmd-dock ${view === 'base' ? 'cmd-dock-6' : 'tk-choice'}">${TILES[view](state).map((tile, index) => renderTile(tile, index, cursorIndex)).join('')}
      </div>
    </section>`;
}

const isCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// 夜の島の操作。受け持つ操作なら、済ませて true を返す
export function createNightDesk({ getState, commit }) {
  let lockedUntil = 0;
  let isPassing = false; // 幕をくぐっている途中
  const change = (act) => () => { lockedUntil = Date.now() + LOCK_MS; act(getState()); commit(); };
  const look = (view) => change((state) => lookAtNight(state, view));
  const enter = change(goBeyond);

  function goThrough() {
    if (isCalm()) return enter();
    const room = document.querySelector('.nt-room');
    const den = room?.querySelector('.nt-den');
    if (!den) return enter();
    isPassing = true;
    room.classList.add('is-through');
    let frame = hintOf(getState()).open;
    const timer = setInterval(() => {
      frame = Math.min(frame + 1, LAST_FRAME);
      den.style.setProperty('--open', frame);
      if (frame === LAST_FRAME) clearInterval(timer);
    }, FRAME_MS);
    setTimeout(() => { isPassing = false; enter(); }, THROUGH_MS);
  }

  const ACTIONS = {
    'night-base': look('base'), 'night-den': look('den'), 'night-sure': look('sure'), 'night-boat': look('boat'),
    'night-home': change(leaveIsland), 'night-through': goThrough,
    'night-win': change((state) => settleBattle(state, true)), 'night-lose': change((state) => settleBattle(state, false)),
  };
  const BACK = { den: 'night-base', sure: 'night-den', boat: 'night-base' };

  return {
    handle(action) {
      if (isPassing) return true;
      const state = getState();
      const wanted = action === 'pad-b' && state.screen === 'base' ? BACK[nightOf(state)] : action;
      if (!ACTION.test(wanted ?? '')) return false;
      if (Date.now() >= lockedUntil) ACTIONS[wanted]?.();
      return true;
    },
  };
}
