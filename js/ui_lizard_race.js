// 闇競蜥蜴のレースの場面。走路・実況・観覧席を、時計（秒）から描き、合う音を鳴らす。結果は走る前に決まっている
import { CAPS, PX, SPRITE } from './lizard_art.js';
import { gateLine, isInside, nameIn, NEN_LINES, PAUSE_AT, RACE_NAMES, settledAt } from './lizard_lines.js';
import { firstTo, isHit, LIZARDS, NUMBERS, standingAt } from './lizard_race.js';
import { paintTrack, VIEW } from './lizard_track.js';
import { talkImage } from './ui_event.js';

const FACES = ['base', 'smirk', 'kiai', 'shock', 'cry'];
const FANS = ['hero', 'hirata', 'shimazaki'];
const RUSH_LOCK = 1.2; // 発走の2度押しで、とばさないための秒数
const PACE = { gate: 2.0, pause: 2.1, pauseSpeed: 0.06, after: 2.4 }; // 発走前・「間」・ゴール後の秒数
const MAX_FRAME = 0.25; // 画面が止まっていたあとに、一気に進ませない

export const capOf = (i) => `--cap:${CAPS[i].bg};--ink:${CAPS[i].ink}`;
export const tagOf = (i) => `<span class="lr-no" style="${capOf(i)}">${NUMBERS[i]}</span>`;

// bout は { run: レースの記録, race: 何レース目, type, picks, cues, voices }
export function renderRace({ run, race, picks }) {
  const { entrants } = run.card;
  const pins = entrants.map((_, i) => `<i class="lr-pin${picks.includes(i) ? ' is-mine' : ''}" data-pin="${i}" style="${capOf(i)}">${NUMBERS[i]}</i>`).join('');
  const plates = entrants.map((id, i) => `<span class="lr-plate${picks.includes(i) ? ' is-mine' : ''}" data-plate="${i}">${tagOf(i)}${picks.includes(i) ? `<b>${LIZARDS[id].name}</b>` : ''}</span>`).join('');
  return `<div class="lr-map" aria-hidden="true"><span class="lr-map-line">${[25, 50, 75].map((n) => `<i style="left:${n}%"></i>`).join('')}${pins}</span></div>
  <div class="lr-track"><div class="lr-field" style="height:${VIEW.h * PX}px"><canvas role="img" aria-label="${RACE_NAMES[race]}のレース"></canvas>${plates}</div><div class="lr-shout" hidden></div><div class="lr-left" hidden></div></div>
  <div class="lr-live"><p role="status"></p></div><div class="lr-stand">${FANS.map((id) => `<i class="lr-fan is-${id}" data-fan="${id}" style="background-image:url('${talkImage(id)}')"></i>`).join('')}<i class="lr-rope"></i><span class="lr-voice is-hirata" data-voice="hirata" hidden></span><span class="lr-voice is-hero" data-voice="hero" hidden></span></div>`;
}

const pauseStart = (race) => firstTo(race, PAUSE_AT);
function raceTimeAt(race, clockNow) {
  const t = clockNow - PACE.gate;
  const from = pauseStart(race);
  if (t <= from) return Math.max(0, t);
  if (t <= from + PACE.pause) return from + (t - from) * PACE.pauseSpeed;
  return t - PACE.pause * (1 - PACE.pauseSpeed);
}
const glowAt = (race, clockNow) => { const t = clockNow - PACE.gate - pauseStart(race); return Math.max(0, Math.min(1, t / 0.25, (PACE.pause - t) / 0.25)); };
const cueText = ({ race, cues }, t, clockNow) => (clockNow < PACE.gate ? gateLine(race) : cues.filter(({ at }) => at <= t).at(-1)?.text ?? '');
function showShout(lines, cls) {
  const box = document.querySelector('.lr-shout');
  const key = `${lines.join('/')}${cls}`;
  if (box.dataset.key === key) return;
  box.dataset.key = key;
  box.hidden = lines.length === 0;
  box.className = `lr-shout ${cls}${lines.length > 1 ? ' is-double' : ''}`;
  box.innerHTML = lines.map((line) => `<span>${line}</span>`).join('');
}
// ゴールの帯。賭けた蜥蜴の着順を出す。見物のときだけ、勝った蜥蜴
export function goalShout({ run, picks, type }, t) {
  const shown = (picks.length ? picks : [run.order[0]]).filter((i) => t >= run.times[i]).sort((a, b) => run.times[a] - run.times[b]);
  const isGood = picks.length > 0 && isInside(run.order, shown, type);
  return { lines: shown.map((i) => `${nameIn(run.card, i)}　${NUMBERS[run.order.indexOf(i)]}着`), cls: isGood ? 'is-goal' : 'is-plain' };
}
// 観覧席。順位と場面で、顔と動きが変わる
export function facesAt({ run, picks, type }, t, glow) {
  const { result } = run.effect;
  if (t >= settledAt(run, picks)) return picks.length && isHit(type, picks, run.order) ? { hero: 'smirk', hirata: 'smirk', shimazaki: 'smirk' } : { hero: picks.length ? 'shock' : 'base', hirata: 'cry', shimazaki: 'base' };
  if (glow > 0) return { hero: result === 'hit' ? 'smirk' : result === 'none' ? 'base' : 'shock', hirata: 'shock', shimazaki: result === 'hit' ? 'smirk' : 'base' };
  if (t >= firstTo(run, 75)) return { hero: 'kiai', hirata: 'kiai', shimazaki: 'base' };
  const isNear = t > 1 && isInside(standingAt(run, t), picks, type);
  return { hero: 'base', hirata: t > 1 && !isNear ? 'shock' : 'base', shimazaki: 'base' };
}
function paintStand(bout, t, glow) {
  const { run, picks, type, voices } = bout;
  const isStretch = t >= firstTo(run, 75) && t < settledAt(run, picks);
  const isJoy = t >= settledAt(run, picks) && picks.length > 0 && isHit(type, picks, run.order);
  Object.entries(facesAt(bout, t, glow)).forEach(([id, face]) => {
    const fan = document.querySelector(`[data-fan="${id}"]`);
    fan.style.setProperty('--face', FACES.indexOf(face));
    fan.classList.toggle('is-hop', id !== 'shimazaki' && (isStretch || isJoy));
  });
  ['hirata', 'hero'].forEach((who) => {
    const box = document.querySelector(`[data-voice="${who}"]`);
    const text = voices.find((voice) => voice.who === who && t >= voice.from && t < voice.to)?.text ?? '';
    if (box.textContent !== text) box.textContent = text;
    box.hidden = !text;
  });
}
function paintRace(bout, clockNow) {
  const { run, cues } = bout;
  const canvas = document.querySelector('.lr-track canvas');
  if (!canvas) return null;
  if (clockNow >= RUSH_LOCK) document.querySelector('[data-action="lizard-rush"]').disabled = false;
  const width = Math.ceil(canvas.parentElement.clientWidth / PX);
  if (canvas.width !== width || canvas.height !== VIEW.h) Object.assign(canvas, { width, height: VIEW.h });
  const pen = canvas.getContext('2d');
  pen.imageSmoothingEnabled = false;
  const t = raceTimeAt(run, clockNow);
  const glow = glowAt(run, clockNow);
  const { spots, camera } = paintTrack(pen, width, run, clockNow < PACE.gate ? 0 : t, glow);
  spots.forEach((spot, i) => {
    document.querySelector(`[data-pin="${i}"]`).style.left = `${Math.min(100, (spot / VIEW.course) * 100)}%`;
    const plate = document.querySelector(`[data-plate="${i}"]`);
    const edge = Math.max(plate.offsetWidth + 2, Math.round((spot - camera - SPRITE.w) * PX) - 6); // 名札は、左にはみ出させない
    plate.style.transform = `translate(${edge}px, ${(VIEW.first + i * VIEW.lane - 9) * PX}px) translateX(-100%)`;
  });
  const { word } = NEN_LINES[run.effect.result];
  const { lines, cls } = t > 0 && t < 0.8 ? { lines: ['発走'], cls: '' } : glow > 0 ? { lines: [word], cls: `is-${run.effect.result}` } : goalShout(bout, t);
  showShout(lines, cls);
  paintStand(bout, t, glow);
  const left = cues.filter(({ can, at, canAt }) => can && t >= (canAt ?? at) && t < (canAt ?? at) + 1.3).at(-1);
  const box = document.querySelector('.lr-left');
  box.hidden = !left || glow > 0;
  if (left) box.innerHTML = `<b>カン</b>残り${'〇一二三'[left.can]}缶`;
  const live = document.querySelector('.lr-live p');
  const text = cueText(bout, t, clockNow);
  if (live.textContent !== text) live.textContent = text;
  return t;
}
// 前のコマから今のコマまでに通りすぎた音を鳴らす
function ringRace({ run, cues }, play, before, now, clockBefore, clockNow) {
  const passed = (at) => before < at && now >= at;
  if (clockBefore < PACE.gate && clockNow >= PACE.gate) play('start');
  cues.filter(({ can, at, canAt }) => can && passed(canAt ?? at)).forEach(({ can }) => play('marker', can));
  if (passed(pauseStart(run))) { play('hush'); if (run.effect.result !== 'none') play(run.effect.result); }
  const goal = run.times[run.order[0]];
  if (passed(goal)) play('goal');
  const steps = (t) => Math.floor(t / 0.12);
  if (now > 0 && now < goal + 0.6 && steps(now) !== steps(before)) play('step', steps(now));
  const from = firstTo(run, 75);
  const beats = (t) => Math.floor(Math.max(0, t - from) ** 1.35 * 3.2); // 缶を打つ間が、だんだん詰まる
  if (now > from && now < goal && beats(now) !== beats(before)) play('cheer', beats(now));
}

// レースを1つ流す。sound は js/match_sound.js、onEnd は、流し終わったときに呼ぶ
export function createRacePlayer({ sound, onEnd }) {
  let frameId = 0;
  let clock = null; // 流していないときは null

  function stop() {
    cancelAnimationFrame(frameId);
    clock = null;
    sound.stopLizard();
  }
  function play(bout) {
    const { run, picks } = bout;
    const end = Math.max(run.times[run.order[2]], settledAt(run, picks)) + PACE.after;
    const tick = (stamp) => (next) => {
      const later = clock + Math.min(MAX_FRAME, Math.max(0, (next - stamp) / 1000));
      ringRace(bout, sound.playLizard, raceTimeAt(run, clock), raceTimeAt(run, later), clock, later);
      clock = later;
      const t = paintRace(bout, clock);
      if (t === null) stop(); // ほかの画面に替わった
      else if (t >= end) { stop(); onEnd(); } else frameId = requestAnimationFrame(tick(next));
    };
    clock = 0;
    paintRace(bout, clock);
    sound.playLizard('fanfare');
    frameId = requestAnimationFrame(tick(performance.now()));
  }
  return { play, stop, isPlaying: () => clock !== null, canRush: () => clock >= RUSH_LOCK };
}
