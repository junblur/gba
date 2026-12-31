// 結末の画面。夕焼けの道を、隊の全員が後ろ姿で歩く（絵は img/back/。tools/art/back_parts.py で作る）。中身は homeward.js
import { honorsOf } from './ability_awards.js';
import { finalResult, homePageOf, homePages, isRosterPage, marchOrder } from './homeward.js';
import { renderItemIcon } from './item_icon.js';
import { ENDINGS, endingOf } from './kaii.js';
import { MEDALS } from './medal_defs.js';
import { heldMedals } from './medals.js';
import { lookOf } from './player_looks.js';
import { OWN_TEAM_NAME } from './team_colors.js';
import { renderAbilityBadge, renderAbilityIcon } from './ui_ability.js';

// 歩く場所。[左からの位置%, 足元の高さpx]。先に書いた所から埋める。TAIL は最後尾の人
const SPOTS = [[37, 24], [63, 24], [13, 27], [87, 27], [25, 47], [75, 47], [50, 50], [37, 72], [63, 72], [13, 70], [87, 70], [25, 94], [75, 94]];
const TAIL = [50, 3];
const LAST_SPOT = [68, -8]; // 異界還リで、最後尾の黒田よりも後ろを歩く主人公
const FRONT_LAYER = 90; // 手前の人ほど上に重ねる
const STEP_MS = 640;

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeText = (text) => String(text ?? '').replace(/[&<>"']/g, (letter) => ESCAPES[letter]); // 名前は、選手が自由に付けられる

function renderWalker({ id, name }, [x, y], index, look = '') {
  const style = `--x:${x}%;--y:${y}px;z-index:${FRONT_LAYER - y};--delay:${-((index * 170) % STEP_MS)}ms`;
  return `<div class="hw-walker${look}" style="${style}" role="img" aria-label="${escapeText(name)}の後ろ姿"><i class="hw-figure is-${lookOf(id)}"></i></div>`;
}

const LOOKS = { away: ' is-away', back: ' is-back', here: '' };

function renderMarch(state, { hero }) {
  const members = marchOrder(state).filter(({ id }) => !hero || id !== 'hero');
  const walkers = members.map((member, index) => {
    const spot = index === members.length - 1 ? TAIL : SPOTS[index];
    return spot ? renderWalker(member, spot, index) : ''; // 並びきらない人は、名簿だけに出す
  }).join('');
  const last = hero ? renderWalker(state.team[0], LAST_SPOT, members.length, LOOKS[hero]) : '';
  const isFirst = homePageOf(state) === homePages(state).findIndex(({ view }) => !view);
  return `<div class="tk-stage hw-stage${isFirst ? ' is-arriving' : ''}" data-action="home-next">${walkers}${last}</div>`;
}

// 故郷の沖。船べりの景色と、上から水面をのぞいた景色
const renderSea = ({ view, look }) => `<div class="hw-sea is-${view}" data-action="home-next">${view === 'water' ? `<i class="hw-face" style="--face:${look}"></i><i class="hw-peek"></i>` : ''}</div>`;
const renderScene = (state, page) => (page.view ? renderSea(page) : renderMarch(state, page));

// 授かった勲章。主人公の行のすぐ下に、絵だけを並べる
function renderMedals(state) {
  const medals = heldMedals(state);
  return medals.length ? `<li class="hw-medals" role="img" aria-label="授かった勲章: ${medals.map((id) => MEDALS[id].name).join('、')}">${medals.map(renderItemIcon).join('')}</li>` : '';
}

function renderRoster(state) {
  const { team = [], pyoTotal = 0, morale } = state;
  const result = finalResult(state);
  const rows = team.map((member, index) => {
    const honors = honorsOf(member).map(renderAbilityBadge).join('');
    const isWorn = index === 0 && endingOf(state) === ENDINGS.lost; // 異界還リの主人公は、名前だけがかすれる
    return `<li${honors ? ' class="has-honor"' : ''}><span${isWorn ? ' class="hw-worn"' : ''}>${escapeText(member.name)}</span>${honors ? `<em>${honors}</em>` : ''}<b>帰還</b></li>${index === 0 ? renderMedals(state) : ''}`;
  }).join('');
  return `
      <div class="hw-paper">
        <h2>${OWN_TEAM_NAME} 帰還者名簿</h2>
        <ul>${rows}</ul>
        <p class="hw-total">総員 ${team.length}名　帰還 ${team.length}名</p>
        <p class="hw-score">${result ? `御前大試合 ${result}<br>` : ''}集めたピョー ${pyoTotal}　士気 ${morale}${endingOf(state) === ENDINGS.back ? '<br>三〇七札　<b>帰還</b>' : ''}</p>
      </div>`;
}

export function renderHomeward(state) {
  const isRoster = isRosterPage(state);
  const page = homePages(state)[homePageOf(state)];
  const text = isRoster ? `<em>全員で</em>、帰ってきた。${endingOf(state) === ENDINGS.lost ? '<br>……名前が一つ、<em>かすれている</em>。' : ''}`
    : `${page.badge ? renderAbilityIcon({ id: page.badge }).replace('ability-icon', 'ability-icon is-inline') : ''}${page.text.replaceAll('{hero}', () => escapeText(state.team[0].name))}`;
  const [action, label] = isRoster ? ['restart', '最初からやり直す'] : ['home-next', '次へ'];
  return `
    <section class="game-screen">
      ${isRoster ? renderRoster(state) : renderScene(state, page)}
      <div class="msg-bar"><div class="msg-inner hw-text" role="status">${text}</div></div>
      <div class="cmd-dock">
        ${isRoster ? '<button class="tile-btn tile-wide vs-open" data-action="versus-open"><span class="tile-char">部隊を残して対戦する</span></button>' : ''}
        <button class="tile-btn tile-wide is-cursor" data-action="${action}"><span class="tile-char">${label}</span></button>
      </div>
    </section>`;
}
