// 爆撃の画面。4つの防空壕から1つを選んで隠れ、敵機が落とす爆弾がどこに当たるかを見る。
// 当たる壕は運で決まるので、選ぶ画面の絵は毎回同じにして、手がかりに見えないようにする
import { frontClass, renderStageHero } from './ui_event.js';

export const SHELTERS = ['壱', '弐', '参', '四'];
const SHELTER_X = [12.5, 37.5, 62.5, 87.5]; // 壕の中心。左からの%

// 選ぶ画面：遠くの大編隊が、交代で横切り続ける。遠いほど小さく、薄く、遅い
const FORMATION = [[0, 0], [1, 1], [1, -1], [2, 2], [2, -2]]; // 5機のV字。先頭からの列と、上下
const LAYERS = [
  { kind: 'far', time: 30, gap: 1.4, spread: 5, groups: [[16, 12], [44, 20], [18, 27]] }, // groups は、上からのpxと、始まりの秒
  { kind: 'mid', time: 18, gap: 1.5, spread: 8, groups: [[26, 8], [32, 17]] },
];
const LOOP_MS = 90000; // 30秒と18秒の、どちらでも割り切れる長さ

// 落ちる画面：1機が横切り、当たる壕の真上で爆弾を落とす（秒）
const FLY = { start: 0.5, time: 2.6, from: 116, to: -18 }; // from・to は機体の中心。左からの%
const HIDE_AT = 0.35;
export const FALL_TIME = 1.1; // style.css の .bm-bomb と同じ長さ。落ちる音（tools/sound/bomb_effects.py）も同じ
const REVEAL_AFTER = 1.1; // 爆発から、主人公が顔を出すまで

const dropAt = (hit) => FLY.start + (FLY.time * (FLY.from - SHELTER_X[hit])) / (FLY.from - FLY.to);
// 敵機が動き出す時刻と、爆弾を落とす時刻（秒）。音も、これに合わせる
export const bombTimes = (hit) => ({ fly: FLY.start, drop: dropAt(hit) });
const sec = (value) => `${value.toFixed(2)}s`;
const hero = (index, face, className = '', at = 0) =>
  `<div class="bm-hero ${className}" style="left:${SHELTER_X[index]}%;--at:${sec(at)}">${renderStageHero(face)}</div>`;

function stage(state, elapsed, body, className = '', style = '') {
  return `
      <div class="game-stage ${frontClass(state)} bm-stage ${className}" style="--clock:-${elapsed}ms;${style}">
        ${body}
      </div>`;
}

const renderFormations = () => LAYERS.flatMap(({ kind, time, gap, spread, groups }) =>
  groups.flatMap(([y, start]) => FORMATION.map(([column, side]) =>
    `<i class="bm-plane is-${kind}" style="top:${y + side * spread}px;--at:${sec(column * gap - start)};--time:${time}s"></i>`))).join('');

// 選ぶ画面。ボタンを選び直すたびに作り直すので、時計に合わせて、動きの続きから始める
export function renderBombStage(state, cursorIndex = 0, now = Date.now()) {
  const shelters = SHELTER_X.map((x) => `<i class="bm-shelter" style="left:${x}%"></i>`).join('');
  return stage(state, now % LOOP_MS, `${renderFormations()}${shelters}${hero(cursorIndex, 'shock')}`);
}

// 落ちる画面。結果は先に決まっていて、開き直しても続きから見せる
export function renderBombFallStage(state, now = Date.now()) {
  const { choice, hit, at } = state.bomb;
  const drop = dropAt(hit);
  const blast = drop + FALL_TIME;
  const reveal = blast + REVEAL_AFTER;
  const isHit = choice === hit;
  const shelters = SHELTER_X.map((x, i) => `<i class="bm-shelter ${i === hit ? 'is-hit' : ''}" style="left:${x}%;--at:${sec(blast)}"></i>`).join('');
  const eyes = `<i class="bm-shelter bm-eyes" style="left:${SHELTER_X[choice]}%;--at:${sec(HIDE_AT)};--time:${sec((isHit ? blast : reveal) - HIDE_AT)}"></i>`;
  const body = `
        ${shelters}${eyes}
        <i class="bm-plane is-raid" style="--at:${sec(FLY.start)}"></i>
        <i class="bm-bomb" style="left:${SHELTER_X[hit]}%;--at:${sec(drop)}"></i>
        <i class="bm-blast" style="left:${SHELTER_X[hit]}%;--at:${sec(blast)}"></i>
        ${hero(choice, 'shock', 'is-hiding')}
        ${hero(choice, isHit ? 'cry' : 'smirk', 'is-back', reveal)}`;
  return stage(state, Math.max(0, now - at), body, 'bm-fall', `--blast:${sec(blast)}`);
}
