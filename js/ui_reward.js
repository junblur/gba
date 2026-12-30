// 御前試合のあとの、ごほうびを受け取る画面。賞状の形で、もらえるものを上から順に出す
import { ABILITY_DEFS } from './abilities.js';
import { FEATS, featMorale } from './feats.js';
import { ITEM_DEFS } from './items.js';
import { renderItemIcon } from './item_icon.js';
import { ACE_GROWTH, MATE_GROWTH, moraleOf, needsAce, rewardOf, triumphOf } from './match_reward.js';
import { pitchTypeOf } from './pitch_types.js';
import { renderAbilityBadge, renderAbilityIcon, renderRankMark } from './ui_ability.js';
import { renderStageHero } from './ui_event.js';
import { PYO_NOTE } from './ui_hud.js';

const LOOKS = {
  win: { title: '戦功賞', seal: '勝', face: 'smirk', text: 'よくやった！ この調子で頼むぞ！' },
  draw: { title: '敢闘賞', seal: '分', face: 'base', text: '互角の戦いだった。次こそ勝とう！' },
  lose: { title: '敢闘賞', seal: '敢', face: 'cry', text: '負けはしたが、得るものはあった……。' },
};
const ROW_GAP_MS = 180;

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeText = (text) => String(text ?? '').replace(/[&<>"']/g, (letter) => ESCAPES[letter]); // 名前は、選手が自由に付けられる

// 殊勲の働きで、弱点が1つ消えたこと
function overcomeRow({ name, abilityId }) {
  const ability = ABILITY_DEFS[abilityId];
  return { icon: renderAbilityIcon(ability), label: `<em class="rw-honor">克服</em>${escapeText(name)}`, value: `${renderAbilityBadge(ability)}ヲ克服ス`, className: 'is-ability' };
}

export function renderRewardScreen(state) {
  const match = state.royalMatch;
  const reward = rewardOf(match);
  const look = LOOKS[reward.result];
  const before = state.points ?? 0;
  const morale = moraleOf(match);
  const triumph = triumphOf(state, match);
  const rows = [
    ...reward.lines.map(({ label, points }) => ({ label, value: `経験点 +${points}` })),
    ...(reward.pyo ? [{ icon: PYO_NOTE, label: 'ピョー', note: '司令本部の交換所で使える', value: `+${reward.pyo}`, className: 'is-pyo' }] : []),
    ...reward.items.map(({ id, count }) => ({ icon: renderItemIcon(id), label: ITEM_DEFS[id].name, note: ITEM_DEFS[id].desc, value: `×${count}`, className: 'is-item' })),
    ...(match.awards ?? []).map(({ title, name, abilityId }) => {
      const ability = ABILITY_DEFS[abilityId];
      return { icon: renderAbilityIcon(ability), label: `<em class="rw-honor">${title}</em>${escapeText(name)}`, note: ability.desc, value: `${renderRankMark(ability)}${renderAbilityBadge(ability)}`, className: 'is-ability' };
    }),
    ...(match.overcome ? [overcomeRow(match.overcome)] : []),
    ...(reward.isFinal ? [] : [{ label: '試合に出た仲間たちも成長', ...(needsAce(state) ? { note: `投手の制球と持久力は +${ACE_GROWTH}` } : {}), value: `能力 +${MATE_GROWTH}`, className: 'is-item' }]),
    ...(match.matePitches ?? []).map(({ id, ball, lv, isNew }) => {
      const { name, gloss, note } = pitchTypeOf(ball);
      const mate = state.team.find((member) => member.id === id);
      return { label: `${escapeText(mate?.name)}が、${isNew ? '新しい球を覚えた' : '球を磨いた'}`, note: `${gloss}。${note}`, value: `${name} Lv${lv}`, className: 'is-item' };
    }),
    ...(match.feats?.length ? [{ label: '感状', note: [...new Set(match.feats.map(({ id }) => FEATS[id].name))].join('・'), value: `士気 +${featMorale(match.feats)}` }] : []),
    triumph
      ? { label: `士気（${triumph.name}）`, value: `+${morale + triumph.morale}　ツキ +${triumph.luck}` }
      : { label: '士気', value: morale > 0 ? `+${morale}` : `${morale}`, className: morale > 0 ? '' : 'is-down' },
  ];
  return `
    <section class="game-screen">
      <div class="rw-stage${match.awards?.length ? ' has-awards' : ''}">
        <div class="rw-paper is-${reward.result}${reward.isFinal ? ' is-final' : ''}">
          <h2>${look.title}</h2>
          <p class="rw-score">${match.title}　対 ${match.enemyTeam}<b>${match.score.team} - ${match.score.enemy}</b></p>
          <ul>
            ${rows.map(({ icon = '', label, note = '', value, className = '' }, i) => `
              <li class="${className}" style="animation-delay:${(i + 1) * ROW_GAP_MS}ms">${icon}<span>${label}${note ? `<small>${note}</small>` : ''}</span><b>${value}</b></li>
            `).join('')}
          </ul>
          ${reward.isFinal ? '' : `<p class="rw-total" style="animation-delay:${(rows.length + 1) * ROW_GAP_MS}ms">経験点　${before} → <b>${before + reward.points}</b></p>`}
          <i class="rw-seal" style="animation-delay:${(rows.length + 2) * ROW_GAP_MS}ms">${look.seal}</i>
        </div>
        ${renderStageHero(look.face)}
      </div>
      <div class="msg-bar"><div class="msg-inner">${look.text}</div></div>
      <div class="cmd-dock">
        <button class="tile-btn tile-wide is-cursor" data-action="match-reward-take"><span class="tile-char">受け取る</span></button>
      </div>
    </section>
  `;
}
