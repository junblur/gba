// 道具袋の物を使う。煙草と前からある食べ物は items.js、それ以外（rations.js）の効き目はここで決める
import { ABILITY_DEFS } from './abilities.js';
import { rollGood, roleOf } from './ability_awards.js';
import { CURIO_USES } from './curio_use.js';
import { FULL_LUCK, STATUS_DEFAULT, STATUS_INJURED } from './config.js';
import { isPrepared, prepared } from './gear.js';
import { isIll, isUnwell } from './illness.js';
import { canBrewTea, kaiiWithSense } from './kaii.js';
import { addItem, hasItem, ITEM_DEFS, useItem } from './items.js';
import { LETTERS } from './rations.js';

const HERO = 'hero';
const MAX_STAT = 100;
const GAINS = {
  stamina: { name: '体力', max: 100, min: 1 }, // 道具では倒れない
  food: { name: '食糧', max: 100, min: 0 },
  luck: { name: 'ツキ', max: FULL_LUCK, min: 0 },
  morale: { name: '士気', max: 100, min: 0 },
};
const CURES = {
  illness: { needs: isIll, none: '病気の隊員は、いない。' },
  injury: { needs: ({ status }) => status === STATUS_INJURED, none: '負傷した隊員は、いない。' },
};

// 極楽草で起きること。上から順に share の確率。起こせないとき（治す人がいないなど）は、いちばん上になる
export const MYSTERIES = [
  { id: 'stamina', share: 0.3, gains: { stamina: 40 } },
  { id: 'stat', share: 0.25, amount: 3 },
  { id: 'cure', share: 0.2 },
  { id: 'luck', share: 0.15, gains: { luck: 3 } },
  { id: 'ability', share: 0.1, ranks: { hei: 0.7, otsu: 0.3 } },
];
const STATS = {
  batter: { meet: '巧打', power: '長打力', speed: '走力', arm: '肩力', defense: '守備', errorAvoid: '捕球' },
  pitcher: { control: '制球', staminaStat: '持久力' },
};

const signed = (amount) => (amount < 0 ? `${amount}` : `+${amount}`);
const notesOf = (gains) => Object.entries(gains).map(([key, amount]) => `${GAINS[key].name}${signed(amount)}`).join('・');
const gained = (state, gains) => Object.fromEntries(Object.entries(gains).map(([key, amount]) => {
  const { max, min } = GAINS[key];
  const now = state[key] ?? 0;
  return [key, amount < 0 ? Math.min(now, Math.max(min, now + amount)) : Math.min(max, now + amount)];
}));
const cured = (member) => ({ ...member, status: STATUS_DEFAULT });
const withHero = (team, change) => team.map((member) => (member.id === HERO ? change(member) : member));

// 主人公を先に治す。主人公が元気なら、並びの早い隊員1人
function cureOne(state, cures) {
  const { needs, none } = CURES[cures];
  const team = state.team ?? [];
  const patient = team.find((member) => member.id === HERO && needs(member)) ?? team.find(needs);
  if (!patient) return { ok: false, msg: none };
  return { change: { team: team.map((member) => (member === patient ? cured(member) : member)) }, text: `${patient.name}の${patient.status}が治った！` };
}

const MYSTERY_EFFECTS = {
  stat(state, { amount }, rng) {
    const hero = state.team?.find(({ id }) => id === HERO);
    const names = hero ? STATS[roleOf(hero)] : {};
    const keys = Object.keys(names).filter((key) => typeof hero[key] === 'number' && hero[key] < MAX_STAT);
    if (keys.length === 0) return null;
    const key = keys[Math.floor(rng() * keys.length)];
    return { change: { team: withHero(state.team, (member) => ({ ...member, [key]: Math.min(MAX_STAT, member[key] + amount) })) }, text: `${hero.name}の${names[key]}が+${amount}上がった！` };
  },
  cure(state) {
    if (!state.team?.some(isUnwell)) return null;
    return { change: { team: state.team.map((member) => (isUnwell(member) ? cured(member) : member)) }, text: '隊員全員の、病気と負傷が治った！' };
  },
  ability(state, { ranks }, rng) {
    const hero = state.team?.find(({ id }) => id === HERO);
    const ability = hero && rollGood(hero, roleOf(hero), ranks, rng);
    if (!ability) return null;
    return { change: { team: withHero(state.team, (member) => ({ ...member, abilities: [...(member.abilities ?? []), ABILITY_DEFS[ability.id]] })) }, text: `特殊能力「${ability.name}」を覚えた！` };
  },
};

function takeHerb(state, rng) {
  let rest = rng();
  const mystery = MYSTERIES.find(({ share }) => (rest -= share) < 0) ?? MYSTERIES[0];
  const special = MYSTERY_EFFECTS[mystery.id]?.(state, mystery, rng);
  const { gains } = mystery.gains ? mystery : MYSTERIES[0];
  const { change, text } = special ?? { change: gained(state, gains), text: notesOf(gains) };
  return { change, text: `体が、ふわりと軽い……。${text}` };
}

function readLetter(state, { id, gains }) {
  const count = state.eventCounts?.[id] ?? 0;
  return { change: { ...gained(state, gains), eventCounts: { ...state.eventCounts, [id]: count + 1 } }, text: `${notesOf(gains)}。「${LETTERS[count % LETTERS.length]}」` };
}

// 九条の茶葉。怪異ルートの「気配」を減らす
const KUJO_TEA = { luck: 2, sense: -10 };
function drinkKujoTea(state) {
  if (!canBrewTea(state)) return { ok: false, msg: '湯が、<em>沸かない</em>。……まだ、飲む時ではないらしい。' };
  const change = { ...gained(state, { luck: KUJO_TEA.luck }), kaii: kaiiWithSense(state, KUJO_TEA.sense) };
  return { change, text: `最後まで、<em>温かかった</em>。「気配」が、遠のいた。ツキ +${KUJO_TEA.luck}` };
}

const DONE = { 食べる: '食べた', 飲む: '飲んだ', 開ける: '開けた', 吹く: '高らかに吹いた' };
function takeRation(state, { name, verb = '食べる', gains, risk }, rng) {
  const isBad = Boolean(risk) && rng() < risk.chance;
  const actual = isBad ? risk.gains : gains;
  return { change: gained(state, actual), text: `${isBad ? risk.text : `${name}を${DONE[verb]}。`}${notesOf(actual)}` };
}

// 備えを使っておく。効いている間は、重ねて使えない
function prepare(state, { id, name, span, luck = 0, text }) {
  if (span === 'den') return { ok: false, msg: `「${name}」は、賭場で使う。` };
  if (isPrepared(state, id)) return { ok: false, msg: `「${name}」は、もう使ってある。` };
  return { change: { gear: prepared(state, id), ...(luck ? { luck: Math.max(0, (state.luck ?? 0) + luck) } : {}) }, text };
}

function effectOf(state, def, rng, choice) {
  if (def.cures) return cureOne(state, def.cures);
  if (def.span) return prepare(state, def);
  if (CURIO_USES[def.id]) return CURIO_USES[def.id](state, rng, choice);
  if (def.isKujoTea) return drinkKujoTea(state);
  if (def.isMystery) return takeHerb(state, rng);
  return def.isLetter ? readLetter(state, def) : takeRation(state, def, rng);
}

// choice は、使うときに選ぶ物（撃球奥義書の章）。まだ選んでいなければ、戻り値の isAsking が true になる
// 1つ使う。戻り値は items.js の useItem と同じ { ok, msg }。使えなかったときは減らない
export function useBagItem(state, itemId, rng = Math.random, choice = null) {
  const def = ITEM_DEFS[itemId];
  if (!def?.isRation) return useItem(state, itemId, rng);
  if (!hasItem(state, itemId)) return { ok: false, msg: '所持していません。' };
  const result = effectOf(state, def, rng, choice);
  if (result.ok === false) return result;
  const items = state.items.map((item) => (item.id === itemId ? { ...item, qty: item.qty - (result.keeps ? 0 : 1) } : item)).filter(({ qty }) => qty > 0);
  Object.assign(state, result.change, { items });
  if (result.gives) addItem(state, result.gives);
  return { ok: true, msg: result.text };
}
