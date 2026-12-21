import {
  MATCH_INTERVAL,
  MISSIONS,
  STATUS_DEFAULT,
  TOTAL_WEEKS,
} from './config.js';
import {
  ALL_BREAKING_BALLS,
  getUpgradeCost,
  isCurseIslandUnlocked,
  RETURN_ALLOW_WEEK,
  toRank,
  weeksUntilMatch,
} from './flow.js';
import { ITEM_DEFS } from './items.js';

function renderRankBadge(val) {
  const r = toRank(val);
  return `<span class="rank-badge rank-${r}">${r}</span><span class="stat-num">${val}</span>`;
}

function renderFaceSlot(member) {
  if (!member) return '<div class="face-slot face-mob">兵</div>';
  const isUnique = member.isUnique !== false;
  return `<div class="face-slot ${isUnique ? 'face-unique' : 'face-mob'}">${isUnique ? '固' : 'モブ'}</div>`;
}

function renderStatusHeader(state) {
  const remain = weeksUntilMatch(state.week);
  const matchTxt = remain === 0 ? '御前試合！' : `試合まであと${remain}週`;
  return `
    <header class="status-header">
      <div class="sh-top">
        <span class="sh-week">第<b>${state.week}</b>/${TOTAL_WEEKS}週</span>
        <span class="sh-match">${matchTxt}</span>
        <span class="sh-pts">経験点 <b>${state.points ?? 0}</b></span>
      </div>
      <div class="sh-bars">
        <div class="sh-item">体力 <b>${state.stamina}</b></div>
        <div class="sh-item">食糧 <b>${state.food}</b></div>
        <div class="sh-item">士気 <b>${state.morale}</b></div>
        <div class="sh-item">評価 <b>${state.rating}</b></div>
        <div class="sh-item">ツキ <b>${state.luck}</b></div>
      </div>
    </header>
  `;
}

function renderMessageBox(text) {
  return `<div class="msg-box">${text || ''}</div>`;
}

export function renderTitleScreen(state) {
  const hasSave = !!state.hasSave;
  return `
    <section class="game-screen title-screen">
      <div class="title-logo">
        <div class="title-sub">戦場野球シミュレーション</div>
        <h1>前線異状なし</h1>
      </div>
      <div class="title-form">
        <label class="tf-row">
          <span>名前</span>
          <input id="hero-name" type="text" maxlength="8" value="${state.draftName || '前田'}" />
        </label>
        <label class="tf-row">
          <span>守備</span>
          <select id="hero-pos">
            ${['投', '捕', '一', '二', '三', '遊', '左', '中', '右']
              .map((p) => `<option value="${p}" ${(state.draftPos || '投') === p ? 'selected' : ''}>${p}</option>`)
              .join('')}
          </select>
        </label>
      </div>
      <div class="cmd-dock">
        <button class="tile-btn tile-wide is-cursor" data-action="start-new"><span class="tile-char">入隊する（はじめから）</span></button>
        ${hasSave ? '<button class="tile-btn tile-wide" data-action="load-save"><span class="tile-char">つづきから</span></button>' : ''}
      </div>
    </section>
  `;
}

export function renderCommandScreen(state) {
  const curseOpen = isCurseIslandUnlocked(state);
  const canReturn = state.week >= RETURN_ALLOW_WEEK;
  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      <div class="stage-box stage-command">
        <div class="map-grid">
          <button class="front-btn f-north" data-action="select-front" data-front="north">北方戦線<br><small>極寒・高経験点</small></button>
          <button class="front-btn f-west" data-action="select-front" data-front="west">西方戦線<br><small>補給安定・標準</small></button>
          <button class="front-btn f-south" data-action="select-front" data-front="south">南方戦線<br><small>食糧豊富・消耗大</small></button>
          ${curseOpen ? '<button class="front-btn f-curse" data-action="select-front" data-front="curse">呪い島<br><small>爆撃なし・高難度</small></button>' : ''}
        </div>
        ${canReturn ? '<button class="return-btn" data-action="early-return">内地へ帰還する</button>' : ''}
      </div>
      ${renderMessageBox(state.message || '司令室：次の派遣先を選べ。')}
      <div class="cmd-dock">
        <button class="tile-btn" data-action="goto-upgrade"><span class="tile-char">昇</span></button>
        <button class="tile-btn" data-action="goto-roster"><span class="tile-char">見</span></button>
        <button class="tile-btn" data-action="save-game"><span class="tile-char">保</span></button>
      </div>
    </section>
  `;
}

export function renderBaseScreen(state) {
  const frontNames = { north: '北方戦線', west: '西方戦線', south: '南方戦線', curse: '呪い島' };
  const fName = frontNames[state.front] || '前線基地';
  const hero = (state.team && state.team[0]) || { name: '前田', pos: '投' };
  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      <div class="stage-box stage-${state.front || 'west'}">
        <div class="stage-label">${fName}（残り${state.tourWeeksLeft ?? 4}週）</div>
        <div class="stage-hero">
          ${renderFaceSlot(hero)}
          <div class="stage-hero-info">
            <div class="sh-name">${hero.name}（${hero.pos}）</div>
            <div class="sh-status">${hero.status || STATUS_DEFAULT}</div>
          </div>
        </div>
      </div>
      ${renderMessageBox(state.message || '今週の任務を選べ。')}
      <div class="cmd-dock">
        <button class="tile-btn" data-action="mission" data-risk="safe"><span class="tile-char">安</span></button>
        <button class="tile-btn" data-action="mission" data-risk="normal"><span class="tile-char">普</span></button>
        <button class="tile-btn" data-action="mission" data-risk="danger"><span class="tile-char">危</span></button>
        <button class="tile-btn" data-action="goto-upgrade"><span class="tile-char">昇</span></button>
        <button class="tile-btn" data-action="goto-roster"><span class="tile-char">見</span></button>
        <button class="tile-btn" data-action="save-game"><span class="tile-char">保</span></button>
      </div>
    </section>
  `;
}

export function renderMissionResultScreen(state) {
  const lm = state.lastMission || { label: '任務', logs: [] };
  const logsHtml = (lm.logs || []).map((l) => `<li>${l}</li>`).join('');
  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      <div class="result-panel">
        <div class="result-title">任務結果：${lm.label}</div>
        <ul class="result-logs">${logsHtml}</ul>
      </div>
      ${renderMessageBox(state.message || '')}
      <div class="cmd-dock">
        <button class="tile-btn tile-wide is-cursor" data-action="close-result"><span class="tile-char">次へ</span></button>
      </div>
    </section>
  `;
}

export function renderBombScreen(state) {
  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      <div class="bomb-stage">
        <div class="bomb-warn">⚠ 敵機来襲！退避先を選べ！</div>
        <div class="bomb-choices">
          <button class="bomb-btn" data-action="bomb-choice" data-index="0">左の壕</button>
          <button class="bomb-btn" data-action="bomb-choice" data-index="1">中央の岩陰</button>
          <button class="bomb-btn" data-action="bomb-choice" data-index="2">右の林</button>
          <button class="bomb-btn" data-action="bomb-choice" data-index="3">伏せて耐える</button>
        </div>
      </div>
      ${renderMessageBox(state.message || '急げ！直撃を避けろ！')}
    </section>
  `;
}

export function renderUpgradeScreen(state) {
  const hero = state.team && state.team[0];
  if (!hero) return renderBaseScreen(state);

  const btn = (key, label, valHtml) => {
    const cost = getUpgradeCost(hero, key);
    const can = (state.points ?? 0) >= cost;
    return `
      <button class="upg-btn ${can ? '' : 'is-disabled'}" data-action="upgrade" data-stat="${key}">
        <span class="upg-label">${label}</span>
        <span class="upg-val">${valHtml}</span>
        <span class="upg-cost">${cost}pt</span>
      </button>
    `;
  };

  let bodyHtml = '';
  if (hero.pos === '投') {
    const breakBtns = ALL_BREAKING_BALLS.map((b) => {
      const f = (hero.breakingBalls || []).find((x) => x.name === b.name);
      const lvTxt = f ? `Lv${f.lv}` : '未習得';
      return btn(`break:${b.name}`, b.name, lvTxt);
    }).join('');
    bodyHtml = `
      <div class="upg-grid">
        ${btn('speedKmh', '球速', `${hero.speedKmh ?? 134}km/h`)}
        ${btn('control', '制球', renderRankBadge(hero.control ?? 42))}
        ${btn('staminaStat', 'スタミナ', renderRankBadge(hero.staminaStat ?? 42))}
      </div>
      <div class="upg-sub">変化球</div>
      <div class="upg-grid">${breakBtns}</div>
    `;
  } else {
    bodyHtml = `
      <div class="upg-grid">
        ${btn('trajectory', '弾道', `${hero.trajectory ?? 2}`)}
        ${btn('meet', 'ミート', renderRankBadge(hero.meet ?? 40))}
        ${btn('power', 'パワー', renderRankBadge(hero.power ?? 42))}
        ${btn('speed', '走力', renderRankBadge(hero.speed ?? 44))}
        ${btn('arm', '肩力', renderRankBadge(hero.arm ?? 42))}
        ${btn('defense', '守備力', renderRankBadge(hero.defense ?? 42))}
        ${btn('errorAvoid', 'エラー回避', renderRankBadge(hero.errorAvoid ?? 40))}
      </div>
    `;
  }

  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      <div class="upg-panel">
        <div class="upg-head">能力アップ：${hero.name}（${hero.pos}） — 所持 <b>${state.points ?? 0}pt</b></div>
        ${bodyHtml}
      </div>
      ${renderMessageBox(state.message || '経験点を使って能力を強化しよう。')}
      <div class="cmd-dock">
        <button class="tile-btn tile-wide is-cursor" data-action="goto-prev"><span class="tile-char">戻る</span></button>
      </div>
    </section>
  `;
}

export function renderRosterScreen(state) {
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

    const listHtml = groups
      .map((g) => {
        const matched = items
          .map((it) => ({ ...it, def: ITEM_DEFS[it.id] }))
          .filter((x) => x.def && x.def.category === g.key);

        if (matched.length === 0) {
          return `
            <div class="item-group">
              <div class="item-group-title">${g.title}</div>
              <div class="item-empty">なし</div>
            </div>
          `;
        }

        const rows = matched
          .map((x) => `
            <div class="item-row item-${g.key}">
              <div class="item-info">
                <div class="item-name">
                  ${x.def.isTobacco ? '🚬 ' : ''}${x.def.name}
                  ${g.key === 'consumable' ? `<span class="item-qty">×${x.qty}</span>` : ''}
                </div>
                <div class="item-desc">${x.def.desc}</div>
              </div>
              ${
                g.key === 'consumable'
                  ? `<button class="item-use-btn" data-action="use-item" data-item="${x.id}">${x.def.isTobacco ? '一服' : '使う'}</button>`
                  : `<span class="item-tag">${g.key === 'passive' ? '永続' : '呪い'}</span>`
              }
            </div>
          `)
          .join('');

        return `
          <div class="item-group">
            <div class="item-group-title">${g.title}</div>
            ${rows}
          </div>
        `;
      })
      .join('');

    return `
      <section class="game-screen">
        ${renderStatusHeader(state)}
        ${tabBar}
        <div class="roster-list">${listHtml}</div>
        ${renderMessageBox('タバコや食糧を使うと効果を発揮する。')}
        <div class="cmd-dock">
          <button class="tile-btn tile-wide is-cursor" data-action="goto-prev"><span class="tile-char">戻る</span></button>
        </div>
      </section>
    `;
  }

  const rows = (state.team || [])
    .map((p, idx) => {
      const statusCls = (p.status || STATUS_DEFAULT) === STATUS_DEFAULT ? 'badge-ok' : 'badge-warn';
      const abBadges = (p.abilities || [])
        .map((a) => `<span class="badge ${a.kind === 'pos' ? 'badge-pos' : 'badge-neg'}">${a.name}</span>`)
        .join('');

      const statsHtml =
        p.pos === '投'
          ? `<div class="stat-line"><span>球速<b>${p.speedKmh ?? 132}km</b></span><span>制${renderRankBadge(p.control ?? 40)}</span><span>ス${renderRankBadge(p.staminaStat ?? 40)}</span></div>`
          : `<div class="stat-line"><span>弾<b>${p.trajectory ?? 2}</b></span><span>ミ${renderRankBadge(p.meet ?? 40)}</span><span>パ${renderRankBadge(p.power ?? 40)}</span><span>走${renderRankBadge(p.speed ?? 40)}</span></div>`;

      return `
        <button class="roster-row roster-btn" data-action="open-member" data-index="${idx}">
          ${renderFaceSlot(p)}
          <div class="roster-body">
            <div class="roster-main">
              <span>${idx === 0 ? '★ ' : ''}${p.name}（${p.pos}）</span>
              <span class="badge ${statusCls}">${p.status || STATUS_DEFAULT}</span>
            </div>
            ${statsHtml}
            ${abBadges ? `<div style="margin-top:2px;">${abBadges}</div>` : ''}
          </div>
          <span class="detail-arrow">▶</span>
        </button>
      `;
    })
    .join('');

  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      ${tabBar}
      <div class="roster-list">${rows}</div>
      ${renderMessageBox('隊員をタップすると詳細能力・特殊能力を確認できる。')}
      <div class="cmd-dock">
        <button class="tile-btn tile-wide is-cursor" data-action="goto-prev"><span class="tile-char">戻る</span></button>
      </div>
    </section>
  `;
}

export function renderMemberDetailScreen(state) {
  const p = (state.team || [])[state.selectedMemberIndex ?? 0];
  if (!p) return renderRosterScreen(state);
  const statusCls = (p.status || STATUS_DEFAULT) === STATUS_DEFAULT ? 'badge-ok' : 'badge-warn';
  const abList = (p.abilities || []).length
    ? p.abilities
        .map((a) => `<div class="detail-ab-row"><span class="badge ${a.kind === 'pos' ? 'badge-pos' : 'badge-neg'}">${a.name}</span><span class="detail-ab-desc">${a.desc || ''}</span></div>`)
        .join('')
    : '<div style="font-size:11px;color:#555;">特殊能力なし</div>';

  const statsDetail =
    p.pos === '投'
      ? `<div class="detail-grid">
          <div>球速：<b>${p.speedKmh ?? 132} km/h</b></div>
          <div>制球：${renderRankBadge(p.control ?? 40)}</div>
          <div>スタミナ：${renderRankBadge(p.staminaStat ?? 40)}</div>
        </div>
        <div class="detail-sub">変化球：${(p.breakingBalls || []).length ? p.breakingBalls.map((b) => `${b.name} Lv${b.lv}`).join(' ／ ') : 'なし'}</div>`
      : `<div class="detail-grid">
          <div>弾道：<b>${p.trajectory ?? 2}</b></div>
          <div>ミート：${renderRankBadge(p.meet ?? 40)}</div>
          <div>パワー：${renderRankBadge(p.power ?? 42)}</div>
          <div>走力：${renderRankBadge(p.speed ?? 44)}</div>
          <div>肩力：${renderRankBadge(p.arm ?? 42)}</div>
          <div>守備力：${renderRankBadge(p.defense ?? 42)}</div>
          <div>エラー回避：${renderRankBadge(p.errorAvoid ?? 40)}</div>
        </div>`;

  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      <div class="detail-panel">
        <div class="detail-head">
          ${renderFaceSlot(p)}
          <div style="flex:1;">
            <div style="font-weight:900;font-size:14px;">${p.name}（${p.pos}）</div>
            <div style="font-size:10px;">${p.isUnique !== false ? '固有キャラクター' : '補充兵（モブ）'}</div>
          </div>
          <span class="badge ${statusCls}">${p.status || STATUS_DEFAULT}</span>
        </div>
        ${statsDetail}
        <div class="detail-ab-box">
          <div class="detail-sub" style="margin-bottom:4px;">特殊能力</div>
          ${abList}
        </div>
      </div>
      ${renderMessageBox('Bボタンまたは「戻る」で名簿に戻ります。')}
      <div class="cmd-dock">
        <button class="tile-btn tile-wide is-cursor" data-action="goto-roster-back"><span class="tile-char">名簿へ戻る</span></button>
      </div>
    </section>
  `;
}

export function renderMatchIntroScreen(state) {
  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      <div class="result-panel">
        <div class="result-title">第${state.week}週：方面軍司令官・御前試合</div>
        <p style="font-size:12px;">部員9名が揃った。いよいよ試合開始だ！</p>
      </div>
      ${renderMessageBox(state.message || '')}
      <div class="cmd-dock">
        <button class="tile-btn tile-wide is-cursor" data-action="finish-match-temp"><span class="tile-char">御前試合を終えて戻る（仮）</span></button>
      </div>
    </section>
  `;
}

export function renderEndingScreen(state) {
  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      <div class="result-panel">
        <div class="result-title">終幕</div>
        <p style="font-size:13px;">${state.message || '無事帰還した。'}</p>
      </div>
      <div class="cmd-dock">
        <button class="tile-btn tile-wide is-cursor" data-action="restart"><span class="tile-char">最初からやり直す</span></button>
      </div>
    </section>
  `;
}

export function renderSmokeInsertScreen(state) {
  const s = state.activeSmoke || {
    name: '煙草',
    line: '「……ふぅ。少しだけ、静かな時間だ。」',
    desc: '体力・士気が回復した。',
  };

  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      <div class="smoke-stage">
        <div class="smoke-badge">一服中 — ${s.name}</div>
        <div class="smoke-visual">
          <div class="smoke-plume p1"></div>
          <div class="smoke-plume p2"></div>
          <div class="smoke-plume p3"></div>
          <div class="smoke-stick">
            <span class="stick-filter"></span>
            <span class="stick-body"></span>
            <span class="stick-ember"></span>
          </div>
        </div>
        <div class="smoke-effect">${s.desc}</div>
      </div>
      ${renderMessageBox(s.line)}
      <div class="cmd-dock">
        <button class="tile-btn tile-wide is-cursor" data-action="close-smoke"><span class="tile-char">吸い終わる（戻る）</span></button>
      </div>
    </section>
  `;
}
