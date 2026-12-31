// ほかの人の部隊との対戦の画面（部隊と合言葉）。進み方は versus.js
import { decodeTeam } from './team_code.js';
import { lineupPower, teamRankOf } from './team_power.js';
import { HELPER_NAME } from './helper_team.js';
import { traitsOf } from './park_traits.js';
import { ROYAL_MATCH_SCHEDULE } from './royal_match.js';
import { renderTeamBadge } from './team_badge.js';
import { closeVersus, openVersus, OWN_NOTES, ownTeams, sayVersus, versusAction } from './versus.js';

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const escapeText = (text) => String(text ?? '').replace(/[&<>"]/g, (letter) => ESCAPES[letter]);

function renderTeam(title, code, emptyText, extra = '', kind = null) {
  const team = decodeTeam(code);
  if (!team.ok) return `<div class="vs-team is-empty"><i>${title}</i><span>${emptyText}</span></div>`;
  const rank = teamRankOf(lineupPower(team.team, team.lineup));
  return `<div class="vs-team"><i>${title}</i>${kind === 'helper' ? '' : `<b class="rank-badge tp-rank rank-${rank}">${rank}</b>`}<span>${kind === 'helper' ? HELPER_NAME : escapeText(team.name)}${kind ? `<small>${OWN_NOTES[kind]}</small>` : ''}</span>${extra}</div>`;
}

// 物語の6つの相手。選んだものは、色を変える
const renderFoes = (rivalWeek) => `<div class="vs-foes">${ROYAL_MATCH_SCHEDULE.map(({ week, enemyTeam, shownPower }) => {
  const rank = teamRankOf(shownPower);
  return `<button type="button" class="vs-foe" data-action="versus-foe" data-week="${week}" aria-pressed="${week === rivalWeek}">${renderTeamBadge(enemyTeam)}<span>${enemyTeam}<small>${traitsOf(enemyTeam).name}の球場</small></span><b class="rank-badge tp-rank rank-${rank}">${rank}</b></button>`;
}).join('')}</div>`;

export function renderVersusScreen({ versus }) {
  const { ownCode, ownKind, rivalCode, rivalWeek = null, draft, message, run = null } = versus;
  const swap = ownTeams().length > 1 ? '<button type="button" class="vs-btn" data-action="versus-next-own">替える</button>' : '';
  const isReady = Boolean(ownCode && (rivalCode || rivalWeek));
  const isCoding = Boolean(rivalCode || draft);
  return `
    <section class="game-screen">
      <div class="create-panel vs-panel">
        <div class="create-title">対戦</div>
        <button type="button" class="vs-gauntlet" data-action="gn-open"><b>勝ち抜き戦</b><span>${run?.phase === 'road' ? `途中から（次は第${run.wins + 1}戦）` : '好きな選手で選抜隊を組み、6つの部隊に挑む'}</span></button>
        ${renderTeam('自分', ownCode, 'まだいない', swap, ownKind)}
        <p class="vs-label">相手を選ぶ</p>
        ${renderFoes(rivalWeek)}
        <details class="vs-codes" ${isCoding ? 'open' : ''}>
          <summary>友だちの部隊と戦う（合言葉）</summary>
          ${rivalCode ? renderTeam('相手', rivalCode, '') : ''}
          <button type="button" class="vs-btn vs-copy" data-action="versus-copy" ${ownCode ? '' : 'disabled'}>自分の合言葉をコピー</button>
          <label class="vs-label" for="versus-code">もらった合言葉を貼り付ける</label>
          <textarea id="versus-code" class="vs-code" rows="3" maxlength="2000" placeholder="HK1." autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false">${escapeText(draft)}</textarea>
          <div class="vs-row">
            <button type="button" class="vs-btn is-main" data-action="versus-rival">相手にする</button>
            <button type="button" class="vs-btn" data-action="versus-own">自分の部隊にする</button>
          </div>
        </details>
      </div>
      <div class="msg-bar"><div class="msg-inner" role="status">${escapeText(message)}</div></div>
      <div class="cmd-dock cmd-dock-6">
        <button class="tile-btn" data-action="versus-close"><span class="tile-char">戻る</span></button>
        <button class="tile-btn is-cursor" data-action="versus-prepare" ${isReady ? '' : 'disabled'}><span class="tile-char">試合へ</span></button>
      </div>
    </section>`;
}

// 合言葉をコピーして、結果の文を返す。コピーが許されない環境では、欄に出して選んでおく
async function copyCode(code) {
  try {
    await navigator.clipboard.writeText(code);
    return { message: '合言葉をコピーした。相手に送れ。' };
  } catch {
    return { message: '自動でコピーできない。下の欄の合言葉を、長押しでコピーしろ。', draft: code };
  }
}

// data-action が versus- で始まるボタンの操作。物語のセーブは、開く前のまま残っている
export function createVersusHandler({ getState, setState, saveState, loadState, openTitle = () => {} }) {
  return async function handleVersus(action, target = null) {
    const state = getState();
    if (action === 'versus-copy') {
      const result = await copyCode(state.versus.ownCode);
      if (getState().screen === 'versus') setState(sayVersus(getState(), result));
      return;
    }
    if (action === 'versus-close') {
      const { isFromTitle, run } = state.versus;
      closeVersus(window.localStorage, run);
      setState(loadState());
      if (isFromTitle) openTitle();
      return;
    }
    if (action === 'versus-open') {
      saveState(state);
      setState(openVersus(state));
      return;
    }
    setState(versusAction(state, action, { draft: document.getElementById('versus-code')?.value, week: target?.dataset?.week }));
  };
}
