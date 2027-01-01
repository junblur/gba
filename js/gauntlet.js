// 勝ち抜き戦。点数の中で選抜隊（draft_pool.js）を組み、6つの部隊に順番に挑む。1戦ごとに敵に「異変」が付き、勝つと「戦利品」を1つ選べる。
// 負けたら、そこで終わり。勝った数だけ武勲（merit.js）がたまる。途中の様子は state.versus.run に持つ。数字はすべてここで調整する
import { ABILITY_DEFS } from './abilities.js';
import { INITIAL_STATE } from './config.js';
import { BUDGET, draftPool, isFull, poolMember, SLOTS, usedCost } from './draft_pool.js';
import { createMatchPrep, rollTeamConditions } from './lineup.js';
import { clearFoe, readyFoe } from './gauntlet_foe.js';
import { addRun, meritsFor } from './merit.js';
import { rivalTeam } from './rivals.js';
import { ROYAL_MATCH_SCHEDULE } from './royal_match.js';
import { lineupPower } from './team_power.js';
import { OPEN_PARK, rollWeather } from './weather.js';

const FOREVER = 9999; // 試合が終わるまで続く
const FOE_POWER = [41, 45, 48, 47, 49, 49]; // 何人目かで決まる、相手の強さ（物語の enemyPower の代わり。選抜隊は育たないので、終盤を低くしてある）
const MOD_COUNTS = [1, 1, 1, 2, 2, 2]; // 何人目の相手かで決まる、異変の数
export const MATCH_COUNT = ROYAL_MATCH_SCHEDULE.length;

// 敵の異変。effect は royal_match.js の一時的な強化と同じ形
export const MODS = {
  slug: { name: '猛打', note: '敵の長打力が上がる', effect: { power: 14 } },
  sharp: { name: '猛練習', note: '敵の巧打が上がる', effect: { meet: 9 } },
  sniper: { name: '精密射撃', note: '敵の投手の制球が上がる', effect: { control: 9 } },
  morale: { name: '士気旺盛', note: '敵の力が、全部少し上がる', effect: { meet: 4, power: 6, control: 4 } },
  storm: { name: '大荒れ', note: '必ず雨か雪で、風も強い', weather: { isWet: true, speed: 9 } },
  hot: { name: '絶好調', note: '敵は、全員が好調', condition: 0.5 },
  sick: { name: '集団食中毒', note: '敵は、全員が不調。好機だ', condition: -0.5, isLucky: true },
};
const LUCKY_CHANCE = 0.12;
const OPEN_CHANCE = 0.2; // 次の試合が、柵のない飛行場（park_traits.js の OPEN）になる割合。続けては出ない

const NAMES = { meet: '巧打', power: '長打', speed: '走力', defense: '守備', control: '制球', staminaStat: '持久' };
const BOON = { one: 12, all: 3, rally: 8, cap: 99 };

const pick = (list, random) => list[Math.floor(random() * list.length)];
const shuffled = (list, random) => list.map((one) => [random(), one]).sort(([a], [b]) => a - b).map(([, one]) => one);

export const newRun = () => ({ phase: 'draft', picks: Array(SLOTS.length).fill(null), slot: 0, wins: 0, mods: [], growth: {}, gifts: {}, rally: null, offers: null, note: '' });

// いまの選抜隊の9人。戦利品で育った分と、覚えた能力を足す
export function runTeam({ picks, growth = {}, gifts = {} }) {
  return picks.filter(Boolean).map((id) => {
    const member = structuredClone(poolMember(id));
    for (const [key, gain] of Object.entries(growth[id] ?? {})) member[key] = Math.min(BOON.cap, (member[key] ?? 40) + gain);
    return { ...member, abilities: [...member.abilities, ...(gifts[id] ?? []).map((ability) => ABILITY_DEFS[ability])] };
  });
}
export const foeOf = ({ wins }) => ROYAL_MATCH_SCHEDULE[wins] ?? null;

function rollMods(wins, random) {
  const { lucky, usual } = Object.groupBy ? Object.groupBy(Object.keys(MODS), (id) => (MODS[id].isLucky ? 'lucky' : 'usual')) : { lucky: ['sick'], usual: Object.keys(MODS).filter((id) => id !== 'sick') };
  if (random() < LUCKY_CHANCE) return [pick(lucky, random)];
  return shuffled(usual, random).slice(0, MOD_COUNTS[wins]);
}

// 編成を終えて、1人目の相手へ
export const startRun = (run, random = Math.random) => (isFull(run.picks) && usedCost(run.picks) <= BUDGET ? { ...run, phase: 'road', mods: rollMods(0, random), isOpen: random() < OPEN_CHANCE, note: '' } : { ...run, note: isFull(run.picks) ? '点数が足りない。だれかを替えろ。' : '9人そろえろ。' });

export function choosePick(run, id) {
  const picks = [...run.picks];
  const at = picks.indexOf(id);
  if (at >= 0) picks[at] = null; // 別の席にいたら、移す
  picks[run.slot] = at === run.slot ? null : id;
  const next = picks.findIndex((one) => !one);
  return { ...run, picks, slot: at === run.slot || next < 0 ? run.slot : next, note: '' };
}

// 試合に渡す準備。異変と、次の試合だけの戦利品（rally）を入れる
export function prepareRun(state, random = Math.random) {
  const { run } = state.versus;
  const foe = foeOf(run);
  const match = { ...foe, title: `勝ち抜き戦　第${run.wins + 1}戦`, enemyPower: FOE_POWER[run.wins], isPractice: true, isGauntlet: true, isOpen: Boolean(run.isOpen) };
  readyFoe({ versus: { run, match } });
  const fresh = { ...INITIAL_STATE, ...state, morale: 50, items: [], eventFlags: {}, team: runTeam(run), savedLineup: run.lineup ?? null };
  const mods = run.mods.map((id) => MODS[id]);
  const mood = mods.find(({ condition }) => condition !== undefined)?.condition;
  const conditions = rollTeamConditions(rivalTeam(foe.enemyTeam).players, undefined, random);
  const sky = mods.find(({ weather }) => weather)?.weather;
  const weather = rollWeather(run.isOpen ? OPEN_PARK : foe.enemyTeam, random);
  const buffs = [...mods.filter(({ effect }) => effect).map(({ name, effect }) => ({ target: 'enemy', effect, duration: FOREVER, label: name })), ...(run.rally ? [{ target: 'team', effect: run.rally, duration: FOREVER, label: '決起' }] : [])];
  return {
    ...fresh, screen: 'match_intro',
    versus: { ...state.versus, match: { ...match, buffs } },
    matchPrep: {
      ...createMatchPrep(fresh, random), weather: sky ? { ...weather, sky: ['snow', 'rain'][Number(weather.park !== '北嶺守備隊')], speed: Math.max(weather.speed, sky.speed) } : weather,
      enemyConditions: mood === undefined ? conditions : Object.fromEntries(Object.keys(conditions).map((name) => [name, mood])),
    },
  };
}

// ---- 戦利品 ----
const strongAbilities = (member) => Object.values(ABILITY_DEFS).filter(({ rank, role, id }) => ['hei', 'otsu'].includes(rank) && role === (member.pos === '投' ? 'pitcher' : 'batter') && !member.abilities.some((one) => one.id === id));
const MAKERS = {
  // 1人を鍛える
  train(run, random) {
    const member = pick(runTeam(run), random);
    const key = pick(member.pos === '投' ? ['control', 'staminaStat'] : ['meet', 'meet', 'power', 'defense'], random);
    return { kind: 'train', title: '猛特訓', text: `${member.name}の${NAMES[key]}+${BOON.one}`, id: member.id, key };
  },
  drill: () => ({ kind: 'drill', title: '合同演習', text: `全員の巧打・長打・守備+${BOON.all}` }),
  // 能力を覚える
  art(run, random) {
    const member = pick(runTeam(run), random);
    const ability = pick(strongAbilities(member), random);
    return ability && { kind: 'art', title: '秘伝書', text: `${member.name}が「${ability.name}」を覚える`, note: ability.desc, id: member.id, abilityId: ability.id };
  },
  rally: () => ({ kind: 'rally', title: '決起の宴', text: `次の試合だけ、全員の巧打と制球+${BOON.rally}` }),
  // 倒した相手から1人、同じ守備の隊員と入れ替えで加わる
  scout(run, random) {
    const { enemyTeam } = foeOf(run);
    const swaps = draftPool().filter(({ team, id }) => team === enemyTeam && !run.picks.includes(id)).flatMap((member) => SLOTS.map((slot, index) => ({ member, slot, index })).filter(({ slot, index }) => slot === member.pos && poolMember(run.picks[index]).cost < member.cost));
    const found = swaps.length ? pick(swaps, random) : null;
    return found && { kind: 'scout', title: '引き抜き', text: `${found.member.name}（${found.slot}）が加わる`, note: `${poolMember(run.picks[found.index]).name}と入れ替わる`, id: found.member.id, index: found.index };
  },
};
function rollOffers(run, random) {
  const offers = [];
  for (const kind of shuffled(Object.keys(MAKERS), random)) {
    const offer = MAKERS[kind](run, random);
    if (offer) offers.push(offer);
    if (offers.length === 3) break;
  }
  return offers;
}

export function takeOffer(run, index, random = Math.random) {
  const offer = run.offers?.[index];
  if (!offer) return run;
  const next = { ...run, offers: null, rally: null, wins: run.wins + 1, growth: { ...run.growth }, gifts: { ...run.gifts }, picks: [...run.picks] };
  const grow = (id, gains) => { next.growth[id] = { ...next.growth[id] }; for (const [key, gain] of Object.entries(gains)) next.growth[id][key] = (next.growth[id][key] ?? 0) + gain; };
  if (offer.kind === 'train') grow(offer.id, { [offer.key]: BOON.one });
  if (offer.kind === 'drill') next.picks.forEach((id) => grow(id, { meet: BOON.all, power: BOON.all, defense: BOON.all }));
  if (offer.kind === 'art') next.gifts[offer.id] = [...(next.gifts[offer.id] ?? []), offer.abilityId];
  if (offer.kind === 'rally') next.rally = { meet: BOON.rally, control: BOON.rally };
  if (offer.kind === 'scout') { next.picks[offer.index] = offer.id; next.lineup = null; }
  return { ...next, mods: rollMods(next.wins, random), isOpen: !run.isOpen && random() < OPEN_CHANCE, note: `「${offer.title}」を受け取った。次の相手だ。` };
}

// 試合のあと。引き分けは、同じ相手ともう一度。6人目に勝つか、負けたら終わり
export function settleRun(state, storage = window.localStorage, random = Math.random) {
  const { run } = state.versus;
  const { score, enemyTeam } = state.royalMatch;
  const lineup = state.savedLineup;
  clearFoe();
  const done = (next) => ({ ...state, screen: 'gauntlet', royalMatch: null, matchPrep: null, versus: { ...state.versus, match: null, run: { ...run, lineup, ...next } } });
  const text = `${enemyTeam}に ${score.team}対${score.enemy} `;
  if (score.team === score.enemy) return done({ note: `${text}で引き分け。もう一度だ。` });
  const isWin = score.team > score.enemy;
  if (isWin && run.wins + 1 < MATCH_COUNT) return done({ offers: rollOffers(run, random), note: `${text}で勝った！ 戦利品を1つ選べ。` });
  const wins = run.wins + Number(isWin);
  const { merit, isBest } = addRun(wins, storage);
  return done({ phase: 'over', wins, isWin, earned: meritsFor(wins), total: merit.points, isBest, note: isWin ? `${text}で勝った！ 6つの部隊を、すべて破った！` : `${text}で敗れた……。` });
}
export const teamPowerOf = (run) => (isFull(run.picks) ? lineupPower(runTeam(run), null) : 0);
