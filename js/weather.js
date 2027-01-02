import { hasOpenHome } from './park_traits.js';

// 試合の天気と風。試合ごとに1回決める（match.weather）。天気は変わらず、風だけが3回ごとに少し変わる。数字はすべてここで調整する。
// 風向きは16方位（0が北で、時計回り）。球場ごとに、本塁から見た外野の向き（FACING）が違うので、同じ風でも追い風にも向かい風にもなる
const POINTS = ['北', '北北東', '北東', '東北東', '東', '東南東', '南東', '南南東', '南', '南南西', '南西', '西南西', '西', '西北西', '北西', '北北西'];
const HALF_TURN = 8;
// 球場の風の性格。facing は外野の向き、usual はよく吹く風向き、speed は風の強さの下と上（米）、wet は雨（isSnowy なら雪）の割合、turn は途中で変わる向きの幅
const PLAIN = { facing: 0, speed: [0, 10], wet: 0.23, turn: 3 };
const PARKS = {
  第二遊撃隊: { ...PLAIN, facing: 1, usual: 5, name: '浜風', gloss: 'はまかぜ', note: '海からの横風が多い' },
  北嶺守備隊: { ...PLAIN, facing: 14, usual: 15, speed: [4, 10], wet: 0.4, isSnowy: true, name: '北颪', gloss: 'きたおろし', note: '強い向かい風と、雪が多い' },
  鉄甲連隊: { ...PLAIN, facing: 5, speed: [0, 4], wet: 0.45, name: '密林', gloss: 'みつりん', note: '風は弱いが、雨が多い' },
  近衛独立隊: { ...PLAIN, turn: 7, name: '旋風', gloss: 'つむじかぜ', note: '風向きが、途中で大きく変わる' },
  黒鉄大隊: { ...PLAIN, facing: 11, usual: 3, speed: [4, 10], name: '川風', gloss: 'かわかぜ', note: '強い追い風が多い' },
};
PARKS.帝国選抜隊 = PARKS.近衛独立隊; // 同じ、司令本部の前庭
const USUAL_CHANCE = 0.7; // よく吹く風向き（と、その両どなり）になる割合
const CLEAR_SHARE = 0.65; // 雨や雪でない日のうち、晴れの割合
export const PARK_LIST = [...new Set(Object.values(PARKS))]; // 手引書に並べる分
PARKS.海王団 = { ...PLAIN, facing: 8, speed: [2, 10], wet: 0.18, turn: 6, name: '潮風', gloss: 'しおかぜ', note: '海の上は、風向きが変わりやすい' }; // 番外試合の相手なので、手引書には並べない
PARKS.密林義勇団 = { ...PLAIN, facing: 6, speed: [0, 3], wet: 0.5, name: '驟雨', gloss: 'しゅうう', note: '風は通らないが、激しい雨が多い' }; // 番外試合
export const OPEN_PARK = '前線飛行場'; // 勝ち抜き戦で、たまに使う球場（park_traits.js の OPEN）
PARKS[OPEN_PARK] = { ...PLAIN, facing: 3, speed: [2, 9], wet: 0.18, name: '草原ノ風', gloss: 'そうげんのかぜ', note: 'さえぎる物がなく、いつも風がある' };
export const parkOf = (weather) => PARKS[weather?.park] ?? PLAIN;
const EFFECTS = { rain: { errors: 1.5, walks: 0.012 }, snow: { errors: 1.35, walks: 0.008 } }; // 失策の倍率と、四球の増え方
const HOMER_PER_METER = 0.04; // 追い風・向かい風1米ごとの、本塁打の増減
const SHIFT = { innings: 3, speed: 3 }; // 風が変わる間かくと、いちばん大きな強さの変わり方（米）
const TAILWIND = 2; // 追い風の能力が働く、外野へ押す風の強さ
const CALM = 1; // これ以下なら無風
const NUMBERS = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];

const roll = (random, size) => Math.min(size - 1, Math.floor(random() * size));

export function rollWeather(enemyTeam, random = Math.random) {
  const park = hasOpenHome(enemyTeam) ? OPEN_PARK : enemyTeam; // 飛行場が本拠地の部隊
  const { facing, usual, speed: [low, high], wet, isSnowy } = parkOf({ park });
  const luck = random();
  const dry = luck < (1 - wet) * CLEAR_SHARE ? 'clear' : 'cloud';
  const sky = luck < 1 - wet ? dry : isSnowy ? 'snow' : 'rain';
  const from = usual !== undefined && random() < USUAL_CHANCE ? (usual + roll(random, 3) - 1 + POINTS.length) % POINTS.length : roll(random, POINTS.length);
  // 弱い風ほど多い。その球場でいちばん強い風は、まれ
  return { sky, from, speed: Math.round(low + ((random() + random()) / 2) ** 1.25 * (high - low)), facing, ...(PARKS[park] ? { park } : {}) };
}

// 風の、外野へ押す分（out。向かい風なら負）と、右翼へ流す分（side）。どちらも米
export function windParts({ from, speed, facing }) {
  const angle = ((from + HALF_TURN - facing) * Math.PI) / 8;
  return { out: Math.cos(angle) * speed, side: Math.sin(angle) * speed, angle };
}

export const isCalm = ({ speed }) => speed <= CALM;
export const isWet = (weather) => Object.hasOwn(EFFECTS, weather?.sky ?? '');
// 砂塵。土のかわいた球場で、雨でない日に、強い風が吹くと舞う。球を見失い（park_traits.js の dust）、失策も増える
const DUST = { parks: ['第二遊撃隊', '黒鉄大隊'], speed: 6, errors: 1.2 };
export const isDusty = (weather) => Boolean(weather) && DUST.parks.includes(weather.park) && !isWet(weather) && weather.speed >= DUST.speed;
export const isTailwind = (weather) => Boolean(weather) && windParts(weather).out >= TAILWIND;
// 風読ミの打者（canRead）は、向かい風でも減らない
export const homerWind = (weather, canRead = false) => {
  const rate = weather && !isCalm(weather) ? 1 + windParts(weather).out * HOMER_PER_METER : 1;
  return canRead ? Math.max(1, rate) : rate;
};
export const skyEffect = (weather) => EFFECTS[weather?.sky] ?? { errors: isDusty(weather) ? DUST.errors : 1, walks: 0 };
// 日の傾き。0 は昼、1 は夕方、2 は夕焼け、3 は薄暮（延長）。見た目だけで、試合の長さは変わらない
export const duskOf = ({ inningNum = 1 }) => (inningNum > 9 ? 3 : inningNum > 8 ? 2 : inningNum > 6 ? 1 : 0);

export const skyName = ({ sky }) => ({ clear: '晴', cloud: '曇', rain: '雨', snow: '雪' })[sky];
// 「右翼へ追い風」のように、打つ側から見た言い方
export function windWord(weather) {
  if (isCalm(weather)) return '無風';
  const { out, side } = windParts(weather);
  const along = Math.abs(out) > weather.speed * 0.38 ? (out > 0 ? '追い風' : '向かい風') : '';
  const across = Math.abs(side) > weather.speed * 0.38 ? (side > 0 ? '右' : '左') : '';
  if (!along) return `${across}翼への横風`;
  return across ? `${across}寄りの${along}` : along;
}
export const windText = (weather) => (isCalm(weather) ? '無風' : `${POINTS[weather.from]}の風　${NUMBERS[weather.speed]}米`);

// 4回・7回・10回の始まりに、風の向きと強さが少し変わる。言い方が変わるほど動いたら、紙で知らせる
export function shiftWind(m, random = Math.random) {
  if (!m.weather || m.done || m.inningNum % SHIFT.innings !== 1 || m.inningNum === 1 || m.windInning === m.inningNum) return;
  m.windInning = m.inningNum;
  const before = windWord(m.weather);
  const step = (size) => roll(random, size * 2 + 1) - size;
  const { from, speed } = m.weather;
  const { turn, speed: [low, high] } = parkOf(m.weather);
  m.weather = { ...m.weather, from: (from + step(turn) + POINTS.length) % POINTS.length, speed: Math.max(low, Math.min(high, speed + step(SHIFT.speed))) };
  const after = windWord(m.weather);
  const wasDusty = isDusty({ ...m.weather, speed });
  if (isDusty(m.weather) !== wasDusty) {
    m.notices = [...(m.notices ?? []), wasDusty ? { title: '砂塵、収マル', gloss: windText(m.weather), detail: '見通しがよくなった', text: '砂ぼこりが収まった。', isShown: false } : { title: '砂塵、舞フ', gloss: windText(m.weather), detail: '球を見失いやすい', text: '強い風で、砂ぼこりが舞い始めた。球を見失いやすい。', isShown: false }];
    return;
  }
  if (after === before && Math.abs(m.weather.speed - speed) < 2) return;
  m.notices = [...(m.notices ?? []), { title: '風、変ハル', gloss: windText(m.weather), detail: after, text: `風が変わった。${after === '無風' ? '風がやんだ' : `${after}、${NUMBERS[m.weather.speed]}米`}。`, isShown: false }];
}
