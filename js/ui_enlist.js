// 入隊届の画面。戦功賞（js/ui_reward.js）と同じ、机に置いた紙に書き込む。2枚目の「動作検査」で、動きを見ながらフォームを選ぶ（ui_forms.js）。出すと「受理」の判が押され、話が始まる
import { ABILITY_DEFS } from './abilities.js';
import { BATS, changeForm, THROWS } from './player_forms.js';
import { pitchName } from './pitch_types.js';
import { BALLS, STRENGTHS, strengthNote, strengthsOf } from './strengths.js';
import { INHERIT, legacyAbilities, loadMerit, planCost } from './merit.js';
import { FACES, renderStageHero } from './ui_event.js';
import { firstTab, isTabOf, randomForms, renderDrill } from './ui_forms.js';

export const STAMP_MS = 1100; // 判が押されてから、話が始まるまで
const TAP_GUARD_MS = 250; // 続けて2回押しても、判が見える前に飛ばさない
const DEFAULT_NAME = '前田';
const POSITIONS = ['投', '捕', '一', '二', '三', '遊', '外'];
const FIRST_DRAFT = { name: DEFAULT_NAME, pos: '投', hands: { throws: 'R', bats: 'R' }, strength: 'fastball', ball: 'カーブ', forms: {}, tab: 'pitchLegend', isDrill: false };

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeText = (text) => String(text ?? '').replace(/[&<>"']/g, (letter) => ESCAPES[letter]); // 名前は、選手が自由に付けられる

// 紙に刷られた字。選んだ字は、筆の丸で囲む
const renderChoice = (text, isChosen, attrs, extraClass = '') => `<button type="button" class="en-choice${extraClass}${isChosen ? ' is-chosen' : ''}" ${attrs} aria-pressed="${isChosen}">${text}</button>`;
const renderHand = (choices, hand, current) => Object.entries(choices)
  .map(([value, text]) => renderChoice(text, value === current, `data-action="pick-hand" data-hand="${hand}" data-value="${value}"`)).join('');

const renderRow = (label, content) => `<div class="en-row" role="group" aria-label="${label}"><span class="en-label">${label}</span><div class="en-choices">${content}</div></div>`;

const renderWide = (text, isChosen, attrs) => renderChoice(text, isChosen, attrs, ' en-wide');

// 得手の欄。魔球を選んだときだけ、下に球種が並ぶ
function renderStrengths(pos, strength, ball) {
  const kinds = strengthsOf(pos).map((id) => renderWide(STRENGTHS[id].name, id === strength, `data-action="pick-strength" data-strength="${id}"`)).join('');
  const balls = BALLS.map((name) => renderWide(`${pitchName(name)}<small>${name.replace('チェンジアップ', 'チェンジ')}</small>`, name === ball, `data-action="pick-strength" data-ball="${name}"`)).join('');
  return `${renderRow('得手', kinds)}${strength === 'breaking' ? `<div class="en-row en-balls" role="group" aria-label="得意な変化球"><div class="en-choices">${balls}</div></div>` : ''}`;
}

// 武勲を継ぐ欄。勝ち抜き戦（gauntlet.js）でためた武勲を、経験点や能力に換える。武勲がなければ出さない
function renderLegacy(pos, { times = 0, abilityId = null } = {}, points) {
  if (points < INHERIT.pointCost) return '';
  const left = points - planCost({ times, abilityId });
  const abilities = legacyAbilities(pos).map(({ id, name }) => renderWide(name, id === abilityId, `data-action="pick-legacy" data-ability="${id}" ${id !== abilityId && left + (abilityId ? INHERIT.abilityCost : 0) < INHERIT.abilityCost ? 'disabled' : ''}`)).join('');
  const chosen = legacyAbilities(pos).find(({ id }) => id === abilityId);
  return `<details class="en-legacy" ${times || abilityId ? 'open' : ''}>
    <summary>武勲を継ぐ<small>残り ${left}</small></summary>
    <div class="en-merit"><span>経験点<b>+${times * INHERIT.points}</b></span>
      <button type="button" data-action="pick-legacy" data-step="-1" ${times > 0 ? '' : 'disabled'} aria-label="経験点を減らす">－</button><button type="button" data-action="pick-legacy" data-step="1" ${times < INHERIT.maxTimes && left >= INHERIT.pointCost ? '' : 'disabled'} aria-label="経験点を増やす">＋</button><small>+${INHERIT.points}で武勲${INHERIT.pointCost}</small></div>
    <p>能力を1つ（武勲${INHERIT.abilityCost}）</p><div class="en-choices">${abilities}</div>
    ${chosen ? `<p class="en-effect">${chosen.name}：${chosen.desc}</p>` : ''}
  </details>`;
}

// 2枚目で選ぶのは、投手なら投げ方、野手なら打ち方。投手の打ち方は、おまかせで決める
const viewOf = (pos) => (pos === '投' ? 'pitch' : 'bat');
const memberOf = ({ name, pos, hands, forms }) => ({ id: 'hero', name, pos, ...hands, ...forms });

function renderDrillSheet(draft) {
  return `
    <section class="game-screen">
      <div class="rw-stage en-stage dr-sheet">
        <div class="en-paper">
          <p class="en-brand">入隊届　二枚目</p>
          <h2>動作検査</h2>
          ${renderDrill(memberOf(draft), viewOf(draft.pos), draft.tab)}
          <i class="en-seal" aria-hidden="true">受理</i>
        </div>
      </div>
      <div class="msg-bar"><div class="msg-inner" role="status">動きを見て、自分の型を決めよ！</div></div>
      <div class="cmd-dock dr-dock">
        <button class="tile-btn" data-action="close-drill"><span class="tile-char">一枚目へ</span></button>
        <button class="tile-btn" data-action="random-forms"><span class="tile-char">おまかせ</span></button>
        <button class="tile-btn tile-wide is-cursor" data-action="start-game"><span class="tile-char">この型で入隊する</span></button>
      </div>
    </section>
  `;
}

export function renderEnlistScreen(draft = FIRST_DRAFT, honors = [], merits = 0) {
  return draft.isDrill ? renderDrillSheet(draft) : renderFirstSheet(draft, honors, merits);
}

function renderFirstSheet({ plan, name, pos, hands, strength = strengthsOf(pos)[0], ball = BALLS[0], hasPickedStrength = false }, honors, merits) {
  const names = honors.map((id) => ABILITY_DEFS[id].name);
  const guide = names.length ? `${names.map((title) => `「${title}」`).join('')}を受け継いだ！ 書き込んで入隊せよ！` : '名前を書き、守備と利き手と得手を丸で囲め！';
  return `
    <section class="game-screen">
      <div class="rw-stage en-stage">
        <div class="en-paper">
          <p class="en-brand">外野戦線異状なし</p>
          <h2>入隊届</h2>
          <p class="en-to">第一補給隊長　殿</p>
          <div class="en-rows">
            <div class="en-row"><label class="en-label" for="hero-name-input">氏名<small aria-hidden="true">押して書く</small></label><input id="hero-name-input" class="en-name" type="text" maxlength="8" autocomplete="off" value="${escapeText(name)}" placeholder="例：${DEFAULT_NAME}" /></div>
            ${renderRow('守備', POSITIONS.map((item) => renderChoice(item, item === pos, `data-action="pick-pos" data-pos="${item}"`)).join(''))}
            ${renderRow('投げる手', renderHand(THROWS, 'throws', hands.throws))}
            ${renderRow('打つ手', renderHand(BATS, 'bats', hands.bats))}
            ${renderStrengths(pos, strength, ball)}
            <div class="en-row"><span class="en-label">賞罰</span><b class="en-honor">${names.map((title, index) => `${index === 0 ? '' : index % 2 ? '　' : '<br>'}${title}`).join('') || 'なし'}</b></div>
          </div>
          ${renderLegacy(pos, plan, merits)}
          <p class="en-oath">右ノ通リ入隊ヲ願ヒ出マス</p>
          <i class="en-seal" aria-hidden="true">受理</i>
        </div>
        ${renderStageHero('base')}
      </div>
      <div class="msg-bar"><div class="msg-inner" role="status">${hasPickedStrength ? strengthNote(strength, ball) : guide}</div></div>
      <div class="cmd-dock">
        <button class="tile-btn tile-wide is-cursor" data-action="open-drill"><span class="tile-char">次へ（動作検査）</span></button>
        <button class="tile-btn tile-wide vs-open" data-action="versus-open"><span class="tile-char">他部隊と対戦する</span></button>
      </div>
    </section>
  `;
}

function showSeal(root) {
  const paper = root.querySelector('.en-paper');
  paper?.classList.add('is-stamped');
  paper?.setAttribute('inert', '');
  root.querySelector('.en-stage .stage-hero')?.style.setProperty('--face', FACES.indexOf('smirk'));
  const message = root.querySelector('.msg-inner');
  if (message) message.textContent = '入隊を認む！';
}

// 書きかけの内容を覚え、判を押す。submit には、書き終えた { name, pos, hands, strength, ball, forms } を渡す。守備を変えて選べなくなった得手は、いちばん左に戻す
export function createEnlistment({ submit, root = document, now = () => performance.now(), isStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches }) {
  let draft = FIRST_DRAFT;
  let stamping = null; // 判を見せている間の { timer, startedAt }

  const keepName = () => {
    const input = root.querySelector('#hero-name-input');
    if (input) draft = { ...draft, name: input.value.trim() || DEFAULT_NAME };
  };
  const done = () => {
    clearTimeout(stamping?.timer);
    stamping = null;
    const { tab: _tab, isDrill: _isDrill, ...written } = draft;
    submit({ ...written, forms: { ...(draft.pos === '投' ? randomForms('bat') : {}), ...draft.forms } });
  };

  return {
    draft: () => draft,
    drilled: () => (draft.isDrill ? memberOf(draft) : null),
    turnPage(isDrill) {
      keepName();
      const view = viewOf(draft.pos);
      draft = { ...draft, isDrill, tab: isTabOf(view, draft.tab) ? draft.tab : firstTab(view), forms: Object.fromEntries(Object.entries(draft.forms).filter(([key]) => isTabOf(view, key))) }; // 投手と野手を変えたら、選び直す
    },
    openTab(tab) {
      if (isTabOf(viewOf(draft.pos), tab)) draft = { ...draft, tab };
    },
    setForm(key, value) {
      draft = { ...draft, forms: { ...draft.forms, ...changeForm(key, value) } };
    },
    shuffle() {
      draft = { ...draft, forms: randomForms(viewOf(draft.pos)) };
    },
    isStamping: () => stamping !== null,
    keepName,
    // 武勲で継ぐ物を選ぶ。step は経験点の口数、ability は能力（もう一度押すと、やめる）
    pickLegacy({ step, ability }) {
      keepName();
      const { times = 0, abilityId = null } = draft.plan ?? {};
      const plan = step ? { times: Math.max(0, Math.min(INHERIT.maxTimes, times + Number(step))), abilityId } : { times, abilityId: ability === abilityId ? null : ability };
      if (planCost(plan) <= loadMerit().points) draft = { ...draft, plan };
    },
    pick({ pos, hand, value, strength, ball }) {
      keepName();
      if (strength || ball) {
        draft = { ...draft, ...(strength ? { strength } : { ball }), hasPickedStrength: true };
        return;
      }
      if (pos && (pos === '投') !== (draft.pos === '投') && draft.plan) draft = { ...draft, plan: { ...draft.plan, abilityId: null } }; // 投手と野手では、継げる能力が違う
      draft = pos ? { ...draft, pos, strength: strengthsOf(pos).includes(draft.strength) ? draft.strength : strengthsOf(pos)[0] } : { ...draft, hands: { ...draft.hands, [hand]: value } };
    },
    stamp() {
      keepName();
      if (isStill()) {
        done();
        return;
      }
      showSeal(root);
      stamping = { timer: setTimeout(done, STAMP_MS), startedAt: now() };
    },
    skip() {
      if (stamping && now() - stamping.startedAt >= TAP_GUARD_MS) done();
    },
  };
}
