// 鬼哭島の「九つの棚」の画面。持ち出す道具を入れ替える。戦線では、同じ棚を控えの帳面として見るだけ
// 決まりは island.js。いま選んでいる道具などは、セーブに入れない（view）
import { FRONTS } from './config.js';
import { openEvent, WELL } from './events.js';
import {
  isAtShelf, isBadTool, isFound, isGoodTool, isShelfKnown, isStuck, outTools, shelfOf, storeTool, takeTool, TOOL_GROUPS, toolDef, TOOLS,
} from './island.js';
import { renderItemIcon } from './item_icon.js';
import { hasSeenSeat, liftTag, placeTag, TAG_SEAT } from './kaii.js';
import { renderStatusHeader } from './ui_hud.js';
import { ninthMessage, renderTagIcon, senseGlow, TAG_DOCK, TAG_NOTES, tagDock } from './ui_kaii.js';

const NINTH = 'ninth'; // 九つ目の棚。道具の跡も、名札もない
const CELLS = ['ball', 'mask', NINTH, 'glove', 'bat', 'boots', 'canteen', 'cap', 'band']; // 左上から
const PLATES = { ball: '投', mask: '捕', glove: '二', bat: '三', boots: '遊', canteen: '左', cap: '中', band: '右' }; // 名札は守備位置
const COLUMNS = 3;
const CELL_STEP = { x: 88, y: 58, edge: 3 }; // 棚の絵（tools/art/shelf.py）の枠
const GROUP_IDS = Object.keys(TOOL_GROUPS);
const SLOTS = GROUP_IDS.flatMap((group) => Array.from({ length: TOOL_GROUPS[group].size }, (_, index) => ({ group, index })));
const ROWS = { slots: 0, cells: 1, dock: 1 + CELLS.length / COLUMNS }; // 十字キーで動く段。枠・棚の3段・下のボタン
const DOCK_START = { row: ROWS.dock, col: 0 };
const IDLE = { picked: null, isSwapping: false, note: '', at: DOCK_START };

const groupOf = (kind) => TOOLS[kind].group;
const groupName = (kind) => TOOL_GROUPS[groupOf(kind)].name;
const nameOf = (state, kind) => toolDef(state, kind).name;
const title = (state, kind, extra = '') => `<b${isBadTool(state, kind) ? ' class="is-bad"' : ''}>${nameOf(state, kind)}${extra}</b>`;
const hasRoom = (state, group) => outTools(state, group).length < TOOL_GROUPS[group].size;
const isOut = (state, kind) => shelfOf(state).out.includes(kind);

// 拠点の「棚」のボタン。下の字は、厄・空きの数・入替のどれか
export function shelfTile(state) {
  const { out } = shelfOf(state);
  const free = SLOTS.length - out.length;
  const sub = out.some((kind) => isBadTool(state, kind)) ? '厄あり' : free > 0 ? `空き${free}` : '入替';
  return { label: '棚', sub, action: 'shelf-enter', cls: 'tile-shelf' };
}

// 道具袋の「持ち物」のいちばん上に出す帯
export function renderShelfBand(state) {
  if (!isShelfKnown(state)) return '';
  const counts = GROUP_IDS.map((group) => `${TOOL_GROUPS[group].name} ${outTools(state, group).length}/${TOOL_GROUPS[group].size}`).join('　');
  return `<button type="button" class="shelf-band" data-action="shelf-enter"><span>九つの棚<small>${counts}</small></span><u>${isAtShelf(state) ? '入れ替える' : '見る'}</u></button>`;
}

function renderSlot(state, view, group, index) {
  const kind = outTools(state, group)[index];
  const isHere = view.at.row === ROWS.slots && SLOTS[view.at.col].group === group && SLOTS[view.at.col].index === index;
  const attrs = `data-action="shelf-slot" data-group="${group}" data-index="${index}"`;
  if (!kind) return `<button type="button" class="shelf-slot is-empty${isHere ? ' is-picked' : ''}" ${attrs} aria-label="${TOOL_GROUPS[group].name}の空き"></button>`;
  const isCurse = isBadTool(state, kind);
  const isTarget = view.isSwapping && group === groupOf(view.picked) && !isCurse;
  const classes = [isCurse && 'is-curse', (view.isSwapping ? isHere : view.picked === kind) && 'is-picked', isTarget && 'is-swap'].filter(Boolean).join(' ');
  return `<button type="button" class="shelf-slot ${classes}" ${attrs} aria-label="${nameOf(state, kind)}">${renderItemIcon(toolDef(state, kind).id)}${isCurse ? '<b class="shelf-tag is-curse">厄</b>' : ''}</button>`;
}

const renderSlots = (state, view) => GROUP_IDS.map((group) => {
  const { name, size } = TOOL_GROUPS[group];
  const slots = Array.from({ length: size }, (_, index) => renderSlot(state, view, group, index)).join('');
  return `<div class="shelf-group"><span>${name}<small>${outTools(state, group).length}/${size}</small></span><div class="shelf-slots">${slots}</div></div>`;
}).join('');

function tagOf(state, kind) {
  if (!isFound(state, kind)) return '<b class="shelf-tag is-unknown">？</b>';
  const { out, bag } = shelfOf(state);
  if (out.includes(kind)) return '<b class="shelf-tag">持出</b>';
  if (bag.includes(kind)) return '<b class="shelf-tag is-bag">荷</b>';
  return isBadTool(state, kind) ? '<b class="shelf-tag is-curse">厄</b>' : '';
}

function renderCell(state, view, kind, index) {
  const { x, y, edge } = CELL_STEP;
  const style = `left:${edge + (index % COLUMNS) * x}px;top:${edge + Math.floor(index / COLUMNS) * y}px`;
  const glow = kind === NINTH ? senseGlow(state) : 0;
  const open = `<button type="button" class="shelf-cell${view.picked === kind ? ' is-picked' : ''}${glow ? ' has-sense' : ''}" style="${style}${glow ? `;--sense:${glow}` : ''}" data-action="shelf-pick" data-kind="${kind}"`;
  if (kind === NINTH) return `${open} aria-label="九つ目の棚">${renderTagIcon(state)}<b class="shelf-name is-torn"></b></button>`;
  const { out, bag } = shelfOf(state);
  const isAway = !isFound(state, kind) || out.includes(kind) || bag.includes(kind); // 棚に、跡だけが残る
  const icon = isAway ? `<span class="shelf-trace">${renderItemIcon(`kikoku_${kind}_good`)}</span>` : renderItemIcon(toolDef(state, kind).id);
  return `${open} aria-label="${PLATES[kind]}の棚 ${isFound(state, kind) ? nameOf(state, kind) : 'まだ見つけていない'}">${icon}<b class="shelf-name">${PLATES[kind]}</b>${tagOf(state, kind)}</button>`;
}

function describe(state, kind) {
  const { place } = TOOLS[kind];
  if (!isFound(state, kind)) return `<b>？？？</b>跡だけが残っている。${place === 'curse' ? `${isAtShelf(state) ? 'この島' : '鬼哭島'}の、どこかにあるらしい。` : `${FRONTS[place].name}へ、流れたらしい。`}`;
  const { note, effect } = toolDef(state, kind);
  const cure = state.eventCounts?.[WELL] > 0 ? '賭場で直せる。' : ''; // 賭場を見つけるまでは、直し方を言わない
  const tail = shelfOf(state).bag.includes(kind) ? '荷の中だ。島に着くまで使えない。'
    : !isBadTool(state, kind) ? note : isStuck(state, kind) ? `${cure ? '' : '厄がついて、'}手放せない。${cure}` : `棚${cure ? 'なら' : 'にある間は、'}害はない。${cure}`;
  return `${title(state, kind, `　${groupName(kind)}`)}${effect}<br>${tail}`;
}

function messageOf(state, { picked, isSwapping, note }) {
  if (note) return note;
  if (isSwapping) return `${title(state, picked)}${groupName(picked)}は、いっぱいだ。どれと入れ替える？`;
  if (picked === NINTH) return ninthMessage(state);
  if (picked) return describe(state, picked);
  return isAtShelf(state) ? '持ち出す道具を選べ。<br>試合用は3つ、任務用は2つまでだ。' : '棚の控えだ。<br>入れ替えは、鬼哭島でしかできない。';
}

function dockOf(state, { picked, isSwapping, note }) {
  const back = { label: '戻る', action: 'shelf-leave' };
  if (isSwapping) return [{ label: 'やめる', action: 'shelf-cancel' }];
  const tag = picked === NINTH && !note && tagDock(state);
  if (tag) return [tag, back];
  if (note || !isAtShelf(state) || !TOOLS[picked] || !isGoodTool(state, picked)) return [back];
  if (isOut(state, picked)) return [{ label: '棚へ戻す', action: 'shelf-store' }, back];
  return [hasRoom(state, groupOf(picked)) ? { label: '持ち出す', action: 'shelf-take' } : { label: '入れ替える', action: 'shelf-swap' }, back];
}

export function renderShelfScreen(state, view = IDLE) {
  const dock = dockOf(state, view);
  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      <div class="shelf-stage${isAtShelf(state) ? '' : ' is-note'}">
        <div class="shelf-carry">${renderSlots(state, view)}</div>
        <div class="shelf-box">${CELLS.map((kind, index) => renderCell(state, view, kind, index)).join('')}</div>
      </div>
      <div class="msg-bar shelf-msg"><div class="msg-inner" role="status">${messageOf(state, view)}</div></div>
      <div class="cmd-dock${dock.length > 1 ? ' shelf-dock' : ''}">${dock.map(({ label, action }, index) => `
        <button type="button" class="tile-btn tile-wide ${view.at.row === ROWS.dock && index === view.at.col ? 'is-cursor' : ''}" data-action="${action}"><span class="tile-char">${label}</span></button>`).join('')}
      </div>
    </section>`;
}

// 棚から下のボタンへ移るとき、はじめに選ばれている所。札を取るボタンだけは、うっかり押さないように「戻る」を選ぶ
const dockStart = (state, view) => ({ row: ROWS.dock, col: dockOf(state, view)[0].action === TAG_DOCK.lift.action ? 1 : 0 });

const keep = (index, length) => Math.max(0, Math.min(length - 1, index));
const STEPS = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };

// 十字キーの行き先。入れ替える相手を選ぶ間は、枠と「やめる」だけを動く
export function moveOf(state, view, dir) {
  const [down, side] = STEPS[dir] ?? [0, 0];
  const lengthOf = (row) => (row === ROWS.slots ? SLOTS.length : row === ROWS.dock ? dockOf(state, view).length : COLUMNS);
  const row = view.isSwapping && down ? (down < 0 ? ROWS.slots : ROWS.dock) : keep(view.at.row + down, ROWS.dock + 1);
  return { row, col: keep(view.at.col + side, lengthOf(row)) };
}

// commit は、セーブして描き直す
export function createShelfDesk({ getState, commit }) {
  let view = IDLE;
  let isFromBag = false; // 道具袋から入ったか。戻る先が変わる

  const show = (changes) => { view = { ...IDLE, ...changes }; commit(); };
  const pick = (picked, at = dockStart(getState(), { ...IDLE, picked })) => show({ picked, at });

  function enter(state) {
    isFromBag = state.screen === 'roster';
    state.screen = 'shelf';
    show({});
  }
  function leave(state) {
    state.screen = isFromBag || !isAtShelf(state) ? 'roster' : 'base'; // 開き直して入った所がわからないときも、行き止まりにしない
    show({});
  }
  function take(state) {
    if (takeTool(state, view.picked)) show({ picked: view.picked, note: `${title(state, view.picked)}持ち出した。` });
  }
  function store(state) {
    if (storeTool(state, view.picked)) show({ picked: view.picked, note: `${title(state, view.picked)}棚へ戻した。` });
  }
  // はじめて置いたときだけ、会話が始まる
  function putTag(state) {
    if (!placeTag(state)) return;
    if (hasSeenSeat(state)) return void show({ picked: NINTH, note: TAG_NOTES.put });
    openEvent(state, TAG_SEAT);
    commit();
  }
  function takeTag(state) {
    if (liftTag(state)) show({ picked: NINTH, note: TAG_NOTES.lift });
  }
  const swap = () => show({ picked: view.picked, isSwapping: true, at: { row: ROWS.slots, col: SLOTS.findIndex(({ group }) => group === groupOf(view.picked)) } });

  function swapWith(state, other, at) {
    const { picked } = view;
    if (!other || groupOf(other) !== groupOf(picked)) return show({ ...view, at, note: `${title(state, picked)}これは、${groupName(picked)}だ。光っている枠から選べ。` });
    if (isBadTool(state, other)) return show({ ...view, at, note: `${title(state, other)}厄がついて、手放せない。ほかの道具を選べ。` });
    if (takeTool(state, picked, other)) show({ picked, note: `${title(state, picked)}持ち出した。${nameOf(state, other)}は、棚へ戻した。` });
  }
  // 空いた枠。選んである道具を、そのまま入れられる
  function pressEmpty(state, group) {
    const { picked } = view;
    const canTake = isAtShelf(state) && TOOLS[picked] && isGoodTool(state, picked) && !isOut(state, picked);
    if (!canTake) return show({});
    if (groupOf(picked) === group) return take(state);
    show({ picked, note: `${title(state, picked)}これは、${groupName(picked)}だ。${TOOL_GROUPS[group].name}の枠には、入らない。` });
  }
  function pressSlot(state, { group, index }) {
    const at = { row: ROWS.slots, col: SLOTS.findIndex((slot) => slot.group === group && slot.index === Number(index)) };
    const kind = outTools(state, group)[Number(index)];
    if (view.isSwapping) return swapWith(state, kind, at);
    if (kind) return pick(kind);
    pressEmpty(state, group);
  }

  function move(state, { dir }) {
    const at = moveOf(state, view, dir);
    if (view.isSwapping) return show({ ...view, note: '', at });
    if (at.row === ROWS.dock) return show({ ...view, at });
    pick(at.row === ROWS.slots ? outTools(state, SLOTS[at.col].group)[SLOTS[at.col].index] ?? null : CELLS[(at.row - ROWS.cells) * COLUMNS + at.col], at);
  }
  // 道具の上のAは、下のボタンへ移るだけ
  function pressA(state) {
    const { row, col } = view.at;
    if (row === ROWS.dock) return ACTIONS[dockOf(state, view)[keep(col, dockOf(state, view).length)].action](state);
    if (row === ROWS.slots && view.isSwapping) return pressSlot(state, SLOTS[col]);
    show({ ...view, at: dockStart(state, view) });
  }
  const ACTIONS = {
    'shelf-pick': (state, { kind }) => { if (CELLS.includes(kind)) pick(kind); },
    'shelf-slot': pressSlot,
    'shelf-take': take,
    'shelf-store': store,
    'shelf-swap': swap,
    [TAG_DOCK.put.action]: putTag,
    [TAG_DOCK.lift.action]: takeTag,
    'shelf-cancel': () => pick(view.picked),
    'shelf-leave': leave,
    'pad-dir': move,
    'pad-a': pressA,
    'pad-b': (state) => (view.isSwapping ? pick(view.picked) : view.picked ? show({}) : leave(state)),
  };

  return {
    render: (state) => renderShelfScreen(state, view),
    // 札の話から戻ったときに、九つ目の棚を選んでおく。描き直すのは、呼んだ側
    showNinth() { view = { ...IDLE, picked: NINTH, at: dockStart(getState(), { ...IDLE, picked: NINTH }) }; },
    // 受け持つ操作なら、済ませて true を返す
    handle(action, target) {
      const state = getState();
      if (action === 'shelf-enter') {
        if (isShelfKnown(state) && ['base', 'roster'].includes(state.screen)) enter(state);
        return true;
      }
      if (state.screen !== 'shelf' || !(action.startsWith('shelf-') || action.startsWith('pad-'))) return false;
      ACTIONS[action]?.(state, target?.dataset ?? {});
      return true;
    },
  };
}
