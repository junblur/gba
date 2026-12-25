// ベンチの控え4人。最初の試合の前に入り、そのあとはずっと部隊に残って、ほかの隊員と同じように育つ
import { STATUS_DEFAULT } from './config.js';

const RESERVES = [
  { id: 'bench_pitcher', pos: '投', speedKmh: 128, control: 38, staminaStat: 40, breakingBalls: [{ name: 'カーブ', lv: 1 }] },
  { id: 'bench_slugger', pos: '外', trajectory: 3, meet: 38, power: 52, speed: 30, arm: 34, defense: 26, errorAvoid: 26 },
  { id: 'bench_runner', pos: '外', trajectory: 1, meet: 30, power: 24, speed: 68, arm: 32, defense: 38, errorAvoid: 34 },
  { id: 'bench_fielder', pos: '遊', subPos: ['二', '三'], trajectory: 1, meet: 30, power: 26, speed: 42, arm: 46, defense: 56, errorAvoid: 52 },
];
const NAME = '補充兵';

function nextName(team) {
  const numbers = team.map(({ name }) => (String(name).startsWith(NAME) ? Number(name.slice(NAME.length)) || 0 : 0));
  return `${NAME}${Math.max(0, ...numbers) + 1}`;
}

export function ensureBench(state) {
  for (const reserve of RESERVES) {
    if (state.team.some(({ id }) => id === reserve.id)) continue;
    state.team.push({ ...structuredClone(reserve), name: nextName(state.team), isUnique: false, status: STATUS_DEFAULT, abilities: [] });
  }
  return state;
}
