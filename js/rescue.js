// 前の版の途中のセーブなどで、画面を出せないときの救助。途中の試合や会話だけをやめて、すぐ手前からやり直せるようにする。
// 週・隊員・能力・道具は変えない。元のセーブは、別の名前で1つだけ残す
import { TOTAL_WEEKS } from './config.js';
import { scheduledMatchOf } from './royal_match.js';

export const BROKEN_KEY = 'quietfront.save.broken';

// 途中のことが入っている所。空にすると、始める前に戻る
const UNFINISHED = { event: null, royalMatch: null, matchPrep: null, savedLineup: null, bomb: null, raid: null, den: null, clinic: null, exchange: null, lizard: null, saveAsk: null, activeSmoke: null, citation: null };

function safeScreen(state) {
  const { week, team } = state;
  if (!team?.length) return 'create_hero';
  if (week > TOTAL_WEEKS) return 'ending';
  return scheduledMatchOf(state) ? 'match_intro' : 'base'; // 試合の週なら、試合の前から
}

export function rescueState(state) {
  return { ...state, ...UNFINISHED, homePage: 0, screen: safeScreen(state), message: '途中の記録を読めなかったので、少し手前からやり直します。' };
}

// start で始め、だめなら、直したもので始める。isFresh は、新しい部品だけで始めているか（部品が混ざっているだけのときに、記録を直さないため）
export function startSafely({ start, repair, isFresh }) {
  try {
    start();
  } catch (error) {
    if (!isFresh) throw error; // index.html の起動のしくみが、部品を取り直して開き直す
    console.error('途中の記録を読めなかったので、手前に戻します', error);
    repair();
    start();
  }
}

export function keepBroken(key, storage = window.localStorage) {
  try {
    storage.setItem(BROKEN_KEY, storage.getItem(key) ?? '');
  } catch { /* 残せなくても、ゲームは始める */ }
}
