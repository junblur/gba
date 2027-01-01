// ベンチの控え4人。最初の試合の前に入り、そのあとはずっと部隊に残って、ほかの隊員と同じように育つ
// name: 決まった呼び名。書かなければ「補充兵N」。炊飯係は、怪異ルートの話に出てくる（kaii_scenes.js）
// successor: あとから入れ替わりに来る赤井三兄弟（akai.js）。来たあとは、もとの控えを補わない
import { STATUS_DEFAULT } from './config.js';

export const RESERVES = [
  { id: 'bench_pitcher', pos: '投', speedKmh: 128, control: 38, staminaStat: 40, breakingBalls: [{ name: 'カーブ', lv: 1 }] },
  { id: 'bench_slugger', name: '炊飯係', successor: 'akai_1', pos: '外', trajectory: 3, meet: 38, power: 52, speed: 30, arm: 34, defense: 26, errorAvoid: 26 },
  { id: 'bench_runner', successor: 'akai_3', pos: '外', trajectory: 1, meet: 30, power: 24, speed: 68, arm: 32, defense: 38, errorAvoid: 34 },
  { id: 'bench_fielder', successor: 'akai_2', pos: '遊', subPos: ['二', '三'], trajectory: 1, meet: 30, power: 26, speed: 42, arm: 46, defense: 56, errorAvoid: 52 },
];
const NAME = '補充兵';

function nextName(team) {
  const numbers = team.map(({ name }) => (String(name).startsWith(NAME) ? Number(name.slice(NAME.length)) || 0 : 0));
  return `${NAME}${Math.max(0, ...numbers) + 1}`;
}

// 決まった呼び名。前のセーブや、合言葉の「補充兵N」を直すときに使う
export const benchNameOf = (id) => RESERVES.find((reserve) => reserve.id === id)?.name;

export function ensureBench(state) {
  for (const { successor, name, ...reserve } of RESERVES) {
    if (state.team.some(({ id }) => id === reserve.id || id === successor)) continue;
    state.team.push({ ...structuredClone(reserve), name: name ?? nextName(state.team), isUnique: false, status: STATUS_DEFAULT, abilities: [] });
  }
  return state;
}
