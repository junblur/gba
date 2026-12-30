// 固有の技を、使う前に確かめる欄。効き目と残りの回数を見せて「使う／やめる」を選ぶ
import { renderMoveIcon } from './ui_command.js';
import { canHuddle, HUDDLE_GAIN, isHuddling } from './huddle.js';
import { moveOnField } from './unique_moves.js';

function moveInfo(m, isAtk, member) {
  const { id, name, desc, turns } = moveOnField(m, member);
  const span = isAtk ? (turns > 1 ? `${turns}打席：` : 'この打席：') : `続けて${turns}人：`;
  return { icon: renderMoveIcon(id), name, who: member.name, left: '1試合に1回だけ', span, effect: desc };
}

// member は、操作している隊員（攻撃中は打者、守備中は投手）
export function renderConfirmPanel(m, { member }) {
  const isAtk = m.half === 'top';
  const info = moveInfo(m, isAtk, member);
  return `
    <div class="cf-panel">
      <div class="cf-head">${info.icon}<b>${info.name}</b><span>${info.who}</span><em>${info.left}</em></div>
      <div class="cf-effect">${info.span}<strong>${info.effect}</strong></div>
    </div>
  `;
}

// 円陣（huddle.js）。組めるときと、効いている間だけ出る帯
export function renderHuddleBar(m) {
  if (canHuddle(m)) return `<button type="button" class="hd-bar" data-action="match-huddle"><b>円陣ヲ組ム</b><span>この回、全員の打力+${HUDDLE_GAIN}</span></button>`;
  return isHuddling(m) ? `<div class="hd-bar is-on"><b>円陣</b><span>この回、全員の打力+${HUDDLE_GAIN}</span></div>` : '';
}
export const renderHuddlePanel = () => `
  <div class="cf-panel">
    <div class="cf-head"><b>円陣</b><span>みんなで声を合わせる</span><em>1試合に1回だけ</em></div>
    <div class="cf-effect">この回の攻撃が終わるまで：<strong>全員の打力+${HUDDLE_GAIN}</strong></div>
  </div>
`;
export const HUDDLE_PROMPT = '円陣を組むか？ 回の始めに組むほど、長く効く。';

// 「一気」を押したとき
export const renderRushPanel = () => `
  <div class="cf-panel">
    <div class="cf-head"><b>一気に決着まで進める</b><em>途中で止まらない</em></div>
    <div class="cf-effect">残りの打席は、すべて<strong>おまかせ</strong>で戦う。伝令・固有の技・選手の交代は、もう使えない</div>
  </div>
`;

export const CONFIRM_PROMPT = '固有の技を使うか？';
export const RUSH_PROMPT = '決着まで、一気に進めるか？';
export const RUSH_DOCK = `
  <button class="tile-btn tile-wide cf-no" data-action="match-confirm-cancel"><span class="tile-char">やめる</span></button>
  <button class="tile-btn tile-wide is-cursor" data-action="match-confirm-use"><span class="tile-char">進める</span></button>
`;
export const CONFIRM_DOCK = `
  <button class="tile-btn tile-wide cf-no" data-action="match-confirm-cancel"><span class="tile-char">やめる</span></button>
  <button class="tile-btn tile-wide is-cursor" data-action="match-confirm-use"><span class="tile-char">使う</span></button>
`;
