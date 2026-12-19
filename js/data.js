// 選手・チーム・ゲームの状態の形と、初期値。
import { createRng } from './rng.js';
import {
  STATE_VERSION, STAT_MIN, STAT_MAX, STAT_KEYS, STAT_LABELS, POSITIONS, TEAM_NAME_MAX, PLAYER_NAME_MAX,
} from './config.js';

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

// ---- 読み込んだチームの検証 ----

// 制御文字、行の区切り、文字の向きを変える文字、幅のない文字
const BAD_CHARS = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]/;

const isPlain = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const badTeam = detail => ({ ok: false, code: 'team', message: `チームの内容が正しくありません（${detail}）。` });

// 前後の空白を除いた名前を返す。長さ（1〜max文字）か文字の種類が不正なら null。
function cleanName(raw, max) {
  if (typeof raw !== 'string') return null;
  const s = raw.trim();
  const len = [...s].length;
  return len >= 1 && len <= max && !BAD_CHARS.test(s) ? s : null;
}

// 外から来たチームを検証し、既知の項目だけで作り直して返す（入力は書き換えない）。
// 選手のidは p1〜p9 に振り直す。
export function parseTeam(raw) {
  if (!isPlain(raw)) return badTeam('形式');
  const name = cleanName(raw.name, TEAM_NAME_MAX);
  if (name === null) return badTeam(`チーム名は1〜${TEAM_NAME_MAX}文字`);
  if (!Array.isArray(raw.players) || raw.players.length !== POSITIONS.length) {
    return badTeam(`選手は${POSITIONS.length}人`);
  }
  const seen = new Set();
  const players = [];
  for (let i = 0; i < raw.players.length; i++) {
    const p = raw.players[i], no = i + 1;
    if (!isPlain(p)) return badTeam(`${no}人目の形式`);
    const pname = cleanName(p.name, PLAYER_NAME_MAX);
    if (pname === null) return badTeam(`${no}人目の名前は1〜${PLAYER_NAME_MAX}文字`);
    if (!POSITIONS.includes(p.pos) || seen.has(p.pos)) return badTeam(`${no}人目の守備位置`);
    seen.add(p.pos);
    if (!isPlain(p.stats)) return badTeam(`${no}人目の能力`);
    const stats = {};
    for (const k of STAT_KEYS) {
      const v = p.stats[k];
      if (!Number.isInteger(v) || v < STAT_MIN || v > STAT_MAX) {
        return badTeam(`${no}人目の${STAT_LABELS[k]}は${STAT_MIN}〜${STAT_MAX}の整数`);
      }
      stats[k] = v;
    }
    players.push({ id: `p${no}`, name: pname, pos: p.pos, stats });
  }
  return { ok: true, team: { name, players } };
}
