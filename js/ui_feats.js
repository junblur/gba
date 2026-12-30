// 感状。試合の記録（feats.js）を達成した隊員を表彰する紙。値うちのいちばん高い記録を大きく書き、ほかは下に並べる
import { FEATS } from './feats.js';
import { kanji } from './match_report.js';
import { renderPortrait } from './ui_portrait.js';

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeText = (text) => String(text ?? '').replace(/[&<>"']/g, (letter) => ESCAPES[letter]); // 名前は、選手が自由に付けられる
const MORE_MAX = 4;

export function renderFeatScreen({ royalMatch: match, team, week }) {
  const [best, ...more] = match.feats;
  const { name, gloss, text, rank } = FEATS[best.id];
  const member = team.find((one) => one.name === best.name) ?? team[0];
  return `
    <section class="game-screen">
      <div class="np-desk">
        <article class="ft-paper is-rank${rank}">
          <h2>感状</h2>
          <div class="ft-body">
            <div class="ft-words">
              <p class="ft-to">補給隊　${escapeText(member.name)}</p>
              <p>右ノ者、第${kanji(week)}週ノ${escapeText(match.enemyTeam)}戦ニ於テ、${text}。</p>
              <p>其ノ武功抜群ナリ。依ツテ茲ニ感状ヲ授与ス。</p>
              <p class="ft-from">御前試合審判部</p>
            </div>
            <div class="ft-side">${renderPortrait(member)}<b>${name}</b><small>${gloss}</small><i class="ft-seal">武功<br>抜群</i></div>
          </div>
          ${more.length ? `<ul>${more.slice(0, MORE_MAX).map(({ id, name: who }) => `<li><b>${FEATS[id].name}</b>${escapeText(who)}<small>${FEATS[id].gloss}</small></li>`).join('')}</ul>` : ''}
        </article>
      </div>
      <div class="msg-bar"><div class="msg-inner">${escapeText(member.name)}が、${name}を達成した！</div></div>
      <div class="cmd-dock">
        <button class="tile-btn tile-wide is-cursor" data-action="feat-next"><span class="tile-char">次へ</span></button>
      </div>
    </section>`;
}
