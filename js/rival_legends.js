// 敵の主将の「伝説ノ型」。勝負所（終盤か、点の入りそうな場面）で本気になり、構えが変わる。一度変わると、その試合が終わるまで続く。
// 型の動きと得意・苦手は legends.js。だれがどの型かは、ここで決める
import { BAT_LEGENDS, PITCH_LEGENDS } from './legends.js';

const LATE_INNING = 7;
export const RIVAL_LEGENDS = {
  早瀬: { batLegend: 'furiko' }, 雪村: { batLegend: 'tenbin' }, 鬼頭: { batLegend: 'sori' }, 御影: { batLegend: 'level' }, 獅子堂: { batLegend: 'ippon' }, 黒サソリ: { batLegend: 'konnyaku' }, ラウ: { batLegend: 'gani' },
  氷室: { pitchLegend: 'nidan' }, 天城: { pitchLegend: 'masakari' }, シャーク: { pitchLegend: 'submarine' }, 燃エル男: { pitchLegend: 'tornado' },
};
const LISTS = { batLegend: BAT_LEGENDS, pitchLegend: PITCH_LEGENDS };

const made = new WeakMap(); // 同じ人は、いつも同じものを返す
function withLegend(player) {
  if (!made.has(player)) {
    const set = RIVAL_LEGENDS[player.name] ?? {};
    made.set(player, Object.assign({ ...player }, ...Object.entries(set).map(([key, id]) => ({ ...LISTS[key][id].parts, [key]: id }))));
  }
  return made.get(player);
}
// names は、もう本気になった主将の名前（m.awakened）
export const withLegends = (players, names) => (names?.length ? players.map((player) => (names.includes(player.name) ? withLegend(player) : player)) : players);

// いま使っている型。なければ null
export const legendInUse = (player) => BAT_LEGENDS[player?.batLegend] ?? PITCH_LEGENDS[player?.pitchLegend] ?? null;

const isScoring = ({ runners }) => runners.includes('2') || runners.includes('3') || runners === '満塁';
// 勝負所に来たら、本気になる。rival は、打席かマウンドにいる相手。知らせる言葉を返す。ならなければ null
export function awakenRival(m, rival) {
  const [key, id] = Object.entries(RIVAL_LEGENDS[rival?.name] ?? {}).find(([name]) => name === (m.half === 'top' ? 'pitchLegend' : 'batLegend')) ?? [];
  if (!id || m.awakened?.includes(rival.name) || !(m.inningNum >= LATE_INNING || isScoring(m))) return null;
  m.awakened = [...(m.awakened ?? []), rival.name];
  const { name, good, bad } = LISTS[key][id];
  return { title: name, gloss: '敵の伝説ノ型', detail: rival.name, text: `${rival.name}が本気になった！ 伝説ノ型「${name}」。得意：${good}　苦手：${bad}` };
}
