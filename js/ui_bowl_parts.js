// 四人の丼勝負の画面の部品（HTML と短い文）。状態は持たない。動かすのは ui_bowl_pick.js と ui_bowl_fight.js
import { drawDie, drawNumber } from './bowl_art.js';
import { LOOKS } from './bowl_members.js';
import { canMessage, canMove, canSwap, canTool, foeOf, frontOf, hasKeen, isUseful, lendersOf, RULES, specialHit, tradeKind } from './bowl_rules.js';
import { BOWL_MESSAGES, BOWL_MOVES, BOWL_TOOLS } from './bowl_skills.js';
import { escapeText } from './ui_event.js';

export const KANJI = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
export const TIMES = { 0: '目なし', 1: '一倍', 2: '二倍', 3: '三倍', 4: '四倍', 5: '五倍', 6: '六倍', 7: '七倍', 8: '八倍', 9: '九倍' };
export const kanji = (n) => (n <= 10 ? KANJI[n] : n >= 100 ? `百${n % 100 ? kanji(n % 100) : ''}` : `${n >= 20 ? KANJI[Math.floor(n / 10)] : ''}十${n % 10 ? KANJI[n % 10] : ''}`);
const ROLES = { guard: '守り', plain: '並', heavy: '一撃' };
const SEAMS = 43; // 敵の体力の、縫い目の数
const LONG_NAME = 3; // これより長い名前は、小さくする
export const FOES = { one: { name: '審判擬キ', side: '一面' }, two: { name: '審判擬キ', side: '二面' } };
const CHIPS = {
  sure: '次は必ず当たる', safe: '外れを一回防ぐ', lift: '倍率が一段上がる', three: '次は三つ振り、良い二つを使う', halve: '次に受ける痛手が半分', quick: '二倍以上で敵が止まる',
  stun: '敵の番が止まる', tame: '次の必殺が、ただの攻撃に', hush: '必殺が半分', endure: '一度だけ踏みとどまる', fox: '敵の次の目は七',
};
export const FIRST_GUIDE = '<small>一、交代や伝令を一つ（なくてもよい）<br>二、札を選ぶ。一枚だけ、替えてもよい<br>三、丼に投げ込む。出目の表は、右上の<em>目</em><br>使った札は、<em>四枚とも使うまで</em>戻らない<br>替えると、まれに<em>控えの札</em>が来る</small>';

export const nameOf = (mate) => escapeText(mate.name);
export const quote = (mate, n) => `${nameOf(mate)}『${mate.lines[n]}』`;
export const armText = ({ name, lv }) => `${name}＋${kanji(lv)}`;
export const faceOf = (look) => `<span class="bw-face" style="--n:${LOOKS.indexOf(look)}"></span>`;
export const picOf = (kind, icon) => `<span class="bw-pic is-${kind}" style="--n:${icon}"></span>`;
export const windupText = (fight) => `風が、止んだ。……<em>来る</em>。<small>二の目が出やすい。必殺の痛手<em>${kanji(specialHit(fight, true))}</em><br>しのげば、次の番に<em>隙</em>ができる</small>`;

export function renderFight(stage) {
  const { name, side } = FOES[stage];
  return `<div class="bw-fight is-${stage}"><div class="bw-scene"><canvas class="bw-stage" width="274" height="262" aria-hidden="true"></canvas>
    <div class="bw-plate bw-boss" role="img"><div><span>${name}</span><small>${side}</small></div><div class="bw-seam"></div></div><ul class="bw-chips"></ul>
    <div class="bw-dice" hidden></div><div class="bw-voice" hidden></div><div class="bw-half" hidden>半減</div><div class="bw-plate bw-hint" role="status" hidden></div>
    <div class="bw-plate bw-guide" role="region" aria-label="出目の早見表" hidden></div><button type="button" class="bw-plate bw-eye" aria-expanded="false" hidden>目</button></div>
  <div class="bw-row bw-tags"></div><div class="bw-strip"></div>
  <div class="bw-lower"><div class="bw-row bw-cards"></div>
    <div class="bw-panel"><div class="bw-row bw-tools"></div><div class="bw-acts"><button type="button" class="bw-plate bw-trade" disabled></button><button type="button" class="bw-plate bw-throw" disabled></button></div>
      <div class="bw-plate bw-say" role="status"></div><button type="button" class="bw-plate bw-again" hidden>先へ</button></div>
    <div class="bw-plate bw-sheet" role="dialog" aria-label="選ぶ" hidden></div></div></div>`;
}

const toneOf = ({ hp, max }) => (hp <= 0 ? 'is-down' : hp / max > 0.5 ? 'is-high' : hp / max > 0.2 ? 'is-mid' : 'is-low');
export const renderTags = ({ team, front }) => team.map((mate, n) => `
  <div class="bw-tag ${toneOf(mate)}${n === front ? ' is-front' : ''}" role="img" aria-label="${n === front ? '前衛' : '控え'} ${nameOf(mate)} 体力${mate.hp}"><div><span${mate.name.length > LONG_NAME ? ' class="is-long"' : ''}>${nameOf(mate)}</span><b>${mate.hp}</b></div><div class="bw-track"><i style="width:${mate.hp / mate.max * 100}%"></i></div></div>`).join('');

export function renderSeam(fight) {
  const left = Math.ceil(SEAMS * fight.boss / foeOf(fight).boss);
  return Array.from({ length: SEAMS }, (_, n) => `<i${n < left ? '' : ' class="is-off"'}></i>`).join('');
}
export function renderChips(fight) {
  const spells = fight.spells.map(({ kind, num, left }) => `${kind === 'plus' ? '与える痛手＋' : '受ける痛手−'}${kanji(num)}（残り${KANJI[left]}）`);
  const own = [fight.isGap ? `<b>敵に隙</b>　倍率＋${KANJI[RULES.gap]}` : fight.isWindup ? '<b>必殺の予告</b>' : '', fight.next ? `次に与える痛手＋${kanji(fight.next)}` : '', ...spells, ...fight.on.map((key) => CHIPS[key])].filter(Boolean);
  const isDeadly = fight.peek && hasKeen(fight.peek) && foeOf(fight).two > 0;
  const foe = fight.peek ? `<li class="is-foe">敵の次の目: ${fight.peek.map((n) => KANJI[n]).join('と')}${isDeadly ? '（必殺）' : ''}</li>` : '';
  return foe + own.map((text) => `<li>${text}</li>`).join('');
}
export function renderStrip(fight) {
  const { arm, sharp, deck, used, pile } = frontOf(fight);
  const has = (cards, { key }) => cards.some((card) => card.key === key);
  const pips = deck.map((card) => `<i class="${has(used, card) ? 'is-used' : has(pile, card) ? 'is-pile' : ''}">${KANJI[card.num]}</i>`).join('');
  return `<span class="bw-deck" role="img" aria-label="札四枚のうち、使った札${used.length}枚、山${pile.length}枚">札 ${pips}<b>山${pile.length ? KANJI[pile.length] : 'なし'}</b></span><span${arm.name.length > 5 ? ' class="is-long"' : ''}><b>${armText(arm)}</b></span>${sharp > 0 || arm.isBall ? `<span>キレ <b>${KANJI[sharp]}</b></span>` : ''}<span>振り直し <b>${KANJI[fight.rerolls]}</b></span>`;
}
function cardNote({ role, num }, isSure) {
  if (role === 'guard') return '受ける痛手が半分';
  if (role === 'plain') return `${KANJI[num]} × 倍率`;
  return isSure ? '三〜五でも当たる' : '三〜五は空振り';
}
export function renderCards(fight, pick, fresh = []) {
  const isSureOf = ({ from }) => fight.team[from ?? fight.front].arm.way === 'drop' || fight.on.includes('sure');
  const lender = ({ from }) => (from === undefined ? '' : `<span class="bw-lender">${faceOf(fight.team[from].look)}<i>${nameOf(fight.team[from])}</i></span>`);
  const blanks = Array.from({ length: Math.max(0, 3 - fight.hand.length) }, () => '<span class="bw-blank" aria-hidden="true">使った札は<br>一巡すると戻る</span>').join('');
  return fight.hand.map((card, n) => `<button type="button" class="bw-plate bw-card${n === pick ? ' is-on' : ''}${card.from === undefined ? '' : ' is-guest'}${fresh.includes(card.key) ? ' is-new' : ''}" data-card="${n}" aria-pressed="${n === pick}"><span class="bw-num">${KANJI[card.num]}</span><span class="bw-icon" style="--n:${card.icon}"></span>${lender(card)}<strong>${card.name}</strong><em>${ROLES[card.role]}</em><small>${cardNote(card, isSureOf(card))}</small></button>`).join('') + blanks;
}
// 札を1枚だけ替えるボタンの文。山が空なら、控えから借りる
export function tradeText(fight) {
  const kind = tradeKind(fight);
  if (kind === 'pile') return '替える<small>山の一枚と</small>';
  if (kind === 'lend') return `借りる<small>控え 残り${KANJI[lendersOf(fight).length]}人</small>`;
  return `${fight.hasTraded ? '替えた' : '替える'}<small>${fight.hasTraded ? '一ターンに一枚' : '山も、控えも空'}</small>`;
}
// 1ターンに1つだけの手。交代・固有・伝令・道具
export function renderTools(fight, isBusy) {
  const me = frontOf(fight);
  const callers = fight.team.filter((mate, n) => canSwap(fight, n) && mate.hasMsg).length;
  const left = fight.tools.filter(({ isUsed }) => !isUsed).length;
  const buttons = [
    ['swap', '交代', '痛手を半減', fight.team.some((_, n) => canSwap(fight, n))],
    ['move', '固有', me.hasMove ? BOWL_MOVES[me.move].name : '済', canMove(fight)],
    ['msg', '伝令', callers ? `残り${KANJI[callers]}人` : '済', callers > 0],
    ['item', '道具', left ? `残り${KANJI[left]}つ` : 'なし', left > 0],
  ];
  return buttons.map(([key, name, note, can]) => `<button type="button" class="bw-plate" data-tool="${key}" ${can && !fight.hasActed && !isBusy ? '' : 'disabled'}>${name}<small>${note}</small></button>`).join('');
}

// ---- 選ぶ小窓。交代・固有・伝令・道具で同じ形
const row = (key, pic, title, note, side, can) => `<button type="button" class="bw-plate bw-pickrow" data-row="${key}" ${can ? '' : 'disabled'}>${pic}<span>${title}<small>${note}</small></span><b>${side}</b></button>`;
const spares = (fight) => fight.team.map((mate, n) => ({ mate, n })).filter(({ n }) => n !== fight.front);
function messageSide(fight, mate, n) {
  if (mate.hp <= 0) return '倒れている';
  if (!mate.hasMsg) return '済';
  return isUseful(fight, n) ? nameOf(mate) : 'いまは不要';
}
const ROWS = {
  swap: (fight) => spares(fight).map(({ mate, n }) => row(n, faceOf(mate.look), nameOf(mate), `札${KANJI[mate.own.length + mate.pile.length || mate.deck.length]}枚 ${armText(mate.arm)} 固有${mate.hasMove ? '〇' : '済'}`, mate.hp > 0 ? `体力 ${mate.hp}` : '倒れている', canSwap(fight, n))),
  move: (fight) => { const { icon, name, line, note } = BOWL_MOVES[frontOf(fight).move]; return [row(0, picOf('move', icon), `${name}『${line}』`, note, '使う', true)]; },
  msg: (fight) => spares(fight).map(({ mate, n }) => { const { icon, name, note } = BOWL_MESSAGES[mate.msg]; return row(n, picOf('msg', icon), name, note, messageSide(fight, mate, n), canMessage(fight, n)); }),
  item: (fight) => fight.tools.map(({ id, isUsed }, n) => row(n, picOf('item', BOWL_TOOLS[id].icon), BOWL_TOOLS[id].name, BOWL_TOOLS[id].note, isUsed ? '済' : canTool(fight, n) ? '使う' : 'いまは不要', canTool(fight, n))),
};
const TITLES = { swap: 'だれを、前に出す？', move: '前衛の、固有の技', msg: '控えから、伝令', item: 'どの道具を、使う？' };
// isMust: 前衛が倒れたあと。選ぶまで閉じられない
export function renderSheet(fight, kind, isMust) {
  const note = isMust ? '倒れたあとの交代は、一手に数えない' : kind === 'swap' ? (fight.guest ? '受ける痛手が半分。借りた札は、消える' : '替えた番は、受ける痛手が半分') : '一ターンに使えるのは、四つのうち一つ';
  return `<header><span>${isMust ? 'だれが、前に出る？' : TITLES[kind]}<small>${note}</small></span>${isMust ? '' : '<button type="button" class="bw-plate bw-shut" data-shut>戻る</button>'}</header>${ROWS[kind](fight).join('')}`;
}

// ---- 出目の早見表。開いても、ターンは進まない
const OWN_ROWS = [['七', 7, 'ど真ん中', '6回に1回'], ['十〜十二', 3, '', '6回に1回'], ['六・八・九', 2, '', '5回に2回'], ['三〜五', 1, '一撃は空振り', '4回に1回'], ['一と一', 0, 'ションベン（外れ）', '36回に1回']];
const WAY_NOTES = { drop: '三〜五の目でも、一撃が当たる', side: '三〜五の目で、痛手＋三', jam: '受ける痛手が、一減る' };
const guideRow = (sum, effect, odds) => `<tr><th scope="row">${sum}</th><td>${effect}</td><td>${odds}</td></tr>`;
const guideHead = (tone, title) => `<caption><canvas width="32" height="32" data-die="${tone}" aria-hidden="true"></canvas>${title}</caption>`;
function ownRows({ way }, isSecond) {
  const noteOf = (times, note) => (times === 1 && way === 'drop' ? '一撃も当たる' : note);
  return OWN_ROWS.map(([sum, times, note, odds]) => guideRow(sum, `<canvas width="36" height="20" data-times="${times}" role="img" aria-label="${times}倍"></canvas>${noteOf(times, note)}`, odds)).join('') + (isSecond ? guideRow('二と二', `<em>外れ 痛手${kanji(RULES.twins)}</em>`, '36回に1回') : '');
}
function foeRows(fight) {
  const keen = foeOf(fight).two
    ? guideRow('どちらかが二', `<em>必殺 痛手${kanji(specialHit(fight))}</em>`, fight.isWindup ? '<em>3回に1回</em>' : '4回に1回')
    : guideRow('どちらかが二', 'まだ、何も起きない', '4回に1回');
  return keen + (foeOf(fight).two ? guideRow('予告の次の番', `<em>隙</em> 味方の倍率＋${KANJI[RULES.gap]}`, '') : '') + guideRow('合計が七', `狐がはね返す（${kanji(RULES.foxBack)}）`, '6回に1回') + guideRow('そのほか', `${KANJI[foeOf(fight).attack]} × 味方と同じ倍率`, '');
}
export function paintGuide(box, art, fight) {
  const { arm } = frontOf(fight);
  const way = WAY_NOTES[arm.way] ? `${arm.name}: ${WAY_NOTES[arm.way]}<br>` : '';
  const isSecond = foeOf(fight).two > 0;
  const more = isSecond ? '・キレは敵の二をはじく<br>替えると、まれに控えの札。山が空なら、控えに借りる' : '';
  box.innerHTML = `<table>${guideHead('', '味方の目（二つの合計）')}${ownRows(arm, isSecond)}</table><table>${guideHead('black', '敵の目')}${foeRows(fight)}</table><p>${way}外れは振り直す（残り${KANJI[fight.rerolls]}）${more}</p>`;
  box.querySelectorAll('[data-die]').forEach((canvas) => { const g = canvas.getContext('2d'); g.imageSmoothingEnabled = false; drawDie(g, art, canvas.dataset.die ? 2 : 5, 16, 16, canvas.dataset.die); });
  box.querySelectorAll('[data-times]').forEach((canvas) => drawNumber(canvas.getContext('2d'), `×${canvas.dataset.times}`, 18, 10, `t${canvas.dataset.times}`));
}
