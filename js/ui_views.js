import { pitchName } from './pitch_types.js';
import { STATUS_DEFAULT } from './config.js';
import { ITEM_DEFS } from './items.js';
import { toRank } from './flow.js';

function renderRankBadge(val) {
  const r = toRank(val);
  return `<span class="rank-badge rank-${r}">${r}</span><span class="stat-num">${val}</span>`;
}

function renderFaceSlot(member) {
  if (!member) return '<div class="face-slot face-mob">兵</div>';
  const isUnique = member.isUnique !== false;
  return `<div class="face-slot ${isUnique ? 'face-unique' : 'face-mob'}">${isUnique ? '固' : 'モブ'}</div>`;
}

export function renderRosterScreen(state, headerHtml, msgHtml) {
  const tab = state.viewTab === 'items' ? 'items' : 'team';
  const tabBar = `
    <div class="view-tabs">
      <button class="view-tab ${tab === 'team' ? 'is-active' : ''}" data-action="switch-view-tab" data-tab="team">隊員名簿</button>
      <button class="view-tab ${tab === 'items' ? 'is-active' : ''}" data-action="switch-view-tab" data-tab="items">道具袋</button>
    </div>
  `;

  if (tab === 'items') {
    const items = Array.isArray(state.items) ? state.items : [];
    const groups = [
      { key: 'consumable', title: '使い切り道具（タバコ・食糧）' },
      { key: 'passive', title: '永続効果の道具（所持で発動）' },
      { key: 'curse', title: 'マイナス効果の道具' },
    ];
    const listHtml = groups.map((g) => {
      const matched = items.map((it) => ({ ...it, def: ITEM_DEFS[it.id] })).filter((x) => x.def && x.def.category === g.key);
      if (matched.length === 0) {
        return `<div class="item-group"><div class="item-group-title">${g.title}</div><div class="item-empty">なし</div></div>`;
      }
      const rows = matched.map((x) => `
        <div class="item-row item-${g.key}">
          <div class="item-info">
            <div class="item-name">${x.def.isTobacco ? '🚬 ' : ''}${x.def.name}${g.key === 'consumable' ? `<span class="item-qty">×${x.qty}</span>` : ''}</div>
            <div class="item-desc">${x.def.desc}</div>
          </div>
          ${g.key === 'consumable'
            ? `<button class="item-use-btn" data-action="use-item" data-item="${x.id}">${x.def.isTobacco ? '一服' : '使う'}</button>`
            : `<span class="item-tag">${g.key === 'passive' ? '永続' : '呪い'}</span>`}
        </div>
      `).join('');
      return `<div class="item-group"><div class="item-group-title">${g.title}</div>${rows}</div>`;
    }).join('');

    return `
      <section class="game-screen">
        ${headerHtml}
        ${tabBar}
        <div class="roster-list">${listHtml}</div>
        ${msgHtml('タバコや食糧を使うと効果を発揮する。')}
        <div class="cmd-dock"><button class="tile-btn tile-wide is-cursor" data-action="goto-prev"><span class="tile-char">戻る</span></button></div>
      </section>
    `;
  }

  const rows = (state.team || []).map((p, idx) => {
    const statusCls = (p.status || STATUS_DEFAULT) === STATUS_DEFAULT ? 'badge-ok' : 'badge-warn';
    const abBadges = (p.abilities || []).map((a) => `<span class="badge ${a.kind === 'pos' ? 'badge-pos' : 'badge-neg'}">${a.name}</span>`).join('');
    const statsHtml = p.pos === '投'
      ? `<div class="stat-line"><span>球速<b>${p.speedKmh ?? 132}km</b></span><span>制${renderRankBadge(p.control ?? 40)}</span><span>持${renderRankBadge(p.staminaStat ?? 40)}</span></div>`
      : `<div class="stat-line"><span>弾<b>${p.trajectory ?? 2}</b></span><span>巧${renderRankBadge(p.meet ?? 40)}</span><span>長${renderRankBadge(p.power ?? 40)}</span><span>走${renderRankBadge(p.speed ?? 40)}</span></div>`;
    return `
      <button class="roster-row roster-btn" data-action="open-member" data-index="${idx}">
        ${renderFaceSlot(p)}
        <div class="roster-body">
          <div class="roster-main"><span>${idx === 0 ? '★ ' : ''}${p.name}（${p.pos}）</span><span class="badge ${statusCls}">${p.status || STATUS_DEFAULT}</span></div>
          ${statsHtml}
          ${abBadges ? `<div style="margin-top:2px;">${abBadges}</div>` : ''}
        </div>
        <span class="detail-arrow">▶</span>
      </button>
    `;
  }).join('');

  return `
    <section class="game-screen">
      ${headerHtml}
      ${tabBar}
      <div class="roster-list">${rows}</div>
      ${msgHtml('隊員をタップすると詳細能力・特殊能力を確認できる。')}
      <div class="cmd-dock"><button class="tile-btn tile-wide is-cursor" data-action="goto-prev"><span class="tile-char">戻る</span></button></div>
    </section>
  `;
}

export function renderMemberDetailScreen(state, headerHtml, msgHtml) {
  const p = (state.team || [])[state.selectedMemberIndex ?? 0];
  if (!p) return renderRosterScreen(state, headerHtml, msgHtml);
  const statusCls = (p.status || STATUS_DEFAULT) === STATUS_DEFAULT ? 'badge-ok' : 'badge-warn';
  const abList = (p.abilities || []).length
    ? p.abilities.map((a) => `<div class="detail-ab-row"><span class="badge ${a.kind === 'pos' ? 'badge-pos' : 'badge-neg'}">${a.name}</span><span class="detail-ab-desc">${a.desc || ''}</span></div>`).join('')
    : '<div style="font-size:11px;color:#555;">特殊能力なし</div>';
  const statsDetail = p.pos === '投'
    ? `<div class="detail-grid"><div>球速：<b>${p.speedKmh ?? 132} km/h</b></div><div>制球：${renderRankBadge(p.control ?? 40)}</div><div>持久力：${renderRankBadge(p.staminaStat ?? 40)}</div></div><div class="detail-sub">変化球：${(p.breakingBalls || []).length ? p.breakingBalls.map((b) => `${pitchName(b.name)} Lv${b.lv}`).join(' ／ ') : 'なし'}</div>`
    : `<div class="detail-grid"><div>弾道：<b>${p.trajectory ?? 2}</b></div><div>巧打：${renderRankBadge(p.meet ?? 40)}</div><div>長打力：${renderRankBadge(p.power ?? 42)}</div><div>走力：${renderRankBadge(p.speed ?? 44)}</div><div>肩力：${renderRankBadge(p.arm ?? 42)}</div><div>守備力：${renderRankBadge(p.defense ?? 42)}</div><div>エラー回避：${renderRankBadge(p.errorAvoid ?? 40)}</div></div>`;

  return `
    <section class="game-screen">
      ${headerHtml}
      <div class="detail-panel">
        <div class="detail-head">${renderFaceSlot(p)}<div style="flex:1;"><div style="font-weight:900;font-size:14px;">${p.name}（${p.pos}）</div><div style="font-size:10px;">${p.isUnique !== false ? '固有キャラクター' : '補充兵（モブ）'}</div></div><span class="badge ${statusCls}">${p.status || STATUS_DEFAULT}</span></div>
        ${statsDetail}
        <div class="detail-ab-box"><div class="detail-sub" style="margin-bottom:4px;">特殊能力</div>${abList}</div>
      </div>
      ${msgHtml('Bボタンまたは「戻る」で名簿に戻ります。')}
      <div class="cmd-dock"><button class="tile-btn tile-wide is-cursor" data-action="goto-roster-back"><span class="tile-char">名簿へ戻る</span></button></div>
    </section>
  `;
}

export function renderSmokeInsertScreen(state, headerHtml, msgHtml) {
  const s = state.activeSmoke || { name: '煙草', line: '「……ふぅ。少しだけ、静かな時間だ。」', desc: '体力・士気が回復した。' };
  return `
    <section class="game-screen">
      ${headerHtml}
      <div class="smoke-stage">
        <div class="smoke-badge">一服中 — ${s.name}</div>
        <div class="smoke-visual">
          <div class="smoke-plume p1"></div><div class="smoke-plume p2"></div><div class="smoke-plume p3"></div>
          <div class="smoke-stick"><span class="stick-filter"></span><span class="stick-body"></span><span class="stick-ember"></span></div>
        </div>
        <div class="smoke-effect">${s.desc}</div>
      </div>
      ${msgHtml(s.line)}
      <div class="cmd-dock"><button class="tile-btn tile-wide is-cursor" data-action="close-smoke"><span class="tile-char">吸い終わる（戻る）</span></button></div>
    </section>
  `;
}