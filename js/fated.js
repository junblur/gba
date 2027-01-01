// 因縁ノ対決。この試合で、片方が大きく勝っている打者と投手が、また向かい合う打席を見つける。勝ったほうのチームは、1イニング勢いづく。絵は climax.js のにらみ合いを使う
import { duelLineOf } from './player_record.js';
import { advanceHalf } from './innings.js';
import { kanji } from './match_report.js';
import { enemyBatterOf, enemyPitcherOf } from './rivals.js';

export const FATED = { hits: 2, share: 0.66, strikeouts: 2, gain: 15 }; // 打者が優勢になる安打の数と割合・投手が優勢になる奪三振（安打なし）・勝ったチームの力に足す数（円陣と同じ）

// いま向かい合う2人の因縁。1試合に1回だけ（match.hasFated）。leader は、優勢なほう（'batter' か 'pitcher'）。まだなければ null
export function fatedOf(match, batter, pitcher) {
  if (!batter || !pitcher || match.done || match.hasFated) return null;
  const line = duelLineOf(match.box, batter.name, pitcher.name);
  const isBatter = line.hits >= FATED.hits && line.hits >= line.atBats * FATED.share;
  const isPitcher = line.hits === 0 && line.strikeouts >= FATED.strikeouts;
  return isBatter || isPitcher ? { leader: isBatter ? 'batter' : 'pitcher', line, batter: batter.name, pitcher: pitcher.name } : null;
}

// 「今日 二打数二安打 一本塁打」のような、ここまでの対戦
export function fatedLine({ line, leader }) {
  const { atBats, hits, homers, strikeouts } = line;
  const more = leader === 'batter' && homers > 0 ? `　${kanji(homers)}本塁打` : leader === 'pitcher' && strikeouts > 0 ? `　${kanji(strikeouts)}三振` : '';
  return `今日ノ対戦　${kanji(atBats)}打数${hits > 0 ? kanji(hits) : '無'}安打${more}`;
}

// 打席のあとの決着。{ winner: 'batter' か 'pitcher', word: [大きな文字, 説明], name: 効き目の名前 }。四球や失策のときは null
export function settleFated({ leader, line, batter, pitcher }, box, kind) {
  const after = duelLineOf(box, batter, pitcher);
  if (after.atBats === line.atBats || kind === 'error') return null;
  const winner = after.hits > line.hits ? 'batter' : 'pitcher';
  const name = winner === 'batter' ? batter : pitcher;
  return winner === leader ? { winner, name: '返リ討チ', word: ['返リ討チ！', `${name}、またも勝つ！`] } : { winner, name: '雪辱', word: ['雪辱！', `${name}が、やり返した！`] };
}

// 勝ったチームの全員が、1イニング（攻めと守りを1つずつ）勢いづく。仕組みは固有の技（unique_moves.js）と同じ
function cheerUp(m, isOwn, name) {
  const gain = FATED.gain * (isOwn ? 1 : -1);
  const effects = { top: { meet: gain, power: gain }, bottom: { enemyMeet: -gain, enemyPower: -gain } };
  const next = { ...m, score: { team: 0, enemy: 0 }, logs: [] }; // 次の攻守が何回かを調べるための写し
  advanceHalf(next);
  const halves = [m, next].map(({ half, inningNum }) => ({ half, inning: inningNum }));
  m.moves = [...(m.moves ?? []), ...halves.map(({ half, inning }) => ({ id: 'fated', name, who: '', half, left: 99, isShared: true, isMessage: true, inning, effect: effects[half] }))];
  const side = isOwn ? '味方' : '敵';
  m.notices = [...(m.notices ?? []), { title: isOwn ? '士気高揚' : '敵 奮起', gloss: `${side}が勢いづく・1イニング`, detail: `打力と守り+${FATED.gain}`, text: `因縁の対決を制して、${side}が勢いづいた！ 攻めと守り1回ずつ、打力と守り+${FATED.gain}。` }];
}

// 指示を出した1打席を run で進め、因縁の対決なら決着をつける。own は、打席かマウンドにいる隊員
export function playFated(m, own, run) {
  const isOwnBatting = m.half === 'top';
  const fated = fatedOf(m, ...(isOwnBatting ? [own, enemyPitcherOf(m)] : [enemyBatterOf(m), own]));
  const before = m.batterIndex + (m.enemyBatterIndex ?? 0);
  const play = run();
  if (!fated || !play || m.batterIndex + (m.enemyBatterIndex ?? 0) === before || play.keepsBatter) return play; // 奪塁などで、打席がまだ続くとき
  m.hasFated = true;
  const settled = settleFated(fated, m.box, play.kind);
  if (!settled) return play;
  play.fated = settled.word;
  if (!m.done) cheerUp(m, (settled.winner === 'batter') === isOwnBatting, settled.name);
  return play;
}
