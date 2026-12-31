// 「見」の画面の切り替えボタン（隊員・道具袋・番付・対戦）。絵は img/hud/tabs.png（tools/art/tab_icons.py）
import { RANKING_ICON } from './ui_ranking.js';

export const TAB_ICONS = ['team', 'items', 'versus']; // 絵の並び

const renderTab = ({ icon, label, attrs, isActive = false }) => `
      <button type="button" class="roster-tab-btn${isActive ? ' is-active' : ''}" ${attrs}><i class="rt-pic" style="--tab:${TAB_ICONS.indexOf(icon)}"></i>${label}</button>`;

// canVersus は、残した部隊があって、対戦の画面を開けるとき true
export function renderRosterTabs(viewTab, canVersus) {
  const tabs = [
    { icon: 'team', label: '隊員', attrs: 'data-action="switch-view-tab" data-tab="team"', isActive: viewTab === 'team' },
    { icon: 'items', label: '道具袋', attrs: 'data-action="switch-view-tab" data-tab="items"', isActive: viewTab === 'items' },
    ...(canVersus ? [{ icon: 'versus', label: '対戦', attrs: 'data-action="versus-open"' }] : []),
  ];
  const ranking = `
      <button type="button" class="roster-tab-btn${viewTab === 'ranking' ? ' is-active' : ''}" data-action="switch-view-tab" data-tab="ranking">${RANKING_ICON}番付</button>`;
  const shown = tabs.map(renderTab);
  shown.splice(2, 0, ranking);
  return `
    <div class="roster-tabs">${shown.join('')}
    </div>`;
}
