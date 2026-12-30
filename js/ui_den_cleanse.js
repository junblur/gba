// 賭場の浄化の見せ方の部品: 悪い道具を並べる盆・賭けている道具の行・結果の文。決まりは den_cleanse.js、画面の組み立ては ui_den.js
import { pairOf, PAIR_GIFTS } from './den.js';
import { badTools, isSure, missesOf, SURE_MISSES } from './den_cleanse.js';
import { isEaten } from './den_snack.js';
import { shelfOf, toolDef, toolId } from './island.js';
import { renderItemIcon } from './item_icon.js';
import { ITEM_DEFS } from './items.js';

const toolName = (id) => `「${ITEM_DEFS[id].name}」`;
// 棚へ押し戻された道具があれば、名前を出す
export function mendNews(game) {
  const { to, note, pushed } = game.mended;
  const gift = pairOf(game) ? ` ツキ+${PAIR_GIFTS[pairOf(game)]}` : '';
  return [
    !(game.isShort && note) && `<b>${toolName(to)}に直った！${gift}</b>`,
    note && note.replace(/、..用の枠/, '、枠'),
    pushed && `${toolName(pushed)}は、棚へ戻した。`,
  ].filter(Boolean).map((line) => `${line}<br>`).join('');
}
// 没収とつまみ食いは、浄化の番でも起きるので、先に知らせる
export function missNews(game, isNextSure) {
  const lost = game.seized.length > 0 ? `雑嚢の${game.seized.length}つを、没収された……` : isEaten(game.snack) ? (game.snack.kind === 'food' ? `隊の食糧-${game.snack.food}` : `「${ITEM_DEFS[game.snack.kind].name}」を1つ、食べられた……`) : '';
  return `<b>厄は、落ちなかった。${isNextSure ? '次は必ず直る。' : ''}${lost ? `<br>${lost}` : ''}</b><br>`;
}

const renderPips = (state, kind) => `<span class="cz-pips" aria-label="外れ${missesOf(state, kind)}回">${Array.from({ length: SURE_MISSES }, (_, index) => `<i class="${index < missesOf(state, kind) ? 'is-on' : ''}"></i>`).join('')}</span>`;

// 悪い道具を並べる盆。盤の代わりに出す
export function renderTray(state) {
  const { kind: picked } = state.den.cleanse;
  const { out } = shelfOf(state);
  return `<div class="cz-tray">${badTools(state).map((kind) => `<button type="button" class="cz-tool${kind === picked ? ' is-picked' : ''}" data-action="den-tool" data-id="${kind}" aria-label="${toolDef(state, kind).name}">${renderItemIcon(toolDef(state, kind).id)}${out.includes(kind) ? '<b>持出</b>' : ''}${isSure(state, kind) ? '<u>必ず</u>' : renderPips(state, kind)}</button>`).join('')}</div><div class="cz-note"><span>外れ</span><i class="is-on"></i><i class="is-on"></i><span>の次は、必ず直る</span></div>`;
}

// 賭けている道具。丼の下に出す
export function renderStake(state) {
  const kind = state.den.game?.cleanse ?? state.den.cleanse.kind;
  const bad = toolId(kind, false);
  const good = toolId(kind, true);
  const { game } = state.den;
  const isDone = Boolean(game?.mended) && !game.isShowing;
  return `<div class="cz-stake${isDone ? ' is-done' : ''}">${renderItemIcon(isDone ? good : bad)}<span>${isDone ? '直った！' : `外れ${game?.isYield ? '' : renderPips(state, kind)}`}</span><b>▶</b><span class="cz-goal">${renderItemIcon(good)}</span></div>`;
}
