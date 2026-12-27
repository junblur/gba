// 試合の「伝令・固有・交代」のボタン。絵は tools/art/command_icons.py で img/commands.png に作る（並びは ICONS と同じ）
const ICONS = ['denrei', 'unique', 'change'];

export const renderCommandIcon = (id) => `<i class="cmd-icon" style="--icon:${ICONS.indexOf(id)}" aria-hidden="true"></i>`;

const renderButton = ({ icon, action, label, isOff }) => `
            <button type="button" class="rm-mini-btn" data-action="${action}" ${isOff ? 'disabled' : ''}>${renderCommandIcon(icon)}<span>${label}</span></button>`;

// denreiLeft は、いまの攻守で使える伝令の残り
export function renderCommandButtons({ isDone, denreiLeft, canUnique, canChange }) {
  return `
          <div class="rm-sub-controls">${[
    { icon: 'denrei', action: 'match-denrei', label: `伝令(${denreiLeft})`, isOff: denreiLeft <= 0 || isDone },
    { icon: 'unique', action: 'match-unique', label: `固有${canUnique ? '' : '(済)'}`, isOff: !canUnique },
    { icon: 'change', action: 'match-sub', label: '交代', isOff: !canChange },
  ].map(renderButton).join('')}
          </div>`;
}
