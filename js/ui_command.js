// 試合の「伝令・固有・交代」のボタン。絵は tools/art/command_icons.py で img/commands.png に作る（並びは ICONS と同じ）。
// 固有の技だけは、操作している隊員の技の絵にする（tools/art/move_icons.py で img/moves.png に作る。並びは MOVES と同じ）
import { MOVES } from './unique_moves.js';
import { MESSAGES } from './messengers.js';

const ICONS = ['denrei', 'unique', 'change'];
const MOVE_ORDER = Object.keys(MOVES);
const MESSAGE_ORDER = Object.keys(MESSAGES);
const MOVE_NOTES = { used: '済', off: '登板中だけ' };

export const renderCommandIcon = (id) => `<i class="cmd-icon" style="--icon:${ICONS.indexOf(id)}" aria-hidden="true"></i>`;

export const renderMoveIcon = (id) => `<i class="move-icon" style="--move:${MOVE_ORDER.indexOf(id)}" aria-hidden="true"></i>`;

// 隊員ごとの伝令の絵。tools/art/messenger_icons.py で img/messengers.png に作る（並びは MESSAGES と同じ）
export const renderMessageIcon = (id) => `<i class="mg-icon" style="--msg:${MESSAGE_ORDER.indexOf(id)}" aria-hidden="true"></i>`;

const renderButton = ({ icon, action, label, isOff }) => `
            <button type="button" class="rm-mini-btn" data-action="${action}" ${isOff ? 'disabled' : ''}>${icon}<span>${label}</span></button>`;

const activeNote = ({ turns, left }) => (turns > 1 ? `あと${left}人` : '発動中');
const moveNote = (move) => (move.state === 'active' ? activeNote(move) : MOVE_NOTES[move.state] ?? '');
const renderMoveLabel = (move) => `${move.name}${moveNote(move) ? `<small>${moveNote(move)}</small>` : ''}`;

// denreiLeft は、いまの攻守で使える伝令の残り。canSend は、走れる隊員がいる印。move は、操作している隊員の技（unique_moves.js の moveOnField）
export function renderCommandButtons({ isDone, denreiLeft, canSend = denreiLeft > 0, move, canChange }) {
  return `
          <div class="rm-sub-controls">${[
    { icon: renderCommandIcon('denrei'), action: 'match-denrei', label: `伝令(${denreiLeft})`, isOff: !canSend || isDone },
    { icon: renderMoveIcon(move.id), action: 'match-unique', label: renderMoveLabel(move), isOff: isDone || move.state !== 'ready' },
    { icon: renderCommandIcon('change'), action: 'match-sub', label: '交代', isOff: !canChange },
  ].map(renderButton).join('')}
          </div>`;
}
