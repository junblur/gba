// ゲームオーバーの画面。雨の補給地に、主人公の墓標が立つ（絵は tools/art/grave_rain.py で作る）
import { heroNameOf } from './gameover.js';

// 墓標の、名前を書ける高さと、いちばん大きい字（会話の画面と同じドットでの長さ）
const NAME_HEIGHT = 44;
const MAX_LETTER = 10;

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeText = (text) => String(text ?? '').replace(/[&<>"']/g, (letter) => ESCAPES[letter]); // 名前は、選手が自由に付けられる

// 長い名前ほど字を小さくして、板に収める
const letterSize = (name) => Math.min(MAX_LETTER, NAME_HEIGHT / Math.max(1, [...name].length)).toFixed(2);

export function renderGameover(state) {
  const name = heroNameOf(state);
  return `
    <section class="game-screen">
      <div class="tk-stage go-stage" role="img" aria-label="雨の補給地に立つ、${escapeText(name)}の墓標">
        <div class="go-name" style="--letter:${letterSize(name)}">${escapeText(name)}</div>
        <div class="go-rain"></div>
        <div class="go-rain go-rain--near"></div>
      </div>
      <div class="msg-bar"><div class="msg-inner go-text" role="status">
        <h2>ゲームオーバー</h2>
        <p>${escapeText(state.message)}</p>
        <p class="go-score">集めたピョー ${state.pyoTotal ?? 0}　士気 ${state.morale}</p>
        <p class="go-cheer">また挑戦してくれ。</p>
      </div></div>
      <div class="cmd-dock">
        <button class="tile-btn tile-wide is-cursor" data-action="restart"><span class="tile-char">最初からやり直す</span></button>
      </div>
    </section>`;
}
