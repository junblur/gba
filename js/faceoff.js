// 試合の前の差し込み。両軍の色の帯が左右から走り込み、部隊章がぶつかって、筆文字「対陣」が出る。
// 時刻は tools/sound/faceoff.py と style.css の .fo-* にそろえる。ゲームの計算には触らない
import { OWN_TEAM_COLOR, OWN_TEAM_NAME, teamStyle, TEAM_NAMES } from './team_colors.js';

export const FACEOFFS = {
  match: { totalMs: 2600, hitMs: 500, wordMs: 950, word: '対陣' },
  final: { totalMs: 3400, hitMs: 600, wordMs: 1150, word: '決戦' },
};
const FINAL_RIVAL = '帝国選抜隊';
const BADGE_ORDER = [OWN_TEAM_NAME, ...TEAM_NAMES]; // tools/art/faceoff_parts.py の BADGES と同じ順
const SPARKS = 14;
const LONG_NAME = 6; // これより長い部隊名は、字を小さくして折り返す
const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeText = (text) => String(text ?? '').replace(/[&<>"']/g, (letter) => ESCAPES[letter]); // 対戦の相手の名前は、合言葉から来る

const GUEST_BADGE = BADGE_ORDER.length; // 他部隊との対戦の相手は、だれでも同じ部隊章

export const faceoffKind = ({ enemyTeam, isGuest }) => (enemyTeam === FINAL_RIVAL && !isGuest ? 'final' : 'match');

// 火花。向きと長さは番号から決め、毎回同じに散らす
const renderSparks = () => Array.from({ length: SPARKS }, (_, i) => {
  const angle = (i / SPARKS) * Math.PI * 2 + (i % 3) * 0.13;
  const far = 58 + ((i * 29) % 52);
  return `<i style="--x:${Math.round(Math.cos(angle) * far)}px;--y:${Math.round(Math.sin(angle) * far * 0.72)}px"></i>`;
}).join('');

const renderSide = (side, name, color, badge) => `
  <span class="fo-side is-${side}" style="--team:${color}"><span class="fo-unit">
    <i class="fo-badge" style="--n:${badge}"></i><b${name.length > LONG_NAME ? ' class="is-long"' : ''}>${escapeText(name)}</b>
  </span></span>`;

export function renderFaceoff({ enemyTeam, title, isGuest = false }) {
  const kind = faceoffKind({ enemyTeam, isGuest });
  const foeBadge = isGuest ? GUEST_BADGE : BADGE_ORDER.indexOf(enemyTeam);
  const { totalMs, hitMs, wordMs, word } = FACEOFFS[kind];
  return `
    <button type="button" class="so-insert fo-insert is-${kind}" data-action="skip-insert" aria-label="${OWN_TEAM_NAME}と${escapeText(enemyTeam)}、${word}。押すと先へ進む"
      style="--total:${totalMs}ms;--hit:${hitMs}ms;--word:${wordMs}ms">
      <span class="fo-stage">
        ${renderSide('own', OWN_TEAM_NAME, OWN_TEAM_COLOR, 0)}
        ${renderSide('foe', enemyTeam, teamStyle(enemyTeam).main, foeBadge)}
        ${kind === 'final' ? '<i class="fo-glow"></i>' : ''}
        <i class="fo-seam"></i>
        <span class="fo-sparks">${renderSparks()}</span>
        <i class="fo-word"></i>
        <span class="fo-title">${escapeText(title)}</span>
      </span>
    </button>`;
}
