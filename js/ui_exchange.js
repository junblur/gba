// 司令本部の交換所（夜の倉庫）の画面と操作。店番は堰口。決まりは exchange.js
// 品を選ぶと光が当たり、「交換する」で決まる。選んでいる品などは、セーブに入れない
import { ABILITY_DEFS } from './abilities.js';
import { blockOf, buyWare, costOf, isBook, rollStock, wareOf } from './exchange.js';
import { renderItemIcon } from './item_icon.js';
import { renderAbilityBadge, renderRankMark } from './ui_ability.js';
import { renderStageHero } from './ui_event.js';
import { PYO_ICON, PYO_NOTE, renderStatusHeader } from './ui_hud.js';

export const ENTER_MS = 1500; // 戸が開き、灯りがともるまで
export const REST_MS = 900; // 受け取る動きの間は、続けて押しても店を出ない
const IDLE = { picked: null, dockAt: 0, sold: null, isEntering: false };

const PITCHES = {
  brown_sugar: '甘いもんは、力になるっすよ！',
  hardtack: '缶ごとどうぞっす。腹持ち、抜群っすよ！',
  old_map: '抜け道まで、ばっちり載ってるっす。',
  sake: '飲みすぎは、だめっすよ？',
  home_letter: '待ってる人がいるって、いいもんっすよね。',
  bitter_pills: '味は最悪っす。でも、よく効くっすよ。',
  bandage: '備えあれば、っす。使わないのが一番っすけど。',
  headband: '締めると、背筋が伸びるっすよ！',
  plum_jar: 'すっぱいっすよ！ でも、最後まで投げきれるっす。',
  tobacco_bat: 'いちばん安い銘柄っす。でも、一服は一服っすよ！',
  thousand_stitches: 'ひと針ひと針、気持ちがこもってるっす。',
  oil_coat: '雨の日は、これに限るっすよ！',
  cook_duty: '飯のうまい隊は、強いっすよ！',
  jinx: '迷信って、ばかにできないっすよ。',
  kouki_up: 'ここぞで打てたら、かっこいいっすよね！',
};
const pitchOf = (id) => PITCHES[id] ?? (Object.keys(ABILITY_DEFS[id].teamEffect ?? {}).length > 0 ? '隊のみんなが、助かる一冊っすよ！' : '読めば、試合で差がつくっすよ！');

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeText = (text) => String(text ?? '').replace(/[&<>"']/g, (letter) => ESCAPES[letter]); // 名前は、選手が自由に付けられる

const REFUSALS = {
  sold: () => 'それは、もう渡したっすよ。',
  next: () => '秘伝書は、帰還ごとに1冊だけっす。',
  full: () => 'もう、袋がいっぱいじゃないっすか！',
  poor: (state, id) => `あと${costOf(id) - state.pyo}ピョーっす。まけたいのは、山々なんすけど！`,
};
const TAGS = { sold: '<em>済</em>', next: '次回', full: '満杯' };

function messageOf(state, { picked, sold }) {
  const { name, desc } = wareOf(sold ?? picked) ?? {};
  if (sold) {
    return isBook(sold)
      ? `<b>${escapeText(state.team[0].name)}が「${name}」を覚えた！</b>「お目が高いっす！ それ、俺も読みたかったやつっす！」`
      : `<b>「${name}」を受け取った！</b>「まいどっす！ 大事に使ってくださいっす！」`;
  }
  if (!picked) return state.exchange.bought.length ? '「ほかにも、見ていくっすか？」' : '「いらっしゃいっす！ 今日は、いい品そろってるっすよ！」';
  const block = blockOf(state, picked);
  const title = isBook(picked) ? `${renderRankMark(wareOf(picked))}${renderAbilityBadge(wareOf(picked))}` : name;
  return `<b><span class="ex-name">${title}</span><span>${desc}</span></b>「${block ? REFUSALS[block](state, picked) : pitchOf(picked)}」`;
}

const priceOf = (id) => `${PYO_ICON}${costOf(id)}`;

function renderWare(state, { picked, sold }, id) {
  const block = blockOf(state, id);
  const { name } = wareOf(id);
  const looks = [isBook(id) ? 'is-book' : 'is-goods', picked === id && 'is-picked', sold === id && 'is-new', block === 'sold' && 'is-gone', ['poor', 'full'].includes(block) && 'is-dear'];
  const art = isBook(id) ? `<i class="ex-book"><b>${name[0]}</b></i>` : renderItemIcon(id);
  return `<button type="button" class="ex-ware ${looks.filter(Boolean).join(' ')}" data-action="exchange-pick" data-id="${id}" aria-pressed="${picked === id}" aria-label="${name} ${block === 'sold' ? '交換ずみ' : `ピョー${costOf(id)}`}"><span class="ex-art">${art}</span><span class="ex-tag">${TAGS[block] ?? priceOf(id)}</span></button>`;
}

function dockOf(state, { picked }) {
  if (!picked) return [{ label: '地図へ戻る', action: 'exchange-leave' }];
  if (blockOf(state, picked)) return [{ label: 'ほかの品を見る', action: 'exchange-cancel' }];
  return [{ label: `交換する ${priceOf(picked)}`, action: 'exchange-buy' }, { label: 'やめる', action: 'exchange-cancel' }];
}

export function renderExchangeScreen(state, view = IDLE) {
  const { goods, books } = state.exchange;
  const wares = (ids) => ids.map((id) => renderWare(state, view, id)).join('');
  const face = view.sold ? 'smirk' : view.picked && blockOf(state, view.picked) === 'poor' ? 'shock' : 'base';
  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      <div class="game-stage ex-stage${view.picked ? ' is-lit' : ''}${view.sold ? ' is-sold' : ''}">
        <i class="ex-lamp"></i>${renderStageHero(face, 'unique_shortstop')}
        <div class="ex-sign">秘伝書<small>${books.length ? '帰還ごとに1冊' : '品切れ'}</small></div>
        <div class="ex-shelf">${wares(books)}</div>
        <div class="ex-counter">${wares(goods)}</div>
        ${view.sold ? `<i class="ex-note">${PYO_NOTE}</i>` : ''}
        ${view.isEntering ? '<div class="ex-doors" data-action="exchange-skip"><i></i><i></i></div>' : ''}
      </div>
      <div class="msg-bar ex-msg"><div class="msg-inner" role="status">${messageOf(state, view)}</div></div>
      <div class="cmd-dock ex-dock">${dockOf(state, view).map(({ label, action }, index) => `
        <button type="button" class="tile-btn tile-wide ${index === view.dockAt ? 'is-cursor' : ''}" data-action="${action}"><span class="tile-char">${label}</span></button>`).join('')}
      </div>
    </section>`;
}

const keep = (index, length) => Math.max(0, Math.min(length - 1, index));

// 十字キー。上から、棚・台・下のボタンの3段。dockAt は、下のボタンの何番目か（品の上にいるときは null）
export function moveOf(state, { picked, dockAt }, dir) {
  const { goods, books } = state.exchange;
  const rows = [books, goods].filter(({ length }) => length > 0);
  const side = { right: 1, left: -1 }[dir] ?? 0;
  if (!picked) return { picked: goods[0], dockAt: null };
  if (dockAt !== null) return dir === 'up' ? { picked, dockAt: null } : { picked, dockAt: keep(dockAt + side, dockOf(state, { picked }).length) };
  const row = rows.find((ids) => ids.includes(picked));
  const col = row.indexOf(picked);
  if (side) return { picked: row[keep(col + side, row.length)], dockAt: null };
  const next = rows[rows.indexOf(row) + (dir === 'down' ? 1 : -1)];
  if (next) return { picked: next[keep(col, next.length)], dockAt: null };
  return { picked, dockAt: dir === 'down' ? 0 : null };
}

// commit は、セーブして描き直す。leave は、司令本部の地図へ戻る
export function createExchangeDesk({ getState, commit, leave, sound, now = () => performance.now() }) {
  let view = IDLE;
  let timer = null;
  let restUntil = 0;

  const show = (changes) => { view = { ...IDLE, ...changes }; commit(); };
  const pick = (picked, dockAt = null) => show(picked ? { picked, dockAt } : {});

  function enter(state) {
    state.exchange ??= rollStock(state);
    const isFirst = !state.exchange.isVisited;
    state.exchange = { ...state.exchange, isVisited: true };
    state.screen = 'exchange';
    sound.prepareStore();
    show({ isEntering: isFirst });
    if (!isFirst) return;
    sound.playStore('door');
    timer = setTimeout(open, ENTER_MS);
  }
  function open() {
    clearTimeout(timer);
    if (view.isEntering) show({});
  }
  function buy(state) {
    const { picked } = view;
    if (!picked || !buyWare(state, picked)) return;
    restUntil = now() + REST_MS;
    show({ sold: picked });
    sound.playStore(isBook(picked) ? 'book' : 'buy');
  }
  function goBack(state) {
    view = IDLE;
    leave(state);
  }
  // 品の上のAは、下のボタンへ移るだけ。秘伝書は「やめる」から始め、押しまちがいを防ぐ
  function pressA(state) {
    if (view.picked && view.dockAt === null) return pick(view.picked, isBook(view.picked) && !blockOf(state, view.picked) ? 1 : 0);
    return ACTIONS[dockOf(state, view)[view.dockAt]?.action]?.(state);
  }
  const ACTIONS = {
    'exchange-pick': (state, { id }) => pick(id),
    'exchange-cancel': () => show({}),
    'exchange-buy': buy,
    'exchange-leave': goBack,
    'pad-dir': (state, { dir }) => { const { picked, dockAt } = moveOf(state, view, dir); pick(picked, dockAt); },
    'pad-a': pressA,
    'pad-b': (state) => (view.picked ? show({}) : goBack(state)),
  };

  return {
    render: (state) => renderExchangeScreen(state, view),
    // 受け持つ操作なら、済ませて true を返す
    handle(action, target) {
      const state = getState();
      const isInside = state.screen === 'exchange' && (action.startsWith('exchange-') || action.startsWith('pad-'));
      if (!isInside && action !== 'exchange-enter') return false;
      if (!isInside) {
        if (state.screen === 'command') enter(state);
      } else if (now() >= restUntil) {
        if (view.isEntering) open();
        else ACTIONS[action]?.(state, target?.dataset ?? {});
      }
      return true;
    },
  };
}
