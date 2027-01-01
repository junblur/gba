// 勝ち抜き戦の画面。選抜隊の編成・対戦の道のり・戦利品・結果。進み方は gauntlet.js、候補は draft_pool.js
import { BUDGET, candidatesFor, isFull, poolMember, randomPicks, SLOTS, usedCost } from './draft_pool.js';
import { choosePick, foeOf, MATCH_COUNT, MODS, newRun, prepareRun, runTeam, settleRun, startRun, takeOffer, teamPowerOf } from './gauntlet.js';
import { renderFace } from './face_image.js';
import { clearFoe, swapsOf } from './gauntlet_foe.js';
import { statsOf } from './member_stats.js';
import { loadMerit } from './merit.js';
import { OPEN, traitsOf } from './park_traits.js';
import { ROYAL_MATCH_SCHEDULE } from './royal_match.js';
import { renderTeamBadge } from './team_badge.js';
import { teamRankOf } from './team_power.js';
import { toRank } from './flow.js';

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const escapeText = (text) => String(text ?? '').replace(/[&<>"]/g, (letter) => ESCAPES[letter]);
const badge = (value) => { const rank = toRank(value); return `<b class="rank-badge rank-${rank}">${rank}</b>`; };

function statLine(member) {
  const stats = statsOf(member);
  return member.pos === '投'
    ? `<span>${stats.speedKmh}粁</span><span>制${badge(stats.control)}</span><span>持${badge(stats.staminaStat)}</span>`
    : `<span>巧${badge(stats.meet)}</span><span>長${badge(stats.power)}</span><span>走${badge(stats.speed)}</span><span>守${badge(stats.defense)}</span>`;
}
const abilityText = ({ abilities = [] }) => abilities.map(({ name }) => name).join('・');

function renderDraft(run) {
  const used = usedCost(run.picks);
  const left = BUDGET - used;
  const slot = SLOTS[run.slot];
  const others = run.picks.filter((id, i) => id && i !== run.slot);
  const room = BUDGET - usedCost(others);
  const seats = run.picks.map((id, i) => {
    const member = poolMember(id);
    return `<button type="button" class="gn-seat${i === run.slot ? ' is-now' : ''}${member ? '' : ' is-empty'}" data-action="gn-slot" data-slot="${i}"><i>${SLOTS[i]}</i>${member ? renderFace(id) : '<i class="face-img"></i>'}<span><b>${member ? escapeText(member.name) : '空き'}</b><small>${member ? `${member.cost}点` : '－'}</small></span></button>`;
  }).join('');
  const rows = candidatesFor(slot).map((member) => {
    const isMine = run.picks[run.slot] === member.id;
    const isElsewhere = !isMine && run.picks.includes(member.id);
    const isDear = !isMine && !isElsewhere && member.cost > room;
    return `<button type="button" class="gn-man${isMine ? ' is-mine' : ''}" data-action="gn-pick" data-id="${member.id}" ${isDear ? 'disabled' : ''}>
      ${renderFace(member.id)}
      <span class="gn-who"><b>${escapeText(member.name)}${member.epithet ? `<em>${member.epithet}</em>` : ''}</b><small>${renderTeamBadge(member.team)}${member.team}${member.pos === slot || slot === '外' ? '' : `（本職は${member.pos}）`}${abilityText(member) ? `　<u>${abilityText(member)}</u>` : ''}</small><span class="gn-stats">${statLine(member)}</span></span>
      <strong>${member.cost}<small>${isMine ? '選択中' : isElsewhere ? '別の席' : '点'}</small></strong></button>`;
  }).join('');
  return {
    body: `
      <div class="gn-budget${left < 0 ? ' is-over' : ''}"><span>残り<b>${left}</b>点</span><i style="--used:${Math.min(100, (used / BUDGET) * 100)}%"></i><small>9人で${BUDGET}点まで</small></div>
      <div class="gn-seats">${seats}</div>
      <h3 class="gn-head">${{ 投: '投手', 捕: '捕手', 一: '一塁手', 二: '二塁手', 三: '三塁手', 遊: '遊撃手', 外: '外野手' }[slot]}を選ぶ</h3>
      <div class="gn-list">${rows}</div>`,
    message: run.note || (isFull(run.picks) ? `戦力は「${teamRankOf(teamPowerOf(run))}」。よければ「出陣」だ。` : '席を押して、その守備の選手を選べ。強い選手ほど、点数が高い。'),
    dock: `
      <button class="tile-btn" data-action="gn-quit"><span class="tile-char">戻る</span></button>
      <button class="tile-btn" data-action="gn-random"><span class="tile-char">くじ引き</span></button>
      <button class="tile-btn is-cursor" data-action="gn-start" ${isFull(run.picks) && left >= 0 ? '' : 'disabled'}><span class="tile-char">出陣</span></button>`,
  };
}

const renderMod = (id) => `<li class="${MODS[id].isLucky ? 'is-lucky' : ''}"><b>${MODS[id].name}</b><span>${MODS[id].note}</span></li>`;
function renderRoad(run) {
  const foe = foeOf(run);
  const won = run.wins + (run.offers ? 1 : 0);
  const steps = ROYAL_MATCH_SCHEDULE.map(({ enemyTeam }, i) => `<li class="${i < won ? 'is-won' : i === won ? 'is-now' : ''}">${renderTeamBadge(enemyTeam)}<small>${i < won ? '勝' : i + 1}</small></li>`).join('');
  const men = runTeam(run).map((member, i) => `<span><i>${SLOTS[i]}</i>${renderFace(member.id)}${escapeText(member.name)}${Object.keys(run.growth[member.id] ?? {}).length || run.gifts[member.id] ? '<em>▲</em>' : ''}</span>`).join('');
  if (run.offers) return {
    body: `
      <ol class="gn-road">${steps}</ol>
      <h3 class="gn-head">戦利品を、1つ選べ</h3>
      <div class="gn-offers">${run.offers.map(({ title, text, note }, i) => `<button type="button" class="gn-offer" data-action="gn-take" data-index="${i}"><b>${title}</b><span>${escapeText(text)}</span>${note ? `<small>${escapeText(note)}</small>` : ''}</button>`).join('')}</div>
      <div class="gn-men">${men}</div>`,
    message: run.note, dock: '',
  };
  const swaps = swapsOf(foe.enemyTeam, run.picks);
  return {
    body: `
      <ol class="gn-road">${steps}</ol>
      <div class="gn-foe">${renderTeamBadge(foe.enemyTeam)}<div><small>第${run.wins + 1}戦</small><b>${foe.enemyTeam}</b><span>${run.isOpen ? '' : `${traitsOf(foe.enemyTeam).name}の球場`}</span></div></div>
      ${run.isOpen ? `<p class="gn-open"><b>球場は、${OPEN.name}！</b><small>${OPEN.gloss}</small><span>${OPEN.note}</span></p>` : ''}
      ${swaps.length ? `<p class="gn-rally">引き抜いた${swaps.map(({ from, to }) => `<b>${from}</b>の代わりに${to}`).join('、')}が出る</p>` : ''}
      <h3 class="gn-head is-mod">敵の異変</h3>
      <ul class="gn-mods">${run.mods.map(renderMod).join('')}</ul>
      ${run.rally ? '<p class="gn-rally">決起の宴：この試合だけ、全員の巧打と制球が上がる</p>' : ''}
      <div class="gn-men">${men}</div>`,
    message: run.note || `${foe.enemyTeam}が待ち受けている。負ければ、そこで終わりだ。`,
    dock: `
      <button class="tile-btn" data-action="gn-leave"><span class="tile-char">中断</span></button>
      <button class="tile-btn is-cursor" data-action="gn-fight"><span class="tile-char">試合へ</span></button>`,
  };
}

function renderOver(run) {
  return {
    body: `
      <div class="gn-over${run.isWin ? ' is-clear' : ''}">
        <h2>${run.isWin ? '全軍制覇' : `${run.wins}連勝`}</h2>
        <p>${run.isWin ? '6つの部隊を、すべて破った！' : run.wins ? `${foeOf(run)?.enemyTeam ?? ''}に敗れ、選抜隊は解散した。` : '初戦で敗れ、選抜隊は解散した。'}</p>
        ${run.isBest ? '<em>自己最高！</em>' : ''}
        <div class="gn-merit"><span>もらった武勲</span><b>${run.earned}</b><small>合計 ${run.total}</small></div>
        <p class="gn-tip">武勲は、新しい物語の入隊届で、経験点や特殊能力に換えられる。</p>
      </div>
      <div class="gn-men">${runTeam(run).map(({ id, name }, i) => `<span><i>${SLOTS[i]}</i>${renderFace(id)}${escapeText(name)}</span>`).join('')}</div>`,
    message: run.note,
    dock: `
      <button class="tile-btn" data-action="gn-quit"><span class="tile-char">戻る</span></button>
      <button class="tile-btn is-cursor" data-action="gn-again"><span class="tile-char">もう一度組む</span></button>`,
  };
}

export function renderGauntletScreen({ versus: { run } }) {
  const { body, message, dock } = (run.phase === 'draft' ? renderDraft : run.phase === 'over' ? renderOver : renderRoad)(run);
  const { best } = loadMerit();
  return `
    <section class="game-screen">
      <div class="gn-panel is-${run.phase}">
        <h2 class="gn-title">${run.phase === 'draft' ? '選抜隊の編成' : '勝ち抜き戦'}<small>${best ? `最高 ${best}連勝` : `${MATCH_COUNT}つの部隊に挑む`}</small></h2>
        ${body}
      </div>
      <div class="msg-bar"><div class="msg-inner" role="status">${escapeText(message)}</div></div>
      ${dock ? `<div class="cmd-dock cmd-dock-6">${dock}</div>` : ''}
    </section>`;
}

// data-action が gn- で始まる操作。setState は、保存と描き直しもする
export function createGauntletDesk({ getState, setState }) {
  const change = (run) => setState({ ...getState(), versus: { ...getState().versus, run } });
  const ACTIONS = {
    'gn-open': () => setState({ ...getState(), screen: 'gauntlet', versus: { ...getState().versus, match: null, run: getState().versus.run ?? newRun() } }),
    'gn-slot': (run, { slot }) => change({ ...run, slot: Number(slot), note: '' }),
    'gn-pick': (run, { id }) => change(choosePick(run, id)),
    'gn-random': (run) => change({ ...run, picks: randomPicks(), note: '' }),
    'gn-start': (run) => change(startRun(run)),
    'gn-take': (run, { index }) => change(takeOffer(run, Number(index))),
    'gn-fight': () => setState(prepareRun(getState())),
    'gn-again': () => change(newRun()),
    'gn-leave': () => setState({ ...getState(), screen: 'versus' }), // 途中の様子は残る
    'gn-quit': (run) => setState({ ...getState(), screen: 'versus', versus: { ...getState().versus, run: run.phase === 'over' ? null : run } }),
  };
  return {
    handle(action, target) {
      if (!ACTIONS[action]) return false;
      ACTIONS[action](getState().versus?.run, target?.dataset ?? {});
      return true;
    },
    finish: () => setState(settleRun(getState())),
    back: () => clearFoe() ?? setState({ ...getState(), screen: 'gauntlet', matchPrep: null, versus: { ...getState().versus, match: null } }),
  };
}
