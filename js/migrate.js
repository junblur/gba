import {
  FULL_LUCK,
  INITIAL_STATE,
  SAVE_VERSION,
  STATE_VERSION,
  STATUS_DEFAULT,
  TOTAL_WEEKS,
} from './config.js';
import { migratePyo } from './pyo.js';

/**
 * 古いセーブデータ（v1 / v2 / 破損データ）を安全に v3 形式へ移行する。
 * 読み込めない場合は例外を投げずに初期状態を返す。
 */
export function migrateState(raw) {
  if (!raw || typeof raw !== 'object') {
    return null;
  }

  const s = { ...raw };

  // 週数の移行（勝・敗・分の合計しか無い古いデータにも対応）
  if (typeof s.week !== 'number' || Number.isNaN(s.week) || s.week < 1) {
    const played = (s.wins || 0) + (s.losses || 0) + (s.draws || 0);
    s.week = Math.min(TOTAL_WEEKS, Math.max(1, played + 1));
  }

  // 基本ステータスの補完
  s.front   = s.front   ?? INITIAL_STATE.front;
  s.food    = clampNum(s.food,    0, 100, INITIAL_STATE.food);
  s.stamina = clampNum(s.stamina, 0, 100, INITIAL_STATE.stamina);
  s.luck    = clampNum(s.luck,    0, FULL_LUCK, INITIAL_STATE.luck);
  s.morale  = clampNum(s.morale,  0, 100, INITIAL_STATE.morale);

  Object.assign(s, migratePyo(s));
  delete s.rating; // ピョーに置き換えた

  s.saveAsk = null; // 「保」の選択は、開き直したら閉じておく

  // 古い画面状態（training 等）はすべて拠点へ戻す
  if (s.screen === 'training' || s.screen === 'trained' || !s.screen) {
    s.screen = 'base';
  }

  // 不要になった「練習の重点（focus）」は破棄
  if ('focus' in s) {
    delete s.focus;
  }

  // 各隊員に status（状態）と abilities（特殊能力）を補完
  if (Array.isArray(s.team)) {
    s.team = s.team.map((m) => ({
      ...m,
      status: m.status || STATUS_DEFAULT,
      abilities: Array.isArray(m.abilities) ? m.abilities : [],
    }));
  }

  // 結果ログ領域の補完
  s.lastMission = s.lastMission ?? null;
  s.message = typeof s.message === 'string'
    ? s.message
    : '今週の行動を選んでください。';

  s.version = STATE_VERSION;
  s.saveVersion = SAVE_VERSION;
  return s;
}

function clampNum(val, min, max, fallback) {
  if (typeof val !== 'number' || Number.isNaN(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}