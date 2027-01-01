// 四人の丼勝負に出る仲間と、懐に入れる道具を選ぶ画面
import { LINE_AT } from './bowl_lines.js';
import { ABSENT, candidatesOf, canJoin, fighterOf, PARTY, pickStrong } from './bowl_members.js';
import { BOWL_MESSAGES, BOWL_MOVES, BOWL_TOOLS, ownedTools } from './bowl_skills.js';
import { armText, faceOf, KANJI, nameOf, picOf } from './ui_bowl_parts.js';

const MAX_TOOLS = 3;
const toggle = (list, id, max) => (list.includes(id) ? list.filter((kept) => kept !== id) : list.length < max ? [...list, id] : list);
const line = (title, { name, note }) => `<small><b>${title}</b> ${name}: ${note}</small>`;

function renderAbout(shown, fighters) {
  if (!shown) return '<p>仲間を、三人選ぶ。<small>前に出るのは一人。控えの三人は、伝令と交代で支える</small></p>';
  if (shown === ABSENT) return '<p>……<em>いない</em>。</p>';
  if (BOWL_TOOLS[shown]) return `<p>${BOWL_TOOLS[shown].name}<small>${BOWL_TOOLS[shown].note}</small></p>`;
  const mate = fighters.find(({ id }) => id === shown);
  return `<p>${nameOf(mate)}『${mate.lines[LINE_AT.picked]}』<small><b>体力</b> ${mate.max}　<b>${mate.arm.isBall ? '球' : '打'}</b> ${armText(mate.arm)}</small>${line('前衛', BOWL_MOVES[mate.move])}${line('控え', BOWL_MESSAGES[mate.msg])}</p>`;
}
const renderMate = (mate, mates) => (canJoin(mate)
  ? `<button type="button" class="bw-plate bw-who" data-mate="${mate.id}" aria-pressed="${mates.includes(mate.id)}">${faceOf(mate.look)}<span${mate.name.length > 3 ? ' class="is-long"' : ''}>${nameOf(mate)}</span></button>`
  : `<button type="button" class="bw-plate bw-who is-gone" data-mate="${mate.id}" aria-label="${nameOf(mate)} いない">${faceOf(mate.look)}……いない</button>`);
const renderTool = (id, kit) => `<button type="button" class="bw-plate bw-who" data-kit="${id}" aria-pressed="${kit.includes(id)}">${picOf('item', BOWL_TOOLS[id].icon)}${BOWL_TOOLS[id].name}</button>`;

// onDone({ mates, tools }) は、決まったときに1回だけ呼ぶ
export function createPick({ root, state, play, onDone }) {
  const fighters = candidatesOf(state).map(fighterOf);
  const owned = ownedTools(state);
  const needed = Math.min(PARTY, fighters.filter(canJoin).length);
  let [mates, kit, shown] = [[], owned.slice(0, MAX_TOOLS), null];
  const $ = (name) => root.querySelector(`.bw-${name}`);

  root.innerHTML = `<div class="bw-choose"><h2><span>だれと、前に出る</span><small class="bw-remain" role="status"></small></h2><div class="bw-pool"></div>
    <div class="bw-plate bw-about" role="status"></div><div class="bw-kitbox"${owned.length ? '' : ' hidden'}><h3>懐に入れる道具（三つまで）</h3><div class="bw-kit"></div></div>
    <footer><button type="button" class="bw-plate bw-auto">おまかせ</button><button type="button" class="bw-plate bw-go" disabled>この四人で、いく</button></footer></div>`;

  function paint() {
    const rest = needed - mates.length;
    const scroll = $('pool').scrollTop;
    $('remain').textContent = rest > 0 ? `あと${KANJI[rest]}人` : 'そろった';
    $('pool').innerHTML = fighters.map((mate) => renderMate(mate, mates)).join('');
    $('pool').scrollTop = scroll;
    $('kit').innerHTML = owned.map((id) => renderTool(id, kit)).join('');
    $('about').innerHTML = renderAbout(shown, fighters);
    $('go').disabled = rest > 0;
  }
  function choose(button) {
    const { mate, kit: tool } = button.dataset;
    shown = mate ?? tool;
    if (mate && mate !== ABSENT) mates = toggle(mates, mate, needed);
    if (tool) kit = toggle(kit, tool, MAX_TOOLS);
    play('tap');
    paint();
    root.querySelector(mate ? `[data-mate="${CSS.escape(mate)}"]` : `[data-kit="${tool}"]`).focus({ preventScroll: true });
  }
  root.onclick = ({ target }) => {
    const button = target.closest('button');
    if (!button || button.disabled) return;
    if (button === $('go')) { root.onclick = null; play('tap'); onDone({ mates, tools: kit }); return; }
    if (button === $('auto')) { mates = pickStrong(state).slice(0, needed); [shown] = mates; play('tap'); paint(); return; }
    choose(button);
  };
  paint();
  return { stop() { root.onclick = null; }, back() {}, skip: () => false };
}
