// 「見」の画面の切り替えボタン（隊員・道具袋・対戦）。絵は img/hud/tabs.png（tools/art/tab_icons.py）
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
  return `
    <div class="roster-tabs">${tabs.map(renderTab).join('')}
    </div>`;
}
