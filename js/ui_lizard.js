// 闇競蜥蜴の画面と操作。会話 → 番組 → 出走表 → 念じ → レース → 着順。決まりは lizard_meet.js、せりふは lizard_lines.js
// 選びかけの蜥蜴や念じは、セーブに入れない（view）。走り始めたレースだけは残る
import { sheetUrl, SPRITE } from './lizard_art.js';
import { BOSS, clock, cuesOf, GROUND_WORDS, marginOf, nameIn, NEN_LINES, NEN_WORDS, RACE_NAMES, RACE_TITLES, reviewOf, say, voicesOf } from './lizard_lines.js';
import { isAtTrack, MAX_STAKE, maxStake, oddsOn, openMeet, payOf, placeBet, programFor, RACES, racesLeft, runOf, settleRace, watchRace } from './lizard_meet.js';
import { aptOf, APTS, BETS, GROUNDS, LIZARDS, MOODS, NENS, nenRates, STYLES } from './lizard_race.js';
import { LIZARD_TALKS } from './lizard_scenes.js';
import { escapeText, talkImage } from './ui_event.js';
import { PYO_NOTE, renderStatusHeader } from './ui_hud.js';
import { createRacePlayer, renderRace, tagOf } from './ui_lizard_race.js';

const LOCK_MS = 500; // 結果が出た直後は、続けて押しても進まない
const FACES = ['base', 'smirk', 'kiai', 'shock', 'cry'];
const PEOPLE = { hero: { x: 14, y: 20, lean: -14 }, hirata: { name: '平田', x: 42, y: 28, lean: 0 }, shimazaki: { name: BOSS, x: 78, y: 16, lean: 14, isRight: true } };
const NO_PICK = { type: 'win', picks: [], stake: 1, told: null, nen: null };
const IDLE = { scene: null, page: 0, ...NO_PICK, result: null, at: null };
const REST_MESSAGE = '林の奥から、空き缶の音がする。';
const CLOSED_MESSAGE = '島崎曹長は、忘れろと怒鳴りながら帰っていった。';

// 拠点の「競」のボタン
export function lizardTile(state) {
  const left = racesLeft(state);
  return { label: '競', sub: left > 0 ? `あと${left}回` : 'また次に', action: 'lizard-enter', cls: 'tile-lizard', isOff: left <= 0 };
}
export const hasLizardTile = isAtTrack;

// いまの場面。開き直したときは、セーブから決める
export function sceneOf(state, view) {
  if (state.lizard.bet) return 'race';
  if (view.scene) return view.scene;
  if (!state.eventFlags?.hasMetLizard) return 'in';
  return racesLeft(state) > 0 ? 'program' : 'out';
}

const isTalk = (scene) => Object.hasOwn(LIZARD_TALKS, scene);
const cardOf = (state) => programFor(state).cards[state.lizard.race];
const oddsNow = (state, { type, picks }) => oddsOn(cardOf(state), type, picks);
const button = (action, id = '') => `data-action="lizard-${action}" ${id === '' ? '' : `data-id="${id}"`}`;
const keyOf = (action, id = '') => `${action}:${id}`;
const cursorOf = (view, action, id) => (view.at === keyOf(action, id) ? ' is-cursor' : '');
const artOf = (id, frame = 1) => `<i class="lr-art" style="--art:url(${sheetUrl(id)});--frame:${frame}"></i>`;
const groundTag = (ground) => `<span class="lr-ground is-${ground}">走路 ${GROUNDS[ground]}</span>`;
const message = (html, cls = '') => `<div class="msg-bar lr-msg ${cls}"><div class="msg-inner" role="status">${html}</div></div>`;

// ---- 下のボタン ----
function dockOf(state, view, scene) {
  if (isTalk(scene)) return [{ label: '次へ', action: 'next' }, { label: 'とばす', action: 'skip' }];
  if (scene === 'program') return [{ label: '出走表を見る', sub: RACE_TITLES[state.lizard.race], action: 'open', isMain: true }, { label: '帰る', action: 'leave' }];
  if (scene === 'race') return [{ label: 'とばす', sub: '着順を見る', action: 'rush', isOff: true }]; // 少したつと押せる
  if (scene === 'result') {
    const left = racesLeft(state);
    return left > 0 ? [{ label: '次のレース', sub: `あと${left}レース`, action: 'open', isMain: true }, { label: '帰る', action: 'leave' }] : [{ label: '帰る', sub: '三レース終わり', action: 'leave', isMain: true }];
  }
  if (scene === 'nen') return [{ label: '発走', sub: view.nen ? `${view.stake}ピョー賭ける` : '念じ方を選ぶ', action: 'go', isOff: !view.nen, isMain: true }, { label: '選び直す', action: 'back' }];
  if (maxStake(state) === 0) return [{ label: '見物する', action: 'watch', isMain: true }, { label: '帰る', action: 'leave' }];
  const odds = oddsNow(state, view);
  return [{ label: '念じへ', sub: odds ? `掛け率 ×${odds}` : `あと${BETS[view.type].picks - view.picks.length}匹選ぶ`, action: 'nen-open', isOff: !odds, isMain: true }, { label: '帰る', action: 'leave' }];
}
function renderDock(state, view, scene) {
  const tiles = dockOf(state, view, scene);
  const at = tiles.findIndex(({ action }) => view.at === keyOf(action));
  const isElsewhere = view.at !== null && at < 0;
  return `<div class="cmd-dock lr-dock">${tiles.map(({ label, sub, action, isMain, isOff }, index) => `<button type="button" class="tile-btn${isMain ? ' is-main' : ''}${!isElsewhere && index === Math.max(0, at) ? ' is-cursor' : ''}" ${button(action)} ${isOff ? 'disabled' : ''}><span class="tile-char">${label}</span>${sub ? `<span class="tile-sub">${sub}</span>` : ''}</button>`).join('')}</div>`;
}

// ---- 場面ごとの中身 ----
function renderTalk(state, { page }, scene) {
  const pages = LIZARD_TALKS[scene];
  const [who, , text, isDusk] = pages[page];
  const faces = pages.slice(0, page + 1).reduce((all, [id, look]) => ({ ...all, [id]: look }), { hero: 'base', hirata: 'base', shimazaki: 'base' });
  const nameOf = (id) => PEOPLE[id].name ?? escapeText(state.team?.[0]?.name ?? '主人公');
  const actors = Object.entries(PEOPLE).map(([id, { x, y }]) => `<div class="tk-actor" role="img" aria-label="${nameOf(id)}" style="--x:${x}%;--y:${y}px;--turn:1;--face:${FACES.indexOf(faces[id])};z-index:${50 - y}"><span class="tk-figure" style="background-image:url('${talkImage(id)}')"></span></div>`).join('');
  const { x, lean, isRight } = PEOPLE[who] ?? {};
  const bubble = PEOPLE[who] ? `<div class="tk-bubble" style="--tail:${x}%;--lean:${lean}deg"><div class="tk-name${isRight ? ' is-right' : ''}">${nameOf(who)}</div><div class="tk-text">${text}</div><i class="tk-more"></i></div>` : `<div class="lr-can">カン<small>${text}</small></div>`;
  const isDark = Boolean(isDusk) || (scene !== 'out' && who === 'can');
  return `<div class="tk-stage stage-south${isDark ? ' is-dusk' : ''}" ${button('next')}>${actors}<i class="lr-dusk"></i>${bubble}</div>`;
}

function renderProgram(state) {
  const { race, winners } = state.lizard;
  const { ground, cards } = programFor(state);
  const rows = cards.map((card, n) => `<div class="lr-prog${n === race ? ' is-now' : ''}${n < race ? ' is-done' : ''}"><b>${RACE_TITLES[n]}<span>${RACE_NAMES[n]}</span></b><small>${n < race ? `一着　${winners[n]}` : card.entrants.map((id) => LIZARDS[id].name).join('・')}</small></div>`).join('');
  return `<div class="lr-board"><div class="lr-paper"><div class="lr-title"><span>闇競蜥蜴　番組</span>${groundTag(ground)}</div>${rows}</div></div>${message(`${say(BOSS, GROUND_WORDS[ground])}<br>一度の派遣で、三レースまで。`)}`;
}

const toneOf = (power) => (power > 0 ? 'is-good' : power < 0 ? 'is-bad' : '');
function renderRow(card, view, i) {
  const { type, picks } = view;
  const id = card.entrants[i];
  const { name, style } = LIZARDS[id];
  const mood = MOODS[card.moods[i]];
  const apt = aptOf(id, card.ground);
  const isPicked = picks.includes(i);
  const partner = isPicked ? picks.find((other) => other !== i) : picks.at(-1); // 3匹目を押すと、先に選んだほうが外れる
  const odds = type !== 'wide' ? card.odds[type][i] : partner === undefined ? null : card.odds.wide[partner][i];
  return `<button type="button" class="lr-row${isPicked ? ' is-picked' : ''}${cursorOf(view, 'pick', i)}" ${button('pick', i)} aria-pressed="${isPicked}">${tagOf(i)}${artOf(id, card.moods[i] === MOODS.length - 1 ? SPRITE.nap : 1)}<span class="lr-name"><b>${name}</b><small>${STYLES[style].name}</small></span><span class="lr-apt ${toneOf(apt)}">${APTS[apt]}</span><span class="lr-mood ${toneOf(mood.power)}">${mood.text}</span><span class="lr-mark">${card.tips[i]}</span><span class="lr-odds">${odds ? `×${odds}` : '―'}</span></button>`;
}
function betText(state, { told, type, picks }) {
  const card = cardOf(state);
  const rule = `<br>${BETS[type].full}。${type === 'wide' ? '' : '1匹選べ。'}`;
  if (maxStake(state) === 0) return `${say(BOSS, '持たぬ者は、見ろ。見る者がいなければ、<em>ただの蜥蜴</em>だ')}<br>手持ちのピョーがない。見物だけできる。`;
  if (told !== null) return `${say(BOSS, LIZARDS[card.entrants[told]].word)}${type === 'wide' && picks.length < 2 ? '<br>もう1匹、選べ。' : ''}`;
  if (state.lizard.race === 0) return `${say('平田', '<em>赤い字</em>が強いッス！ 印は勘ッス！')}${rule}`;
  return `${say('平田', `今日は<em>${nameIn(card, card.tips.indexOf('◎'))}</em>ッス！ ……勘ッス！`)}${rule}`;
}
function renderBet(state, view) {
  const card = cardOf(state);
  const types = Object.entries(BETS).map(([id, { label, rule }]) => `<button type="button" class="lr-type${cursorOf(view, 'type', id)}" ${button('type', id)} aria-pressed="${id === view.type}"><b>${label}</b><small>${rule}</small></button>`).join('');
  return `<div class="lr-board"><div class="lr-types">${types}</div><div class="lr-paper"><div class="lr-title"><span>${RACE_NAMES[state.lizard.race]}</span>${groundTag(card.ground)}</div><div class="lr-head"><span></span><span></span><span>名・脚質</span><span>適性</span><span>調子</span><span>印</span><span>掛け率</span></div>${card.entrants.map((_, i) => renderRow(card, view, i)).join('')}</div></div>${message(betText(state, view))}`;
}

// 掛け金。ピョーの札を5枚並べ、3枚目を押すと3ピョーになる
function renderStake(state, view) {
  const { stake } = view;
  const pay = payOf(oddsNow(state, view), stake);
  const notes = Array.from({ length: MAX_STAKE }, (_, n) => n + 1).map((n) => `<button type="button" class="lr-note${n <= stake ? ' is-on' : ''}${cursorOf(view, 'stake', n)}" ${button('stake', n)} aria-label="${n}ピョー賭ける" aria-pressed="${n === stake}" ${n <= maxStake(state) ? '' : 'disabled'}>${PYO_NOTE}</button>`).join('');
  return `<div class="lr-stake"><span class="lr-sum">掛け金<b>${stake}</b></span><span class="lr-notes">${notes}</span><span class="lr-sum${pay > stake ? ' is-gain' : ''}">${pay > stake ? '当たれば' : '増えない'}<b>${pay}</b></span></div>`;
}
const percent = (rate) => Math.round(rate * 100);
function renderNenCard(card, view, id) {
  const { name, note, rates } = NENS[id];
  const hits = rates ? [...new Set(view.picks.map((i) => percent(nenRates(card, id, i)[0])))].sort((a, b) => a - b) : [];
  const isSuited = rates && percent(rates[0]) < Math.min(...hits); // 「広」で片方だけ合うときは、50〜65%とだけ出す
  return `<button type="button" class="lr-nen is-${id}${cursorOf(view, 'nen', id)}" ${button('nen', id)} aria-pressed="${view.nen === id}"><b>${name}</b><span>${note}</span><small>${rates ? `通じる ${hits.join('〜')}%${isSuited ? '<i>脚質に合う</i>' : ''}` : '念を使わない'}</small></button>`;
}
function renderNen(state, view) {
  const { nen, picks, type } = view;
  const card = cardOf(state);
  const chosen = picks.map((i) => `<span class="lr-pick">${tagOf(i)}${artOf(card.entrants[i])}<b>${nameIn(card, i)}</b><small>${STYLES[LIZARDS[card.entrants[i]].style].name}</small></span>`).join('');
  const hint = nen ? say(BOSS, NEN_WORDS[nen]) : say(BOSS, '念じろ。声は出すな。……声は、<em>となりの蜥蜴</em>にも聞こえる');
  const more = nen && nen !== 'none' ? `<br>外れると、空振りか、ほかの蜥蜴に届く。${type === 'wide' ? '2匹のどちらに届くかは、わからない。' : ''}` : nen ? '' : '<br>念じ方を、1つ選べ。';
  return `<div class="lr-board"><div class="lr-paper"><div class="lr-title"><span>念じ</span><small>${BETS[type].label}　${BETS[type].rule}　×${oddsNow(state, view)}</small></div><div class="lr-chosen">${chosen}</div>${renderStake(state, view)}</div><div class="lr-nens">${Object.keys(NENS).map((id) => renderNenCard(card, view, id)).join('')}</div></div>${message(hint + more)}`;
}

function slipOf({ run: { effect }, prize, stake, isWatching }) {
  if (isWatching) return '<b>見物</b>';
  const nenText = effect.nen === 'none' ? '無心' : `${NENS[effect.nen].name}…${NEN_LINES[effect.result].word}`;
  return prize > 0
    ? `<b>的中</b>${PYO_NOTE}<span>${prize}ピョー受け取った<small>${prize > stake ? `もうけ ${prize - stake}` : '掛け金が戻っただけ'}　${nenText}</small></span>`
    : `<b>外レ</b>${PYO_NOTE}<span>${stake}ピョー失った<small>${nenText}</small></span>`;
}
function renderResult({ result }) {
  const { run: { card, order, times }, picks, prize, race } = result;
  const rows = order.map((i, n) => `<div class="lr-place${picks.includes(i) ? ' is-mine' : ''}"><span>${n + 1}<i class="lr-unit">着</i></span>${tagOf(i)}${artOf(card.entrants[i])}<b>${nameIn(card, i)}${picks.includes(i) ? '<small aria-label="賭けた蜥蜴">賭</small>' : ''}</b><span class="lr-paid">×${card.odds.win[i]}</span><span class="lr-time">${n === 0 ? clock(times[i]) : marginOf(times[i] - times[order[n - 1]])}</span></div>`).join('');
  return `<div class="lr-board"><div class="lr-paper"><div class="lr-title"><span>${RACE_NAMES[race]}</span><small>着順確定</small></div><div class="lr-slip ${prize > 0 ? 'is-hit' : 'is-miss'}">${slipOf(result)}</div><div class="lr-place lr-place-head"><span>着順</span><span></span><span></span><span></span><span>単勝</span><span class="lr-time">着差</span></div>${rows}</div></div>${message(reviewOf(result), 'is-review')}`;
}

// いまのレース。実況と観覧席の声も、ここで決まる
function boutOf(state) {
  const { race, bet } = state.lizard;
  const run = runOf(state);
  return { run, race, type: bet.type, picks: bet.picks, cues: cuesOf(run, bet.picks, race), voices: voicesOf(run, bet.picks, bet.type, race) };
}
const SCENES = { program: renderProgram, bet: renderBet, nen: renderNen, race: (state) => renderRace(boutOf(state)), result: (state, view) => renderResult(view) };

export function renderLizardScreen(state, view = IDLE) {
  const scene = sceneOf(state, view);
  const body = isTalk(scene) ? renderTalk(state, view, scene) : SCENES[scene](state, view);
  return `
    <section class="game-screen lr-screen">
      ${renderStatusHeader(state)}
      ${body}
      ${renderDock(state, view, scene)}
    </section>`;
}

// ---- 十字キー。画面に並ぶ順の段。at は、いまいるボタン（null なら、下のボタンの左端） ----
function rowsOf(state, view, scene) {
  const dock = dockOf(state, view, scene).map(({ action }) => keyOf(action));
  const types = Object.keys(BETS).map((id) => keyOf('type', id));
  if (scene === 'bet' && maxStake(state) === 0) return [types, dock];
  if (scene === 'bet') return [types, ...cardOf(state).entrants.map((_, i) => [keyOf('pick', i)]), dock];
  if (scene !== 'nen') return [dock];
  const nens = Object.keys(NENS).map((id) => keyOf('nen', id));
  return [Array.from({ length: maxStake(state) }, (_, n) => keyOf('stake', n + 1)), nens.slice(0, 2), nens.slice(2), dock];
}
const keep = (index, length) => Math.max(0, Math.min(length - 1, index));
export function moveAt(state, view, dir) {
  const rows = rowsOf(state, view, sceneOf(state, view));
  const at = view.at ?? rows.at(-1)[0];
  const row = Math.max(0, rows.findIndex((keys) => keys.includes(at)));
  const col = rows[row].indexOf(at);
  if (dir === 'left' || dir === 'right') return rows[row][keep(col + (dir === 'right' ? 1 : -1), rows[row].length)];
  const next = rows[keep(row + (dir === 'down' ? 1 : -1), rows.length)];
  if (next.includes(at)) return at;
  return next === rows.at(-1) ? next[0] : next[keep(col, next.length)]; // 下のボタンへは、いつも左端（先へ進むほう）に着く
}

// commit は、セーブして描き直す。createPlayer は、レースを流す部品
export function createLizardDesk({ getState, commit, sound, createPlayer = createRacePlayer, now = () => performance.now() }) {
  let view = IDLE;
  let restUntil = 0;
  const player = createPlayer({ sound, onEnd: () => finish(getState()) });

  const show = (changes) => { view = { ...view, at: null, ...changes }; commit(); };
  const ringCan = (scene, page) => { if (LIZARD_TALKS[scene][page][0] === 'can') sound.playLizard('talkCan'); };
  const talkTo = (scene) => { show({ scene, page: 0 }); ringCan(scene, 0); };

  function goBase(state, text = REST_MESSAGE) {
    view = IDLE;
    state.screen = 'base';
    state.message = text;
    commit();
  }
  function finish(state) {
    if (!state.lizard?.bet) return;
    player.stop();
    const result = settleRace(state);
    restUntil = now() + LOCK_MS;
    show({ ...NO_PICK, scene: 'result', result });
    if (!result.isWatching) sound.playLizard(result.prize > 0 ? 'win' : 'lose');
  }

  const ACTIONS = {
    next(state) {
      const scene = sceneOf(state, view);
      if (view.page >= LIZARD_TALKS[scene].length - 1) { ACTIONS.skip(state); return; }
      show({ scene, page: view.page + 1 });
      ringCan(scene, view.page);
    },
    skip(state) {
      const scene = sceneOf(state, view);
      if (scene === 'mid' || scene === 'out') { goBase(state, scene === 'out' ? CLOSED_MESSAGE : REST_MESSAGE); return; }
      state.eventFlags = { ...state.eventFlags, hasMetLizard: true };
      show({ scene: 'program', page: 0 });
    },
    open: () => show({ ...NO_PICK, scene: 'bet', result: null }),
    back: () => show({ scene: 'bet' }),
    type: (state, { id }) => show({ ...NO_PICK, type: id }),
    pick(state, { id }) {
      if (maxStake(state) === 0) return;
      const index = Number(id);
      const { picks, type } = view;
      const next = picks.includes(index) ? picks.filter((other) => other !== index) : [...picks, index].slice(-BETS[type].picks);
      sound.playLizard('pick');
      show({ picks: next, told: next.includes(index) ? index : null, nen: null });
    },
    'nen-open'(state) { if (oddsNow(state, view)) show({ scene: 'nen', stake: Math.min(view.stake, maxStake(state)) }); },
    stake(state, { id }) { sound.playLizard('pick'); show({ stake: Math.max(1, Math.min(maxStake(state), Number(id))) }); },
    nen(state, { id }) { sound.playLizard('pick'); show({ nen: id }); },
    go(state) { if (view.nen && placeBet(state, view)) show({ scene: null }); },
    watch(state) { if (watchRace(state)) show({ scene: null }); },
    rush(state) { if (player.canRush()) finish(state); },
    leave(state) { // 残りのレースは、同じ派遣の間なら、あとで走れる。出走表は変わらない
      if (sceneOf(state, view) === 'result') talkTo(racesLeft(state) > 0 ? 'mid' : 'out');
      else goBase(state);
    },
  };
  const BACK = { program: 'leave', bet: 'leave', nen: 'back', race: 'rush', result: 'leave' };
  // カーソルのあるボタンを押す。選んだあとも、カーソルはその場に残す
  function press(state) {
    const at = view.at ?? moveAt(state, view, 'left');
    const [action, id] = at.split(':');
    ACTIONS[action](state, { id });
    if (view.at === null && ['type', 'pick', 'stake', 'nen'].includes(action)) show({ at });
  }

  function enter(state) {
    if (!isAtTrack(state) || racesLeft(state) <= 0) return;
    const hasRun = (state.lizard?.race ?? 0) > 0;
    openMeet(state);
    state.screen = 'lizard';
    view = IDLE;
    talkOrProgram(state, hasRun);
  }
  function talkOrProgram(state, hasRun) {
    if (!state.eventFlags?.hasMetLizard) talkTo('in');
    else if (hasRun) talkTo('back');
    else show({ scene: 'program' });
  }

  return {
    render: (state) => renderLizardScreen(state, view),
    // 描いたあとに呼ぶ。走っているレースがあれば流す（開き直したときは、始めから）
    sync(state) {
      const isRacing = state.screen === 'lizard' && Boolean(state.lizard?.bet);
      if (isRacing && !player.isPlaying()) player.play(boutOf(state));
      else if (!isRacing && player.isPlaying()) player.stop();
    },
    // 受け持つ操作なら、済ませて true を返す
    handle(action, target) {
      const state = getState();
      const isInside = state.screen === 'lizard' && (action.startsWith('lizard-') || action.startsWith('pad-'));
      if (!isInside && action !== 'lizard-enter') return false;
      if (!isInside) { if (state.screen === 'base') enter(state); return true; }
      if (now() < restUntil) return true;
      if (action === 'pad-dir') show({ at: moveAt(state, view, target.dataset.dir) });
      else if (action === 'pad-a') press(state);
      else if (action === 'pad-b') ACTIONS[BACK[sceneOf(state, view)] ?? 'skip'](state, {});
      else ACTIONS[action.slice('lizard-'.length)]?.(state, target?.dataset ?? {});
      return true;
    },
  };
}
