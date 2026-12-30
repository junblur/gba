// 戦況報告の画面「前線新聞」。試合のあと、勝負を分けた一打を号外で見せる。写真を押すと、その場面がもう一度動く
import { composeDuel } from './duel_view.js';
import { composeField } from './fielding_view.js';
import { cuesOf } from './match_cues.js';
import { kanji, newsOf } from './match_report.js';
import { createPlayTimeline, looksOf } from './match_scene.js';
import { renderBattleReport } from './ui_record.js';

const PHOTO_WIDTH = 270;
const REPLAY_LEAD_MS = 1000; // 打つ瞬間の、これだけ前から動かす
const LAST_HOLD_MS = 700;
const SWUNG_MS = 110; // 写真は、打ったすぐあとの姿
const HEADLINE = { height: 300, largest: 43 }; // 見出しは1列に収める
const RESULTS = { win: '勝利', draw: '引き分け', lose: '惜敗' };
const CUES = [['flip', 0.8, 0], ['don', 0.8, 620]]; // 音の名前・大きさ・時刻

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeText = (text) => String(text ?? '').replace(/[&<>"']/g, (letter) => ESCAPES[letter]); // 名前は、選手が自由に付けられる

export function renderReportScreen(state) {
  if (state.royalMatch.isBoxOpen) return renderBattleReport(state);
  const match = state.royalMatch;
  const news = newsOf(match, state.team);
  const size = Math.min(HEADLINE.largest, Math.floor(HEADLINE.height / [...news.headline].length));
  return `
    <section class="game-screen">
      <div class="np-desk">
        <article class="np-paper is-${news.result}">
          <header><i>号外</i><b>前線新聞</b><span>第${kanji(state.week)}週</span></header>
          <div class="np-top">
            <h2 style="font-size:${size}px">${escapeText(news.headline)}</h2>
            <h3>${escapeText(news.subline)}</h3>
            <div class="np-left">
              <button type="button" class="np-photo" data-action="report-replay" aria-label="写真を押すと、その場面がもう一度動く"><canvas></canvas><span>▶ 押すと動く</span></button>
              <p class="np-score">対　${escapeText(match.enemyTeam)}<b>${match.score.team} - ${match.score.enemy}</b>${RESULTS[news.result]}</p>
            </div>
          </div>
          <p class="np-body">${escapeText(news.article)}</p>
        </article>
      </div>
      <div class="cmd-dock np-dock">
        <button class="tile-btn tile-wide is-cursor" data-action="report-next"><span class="tile-char">次へ</span></button>
        <button class="tile-btn tile-wide" data-action="report-box"><span class="tile-char">戦闘詳報</span></button>
      </div>
    </section>
  `;
}

function paint(canvas, image) {
  canvas.width = image.w;
  canvas.height = image.h;
  canvas.getContext('2d').putImageData(new ImageData(image.data, image.w, image.h), 0, 0);
}

// 写真にする時刻。打てばその瞬間、守りの一打なら結果が出た瞬間
function photoMs({ kind }, { plan, contactMs, resultMs }) {
  return plan && ['out', 'error'].includes(kind) ? resultMs : contactMs + SWUNG_MS;
}

// 新聞が届く動きと音は、画面が替わったときだけ。写真は、描き直すたびに置き直す
export function createReportShow({ sound }) {
  let shownScreen = null;
  let scene = null; // { paper, canvas, draw, timeline, play }
  let frameId = null;

  const stop = () => {
    cancelAnimationFrame(frameId);
    frameId = null;
    scene?.paper.classList.remove('is-playing');
  };

  return {
    sync(root, { screen, royalMatch, team }) {
      stop();
      scene = null;
      const isArriving = screen === 'match_report' && shownScreen !== null && shownScreen !== screen;
      shownScreen = screen;
      const paper = root.querySelector('.np-paper');
      if (!paper) return;
      const { play } = newsOf(royalMatch, team).key;
      const timeline = createPlayTimeline(play);
      const looks = looksOf(play);
      const canvas = paper.querySelector('canvas');
      const draw = (ms) => {
        const pose = timeline.poseAt(Math.min(ms, timeline.durationMs - 1));
        paint(canvas, pose.field ? composeField(pose.field, PHOTO_WIDTH, royalMatch.enemyTeam) : composeDuel({ ...pose, ...looks }, PHOTO_WIDTH, royalMatch.enemyTeam));
      };
      scene = { paper, draw, timeline, play };
      draw(photoMs(play, timeline));
      if (!isArriving) return;
      paper.classList.add('is-arriving');
      CUES.forEach(([name, volume, ms]) => sound.play(name, volume, ms));
    },
    replay() {
      if (!scene || frameId !== null) return;
      const { paper, draw, timeline, play } = scene;
      const fromMs = Math.max(0, timeline.contactMs - REPLAY_LEAD_MS);
      const cues = cuesOf(play, timeline).filter(({ atMs }) => atMs >= fromMs);
      let startMs = null;
      paper.classList.add('is-playing');
      const tick = (nowMs) => {
        startMs ??= nowMs;
        const ms = fromMs + nowMs - startMs;
        while (cues.length > 0 && ms >= cues[0].atMs) {
          const { name, volume } = cues.shift();
          sound.play(name, volume);
        }
        if (ms >= timeline.durationMs + LAST_HOLD_MS) {
          stop();
          draw(photoMs(play, timeline));
          return;
        }
        draw(ms);
        frameId = requestAnimationFrame(tick);
      };
      frameId = requestAnimationFrame(tick);
    },
  };
}
