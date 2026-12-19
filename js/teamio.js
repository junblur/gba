// チームの書き出しと読み込み。書き出し文字列の外側の形は codec.js、中身の検証は data.js の parseTeam。
import { encodeExport, decodeExport } from './codec.js';
import { migrate } from './migrate.js';
import { parseTeam } from './data.js';

// 書き出し内容の版。形を変えるときは、版を上げて TEAM_MIGRATIONS に移行の手順を足す。
export const TEAM_EXPORT_VERSION = 1;
export const TEAM_MIGRATIONS = {};

// チームを文字列にする。検証を通らないチームは、作り手側の誤りなので例外にする。
export function exportTeam(team) {
  const r = parseTeam(team);
  if (!r.ok) throw new Error(r.message);
  return encodeExport({ kind: 'team', version: TEAM_EXPORT_VERSION, team: r.team });
}

// 文字列からチームを作る。失敗は { ok: false, code, message } で返す（例外にしない）。
export function importTeam(text) {
  const d = decodeExport(text);
  if (!d.ok) return d;
  const payload = d.payload;
  if (payload.kind !== 'team') return { ok: false, code: 'kind', message: 'チームの文字列ではありません。' };
  const m = migrate(payload, payload.version, TEAM_EXPORT_VERSION, TEAM_MIGRATIONS);
  if (!m.ok) return m;
  return parseTeam(m.data.team);
}
