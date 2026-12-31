// 司令本部の下のボタン。「保」は「セーブ・表紙へ・やめる」を選ばせる。途中で帰還できる週からは「故郷へ帰還」も足し、もう一度確かめる
import { CLINIC, isClinicOpen } from './clinic.js';
import { isCurseIslandShown } from './flow.js';
import { mapFronts } from './ui_map.js';

const FRONT_TILES = { north: { label: '北' }, west: { label: '西' }, south: { label: '南' }, curse: { label: '鬼', cls: 'tile-curse' }, [CLINIC]: { label: '医', cls: 'tile-clinic' } };
const ASKS = {
  base: {
    text: '記録を残すか？ 「表紙へ」を選ぶと、セーブして表紙に戻る。対戦は表紙から。',
    start: 0,
    items: [{ label: 'セーブ', action: 'manual-save' }, { label: '表紙へ', action: 'save-title' }, { label: 'やめる', action: 'save-close' }],
  },
  menu: { // 途中で帰還できる週から
    text: '記録を残すか？ 「故郷へ帰還」を選ぶと、ここで物語が終わる。',
    start: 0,
    items: [{ label: 'セーブ', action: 'manual-save' }, { label: '表紙へ', action: 'save-title' }, { label: 'やめる', action: 'save-close' }, { label: '故郷へ帰還', action: 'save-end', cls: 'is-end' }],
  },
  end: {
    text: '本当に、故郷へ帰還して物語を終えるか？',
    start: 1, // 押しまちがえて終わらないように、「やめる」から始める
    items: [{ label: '終える', action: 'do-early-return', cls: 'is-end' }, { label: 'やめる', action: 'save-close' }],
  },
};

export const askTextOf = ({ saveAsk }) => ASKS[saveAsk]?.text ?? null;

function tilesOf(fronts, canReturn) {
  return [
    ...fronts.map((front) => ({ ...FRONT_TILES[front], action: 'select-front', front })),
    { label: '昇', action: 'goto-upgrade' },
    { label: '見', action: 'goto-roster' },
    { label: '交', action: 'exchange-enter', cls: 'tile-store' },
    canReturn ? { label: '保', sub: '帰還', action: 'save-menu' } : { label: '保', action: 'save-base' },
  ];
}

// 交換所や「保」から戻ったとき、カーソルを置く所
const dockIndex = (action, hasCurse, hasClinic) => tilesOf(mapFronts(hasCurse, hasClinic), false).findIndex((tile) => tile.action === (action === 'manual-save' ? 'save-base' : action));

export function renderCommandDock({ saveAsk, cursorIndex, hasCurse, hasClinic, canReturn }) {
  const ask = ASKS[saveAsk];
  const tiles = ask ? ask.items.map((item) => ({ ...item, cls: `tile-wide ${item.cls ?? ''}` })) : tilesOf(mapFronts(hasCurse, hasClinic), canReturn);
  return `<div class="cmd-dock ${ask ? 'cmd-dock-ask' : 'cmd-dock-6'}">${tiles.map(({ label, sub, action, front, cls = '' }, index) => `
      <button class="tile-btn ${cls} ${index === cursorIndex ? 'is-cursor' : ''}" data-action="${action}" ${front ? `data-front="${front}"` : ''}>
        <span class="tile-char">${label}</span>${sub ? `<span class="tile-sub">${sub}</span>` : ''}
      </button>`).join('')}</div>`;
}

const LEAVING = ['select-front', 'do-early-return']; // 「保」の選択中に地図を押したときや、帰還するときは、選択をやめる

// save は、セーブできたら true を返す
export function createCommandDesk({ getState, setCursor, save, render, openTitle = () => {} }) {
  // 選択を閉じ、押したボタンにカーソルを置く
  function close(action) {
    const state = getState();
    state.saveAsk = null;
    setCursor(dockIndex(action, isCurseIslandShown(state), isClinicOpen(state)));
    save();
    render();
  }
  function ask(saveAsk) {
    getState().saveAsk = saveAsk;
    setCursor(ASKS[saveAsk].start);
    render();
  }
  function saveNow() {
    const state = getState();
    const wasAsking = Boolean(state.saveAsk);
    state.saveAsk = null;
    state.message = save() ? '現在の進行状況をセーブしました！' : 'セーブに失敗しました…';
    if (wasAsking) return close('manual-save');
    save();
    return render();
  }
  function goTitle() {
    getState().saveAsk = null;
    save();
    openTitle();
  }
  const ACTIONS = { 'save-base': () => ask('base'), 'save-menu': () => ask('menu'), 'save-title': goTitle, 'save-end': () => ask('end'), 'save-close': () => close('manual-save'), 'manual-save': saveNow };

  return {
    close,
    // 受け持つ操作なら、済ませて true を返す
    handle(action) {
      const state = getState();
      if (action === 'pad-b' && state.screen === 'command' && state.saveAsk) {
        close('manual-save');
        return true;
      }
      if (LEAVING.includes(action)) state.saveAsk = null;
      if (!Object.hasOwn(ACTIONS, action)) return false;
      ACTIONS[action]();
      return true;
    },
  };
}
