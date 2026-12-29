// 選手の利き手とフォーム（投げ方・足の構え・打法）と、その得意・不得意。
// 動きそのものは batting_form.js と pitching_form.js が持つ
import { clutchOf, withClutch } from './clutch_routines.js';
import { METHODS, STANCES } from './batting_form.js';
import { ARMS } from './pitching_form.js';
import { BAT_ROUTINES, PITCH_ROUTINES } from './routines.js';

export const THROWS = { R: '右', L: '左' };
export const BATS = { R: '右', L: '左', S: '両' };
const DEFAULT = { throws: 'R', bats: 'R', pitchArm: 'three', stance: 'square', method: 'normal' };

// 固有の隊員。キーは id
const OWN_FORMS = {
  hirata: { bats: 'L', stance: 'closed' },
  kuroda: { method: 'kannushi' },
  saeki: { method: 'slide' },
  gaspar: { throws: 'L', bats: 'L', stance: 'open', method: 'flamingo' },
  unique_pitcher: { pitchArm: 'side', stance: 'open' },
  washio: { bats: 'L', method: 'pendulum' },
  hayase: { bats: 'L', method: 'pendulum' },
  teim: { pitchArm: 'three', stance: 'open' },
  touji: { throws: 'L', bats: 'L', pitchArm: 'three', stance: 'closed' },
  unique_shortstop: { bats: 'S', stance: 'open', method: 'pendulum' },
};

// 相手の選手。キーは苗字（rivals.js）
const RIVAL_FORMS = {
  早瀬: { bats: 'L', method: 'pendulum' }, 小暮: { stance: 'closed' }, 立花: { stance: 'open' }, 熊谷: { method: 'flamingo' }, 野沢: { method: 'slide' }, 楠: { bats: 'L', method: 'slide' }, 浅井: { stance: 'closed' }, 戸倉: {}, 風間: { pitchArm: 'over' },
  笹森: { bats: 'L' }, 白戸: { bats: 'S', stance: 'closed' }, 雪村: { method: 'kannushi' }, 大沼: { bats: 'L', throws: 'L', stance: 'open' }, 鳴海: {}, 三上: { bats: 'L', method: 'pendulum' }, 工藤: { stance: 'closed' }, 葛西: {}, 氷見: { pitchArm: 'under' },
  鍛冶: {}, 金森: { stance: 'open' }, 岩城: { method: 'kannushi' }, 鬼頭: { method: 'flamingo' }, 轟: { bats: 'L', throws: 'L', method: 'flamingo' }, 荒巻: {}, 釜石: { bats: 'L', stance: 'open' }, 石塚: { stance: 'closed' }, 火野: { pitchArm: 'over' },
  水無瀬: { bats: 'S' }, 桂木: { bats: 'L', stance: 'closed' }, 御影: { bats: 'L', method: 'pendulum' }, 榊原: { method: 'kannushi' }, 藤代: { stance: 'open' }, 綾瀬: { stance: 'closed' }, 六条: { method: 'slide' }, 花房: { bats: 'L', throws: 'L' }, 真壁: { throws: 'L', bats: 'L', pitchArm: 'three' },
  影山: { bats: 'L', method: 'pendulum' }, 松下: { stance: 'closed' }, 黒部: { stance: 'open' }, 砧: { method: 'kannushi' }, 桐谷: { bats: 'L', stance: 'closed' }, 墨田: {}, 灰原: { bats: 'L' }, 夜久: { bats: 'S' }, 氷室: { throws: 'L', bats: 'L', pitchArm: 'side' },
  一文字: { bats: 'L', stance: 'open', method: 'pendulum' }, 如月: { bats: 'S', stance: 'closed' }, 神代: { stance: 'closed', method: 'kannushi' }, 獅子堂: { throws: 'L', bats: 'L', method: 'flamingo' }, 龍崎: { method: 'kannushi' }, 国東: { bats: 'L', method: 'pendulum' }, 宝生: { method: 'slide' }, 八雲: { stance: 'open' }, 天城: { pitchArm: 'over' },
  速水: { pitchArm: 'three' }, 冬木: { throws: 'L', bats: 'L', pitchArm: 'over' }, 車谷: { pitchArm: 'side' }, 九重: { pitchArm: 'under' },
};

// 固有の隊員の所作（routines.js）。性格に合わせる
const OWN_ROUTINES = {
  hero: { batRoutine: 'none', pitchRoutine: 'none' },
  hirata: { batRoutine: 'swing', pitchRoutine: 'arm' }, kuroda: { batRoutine: 'bow', pitchRoutine: 'salute' }, saeki: { batRoutine: 'plate', pitchRoutine: 'breath' },
  gaspar: { batRoutine: 'point', pitchRoutine: 'arm' }, unique_pitcher: { batRoutine: 'feet', pitchRoutine: 'breath' }, unique_shortstop: { batRoutine: 'point', pitchRoutine: 'toss' },
  washio: { batRoutine: 'feet', pitchRoutine: 'salute' }, hayase: { batRoutine: 'swing', pitchRoutine: 'salute' }, teim: { batRoutine: 'plate', pitchRoutine: 'toss' }, touji: { batRoutine: 'bow', pitchRoutine: 'powder' },
};
// ほかの人は、名前で決める（同じ人は、いつも同じ。所作のない人もいる）
function routinesOf(member) {
  const own = OWN_ROUTINES[member?.name === '早瀬' ? 'hayase' : member?.id]; // 早瀬は、相手のときも同じ
  const seed = [...String(member?.name ?? '')].reduce((sum, letter) => sum + letter.codePointAt(0), 0);
  const pick = (choices) => Object.keys(choices)[seed % Object.keys(choices).length];
  return {
    batRoutine: member?.batRoutine ?? own?.batRoutine ?? pick(BAT_ROUTINES),
    pitchRoutine: member?.pitchRoutine ?? own?.pitchRoutine ?? pick(PITCH_ROUTINES),
  };
}

const RECRUIT_BATS = ['R', 'L', 'R', 'R', 'S'];
const RECRUIT_STANCES = ['square', 'open', 'closed'];

// 補充兵は、id の最後の番号で決める（同じ人は、いつも同じ）
function recruitForm(id) {
  const number = Number(/(\d+)$/.exec(id)?.[1] ?? 0);
  return { bats: RECRUIT_BATS[number % RECRUIT_BATS.length], stance: RECRUIT_STANCES[number % RECRUIT_STANCES.length] };
}

// 隊員に付いている設定（主人公が選んだもの）を、いちばん優先する
export function formOf(member) {
  const id = String(member?.id ?? '');
  const base = OWN_FORMS[id] ?? (/^(mob|bench)_/.test(id) ? recruitForm(id) : !id && RIVAL_FORMS[member?.name]) ?? {};
  const own = Object.fromEntries(Object.keys(DEFAULT).filter((key) => member?.[key]).map((key) => [key, member[key]]));
  return { ...DEFAULT, ...base, ...own, ...routinesOf(member) };
}

// 両打は、投手の逆の打席に立つ
export const isLeftBatter = (batter, pitcher) => {
  const { bats } = formOf(batter);
  return bats === 'S' ? formOf(pitcher).throws === 'R' : bats === 'L';
};

const TACTIC_SWINGS = { swing: 'power', pull: 'power', contact: 'compact', opposite: 'compact' };
const TYPE_SWINGS = { slugger: 'power', contact: 'compact', speed: 'compact' };

// 映像に渡す形（duel_motion.js の forms）。振り方の強弱は、自軍は作戦、相手は打者の型で決まる
export function formsFor(batter, pitcher, tacticId = null) {
  const { stance, method, batRoutine } = formOf(batter);
  const { pitchArm: arm, throws, pitchRoutine } = formOf(pitcher);
  return {
    batter: { stance, method, routine: batRoutine, swing: TACTIC_SWINGS[tacticId] ?? TYPE_SWINGS[batter?.type] ?? 'normal', isLeft: isLeftBatter(batter, pitcher) },
    pitcher: { arm, routine: pitchRoutine, isLeft: throws === 'L' },
  };
}

// いまの場面で、画面に出る打者と投手の形。振り方の強弱が付くのは、自軍の打者だけ
export function formsInScene(match, week, batter, pitcher, tacticId) {
  const isPan = match.half === 'top';
  const forms = formsFor(batter, pitcher, isPan ? tacticId : null);
  const seed = [week, match.inningNum, match.half, match.batterIndex, match.enemyBatterIndex, batter?.name].join('/');
  return clutchOf(match) ? withClutch(forms, batter, pitcher, { isPan, seed }) : forms;
}

// ---- 得意・不得意 ----
// k・hit・walk は確率への足し引き、homer・dp は倍率。どれも小さな差にとどめる
const FAST_KMH = 138;
const isFastball = ({ type, kmh }) => !type && kmh >= FAST_KMH;
const isBreaking = ({ type }) => Boolean(type);
const STANCE_EFFECTS = {
  open: [{ k: -0.015, homer: 0.95 }, { when: ({ course }) => course === 'outside', hit: -0.018, k: 0.015 }, { when: ({ course }) => course === 'inside', hit: 0.012 }],
  closed: [{ homer: 1.08 }, { when: ({ tacticId }) => tacticId === 'opposite', hit: 0.02 }, { when: ({ course }) => course === 'inside', hit: -0.018, k: 0.015 }, { when: ({ course }) => course === 'outside', hit: 0.012 }],
};
const METHOD_EFFECTS = {
  kannushi: [{ hit: 0.015, homer: 1.12 }, { when: ({ pitch }) => isFastball(pitch), k: 0.05, hit: -0.022 }],
  flamingo: [{ homer: 1.25 }, { when: ({ pitch }) => isBreaking(pitch), k: 0.045, hit: -0.015 }],
  pendulum: [{ hit: 0.026, homer: 0.88 }, { when: ({ pitch }) => isBreaking(pitch), hit: -0.034 }],
  slide: [{ k: -0.012, homer: 0.88 }, { when: ({ pitch }) => isBreaking(pitch), hit: 0.02 }],
};
const ARM_EFFECTS = {
  over: [{ k: 0.012, walk: 0.008 }],
  side: [{ when: ({ isSameHand }) => isSameHand, hit: -0.012 }, { when: ({ isSameHand }) => !isSameHand, hit: 0.02 }],
  under: [{ k: -0.015, dp: 1.3, homer: 0.8 }],
};
const HAND_EFFECTS = [
  { when: ({ isSameHand }) => isSameHand, hit: -0.008 },
  { when: ({ isSameHand }) => !isSameHand, hit: 0.006 },
  { when: ({ bats }) => bats === 'S', homer: 0.95 },
];

// course は、守る側が選んだコース（inside・outside）。tacticId は、打つ側の作戦
export function formEffects({ batter, pitcher, pitch, course = null, tacticId = null }) {
  const { stance, method, bats } = formOf(batter);
  const { pitchArm: arm, throws } = formOf(pitcher);
  const scene = { pitch, course, tacticId, bats, isSameHand: isLeftBatter(batter, pitcher) === (throws === 'L') };
  const active = [...HAND_EFFECTS, ...(STANCE_EFFECTS[stance] ?? []), ...(METHOD_EFFECTS[method] ?? []), ...(ARM_EFFECTS[arm] ?? [])]
    .filter(({ when }) => !when || when(scene));
  const sum = (key) => active.reduce((total, effect) => total + (effect[key] ?? 0), 0);
  const product = (key) => active.reduce((total, effect) => total * (effect[key] ?? 1), 1);
  return { k: sum('k'), hit: sum('hit'), walk: sum('walk'), homer: product('homer'), dp: product('dp') };
}

// ---- 画面の言葉 ----
export const handLabel = (member) => {
  const { throws, bats } = formOf(member);
  return `${THROWS[throws]}投${BATS[bats]}打`;
};
export const battingLabel = (member) => {
  const { stance, method } = formOf(member);
  const parts = [stance === 'square' && method !== 'normal' ? '' : STANCES[stance].name, method === 'normal' ? '' : METHODS[method].name.replace('打法', '')];
  return parts.filter(Boolean).join('・');
};
export const pitchingLabel = (member) => {
  const { throws, pitchArm } = formOf(member);
  return `${THROWS[throws]}の${ARMS[pitchArm].name.replace('投げ', '')}`;
};
// 所作は見た目だけで、強さは変わらない
const notesOf = (routines) => Object.fromEntries(Object.entries(routines).map(([id, { gloss }]) => [id, gloss || 'すぐに構える']));
export const FORM_NOTES = {
  batRoutine: notesOf(BAT_ROUTINES),
  pitchRoutine: notesOf(PITCH_ROUTINES),
  pitchArm: {
    over: '三振を取りやすいが、四球がやや増える', three: 'かたよりなし', side: '同じ利き手の打者に強く、逆の利き手に弱い', under: 'ゴロを打たせ、長打を防ぐ。三振は減る',
  },
  stance: { square: 'かたよりなし', open: '三振しにくい。外角攻めに弱い', closed: '流し打ちと長打が得意。内角攻めに弱い' },
  method: {
    normal: 'かたよりなし', kannushi: '安打も長打も増える。速い直球に振り遅れる', flamingo: '本塁打が増える。変化球に泳がされる', pendulum: '安打が増える。変化球に弱い', slide: '変化球に強く、三振しにくい。本塁打は減る',
  },
};
export const FORM_CHOICES = { pitchArm: ARMS, pitchRoutine: PITCH_ROUTINES, stance: STANCES, method: METHODS, batRoutine: BAT_ROUTINES };
