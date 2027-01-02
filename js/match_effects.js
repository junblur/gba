// 御前試合の演出。1打席の結果を3段階の強さに分け、試合画面に重ねる。
// 動きと時間は style.css の .fx-* が持つ。試合の計算には影響しない。
import { sitWord } from './sit_on.js';
import { takeNotices } from './rival_staff.js';
import { createCallPaper } from './call_paper.js';
import { ERROR_KINDS } from './fielding_skill.js';
import { TRIPLE } from './out_play.js';

const LATE_INNING = 7;
// 打った瞬間に止める時間
export const HOLD_MS = { small: 0, medium: 50, large: 130 };
const PARTICLE_COUNT = { small: 0, medium: 8, large: 24 };
const PARTICLE_DISTANCE_PX = { small: 0, medium: 52, large: 104 };
const PLAY_LABELS = {
  strikeout: '三振',
  out: '凡退',
  walk: '四球！',
  single: '安打！',
  double: '二塁打！',
  triple: '三塁打！',
  homerun: '本塁打！',
};

// 終盤に、攻撃側が同点以下から勝ち越した打席
export function isDecisivePlay({ runs, inningNum, leadBefore }) {
  return inningNum >= LATE_INNING && leadBefore <= 0 && leadBefore + runs > 0;
}

export function classifyPlay(play) {
  if (play.kind === 'homerun' || play.label === TRIPLE || isDecisivePlay(play)) return 'large';
  if (play.cutter || play.home?.isShown || play.wall || ['double', 'triple'].includes(play.kind) || play.runs > 0) return 'medium';
  return 'small';
}

export function describeEffect(play) {
  const tier = classifyPlay(play);
  const isOut = play.kind === 'strikeout' || play.kind === 'out';
  return {
    tier,
    // isGood は打つ側から見た成否。相手の成功は、こちらには悪い知らせ
    tone: (play.isGood ?? !isOut) === play.isOwnBatting ? 'good' : 'bad',
    title: isDecisivePlay(play) ? '勝ち越し！' : play.label ?? PLAY_LABELS[play.kind],
    gloss: play.parkNote ?? (play.wall?.isLurk ? '葉の中から飛び出す' : play.wall?.result === 'catch' ? '本塁打をもぎ取る' : play.dropped ? '三振でも一塁へ' : play.error ? ERROR_KINDS[play.error.kind].gloss : play.home?.isConceded ? '二塁へ返球' : play.cutter || (play.home?.isShown && !play.home.isSafe) ? `${play.home?.place ?? '本塁'}でアウト` : play.home?.isShown && play.home.place ? '欲張り走塁' : play.sit ? sitWord(play.sit)[0] : ''),
    detail: `${play.error?.name ?? play.diver ?? (play.wall?.result === 'catch' ? play.wall.name : null) ?? play.cutter?.name ?? (play.home?.isShown ? play.home.name : null) ?? play.batterName}${play.runs > 0 ? `　${play.runs}点` : ''}`,
    particleCount: PARTICLE_COUNT[tier],
  };
}

function createElement(doc, className, text = '') {
  const element = doc.createElement('span');
  element.className = className;
  element.textContent = text;
  return element;
}

function createParticle(doc, index, count, distance) {
  const angle = (index / count) * Math.PI * 2;
  const reach = distance * (index % 2 === 0 ? 1 : 0.65);
  const particle = createElement(doc, 'fx-particle');
  particle.style.setProperty('--fx-x', `${Math.round(Math.cos(angle) * reach)}px`);
  particle.style.setProperty('--fx-y', `${Math.round(Math.sin(angle) * reach)}px`);
  return particle;
}

// 回や攻守が変わったことを、中央の紙で知らせる。change は scoreboard.js の describeChange
export function showChange(scene, change) {
  if (!scene || !change) return;
  const layer = createElement(scene.ownerDocument, 'fx-layer fx-change');
  layer.setAttribute('aria-hidden', 'true'); // 回は得点板にも出る
  layer.append(createCallPaper(scene.ownerDocument, change));
  scene.append(layer);
}

// 回の変わり目と、相手の采配（rival_staff.js の notices）を、紙で1枚ずつ順に知らせる
export const NEWS_GAP_MS = 1300;
export function showNews(doc, m, change = null) {
  const scene = doc.querySelector('.rm-scene');
  if (!scene) return;
  [change, ...takeNotices(m)].filter(Boolean).forEach((news, i) => {
    showChange(scene, news);
    scene.lastElementChild.style.setProperty('--fx-wait', `${i * NEWS_GAP_MS}ms`);
  });
}

// 画面は操作のたびに描き直されるので、前の演出を消す処理は要らない。
export function showMatchEffect(stage, play) {
  if (!stage || !play) return;
  const doc = stage.ownerDocument;
  const effect = describeEffect(play);
  const layer = createElement(doc, `fx-layer fx-${effect.tone}${play.field ? ' fx-field' : ''}`);
  layer.setAttribute('aria-hidden', 'true'); // 同じ結果がメッセージ欄にも出る

  const particles = Array.from({ length: effect.particleCount }, (_, i) =>
    createParticle(doc, i, effect.particleCount, PARTICLE_DISTANCE_PX[effect.tier]));

  layer.append(createElement(doc, 'fx-flash'), ...particles, createCallPaper(doc, effect));
  stage.classList.add(`fx-tier-${effect.tier}`);
  stage.style.setProperty('--fx-hold', `${HOLD_MS[effect.tier]}ms`);
  (stage.querySelector('.rm-scene') ?? stage).append(layer);
}
