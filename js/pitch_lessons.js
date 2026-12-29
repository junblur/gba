// 特別な球を教わる話。6つとも、1プレイに1回だけ、任務や休養のあとに低い確率で起きる。会話は pitch_lesson_scenes.js、覚える決まりは special_balls.js
// 主人公が投げられれば球を覚え、野手なら経験点をもらう。一緒に特訓した仲間の投手は、持っている球を残したまま、必ず覚える
import { MARCO_VISITS } from './marco_scenes.js';
import { clawPages, jamPages, risePages, sinkPages, slidePages, swayPages } from './pitch_lesson_scenes.js';
import { pitchTypeOf } from './pitch_types.js';
import { canThrow } from './special_balls.js';

const PITCHER = 'unique_pitcher';
const MATE_NAMES = { [PITCHER]: '泉水', teim: 'テイム', touji: '凍司' };
const BATTER_POINTS = 20; // 野手の主人公が、打者役で付き合ったとき
const THROWS = 'throws';
const BATS = 'bats';

// 確率は、どの球も1プレイで約15%の人が出会い、2つ以上取れたら幸運（約2割）になるように決めた。黒サソリは、起きるまでの条件がきびしい分だけ高い
// weeks: 起きる週／chance: 任務や休養が1回終わるごとの確率／after: 先に見ておく話／front: この戦線だけ（なければ鬼哭島のほか、どこでも）
// mates: 一緒に特訓する仲間。先に書いた人を優先し、いなければ次の人が代わる／guests: 部隊の人ではない出演者
export const LESSONS = {
  lesson_claw: { ball: 'ナックルカーブ', weeks: { from: 20, to: 195 }, chance: 0.0025, after: 'marco', beforeVisits: MARCO_VISITS, mates: [PITCHER], guests: ['marco', 'pot', 'ball'], pagesFor: clawPages },
  lesson_slide: { ball: '高速スライダー', weeks: { from: 43, to: 75 }, chance: 0.007, after: 'thaw', mates: [PITCHER], guests: ['yukimura', 'ball'], place: 'depot', pagesFor: slidePages },
  lesson_jam: { ball: '高速シュート', weeks: { from: 20, to: 195 }, chance: 0.15, after: 'rematch', front: 'west', mates: ['teim'], guests: ['scorpion', 'target', 'ball'], pagesFor: jamPages },
  lesson_sink: { ball: '高速シンカー', weeks: { from: 107, to: 147 }, chance: 0.005, after: 'bare', mates: ['touji', PITCHER], guests: ['mikage', 'ball'], place: 'depot_night', looks: { mikage: 'mikage_bare' }, pagesFor: sinkPages },
  lesson_sway: { ball: 'ナックル', weeks: { from: 158, to: 195 }, chance: 0.005, after: 'minutes', mates: ['teim', PITCHER], guests: ['himuro', 'ball'], place: 'depot', pagesFor: swayPages },
  lesson_rise: { ball: '昇球', weeks: { from: 150, to: 195 }, chance: 0.004, mates: ['touji', PITCHER], guests: ['officer', 'ball'], place: 'depot_night', pagesFor: risePages },
};
// 最終戦の直前の会話（final_scenes.js の MUSTER_SCENES）は、lesson_rise を見たかで変わる

const labelOf = (ball) => {
  const { name, gloss } = pitchTypeOf(ball);
  return `『<em>${name}</em>（${gloss}）』`;
};

// もらえるもの。主人公の分と、仲間の分の2ページ
const rewardFor = (ball, mate, kind) => [
  kind === THROWS
    ? { teaches: { id: 'hero', ball }, face: { hero: 'smirk' }, text: `特別な球${labelOf(ball)}を教わった！` }
    : { points: BATTER_POINTS, face: { hero: 'smirk' }, text: `<em>打者役</em>で、日暮れまで付き合った。 経験点 +${BATTER_POINTS}` },
  { teaches: { id: mate, ball }, face: { [mate]: 'smirk' }, text: `${MATE_NAMES[mate]}${kind === THROWS ? 'も' : 'が'}、特別な球『<em>${pitchTypeOf(ball).name}</em>』を覚えた！` },
];

const endingFor = ({ ball, pagesFor, looks }, mate, kind) => {
  const [first, ...rest] = pagesFor(mate);
  return { pages: [looks ? { ...first, looks } : first, ...rest], reward: rewardFor(ball, mate, kind) };
};

const mateFor = ({ team = [] }, { mates }) => mates.find((id) => team.some((member) => member.id === id && canThrow(member)));
const kindFor = ({ team = [] }) => (canThrow(team.find(({ id }) => id === 'hero')) ? THROWS : BATS);

// events.js の書き方に合わせた場面。だれと特訓するか、主人公が投げられるかの組み合わせを outcomes に並べ、始まるときに outcomeOf で決める
const sceneFor = (lesson) => ({
  place: lesson.place,
  pages: [],
  outcomes: Object.fromEntries(lesson.mates.flatMap((mate) => [THROWS, BATS].map((kind) => [`${mate}_${kind}`, endingFor(lesson, mate, kind)]))),
  outcomeOf: (state) => `${mateFor(state, lesson)}_${kindFor(state)}`,
});
export const LESSON_SCENES = Object.fromEntries(Object.entries(LESSONS).map(([id, lesson]) => [id, [sceneFor(lesson)]]));

// いま教わってよいか（確率は含めない）
export function canTakeLesson(state, id) {
  const lesson = LESSONS[id];
  const { weeks, after, beforeVisits = Infinity, front, guests, pagesFor } = lesson;
  const { week, team = [], eventCounts = {} } = state;
  if (state.front === 'curse' || (front && front !== state.front) || week < weeks.from || week > weeks.to) return false;
  if ((eventCounts[id] ?? 0) > 0 || (after && !eventCounts[after]) || (eventCounts[after] ?? 0) >= beforeVisits) return false;
  const mate = mateFor(state, lesson);
  if (!mate) return false;
  const cast = pagesFor(mate).flatMap(({ put = {} }) => Object.keys(put)).filter((person) => !guests.includes(person));
  return cast.every((person) => team.some((member) => member.id === person));
}

// いま起きる話の名前。なければ null
export const dueLesson = (state, rng = Math.random) => Object.keys(LESSONS)
  .find((id) => canTakeLesson(state, id) && rng() < LESSONS[id].chance) ?? null;
