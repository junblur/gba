// 勲記の画面。授かった勲章の絵・理由・効き目を書いた紙（表は medal_defs.js、絵は tools/art/medal_shapes.py で作る）
import { MEDALS } from './medal_defs.js';
import { renderStageHero } from './ui_event.js';

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeText = (text) => String(text ?? '').replace(/[&<>"']/g, (letter) => ESCAPES[letter]); // 名前は、選手が自由に付けられる
const linesOf = (tag, lines) => lines.map((line) => `<${tag}>${line}</${tag}>`).join('');

export function renderCitationScreen({ citation, team = [] }) {
  const { name, to, reason, effects, from } = MEDALS[citation];
  const heroName = escapeText(team[0]?.name ?? '主人公');
  return `
    <section class="game-screen">
      <div class="rw-stage kn-stage">
        <div class="rw-paper kn-paper">
          <h2>勲記</h2>
          <div class="kn-body">
            <i class="kn-medal" style="--n:${Object.keys(MEDALS).indexOf(citation)}" role="img" aria-label="${name}の絵"></i>
            <div class="kn-words"><h3>${name}</h3><p class="kn-to">${to.split('{hero}').join(heroName)}</p><p class="kn-why">${linesOf('span', reason)}</p></div>
          </div>
          <div class="kn-effect"><b>効果</b><span>${linesOf('em', effects)}</span></div>
          <p class="kn-from">${from}</p>
        </div>
        ${renderStageHero('smirk')}
      </div>
      <div class="msg-bar"><div class="msg-inner">${name}を授かった！</div></div>
      <div class="cmd-dock">
        <button class="tile-btn tile-wide is-cursor" data-action="medal-take"><span class="tile-char">受け取る</span></button>
      </div>
    </section>
  `;
}
