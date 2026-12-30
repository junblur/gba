// 病気。戦線ごとのかかりやすさと、治るまで毎週続く害。休養で必ず治る（作者の指定）。割合と害は、すべてここで決める
import { calcWarEffect } from './abilities.js';
import { STATUS_DEFAULT, STATUS_INJURED, STATUS_TIRED } from './config.js';
import { toolWarBonus } from './island.js';
import { guardLuck, guardNote, spillLuck } from './war_abilities.js';

const COLD = '風邪';
const HERO = 'hero';
const TOUGH_ABILITY = 'jinzou'; // 人造狼兵。体を作り替えられた凍司だけが持つ
const LOWEST_STAMINA = 1; // 病気だけでは倒れない

// toll は毎週の害、luckLoss はツキの星が1つ減る確率、note は週の終わりの記録
export const ILLNESSES = {
  [COLD]: { toll: { stamina: -2 }, note: '風邪で、体がだるい……。' },
  マラリア: { toll: { stamina: -5 }, note: 'マラリアの熱が、下がらない……。' },
  赤痢: { toll: { stamina: -3, food: -2 }, note: '赤痢で、食べても力が出ない……。' },
  黄熱: { toll: { stamina: -3 }, luckLoss: 0.5, note: '黄熱で、寒気が止まらない……。' },
  ペスト: { toll: { stamina: -4, morale: -4 }, note: 'ペストで、隊の空気が重い……。' },
};

// 任務に出た週に、主人公がかかる確率。隊員がかかる割合は config.js の MISSIONS（sickChance）で、病名だけをこの割合で選ぶ
export const FRONT_ILLNESSES = {
  north: { [COLD]: 0.03 },
  west: { マラリア: 0.04, 赤痢: 0.04 },
  south: { マラリア: 0.03, 赤痢: 0.03, 黄熱: 0.02, ペスト: 0.015 },
};

const statusOf = (member) => member?.status || STATUS_DEFAULT;
const heroOf = ({ team }) => (Array.isArray(team) ? team.find(({ id }) => id === HERO) : undefined);

// 前のセーブの「戦病」も病気とみなす
export const isIll = (member) => ![STATUS_DEFAULT, STATUS_INJURED, STATUS_TIRED].includes(statusOf(member));
// ケガか病気。休養で治る人
export const isUnwell = (member) => isIll(member) || statusOf(member) === STATUS_INJURED;
// ケガも病気もしない人（作者の指定）
export const isTough = ({ abilities }) => (abilities ?? []).some((ability) => (ability?.id ?? ability) === TOUGH_ABILITY);
export const heroIllness = (state) => (isIll(heroOf(state)) ? heroOf(state).status : null);

function pickBy(shares, roll) {
  let rest = roll;
  return Object.keys(shares).find((name) => (rest -= shares[name]) < 0) ?? null;
}

// 隊員の病名。病気のない戦線（鬼哭島）では風邪
export function illnessName(front, rng) {
  const shares = FRONT_ILLNESSES[front] ?? { [COLD]: 1 };
  const total = Object.values(shares).reduce((sum, share) => sum + share, 0);
  return pickBy(shares, rng() * total) ?? Object.keys(shares).at(-1);
}

// 主人公が、この週の任務でかかる病名。もう具合が悪いときと、かからなかったときは null
export function rollHeroIllness(state, rng) {
  const hero = heroOf(state);
  const shares = FRONT_ILLNESSES[state.front];
  return hero && shares && !isUnwell(hero) && !isTough(hero) ? pickBy(shares, rng() / (calcWarEffect(hero).illnessRateMul * (1 + toolWarBonus(state, 'illness')))) : null;
}

const halved = (state, amount) => Math.round(amount * calcWarEffect(heroOf(state)).diseasePenaltyMul);
const NAMES = { stamina: '体力', food: '食糧', morale: '士気' };

// 毎週の体力の害（「体力-5」）。拠点の札に出す。害のない病気（前のセーブの「戦病」）は null
export function illnessHarm(state) {
  const { stamina } = ILLNESSES[heroIllness(state)]?.toll ?? {};
  return stamina ? `${NAMES.stamina}${halved(state, stamina)}` : null;
}

// 体力のほかの害を伝える文（「ペストで士気も毎週-4。」）。なければ null
export function illnessExtra(state) {
  const name = heroIllness(state);
  const { toll = {}, luckLoss } = ILLNESSES[name] ?? {};
  const losses = Object.entries(toll).filter(([key]) => key !== 'stamina').map(([key, amount]) => `${NAMES[key]}も毎週${halved(state, amount)}`);
  const all = luckLoss ? [...losses, 'ツキも減る'] : losses;
  return all.length > 0 ? `${name}で${all.join('、')}。` : null;
}

// 主人公の病気の、1週分の害。変わった数字と、記録の1行を返す。「不死身」を持っていれば半分になる
export function passIllWeek(state, rng) {
  const illness = ILLNESSES[heroIllness(state)];
  if (!illness) return { changes: {}, note: null };
  const lowest = (key) => (key === 'stamina' ? Math.min(LOWEST_STAMINA, state.stamina) : 0);
  const changes = Object.fromEntries(Object.entries(illness.toll)
    .map(([key, amount]) => [key, Math.max(lowest(key), (state[key] ?? 0) + halved(state, amount))]));
  const hasLostLuck = illness.luckLoss && rng() < illness.luckLoss * calcWarEffect(heroOf(state)).diseasePenaltyMul;
  const guard = hasLostLuck ? guardLuck(state, rng) : null;
  if (!hasLostLuck || guard) return { changes, note: [illness.note, guardNote(guard)].filter(Boolean).join('') };
  const left = { ...state, luck: Math.max(0, (state.luck ?? 0) - 1) };
  const spill = spillLuck(left, rng); // left.luck も減る
  return { changes: { ...changes, luck: left.luck }, note: [illness.note, spill].filter(Boolean).join('') };
}
