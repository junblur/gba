// 入隊届で選ぶ、主人公の特技。運で決まる素質（talent.js）の値に、選んだ分だけ上乗せする。量は、すべてここで決める
import { pitchName, PITCH_TYPES } from './pitch_types.js';

export const STRENGTHS = {
  meet: { name: '巧打', title: '球を捉へるに巧み', gains: { meet: 12 } },
  power: { name: '強打', title: '腕力自慢の大砲', gains: { power: 12, trajectory: 1 } },
  speed: { name: '俊足', title: '韋駄天の足', gains: { speed: 15 } },
  arm: { name: '強肩', title: '鉄砲肩の持ち主', gains: { arm: 15 } },
  defense: { name: '堅守', title: '守りの職人', gains: { defense: 12, errorAvoid: 8 } },
  allround: { name: '万能', title: '何でもこなす', gains: { meet: 3, power: 3, speed: 3, arm: 3, defense: 3, errorAvoid: 3 }, note: '能力がすべて+3' },
  fastball: { name: '剛球', title: '剛球自慢', gains: { speedKmh: 6 } },
  control: { name: '精密', title: '精密機械の制球', gains: { control: 12 } },
  staminaStat: { name: '持久', title: '疲れ知らず', gains: { staminaStat: 15 } },
  breaking: { name: '魔球', title: '魔球使ひ', gains: {}, ballLevel: 2 },
  allroundPitcher: { name: '万能', title: '何でもこなす', gains: { speedKmh: 2, control: 5, staminaStat: 5 } },
};
const FIELDER = ['meet', 'power', 'speed', 'arm', 'defense', 'allround'];
const PITCHER = ['fastball', 'control', 'staminaStat', 'breaking', 'allroundPitcher'];
const NAMES = { meet: '巧打', power: '長打力', trajectory: '弾道', speed: '走力', arm: '肩力', defense: '守備', errorAvoid: '捕球', speedKmh: '球速', control: '制球', staminaStat: '持久力' };

export const strengthsOf = (pos) => (pos === '投' ? PITCHER : FIELDER);
export const BALLS = Object.keys(PITCH_TYPES);

export function strengthNote(id, ball) {
  const { title, gains, ballLevel, note } = STRENGTHS[id];
  if (ballLevel) return `${title}：${pitchName(ball)}（${ball}）がLv${ballLevel}から始まる`;
  if (note) return `${title}：${note}`;
  return `${title}：${Object.entries(gains).map(([key, amount]) => `${NAMES[key]}+${amount}${key === 'speedKmh' ? 'km' : ''}`).join('・')}`;
}

const MAX = { trajectory: 4, speedKmh: 165 };

// 運で決まった素質に、選んだ得手を重ねる。魔球は、1つめの変化球を、選んだ球種の1つ上のレベルにする
export function applyStrength(talent, id, ball) {
  const { gains, ballLevel } = STRENGTHS[id] ?? { gains: {} };
  const raised = Object.fromEntries(Object.entries(gains).map(([key, amount]) => [key, Math.min(MAX[key] ?? 100, talent[key] + amount)]));
  if (!ballLevel) return { ...talent, ...raised };
  const [first, ...others] = talent.breakingBalls;
  return { ...talent, breakingBalls: [{ name: ball, lv: Math.max(ballLevel, first.lv + 1) }, ...others.filter(({ name }) => name !== ball)] };
}
