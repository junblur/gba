// 珍品の効き目。開けてのお楽しみの物と、撃球奥義書。戻り値は { change, text } で、change は変わる数字や隊員
// 使えないときは { ok: false, msg }。gives は代わりに道具袋へ入る道具、keeps は1つも減らないとき true
import { ABILITY_DEFS } from './abilities.js';
import { rollGood, roleOf } from './ability_awards.js';
import { FULL_LUCK } from './config.js';
import { ITEM_DEFS } from './items.js';
import { pitchTypeOf } from './pitch_types.js';
import { rollRation } from './ration_find.js';
import { canThrow, learnableBalls, teachBall } from './special_balls.js';

const HERO = 'hero';
const JOKER = 'gaspar';
const MAX = 100;
const TOKU = { toku: 1 };

// 上から順に share の確率
export const CAN_INSIDES = [
  { share: 0.3, gains: { stamina: 25 }, text: '中は、牛肉だ！' },
  { share: 0.25, gains: { luck: 2 }, text: '中は、桃の甘煮だ！' },
  { share: 0.2, gains: {}, text: '……空っぽだ。' },
  { share: 0.15, gains: { stamina: -10 }, text: 'うっ、腐っている……！' },
  { share: 0.1, gains: {}, text: 'ひと回り小さい、名無しの缶詰が出てきた。', keeps: true },
];
export const PROTOTYPE_ENDS = [
  { share: 0.35, gains: { stamina: MAX }, text: '光を浴びた。体力が、全快した！' },
  { share: 0.35, gains: { points: 15 }, text: '頭がさえる……！' },
  { share: 0.3, gains: { stamina: -15 }, text: '爆発した！ 博士の笑い声が聞こえる……。' },
];
export const LAUGH_CHANCE = 0.5;

const LIMITS = { stamina: [1, MAX], luck: [0, FULL_LUCK], morale: [0, MAX], points: [0, Infinity] };
const NAMES = { stamina: '体力', luck: 'ツキ', morale: '士気', points: '経験点' };
const gained = (state, gains) => Object.fromEntries(Object.entries(gains).map(([key, amount]) => {
  const [min, max] = LIMITS[key];
  const now = state[key] ?? 0;
  return [key, amount < 0 ? Math.min(now, Math.max(min, now + amount)) : Math.min(max, now + amount)];
}));
const notesOf = (gains) => Object.entries(gains).filter(([, amount]) => amount !== MAX).map(([key, amount]) => `${NAMES[key]}${amount < 0 ? '' : '+'}${amount}`).join('・');
const ended = (state, { gains, text, keeps }) => ({ change: gained(state, gains), text: [text, notesOf(gains)].filter(Boolean).join(' '), keeps });

function pickEnd(ends, rng) {
  let rest = rng();
  return ends.find(({ share }) => (rest -= share) < 0) ?? ends.at(-1);
}

const openCan = (state, rng) => ended(state, pickEnd(CAN_INSIDES, rng));
const pushPrototype = (state, rng) => ended(state, pickEnd(PROTOTYPE_ENDS, rng));

function readScript(state, rng) {
  if (!state.team?.some(({ id }) => id === JOKER)) return { ok: false, msg: 'ガスパルがいないと、読む者がいない。' };
  return ended(state, rng() < LAUGH_CHANCE
    ? { gains: { morale: 20 }, text: 'ガスパルの漫才が、大ウケだ！' }
    : { gains: { morale: -5 }, text: 'ガスパルの漫才が、すべった……。' });
}

function openBag(state, rng) {
  const gives = rollRation(state, rng);
  return gives ? { change: {}, gives, text: `「${ITEM_DEFS[gives].name}」が入っていた！` } : { ok: false, msg: '道具袋がいっぱいだ。何か使ってから、開けよう。' };
}

const replaced = (state, hero) => ({ team: state.team.map((member) => (member.id === HERO ? hero : member)) });

function learnSecret(state, hero, rng) {
  const ability = rollGood(hero, roleOf(hero), TOKU, rng);
  return ability && {
    change: replaced(state, { ...hero, abilities: [...(hero.abilities ?? []), ABILITY_DEFS[ability.id]] }),
    text: `奥義を会得した！ 特殊能力「${ability.name}」を覚えた！`,
  };
}

function learnSecretBall(state, hero, rng) {
  const balls = learnableBalls(hero);
  if (balls.length === 0) return null;
  const id = balls[Math.floor(rng() * balls.length)];
  const { name, gloss } = pitchTypeOf(id);
  return { change: replaced(state, teachBall(hero, id)), text: `奥義を会得した！ 特別な球「${name}（${gloss}）」を覚えた！` };
}

export const BOOK_CHOICES = { skill: '技の章', ball: '球の章' };
// 投げる人は、技か球かを選べる。choice は BOOK_CHOICES のどちらか
function readBook(state, rng, choice) {
  const hero = state.team?.find(({ id }) => id === HERO);
  if (!hero) return { ok: false, msg: '読む者がいない。' };
  const lessons = { skill: learnSecret, ball: learnSecretBall };
  if (canThrow(hero) && !Object.hasOwn(lessons, choice ?? '')) return { ok: false, isAsking: true, msg: '「技の章」は特殊能力、「球の章」は特別な球。読めるのは、片方だけだ。' };
  return lessons[canThrow(hero) ? choice : 'skill'](state, hero, rng) ?? { ok: false, msg: 'この章に、もう学ぶことはない。' };
}

export const CURIO_USES = { nameless_can: openCan, prototype: pushPrototype, comedy_script: readScript, comfort_bag: openBag, secret_book: readBook };
