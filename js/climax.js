// 天王山。その試合でいちばん大事な1打席の前に、1回だけ、打者と投手のにらみ合いを見せる。試合の計算には影響しない
import { halfWord } from './innings.js';
import { isScoringPosition } from './runners.js';
import { composeFace } from './duel_view.js';
import { CLIMAX_WORD } from './turn_words.js';

export const CLIMAX_MS = 3300;
export const CLIMAX_CUES = [['swing', 0.9, 60], ['don', 1, 950], ['donlow', 0.9, 1000], ['heart', 0.9, 1900], ['heart', 0.9, 2550]]; // 音の名前・大きさ・時刻
const FROM_INNING = 7;
const NEEDED = 4; // 大事さの点数が、これ以上なら天王山
const FACE = { width: 64, height: 66 };
const NUMBERS = ['無死', '一死', '二死'];

// 大事さの点数。回が進むほど、走者が多いほど、追いこまれているほど高い
function weightOf({ inningNum, runners, outs, score, half }) {
  const lead = half === 'top' ? score.team - score.enemy : score.enemy - score.team; // 打つ側から見た点差
  const inning = Math.min(3, inningNum - FROM_INNING + 1);
  const bases = runners === '満塁' ? 2 : /・3塁/.test(runners) ? 1 : 0;
  return inning + bases + (outs === 2 ? 1 : 0) + (lead <= 0 ? 1 : 0);
}

// 7回から後、1点差以内で、2塁か3塁に走者がいる大事な場面。1試合に1回だけ
export const isClimax = (match) => !match.done && !match.climaxKey && match.inningNum >= FROM_INNING
  && Math.abs(match.score.team - match.score.enemy) <= 1 && isScoringPosition(match.runners) && weightOf(match) >= NEEDED;

// 「九回表 二死満塁 一点を追う」のような、場面の説明
const KANJI = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
const inningName = (n) => (n <= 10 ? KANJI[n] : `十${KANJI[n - 10]}`);
export function climaxLine({ inningNum, half, isHome, outs, runners, score }) {
  const lead = score.team - score.enemy;
  const gap = lead === 0 ? '同点' : lead > 0 ? '一点を守る' : '一点を追う';
  const bases = runners.replace(/[123]/g, (digit) => KANJI[Number(digit)]);
  return `${inningName(inningNum)}回${halfWord({ half, isHome })}　${NUMBERS[outs]}${bases}　${gap}`;
}

function paint(canvas, image) {
  Object.assign(canvas, { width: image.w, height: image.h });
  canvas.getContext('2d').putImageData(new ImageData(image.data, image.w, image.h), 0, 0);
}

// stage に重ねて出す。word と title は、因縁の対決（fated.js）で替える。batter と pitcher は { name, look, rivalFace, color, isOwn }。押すか、時間が来たら onEnd。戻り値の close は消すだけ、finish は先へ進む
export function showClimax(stage, { batter, pitcher, line, enemyTeam, word = CLIMAX_WORD, title = '天王山' }, sinceMs, onEnd) {
  const doc = stage.ownerDocument;
  const layer = doc.createElement('button');
  layer.type = 'button';
  layer.className = 'cx-layer';
  layer.setAttribute('aria-label', `${title}。${line}。押すと先へ進む`);
  layer.style.setProperty('--since', `${-Math.round(sinceMs)}ms`);
  const sides = [batter, pitcher].map(({ color }, i) => `<span class="cx-side is-${i ? 'pitcher' : 'batter'}" style="--team:${color}"><canvas></canvas><b></b></span>`).join('');
  layer.innerHTML = `${sides}<i class="cx-seam"></i><i class="cx-flash"></i><img class="cx-word" src="${word.src}" width="${word.width * 2}" height="${word.height * 2}" alt="${title}"><span class="cx-line">${line}</span>`;
  [batter, pitcher].forEach(({ name, look, rivalFace }, i) => {
    const side = layer.querySelectorAll('.cx-side')[i];
    side.querySelector('b').textContent = name; // 名前は、選手が自由に付けられる
    paint(side.querySelector('canvas'), composeFace(look, rivalFace, enemyTeam, FACE));
  });
  const close = () => {
    clearTimeout(timerId);
    layer.remove();
  };
  const finish = () => {
    close();
    onEnd();
  };
  const timerId = setTimeout(finish, Math.max(0, CLIMAX_MS - sinceMs));
  layer.addEventListener('click', (event) => {
    event.stopPropagation();
    finish();
  });
  stage.append(layer);
  return { close, finish };
}
