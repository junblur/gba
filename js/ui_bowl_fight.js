// 四人の丼勝負の画面と、1ターンの流れ。決まりは bowl_rules.js、演出は bowl_stage.js
import { cutOut, loadImage } from './bowl_art.js';
import { LINE_AT, POSSESSED_LINES, SHOUTS } from './bowl_lines.js';
import { canSwap, counter, foeOf, frontOf, hasKeen, isTwins, nextTurn, standing, strike, sumOf, swap, timesOf, trade, tradeKind, RULES, useMessage, useMove, useTool } from './bowl_rules.js';
import { BOWL_MESSAGES, BOWL_MOVES, BOWL_TOOLS } from './bowl_skills.js';
import { createStage, SLOT } from './bowl_stage.js';
import { FIRST_GUIDE, FOES, KANJI, kanji, nameOf, paintGuide, quote, renderCards, renderChips, renderFight, renderSeam, renderSheet, renderStrip, renderTags, renderTools, TIMES, tradeText, windupText } from './ui_bowl_parts.js';

const LOCK_MS = 350; // 連打が、次のボタンに当たらないように
const END_LOCK_MS = 900;
const MAX_SAME_SHOUT = 2; // 同じさかさ言葉は、1回の勝負で2度まで
const IDLE_TEASE = 0.2; // 外れる目でも、ときどきじらす割合
const HALF = 0.5;
const FIFTH = 0.2;
const BACKS = ['bg0', 'bg1', 'bg2']; // 二面は、敵の体力が減るほど月が大きくなる
const UMPIRE_WIDTH = 112; // 会話の審判の絵の、1コマの幅
const SPILL = 2; // 一と一。サイコロが、丼から飛び出す
const KIND_COLORS = { item: '#8cf08c', skill: '#ffd65a' };

// 使う絵だけを読む
async function loadArt({ team }) {
  const names = { night: 'bowl/bg_night', umpire: 'talk/umpire', boss: 'bowl/boss', seven: 'bowl/seven', two: 'bowl/two', bowl_black: 'bowl/bowl_black', bowl: 'den/bowl', dice: 'den/dice', fox: 'den/fox', abilities: 'abilities' };
  const backs = Object.fromEntries([...new Set(team.map(({ look }) => look))].map((look) => [`back_${look}`, `bowl/back_${look}`]));
  const entries = Object.entries({ ...names, ...backs });
  const [images, bg] = await Promise.all([entries.map(([, path]) => path), BACKS].map((paths, n) => Promise.all(paths.map((path) => loadImage(`img/${n ? 'bowl/' : ''}${path}.png`)))));
  const art = Object.fromEntries(entries.map(([key], n) => [key, images[n]]));
  return { ...art, umpire: cutOut(art.umpire, UMPIRE_WIDTH), bg };
}

// onEnd({ isWin, fight, lostBy }) は、勝負がついたときに1回だけ呼ぶ。lostBy は 'one'（一面）・'two'（必殺）・'other'
export async function createFight({ root, fight: start, play, onEnd }) {
  root.innerHTML = renderFight(start.stage);
  const art = await loadArt(start);
  const $ = (name) => root.querySelector(`.bw-${name}`);
  const isFirst = start.stage === 'one';
  const foeName = FOES[start.stage].name;
  const stage = createStage($('stage'), art, start.stage, play);
  const random = Math.random;
  let fight = start;
  let [pick, isBusy, isLive, lockedUntil, onSheet, attacks] = [null, false, true, 0, null, 0];
  let [seen, shouted, fresh] = [[], [], []]; // fresh は、いま手に入った札（裏から返る動きを付ける）

  const lock = (ms = LOCK_MS) => { lockedUntil = performance.now() + ms; };
  const isLocked = () => performance.now() < lockedUntil;
  const once = (key) => { const isNew = !seen.includes(key); seen = [...seen, key]; return isNew; };
  const wait = (ms) => stage.run(ms); // 早送りに合わせて縮む
  const say = (html) => { $('say').innerHTML = `<p>${html}</p>`; };
  const sayFor = (html, ms) => { say(html); return wait(ms); };
  const hint = (html) => { $('hint').innerHTML = html; $('hint').hidden = !html; };
  async function shout(key, ms = 1000) {
    if (isFirst || shouted.filter((kept) => kept === key).length >= MAX_SAME_SHOUT) return;
    shouted = [...shouted, key];
    $('voice').textContent = SHOUTS[key];
    $('voice').hidden = false;
    await wait(ms);
    $('voice').hidden = true;
  }

  // ---- 画面を描く
  function paintTeam() {
    $('tags').innerHTML = renderTags(fight);
    const mates = fight.team.map(({ look, hp, max, pace, lag }, n) => ({ img: art[`back_${look}`], rate: hp / max, isDown: hp <= 0 && !(n === fight.front && isBusy), pace, lag }));
    const rate = fight.boss / foeOf(fight).boss;
    Object.assign(stage.look, { mates, front: fight.front, moon: isFirst || rate > 0.6 ? 0 : rate > 0.25 ? 1 : 2, rage: rate > HALF ? 0 : rate > FIFTH ? 1 : 2 });
  }
  function paint() {
    paintTeam();
    $('seam').innerHTML = renderSeam(fight);
    $('boss').setAttribute('aria-label', `${foeName} 体力 ${fight.boss} / ${foeOf(fight).boss}`);
    $('chips').innerHTML = renderChips(fight);
    $('chips').hidden = isBusy;
    $('strip').innerHTML = renderStrip(fight);
    $('cards').innerHTML = renderCards(fight, pick, fresh);
    fresh = [];
    $('tools').innerHTML = renderTools(fight, isBusy);
    $('trade').innerHTML = tradeText(fight);
    $('trade').disabled = pick === null || isBusy || !tradeKind(fight);
    $('cards').classList.toggle('is-open', fight.isGap && !isBusy);
    $('throw').disabled = pick === null;
    $('throw').textContent = pick === null ? 'どの札で、いく？' : '丼に、投げ込む';
    $('panel').classList.toggle('is-busy', isBusy);
  }
  function showGuide(isOpen) {
    if (isOpen) paintGuide($('guide'), art, fight);
    $('guide').hidden = !isOpen;
    $('eye').textContent = isOpen ? '閉' : '目';
    $('eye').setAttribute('aria-expanded', isOpen);
    $('eye').setAttribute('aria-label', isOpen ? '早見表を閉じる' : '出目の早見表');
  }
  function readout(dice, note, sign = KANJI[sumOf(dice)]) {
    $('dice').innerHTML = `${sign}<small>${note ?? TIMES[timesOf(sumOf(dice))]}</small>`;
    $('dice').hidden = false;
  }

  // ---- 1ターンに1つだけの手
  function openSheet(kind, done, isMust = false) {
    $('sheet').innerHTML = renderSheet(fight, kind, isMust);
    $('sheet').hidden = false;
    onSheet = done;
    lock();
    $('sheet').querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
  }
  function closeSheet() { $('sheet').hidden = true; onSheet = null; }
  const askFront = () => new Promise((done) => { openSheet('swap', (index) => { closeSheet(); done(index); }, true); });

  const DEEDS = {
    swap: (index) => {
      const before = frontOf(fight);
      fight = swap(fight, index, random);
      return { text: `${quote(before, LINE_AT.leave)}<br>${quote(frontOf(fight), LINE_AT.enter)}<small>次に受ける痛手が、半分になる</small>` };
    },
    move: () => {
      const me = frontOf(fight);
      const { name, line, note } = BOWL_MOVES[me.move];
      fight = useMove(fight, random);
      return { text: `${nameOf(me)}『<em>${line}</em>』<small>${name}: ${note}</small>`, color: KIND_COLORS.skill, at: fight.front };
    },
    msg: (index) => {
      const caller = fight.team[index];
      const { name, line, note } = BOWL_MESSAGES[caller.msg];
      fight = useMessage(fight, index, random);
      return { text: `${nameOf(caller)}『<em>${line}</em>』<small>${name}: ${note}</small>`, color: KIND_COLORS.skill, at: index };
    },
    item: (index) => {
      const { say: text, note } = BOWL_TOOLS[fight.tools[index].id];
      fight = useTool(fight, index, random);
      return { text: `${text}<small>${note}</small>`, color: KIND_COLORS.item, at: fight.front };
    },
  };
  function act(kind, index) {
    closeSheet();
    showGuide(false);
    pick = null;
    const { text, color, at } = DEEDS[kind](index);
    play(color ? 'heal' : 'tap');
    lock();
    stage.look.calm = fight.isWindup;
    paint();
    if (color) stage.glow(color, at);
    hint((fight.isWindup ? `${windupText(fight)}<hr>` : '') + text);
    $('cards').firstElementChild.focus({ preventScroll: true });
  }

  // 札を1枚だけ替える。控えの札が来たら、その人が光って、ひとこと言う
  function tradeCard() {
    const before = fight.hand.map(({ key }) => key);
    fight = trade(fight, pick, random);
    pick = fight.hand.findIndex(({ key }) => !before.includes(key));
    const card = fight.hand[pick];
    fresh = [card.key];
    lock();
    paint();
    if (card.from === undefined) { play('tap'); hint(fight.isWindup ? windupText(fight) : fight.isGap ? gapText() : ''); }
    else {
      const mate = fight.team[card.from];
      play('heal');
      stage.glow(KIND_COLORS.skill, card.from);
      hint(`${fight.isWindup ? `${windupText(fight)}<hr>` : ''}${quote(mate, LINE_AT.assist)}<small>${nameOf(mate)}の札<em>「${card.name}」</em>が来た。<br>この番だけ使える。${mate.arm.isBall ? '球も' : '打つのも、'}${nameOf(mate)}${mate.arm.isBall ? 'のもの' : ''}</small>`);
    }
    $('cards').children[pick].focus({ preventScroll: true });
  }

  const gapText = () => `審判擬キが、<em>よろけた</em>。……<em>隙</em>だ！<small>この番だけ、<em>倍率＋${KANJI[RULES.gap]}</em>（空振りは、空振りのまま）</small>`;

  // ---- 札を選ぶところ
  function ready() {
    [pick, isBusy] = [null, false];
    if (fight.isRound && fight.turn > 1) fresh = fight.hand.map(({ key }) => key);
    stage.look.calm = fight.isWindup;
    stage.hurry(false);
    lock();
    paint();
    $('dice').hidden = true;
    $('eye').hidden = false;
    if (fight.isWindup) { warn(); return; }
    if (fight.isGap) { stage.stagger(); hint(gapText()); return; }
    if (fight.isRound && fight.turn > 1) { hint('札が、<em>一巡</em>した。……四枚とも、<em>戻ってきた</em>。'); return; }
    if (isFirst && once('guide')) { hint(FIRST_GUIDE); return; }
    const isBare = frontOf(fight).deck.some(({ isBasic }) => isBasic);
    hint(isBare && once(`short-${fight.front}`) ? '札が足りない。<em>体ひとつ</em>で、いく。' : '');
  }
  function warn() {
    const scout = fight.team.find(({ id, hp }) => id === 'hirata' && hp > 0) ?? frontOf(fight);
    hint((once('omen') ? `${nameOf(scout)}『<em>ウゴクナ</em>……。<br><em>来る</em>${scout.id === 'hirata' ? 'ッス' : ''}……！』<hr>` : '') + windupText(fight));
    shout('omen', 1300);
  }

  // ---- こちらの番
  const tease = (dice) => sumOf(dice) === 7 || random() < IDLE_TEASE;
  async function throwBowl(result) {
    const { first, last, missed, isCursed } = result;
    const show = async ({ dice, faces, spareAt }, hasMissed) => {
      const isSpill = hasMissed && sumOf(dice) === SPILL;
      await stage.bowl(faces, { isTease: tease(dice), isBlack: isCursed, spareAt, isSpill });
      if (isCursed) readout(dice, 'あれの目', '二');
      else readout(dice, isSpill ? 'ションベン' : hasMissed ? '空振り' : undefined, isSpill ? '外' : undefined);
    };
    if (first) {
      await show(first, true);
      await stage.fade(0, 150);
      play('heal');
      await sayFor('<em>ツキ</em>が、目を拾った。……<em>もう一度</em>。', 900);
    }
    await show(last, missed);
  }
  // 外れ方は3つ。一撃の空振り（スカ）・一と一（ションベン）・二面の二と二（あれの目）
  async function miss(result) {
    if (result.isCursed) { await takeCurse(result); return; }
    if (result.sum === SPILL) {
      await stage.fade(0, 160);
      shout('miss', 900);
      await sayFor('サイコロが、<em>丼から飛び出した</em>。……この番は、<em>外れ</em>だ。', 1300);
      return;
    }
    const { dice, card, arm } = result;
    await stage.calc({ dice, icon: card.icon, num: card.num, times: 0 });
    await stage.fade(0, 160);
    say('大振りが、<em>空を切った</em>。');
    play('swish');
    stage.slip();
    await stage.fly('miss', false, arm.isBall ? 'ball' : 'bat');
    shout('miss', 900);
    await wait(700);
  }
  async function takeCurse({ curse }) {
    stage.hurry(false);
    say('<em>二が、並んだ</em>。……<em>あれの目</em>だ。');
    await stage.fade(0, 300);
    stage.look.lead = null; // 痛手を受けるのは、札を借りた前衛
    await wait(700);
    paint();
    if (curse) await stage.hitMate({ damage: curse, isGuarded: false, isSpecial: false });
    await sayFor(curse ? `${nameOf(frontOf(fight))}が、<em>痛手${kanji(curse)}</em>を受けた。` : `${nameOf(frontOf(fight))}は、<em>踏みとどまった</em>。`, 800);
  }
  async function callAssist({ card, own, assist }) {
    const mate = fight.team[assist.index];
    say(`${quote(mate, LINE_AT.assist)}<br><small>控えの<em>${assist.name}</em>が、倍率に<em>＋${kanji(assist.add)}</em></small>`);
    await stage.assist({ index: assist.index, icon: assist.icon, num: card.num, from: own, to: own + assist.add });
    await wait(500);
  }
  // 敵の隙。倍率が割れて、2段上がる
  async function breakOpen({ card, times, opened }) {
    say('開いた<em>縫い目</em>を、狙う。');
    await stage.breakOpen({ num: card.num, from: times - opened, to: times });
    await wait(300);
  }
  function hitText({ card, sum, times, arm, bonus, boost, damage }) {
    const owner = card.from === undefined ? '' : `${nameOf(fight.team[card.from])}の`;
    const main = sum === 7 ? `${owner}${card.name}が、<em>ど真ん中</em>を撃ち抜く！` : `${owner}${arm.isBall ? `<em>${arm.name}</em>が、` : '打球が、'}${foeName}を捉えた。`;
    return `${main}<br><small>${kanji(card.num)} × <em>${TIMES[times]}</em>＋${arm.name}${kanji(bonus)}${boost ? `＋技${kanji(boost)}` : ''}＝<em>${damage}</em></small>`;
  }
  async function ownTurn(index) {
    const me = frontOf(fight);
    const before = fight.boss;
    const result = strike(fight, index, random);
    const { card, dice, sum, own, times, arm, assist, opened } = result;
    const isLent = card.from !== undefined;
    if (isLent) { stage.look.lead = card.from; play('heal'); }
    say(isLent ? `${quote(fight.team[card.from], LINE_AT.enter)}<br><small>${nameOf(fight.team[card.from])}が飛び出して、<em>${card.name}</em>を放つ</small>` : `${nameOf(me)}は、<em>${card.name}</em>で勝負に出た。`);
    if (isLent) await wait(900);
    await throwBowl(result);
    fight = result.fight;
    if (sum === 7) { say(quote(isLent ? fight.team[card.from] : me, LINE_AT.seven)); stage.hurry(false); await stage.seven(); }
    if (result.isSaved) await sayFor('目は、<em>届かなかった</em>。……それでも、<em>当てる</em>。', 700);
    if (result.isLifted) await sayFor('倍率が、<em>一段上がる</em>。', 500);
    if (result.missed) { await miss(result); return result; }
    if (isFirst && isTwins(dice)) await sayFor('<em>二が、並んだ</em>。……まだ、<em>何も起きない</em>。', 1100);
    await stage.calc({ dice, icon: card.icon, num: card.num, times: own, extra: assist || opened ? 0 : result.bonus + result.boost });
    if (assist) await callAssist(result);
    if (opened) await breakOpen(result);
    await stage.fade(0, 160);
    say(hitText(result));
    await stage.fly(arm.way ?? 'line', card.role === 'heavy', arm.isBall ? 'ball' : 'bat');
    paint();
    await stage.hitBoss(result.damage, times, card.role === 'heavy');
    if (sum === 7) await shout('seven', 800);
    await milestone(before);
    return result;
  }
  // 敵の体力が、半分と2割を切ったとき
  const MILESTONES = {
    one: {
      half: () => { say('赤井男の声『……飯の、<em>匂い</em>がする。』'); return stage.clear(); },
      fifth: () => sayFor('赤井男の声『オレが帰るのは……。……<em>どっちだ</em>。』', 1700),
    },
    two: {
      half: () => { say('飯盒の男の声『効いておる！ <em>縫い目が、ほどけておる</em>ぞ！』'); return Promise.all([shout('half', 1700), wait(1700)]); },
      fifth: () => { say('懐の<em>土の付いた札</em>から、<em>飯の炊ける匂い</em>がした。'); return Promise.all([shout('fifth', 1500), wait(1500)]); },
    },
  };
  async function milestone(before) {
    const full = foeOf(fight).boss;
    const hasPassed = (rate) => before > full * rate && fight.boss <= full * rate;
    if (!fight.boss) return;
    if (hasPassed(FIFTH)) await MILESTONES[fight.stage].fifth();
    else if (hasPassed(HALF)) await MILESTONES[fight.stage].half();
  }

  // ---- 敵の番
  async function foeTurn(own) {
    stage.look.lead = null;
    stage.look.gap = false;
    stage.hurry(false);
    hint('');
    $('dice').hidden = true;
    const before = fight.boss;
    const foe = counter(fight, own, random);
    fight = foe.fight;
    stage.look.calm = foe.skip === 'stun';
    if (foe.skip) {
      play('swish');
      await sayFor(foe.skip === 'stun' ? `${foeName}の手が、<em>凍りついた</em>。……何も、起きない。` : `もう一球が、<em>${foeName}の手を弾いた</em>。……丼は、回らない。`, 1500);
      return foe;
    }
    await sayFor(`${foeName}が、<em>丼に手を伸ばした</em>。`, 500);
    await throwFoe(foe);
    if (foe.isFox) { await foxBack(foe, before); return foe; }
    if (foe.isQuiet) { await stage.fade(0, 160); await sayFor('<em>二の目</em>。……まだ、<em>何も起きない</em>。', 1300); return foe; }
    if (foe.isTame) { await stage.fade(0, 160); await sayFor('必殺の目を、<em>読んでいた</em>。……ただの稲妻に、変わる。', 900); }
    if (!foe.isSpecial) await stage.calc({ dice: foe.dice, num: foeOf(fight).attack, times: timesOf(foe.sum), extra: foe.sum === 2 ? 0 : -foe.less, isFoe: true });
    if (foe.sum === 2 && !foe.isSpecial) { await stage.fade(0, 160); await sayFor('一と一。……<em>目なし</em>だ。稲妻は、走らなかった。', 1000); return foe; }
    await takeHit(foe);
    return foe;
  }
  async function throwFoe(foe) {
    const isTeased = (dice) => (hasKeen(dice) ? dice[0] !== 2 : random() < IDLE_TEASE);
    if (foe.first) {
      await stage.bowl(foe.first, { isTease: true, isBlack: true, isFoe: true });
      await stage.fade(0, 150);
      say('<em>キレ</em>のある球が、二の目を<em>はじいた</em>。');
      await stage.parry();
      await wait(300);
    }
    await stage.bowl(foe.dice, { isTease: isTeased(foe.dice), isBlack: foe.isSpecial, isFoe: true });
    readout(foe.dice, foe.isFox ? '狐' : foe.isSpecial ? '必殺' : foe.isQuiet ? '……' : undefined, foe.isSpecial || foe.isQuiet ? '二' : undefined);
  }
  async function foxBack(foe, before) {
    say(once('fox') ? '狐『言ったはずだ。……<em>七は、客人のもの</em>だ。』' : '狐『<em>毎度あり</em>。』');
    await stage.seven(true);
    await stage.fade(0, 160);
    paint();
    await stage.hitBoss(foe.back, 2, false);
    await milestone(before);
  }
  async function takeHit(foe) {
    const me = frontOf(fight);
    if (foe.isSpecial) { stage.hurry(false); say('<em>二の目</em>が、出た。'); shout('two', 1100); await stage.two(); }
    else { await stage.fade(0, 160); say(isFirst ? `赤井男の声『${POSSESSED_LINES[attacks % POSSESSED_LINES.length]}』` : '赤い稲妻が、走る。'); }
    attacks += 1;
    if (isFirst) await wait(700);
    const isTiny = foe.share < HALF; // 守りと交代などが重なったとき
    if (foe.isHalved) say(`${foe.isGuarded ? '構えた。' : ''}受ける痛手が、<em>${isTiny ? '四分の一以下に' : '半分に'}</em>なる。`);
    $('half').textContent = isTiny ? '激減' : '半減';
    $('half').style.left = `calc(var(--u) * ${Math.min(224, SLOT(fight.front) - 22)})`;
    $('half').hidden = !foe.isHalved;
    paint();
    await stage.hitMate({ ...foe, isGuarded: foe.isHalved });
    $('half').hidden = true;
    if (foe.isEndured) await sayFor(`${nameOf(me)}は、<em>踏みとどまった</em>。……体力、<em>一</em>。`, 1000);
    else if (me.hp && foe.isSpecial && foe.isHalved) await sayFor('<em>耐えた</em>。……<em>まだ、立っている</em>。', 900);
    else if (me.hp && !foe.isSpecial) await shout('hit', 600);
  }

  // ---- 前衛が倒れた。控えがいれば、次の人を出す
  async function fallDown() {
    const me = frontOf(fight);
    stage.hurry(false);
    await stage.kneel();
    stage.look.mates = stage.look.mates.map((mate, n) => (n === fight.front ? { ...mate, isDown: true } : mate));
    shout('fallen', 1200);
    await sayFor(`${nameOf(me)}が、<em>膝をついた</em>。<br>${quote(me, LINE_AT.fallen)}`, 2000);
    const rest = fight.team.map((_, n) => n).filter((n) => canSwap(fight, n));
    if (!rest.length || !isLive) return;
    const index = rest.length === 1 ? rest[0] : await askFront();
    fight = swap(fight, index, random, true);
    paint();
    play('tap');
    await sayFor(quote(frontOf(fight), LINE_AT.enter), 1100);
    if (rest.length > 1) return;
    say(fight.team.some(({ id }) => id === 'kuroda') ? '飯盒の男の声『<em>立て。飯は、まだ温かい</em>。』' : '黒田『<em>まだ、数は合っている</em>。……立っていろ。』');
    await wait(1900);
  }
  async function win() {
    Object.assign(stage.look, { gap: false, lead: null });
    $('panel').classList.add('is-over');
    if (isFirst) { say('赤い輪郭が、<em>ふるえている</em>。'); await stage.clear(); finish({ isWin: true }); return; }
    say('最後の<em>縫い目</em>が、ほどけた。');
    await stage.melt();
    say('最後の<em>縫い目</em>が、ほどけた。<br>審判擬キの手が、<em>だらりと</em>下がった。');
    $('again').hidden = false;
    lock(END_LOCK_MS); // 早送りの連打で、押されないように
  }
  async function lose(foe) {
    $('panel').classList.add('is-over');
    await stage.fall();
    finish({ isWin: false, lostBy: isFirst ? 'one' : foe.isSpecial ? 'two' : 'other' });
  }
  function finish(result) {
    if (!isLive) return;
    stop();
    onEnd({ ...result, fight });
  }
  async function turn() {
    isBusy = true;
    hint('');
    showGuide(false);
    $('eye').hidden = true;
    lock();
    play('tap');
    paint();
    const own = await ownTurn(pick);
    paint();
    if (!fight.boss) { await win(); return; }
    const foe = await foeTurn(own);
    paint();
    if (!fight.boss) { await win(); return; }
    if (!frontOf(fight).hp) {
      await fallDown();
      if (!standing(fight)) { await lose(foe); return; }
    }
    fight = nextTurn(fight, random);
    ready();
  }

  // ---- 二面の始まり。通常の審判が、真の姿に変わる
  async function appear() {
    isBusy = true;
    stage.look.rise = 0;
    lock();
    paint();
    say('<em>風が、止まった</em>。……影が、<em>伸びていく</em>。');
    await stage.transform();
    await sayFor('帽子の下に、<em>顔はなかった</em>。', 1100);
    if (!fight.team.some(({ id, hp }) => id === 'hirata' && hp <= 0)) await sayFor('平田『顔が……。<em>球</em>ッス……。』', 1100);
    await sayFor('飯盒の男の声『それが、<em>真の姿</em>じゃ！<br>帰れなんだ者の、<em>怨みの塊</em>よ！』', 1900);
    if (isLive) ready();
  }

  // ---- 押したとき
  function pressSheet(target) {
    if (target.closest('[data-shut]')) { closeSheet(); return; }
    const button = target.closest('[data-row]');
    if (button && !button.disabled) onSheet?.(Number(button.dataset.row));
  }
  function pressReady(target) {
    const card = target.closest('[data-card]');
    const tool = target.closest('[data-tool]');
    if (card) { pick = Number(card.dataset.card); play('tap'); paint(); $('cards').children[pick].focus({ preventScroll: true }); }
    else if (tool && !tool.disabled) { play('tap'); openSheet(tool.dataset.tool, (index) => act(tool.dataset.tool, index)); }
    else if (target.closest('.bw-trade') && !target.closest('.bw-trade').disabled) tradeCard();
    else if (target.closest('.bw-throw') && pick !== null) turn();
  }
  root.onclick = ({ target }) => {
    if (target.closest('.bw-guide')) { showGuide(false); return; }
    if (isLocked()) return;
    if (target.closest('.bw-eye')) { play('tap'); showGuide($('guide').hidden); return; }
    if (!$('sheet').hidden) { pressSheet(target); return; }
    if (target.closest('.bw-again')) { finish({ isWin: true }); return; }
    if (isBusy) { if (target.closest('.bw-scene, .bw-say')) stage.hurry(true); return; }
    pressReady(target);
  };
  function back() { // 戻るボタン
    if (!$('guide').hidden) showGuide(false);
    else if ($('sheet').querySelector('[data-shut]') && !$('sheet').hidden) closeSheet();
  }
  function stop() { isLive = false; stage.stop(); root.onclick = null; }
  function skip() { // 演出の途中なら、早送りにして true を返す
    if (!isBusy || !$('sheet').hidden || !$('again').hidden) return false;
    if (!isLocked()) stage.hurry(true);
    return true;
  }
  if (isFirst) ready();
  else appear();
  return { stop, back, skip };
}
