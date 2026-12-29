// 画面の中央に帯を出す差し込み。任務へ出るとき（sortie.js）・爆撃が来たとき（alarm.js）・試合が終わったとき（finish.js）・手術（surgery.js）・賭場へ入るとき（descent.js）・休養するとき（bath.js）・船で渡るときと、迎えの船が来ないとき（voyage.js）・試合の前（faceoff.js）に使う
import { ALARM_MS, renderAlarm } from './alarm.js';
import { BATH_MS, pickBath, renderBath } from './bath.js';
import { DESCENT_MS, renderDescent } from './descent.js';
import { faceoffKind, FACEOFFS, renderFaceoff } from './faceoff.js';
import { drawFinishPark, FINISH_MS, finishOf, renderFinish } from './finish.js';
import { pressPrint, SIGN_MS } from './clinic_consent.js';
import { renderSurgery, SURGERY_MS } from './surgery.js';
import { placeClass, renderSortie, SORTIE_MS } from './sortie.js';
import { passageScene, renderStranded, renderVoyage } from './voyage.js';

const TAP_GUARD_MS = 350; // 直前のボタンを続けて押してしまっても、すぐには飛ばさない

// 拠点にいるあいだに、帯の絵を先に読んでおく。始まってから読むと、間に合わずに空の帯になることがある
export function preloadInserts(root, front) {
  const place = placeClass(front);
  if (root.querySelector(`.so-preload .${place}`)) return;
  root.querySelector('.so-preload:not(.fi-preload, .su-preload, .vo-preload, .fo-preload)')?.remove();
  const holder = document.createElement('div');
  holder.className = 'so-preload';
  holder.setAttribute('aria-hidden', 'true');
  const people = ['is-hirata', 'is-hero'].map((who) => `<span class="so-walker ${who}"><b></b></span><span class="al-runner ${who}"></span>`).join('');
  holder.innerHTML = `<span class="so-band ${place}"></span>${people}<i class="al-siren"></i><i class="al-plane"></i>${renderBath(front, 'cozy')}${front === 'curse' ? renderDescent() : ''}`;
  root.append(holder);
}

// 拠点と戦線を選ぶ地図で、船の絵を読んでおく
export function preloadVoyage(root) {
  if (root.querySelector('.vo-preload')) return;
  const holder = document.createElement('div');
  holder.className = 'so-preload vo-preload';
  holder.setAttribute('aria-hidden', 'true');
  holder.innerHTML = `${renderVoyage('out')}${renderStranded()}`;
  root.append(holder);
}

// 試合中に、終わったときの絵を読んでおく
export function preloadFinish(root) {
  if (root.querySelector('.fi-preload')) return;
  const holder = document.createElement('div');
  holder.className = 'so-preload fi-preload';
  holder.setAttribute('aria-hidden', 'true');
  holder.innerHTML = '<span class="fi-man is-hero"><b></b></span><span class="fi-man is-hirata"><b></b><i class="fi-cap"></i></span>';
  root.append(holder);
}

// 試合前のオーダーの画面で、部隊章と筆文字の絵を読んでおく
export function preloadFaceoff(root) {
  if (root.querySelector('.fo-preload')) return;
  const holder = document.createElement('div');
  holder.className = 'so-preload fo-preload';
  holder.setAttribute('aria-hidden', 'true');
  holder.innerHTML = ['第二遊撃隊', '帝国選抜隊'].map((enemyTeam) => renderFaceoff({ enemyTeam, title: '' })).join('');
  root.append(holder);
}

// 手術を選ぶ画面にいるあいだに、手術の帯と拇印の絵を読んでおく
export function preloadSurgery(root) {
  if (root.querySelector('.su-preload')) return;
  const holder = document.createElement('div');
  holder.className = 'so-preload su-preload';
  holder.setAttribute('aria-hidden', 'true');
  holder.innerHTML = `${renderSurgery('safe')}<i class="cc-print is-pressed"></i>`;
  root.append(holder);
}

export function startInsert({ screen, html, totalMs, onDone, onStart = () => {}, now = () => performance.now() }) {
  const holder = document.createElement('div');
  holder.innerHTML = html;
  const insert = holder.firstElementChild;
  screen.append(insert);
  onStart(insert);
  const startedAt = now();
  const finish = (isSkipped) => {
    clearTimeout(timer);
    insert.remove();
    onDone(isSkipped);
  };
  const timer = setTimeout(() => finish(false), totalMs);
  return {
    tap() {
      if (now() - startedAt >= TAP_GUARD_MS) finish(true);
    },
  };
}

// 出撃は次の画面へ進む前に、敵襲は爆撃の画面に重ねて見せる。任務のすぐあとに爆撃が来たら、続けて出す
export function createInserts({ sound, render, pickRest = pickBath, start = startInsert, screenOf = () => document.querySelector('.game-screen') }) {
  let active = null; // 差し込みを出している間だけ入る

  const play = (soundName, html, totalMs, onEnd = () => {}, onStart) => {
    if (soundName) sound.playBugle(soundName);
    active = start({
      screen: screenOf(), html, totalMs, onStart,
      onDone: (isSkipped) => {
        active = null;
        if (isSkipped) sound.stopBugle();
        onEnd();
      },
    });
  };
  const showNext = (alarm) => {
    render();
    if (alarm) play(alarm.kind, renderAlarm(alarm), ALARM_MS[alarm.kind]);
  };

  const bathe = (front, onEnd) => {
    const kind = pickRest();
    play(`rest_${kind}`, renderBath(front, kind), BATH_MS[kind], onEnd);
  };

  return {
    // 差し込みの間に押したら、飛ばして true
    tap() {
      if (!active) return false;
      active.tap();
      return true;
    },
    // 試合が始まる前。オーダーの画面に重ねて両軍の部隊章をぶつけ、終わってから試合の画面に替える
    faceoff(match, onEnd) {
      const kind = faceoffKind(match);
      play(`faceoff_${kind}`, renderFaceoff(match), FACEOFFS[kind].totalMs, onEnd);
    },
    // 試合が終わったあと。得点ボードを奥に残したまま出す。音は、得点ボードで鳴り始めた勝ち・負けの曲（js/bgm.js）をそのまま続ける
    finish(state, onEnd) {
      const scene = finishOf(state);
      play(null, renderFinish(scene), FINISH_MS[scene.kind], onEnd, (insert) => drawFinishPark(insert, scene.enemyTeam));
    },
    // 軍医の孤島で手術を選んだとき。承諾書に拇印が押されてから帯を出し、終わってから結果の紙に替える
    surgery(id, onEnd) {
      const operate = () => play(`surgery_${id}`, renderSurgery(id), SURGERY_MS[id], onEnd);
      play('thumb', '<div class="cc-signing"></div>', SIGN_MS, operate, () => pressPrint(screenOf()));
    },
    // 鬼哭島の賭場へ入るとき。井戸を下りてから、賭場の画面に替える
    descend(onEnd) {
      play('well', renderDescent(), DESCENT_MS, onEnd);
    },
    // 戦線や孤島へ渡るとき・司令本部へ帰るとき・迎えの船が来ないとき。終わってから、次の画面に替える
    sail(kind) {
      const { sound: soundName, html, totalMs } = passageScene(kind);
      play(soundName, html, totalMs, render);
    },
    show({ sortie, alarm }) {
      if (sortie?.riskId === 'rest') bathe(sortie.front, () => showNext(alarm));
      else if (sortie) play(sortie.riskId, renderSortie(sortie.front, sortie.riskId), SORTIE_MS, () => showNext(alarm));
      else showNext(alarm);
    },
  };
}
