// 入隊届の画面。戦功賞（js/ui_reward.js）と同じ、机に置いた紙に書き込む。出すと「受理」の判が押され、話が始まる
import { BATS, THROWS } from './player_forms.js';
import { FACES, renderStageHero } from './ui_event.js';

export const STAMP_MS = 1100; // 判が押されてから、話が始まるまで
const TAP_GUARD_MS = 250; // 続けて2回押しても、判が見える前に飛ばさない
const DEFAULT_NAME = '前田';
const POSITIONS = ['投', '捕', '一', '二', '三', '遊', '外'];
const FIRST_DRAFT = { name: DEFAULT_NAME, pos: '投', hands: { throws: 'R', bats: 'R' } };

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeText = (text) => String(text ?? '').replace(/[&<>"']/g, (letter) => ESCAPES[letter]); // 名前は、選手が自由に付けられる

// 紙に刷られた字。選んだ字は、筆の丸で囲む
const renderChoice = (text, isChosen, attrs) => `<button type="button" class="en-choice${isChosen ? ' is-chosen' : ''}" ${attrs} aria-pressed="${isChosen}">${text}</button>`;
const renderHand = (choices, hand, current) => Object.entries(choices)
  .map(([value, text]) => renderChoice(text, value === current, `data-action="pick-hand" data-hand="${hand}" data-value="${value}"`)).join('');

const renderRow = (label, content) => `<div class="en-row" role="group" aria-label="${label}"><span class="en-label">${label}</span><div class="en-choices">${content}</div></div>`;

export function renderEnlistScreen({ name, pos, hands } = FIRST_DRAFT, hasMedal = false) {
  return `
    <section class="game-screen">
      <div class="rw-stage en-stage">
        <div class="en-paper">
          <p class="en-brand">前線異状なし</p>
          <h2>入隊届</h2>
          <p class="en-to">第一補給隊長　殿</p>
          <div class="en-rows">
            <div class="en-row"><label class="en-label" for="hero-name-input">氏名<small aria-hidden="true">押して書く</small></label><input id="hero-name-input" class="en-name" type="text" maxlength="8" autocomplete="off" value="${escapeText(name)}" placeholder="例：${DEFAULT_NAME}" /></div>
            ${renderRow('守備', POSITIONS.map((item) => renderChoice(item, item === pos, `data-action="pick-pos" data-pos="${item}"`)).join(''))}
            ${renderRow('投げる手', renderHand(THROWS, 'throws', hands.throws))}
            ${renderRow('打つ手', renderHand(BATS, 'bats', hands.bats))}
            <div class="en-row"><span class="en-label">賞罰</span><b class="en-honor">${hasMedal ? '生還勲章' : 'なし'}</b></div>
          </div>
          <p class="en-oath">右ノ通リ入隊ヲ願ヒ出マス</p>
          <i class="en-seal" aria-hidden="true">受理</i>
        </div>
        ${renderStageHero('base')}
      </div>
      <div class="msg-bar"><div class="msg-inner" role="status">${hasMedal ? '「生還勲章」を受け継いだ！ 書き込んで入隊せよ！' : '名前を書き、守備と利き手を丸で囲め！'}</div></div>
      <div class="cmd-dock">
        <button class="tile-btn tile-wide is-cursor" data-action="start-game"><span class="tile-char">この内容で入隊する</span></button>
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

// 書きかけの内容を覚え、判を押す。submit には、書き終えた { name, pos, hands } を渡す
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
    submit(draft);
  };

  return {
    draft: () => draft,
    isStamping: () => stamping !== null,
    keepName,
    pick({ pos, hand, value }) {
      keepName();
      draft = pos ? { ...draft, pos } : { ...draft, hands: { ...draft.hands, [hand]: value } };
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
