// 保存データの作成・検証・移行と、保存の入れ物。画面の流れ（flow.js）には依存しない。
import {
  SAVE_VERSION, SAVE_APP, STATE_VERSION, STAT_MAX, INNINGS, TRAINING_MENUS,
} from './config.js';
import { parseTeam } from './data.js';
import { migrate } from './migrate.js';

// 保存データの版を上げるときは、ここに「版v → v+1」の手順を足す（引数は外側ごとのデータ）。
export const SAVE_MIGRATIONS = {};

export const SAVE_KEY = 'save';
export const RESCUE_KEY = 'rescue';

const RESUMES = ['training', 'trained', 'match'];
const isPlain = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const isCount = v => Number.isSafeInteger(v) && v >= 0;
const corrupt = () => ({ ok: false, code: 'corrupt', message: '保存データを読み込めませんでした。' });

// 保存する文字列を作る。保存するのは4項目だけ（お知らせなどの一時的な項目は入れない）。
export function toSaveText(p) {
  return JSON.stringify({
    app: SAVE_APP,
    saveVersion: SAVE_VERSION,
    persisted: { resume: p.resume, state: p.state, trained: p.trained, match: p.match },
  });
}

// ---- 検証（既知の項目だけで作り直す。不正なら null） ----

function cleanState(s) {
  if (!isPlain(s) || s.version !== STATE_VERSION) return null;
  const team = parseTeam(s.team);
  if (!team.ok) return null;
  const r = s.record;
  if (!Number.isInteger(s.rngState) || s.rngState < 0 || s.rngState > 0xffffffff) return null;
  if (!isPlain(r) || !isCount(r.win) || !isCount(r.lose) || !isCount(r.draw)) return null;
  return {
    version: STATE_VERSION,
    team: team.team,
    rngState: s.rngState,
    record: { win: r.win, lose: r.lose, draw: r.draw },
  };
}

// 確率表の名前や増分は調整される前提なので、表との一致までは求めない（古い保存が読めなくなるのを防ぐ）。
// 描画に必要なこと（メニューが存在する、型が正しい）だけを確かめる。
function cleanTrained(t) {
  if (!isPlain(t)) return null;
  if (typeof t.menuId !== 'string' || !Object.prototype.hasOwnProperty.call(TRAINING_MENUS, t.menuId)) return null;
  if (typeof t.resultId !== 'string' || t.resultId.length > 20) return null;
  if (typeof t.label !== 'string' || [...t.label].length > 20) return null;
  if (!Number.isInteger(t.gain) || t.gain < 0 || t.gain > STAT_MAX) return null;
  const before = parseTeam(t.before), after = parseTeam(t.after);
  if (!before.ok || !after.ok) return null;
  return { menuId: t.menuId, resultId: t.resultId, label: t.label, gain: t.gain, before: before.team, after: after.team };
}

const isInnings = a => Array.isArray(a) && a.length === INNINGS && a.every(isCount);

function cleanMatch(m) {
  if (!isPlain(m) || !isPlain(m.score) || !isPlain(m.innings)) return null;
  if (!isCount(m.score.away) || !isCount(m.score.home)) return null;
  if (!isInnings(m.innings.away) || !isInnings(m.innings.home)) return null;
  if (!['away', 'home', 'draw'].includes(m.winner)) return null;
  const h = m.highlights;
  if (!Array.isArray(h) || h.length > 40 || !h.every(x => typeof x === 'string' && [...x].length <= 30)) return null;
  return {
    score: { away: m.score.away, home: m.score.home },
    innings: { away: [...m.innings.away], home: [...m.innings.home] },
    winner: m.winner,
    highlights: [...h],
  };
}

function cleanPersisted(p) {
  if (!isPlain(p) || !RESUMES.includes(p.resume)) return null;
  const state = cleanState(p.state);
  if (!state) return null;
  let trained = cleanTrained(p.trained), match = cleanMatch(p.match), resume = p.resume;
  // 戻る画面に必要な結果が欠けているときは、結果のない練習選択に戻す
  if (resume === 'trained') match = null;
  if (resume === 'trained' && !trained) resume = 'training';
  if (resume === 'match' && !match) resume = 'training';
  if (resume === 'training') { trained = null; match = null; }
  return { resume, state, trained, match };
}

// 保存文字列を読む。opts は試験用（現在の版と、移行の手順を差し替える）。
export function parseSave(text, opts = {}) {
  const current = opts.current === undefined ? SAVE_VERSION : opts.current;
  const table = opts.migrations === undefined ? SAVE_MIGRATIONS : opts.migrations;
  let raw;
  try { raw = JSON.parse(text); } catch { return corrupt(); }
  if (!isPlain(raw) || raw.app !== SAVE_APP) return corrupt();
  const m = migrate(raw, raw.saveVersion, current, table);
  if (!m.ok) return m.code === 'newer' ? m : corrupt();
  const persisted = cleanPersisted(m.data.persisted);
  return persisted ? { ok: true, persisted } : corrupt();
}

// ---- 保存の入れ物 ----

// 試験用と、IndexedDBが使えないときの代わり。端末には残らない。
export function createMemoryBackend(initial = {}) {
  const m = new Map(Object.entries(initial));
  return {
    async get(key) { return m.has(key) ? m.get(key) : null; },
    async set(key, text) { m.set(key, text); },
    async remove(key) { m.delete(key); },
  };
}

// 読み込み・保存・消去を、呼んだ順に1つずつ行う。1つの失敗が、あとの処理を止めない。
export function createSaveStore(backend) {
  let queue = Promise.resolve();
  const enqueue = job => {
    const run = queue.then(job);
    queue = run.catch(() => {});
    return run;
  };
  return {
    load() {
      return enqueue(async () => {
        const text = await backend.get(SAVE_KEY);
        if (text === null || text === undefined) return { status: 'none' };
        const r = parseSave(text);
        if (r.ok) return { status: 'ok', persisted: r.persisted };
        // 読めなかった元の文字列は、捨てずに別のキーへ控える
        await backend.set(RESCUE_KEY, text);
        return { status: 'failed', code: r.code, message: r.message };
      });
    },
    save(persisted) {
      const text = toSaveText(persisted);   // 呼んだ時点の内容を確定させる
      return enqueue(() => backend.set(SAVE_KEY, text));
    },
    clear() {
      return enqueue(async () => {
        await backend.remove(SAVE_KEY);
        await backend.remove(RESCUE_KEY);
      });
    },
  };
}

// 操作のあとの保存。消去の操作なら消し、保存すべきものがあれば保存し、なければ何もしない。
export function persistAfter(store, persisted, action) {
  if (action && action.type === 'ERASE_YES') return store.clear();
  return persisted ? store.save(persisted) : Promise.resolve();
}
