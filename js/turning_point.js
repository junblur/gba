// 勝負どころの演出。逆転・満塁本塁打・決勝打・サヨナラ・終盤のピンチの三振を、特別に見せる。
// 打つ少し前からゆっくり動かし、結果で大きな筆文字を出す。試合の計算には影響しない
import { TURN_WORDS } from './turn_words.js';

const LATE_INNING = 7; // 決勝打とピンチの三振は、ここから
const LAST_INNING = 9; // サヨナラは、ここから
export const SLOW = { fromMs: -330, toMs: 70, rate: 0.26 }; // 打つ瞬間から数えた、ゆっくり動かす区間と速さ
const CATCH_WAIT_MS = 420; // 三振は、捕手が捕るのを見せてから文字を出す
export const LINGER_MS = 900; // 筆文字を見せるために、終わりをのばす時間

// どの場面にも当てはまらなければ null。上にあるものを優先する
export function turningPointOf(play) {
  if (!play) return null;
  const { isOwnBatting, isHome = false, inningNum, leadBefore, runs, kind, isPinch } = play;
  const isAhead = leadBefore + runs > 0;
  const tone = isOwnBatting ? 'good' : 'bad';
  if (isOwnBatting === isHome && inningNum >= LAST_INNING && leadBefore <= 0 && isAhead) return { id: 'sayonara', tone };
  if (kind === 'homerun' && runs === 4) return { id: 'manrui', tone };
  if (leadBefore < 0 && isAhead) return { id: 'gyakuten', tone };
  if (isOwnBatting && inningNum >= LATE_INNING && leadBefore === 0 && isAhead && kind !== 'error') return { id: 'kesshou', tone };
  if (!isOwnBatting && inningNum >= LATE_INNING && kind === 'strikeout' && !play.dropped && isPinch && leadBefore <= 0) return { id: 'sanshin', tone: 'good' };
  return null;
}

export const waitMsOf = (turn) => (turn?.id === 'sanshin' ? CATCH_WAIT_MS : 0);

// 打つ瞬間の前後だけ、時計の進みを遅くする
export function speedAt(elapsedMs, contactMs) {
  const sinceContact = elapsedMs - contactMs;
  return sinceContact >= SLOW.fromMs && sinceContact < SLOW.toMs ? SLOW.rate : 1;
}

const DARK_CLASS = 'tp-dark';

// ゆっくりになるのと同時に、まわりを暗くする
export function openTurn(stage) {
  stage?.classList.add(DARK_CLASS);
}

// 会心の本塁打（grand_view.js）では、画面いっぱいに見せるため、先に元へ戻す
export const clearDark = (stage) => stage?.classList.remove(DARK_CLASS);

// 次の打席が見えるように、筆文字を片づける。得点ボードを出さないときは、画面が描き直されない
export function closeTurn(root) {
  root.querySelector('.tp-layer')?.remove();
}

export function showTurn(stage, play, { id, tone }) {
  const scene = stage?.querySelector('.rm-scene') ?? stage;
  if (!scene) return;
  const word = TURN_WORDS[id];
  const layer = stage.ownerDocument.createElement('div');
  layer.className = `tp-layer is-${tone}`;
  layer.innerHTML = `
    <i class="tp-rays"></i>
    <img class="tp-word" src="${word[tone]}" width="${word.width * 2}" height="${word.height * 2}" alt="${word.text}">
    <p class="tp-detail">${play.batterName}${play.runs > 0 ? `　${play.runs}点` : id === 'sanshin' ? 'を三振！' : ''}</p>
  `;
  stage.classList.add('tp-shake');
  scene.append(layer);
}
