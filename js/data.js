// 選手・チーム・ゲームの状態の形と、初期値。
import { createRng } from './rng.js';
import { STATE_VERSION, STAT_MIN, STAT_MAX, STAT_KEYS } from './config.js';

// 打順と守備位置（先頭は投手）
const POSITIONS = ['投', '捕', '一', '二', '三', '遊', '左', '中', '右'];

// 自チームの選手名（仮）
const OWN_NAMES = ['森下 剛', '高峰 勇', '石動 守', '宇佐美 進', '渡会 新', '久世 光', '菅原 譲', '柊 清', '三輪 卓'];

// 能力値を整数に丸めて、1〜99に収める
export function clampStat(n) {
  return Math.min(STAT_MAX, Math.max(STAT_MIN, Math.round(n)));
}

// 1人分の選手を作る。投手以外の球威と制球は20にする。
function makePlayer(id, name, pos, base, pitcherStuff, pitcherControl) {
  const isPitcher = pos === '投';
  return {
    id,
    name,
    pos,
    stats: {
      contact: base,
      power: base,
      speed: base,
      fielding: base,
      stuff: isPitcher ? pitcherStuff : 20,
      control: isPitcher ? pitcherControl : 20,
    },
  };
}

// 自チーム「灰ヶ丘中」。打撃系は45、投手は球威45・制球50。
export function createOwnTeam() {
  return {
    name: '灰ヶ丘中',
    players: POSITIONS.map((pos, i) => makePlayer(`p${i + 1}`, OWN_NAMES[i], pos, 45, 45, 50)),
  };
}

// 相手チーム「北嶺中」。打撃系も投手も50。
export function createOpponentTeam() {
  return {
    name: '北嶺中',
    players: POSITIONS.map((pos, i) => makePlayer(`e${i + 1}`, `相手${i + 1}`, pos, 50, 50, 50)),
  };
}

// ゲームの初期状態。乱数の状態もここに含める。
export function createInitialState(seed) {
  return {
    version: STATE_VERSION,
    team: createOwnTeam(),
    rngState: createRng(seed).getState(),
    record: { win: 0, lose: 0, draw: 0 },
  };
}

// 画面に出すチームの能力。打撃系は9人の平均、球威と制球は投手の値。
export function teamAverages(team) {
  const avg = {};
  for (const k of STAT_KEYS) {
    avg[k] = team.players.reduce((sum, p) => sum + p.stats[k], 0) / team.players.length;
  }
  const pitcher = team.players.find(p => p.pos === '投');
  avg.stuff = pitcher.stats.stuff;
  avg.control = pitcher.stats.control;
  return avg;
}
