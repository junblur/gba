// 伝令に走らせる隊員を選ぶ画面
import { blockNote, MESSAGES, messageIdOf, messagesLeft, messengersOf, sideOf } from './messengers.js';
import { renderMessageIcon } from './ui_command.js';
import { renderPortrait } from './ui_portrait.js';

const PROMPT = 'だれを走らせる？ 1人1回だ。';

function renderRow(m, member, isSelected) {
  const id = messageIdOf(member);
  const note = blockNote(m, member);
  return `
        <button type="button" class="mg-row ${isSelected ? 'is-selected' : ''}" data-action="mg-pick" data-member-id="${member.id}" ${note ? 'disabled' : ''}>
          ${renderPortrait(member)}${renderMessageIcon(id)}
          <span class="mg-text"><span><b>${MESSAGES[id].name}</b><small>${member.name}</small></span><em>${MESSAGES[id][sideOf(m)].desc}</em></span>
          ${note ? `<i class="mg-note">${note}</i>` : ''}
        </button>`;
}

export function renderMessengerScreen({ team, royalMatch: m }) {
  const members = messengersOf(team, m);
  const picked = members.find(({ id }) => id === m.messenger.id);
  const situation = `${m.outs}死 ${m.runners === 'なし' ? '走者なし' : m.runners}`;
  return `
    <section class="game-screen od-screen">
      <div class="od-head"><span>${m.half === 'top' ? '攻撃' : '守備'}の伝令　残り${messagesLeft(m)}回</span><span>${m.inning} ${situation}</span></div>
      <div class="mg-list">${members.map((member) => renderRow(m, member, member === picked)).join('')}
      </div>
      <div class="msg-bar"><div class="msg-inner">${picked ? `${picked.name}「${MESSAGES[messageIdOf(picked)].line}」` : PROMPT}</div></div>
      <div class="cmd-dock cmd-dock-6 od-dock">
        <button class="tile-btn" data-action="mg-close"><span class="tile-char">やめる</span></button>
        <button class="tile-btn is-cursor od-start" data-action="mg-send" ${picked ? '' : 'disabled'}><span class="tile-char">走らせる</span></button>
      </div>
    </section>
  `;
}
