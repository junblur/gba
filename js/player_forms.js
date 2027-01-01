// 選手の利き手とフォーム（投げ方・足の構え・打法・バットの軌道など）と、その得意・不得意。
// 動きそのものは batting_form.js と pitching_form.js が持つ
import { CLUTCH_BAT, CLUTCH_PITCH, clutchOf, withClutch } from './clutch_routines.js';
import { FINISHES, HOLDS, METHODS, PATHS, STANCES } from './batting_form.js';
import { BAT_LEGENDS, PITCH_LEGENDS } from './legends.js';
import { ARMS, KICKS, SETUPS } from './pitching_form.js';
import { getRunnerList } from './runners.js';
import { BAT_ROUTINES, PITCH_ROUTINES } from './routines.js';

export const THROWS = { R: '右', L: '左' };
export const BATS = { R: '右', L: '左', S: '両' };
const DEFAULT = {
  throws: 'R', bats: 'R', pitchArm: 'three', setup: 'chest', kick: 'normal',
  stance: 'square', hold: 'plain', method: 'normal', swingPath: 'level', follow: 'both', batLegend: 'none', pitchLegend: 'none',
};

// 固有の隊員。キーは id
const OWN_FORMS = {
  hirata: { bats: 'L', stance: 'closed', hold: 'crouch' },
  kuroda: { method: 'kannushi', swingPath: 'upper' },
  saeki: { method: 'slide', swingPath: 'inside', follow: 'sweep' },
  gaspar: { throws: 'L', bats: 'L', stance: 'open', hold: 'front', method: 'flamingo', swingPath: 'upper', follow: 'high' },
  unique_pitcher: { pitchArm: 'side', setup: 'relaxed', stance: 'open' },
  washio: { bats: 'L', hold: 'carry', method: 'pendulum', follow: 'whip' },
  hayase: { bats: 'L', method: 'pendulum', swingPath: 'down', follow: 'stop' },
  teim: { pitchArm: 'three', setup: 'low', kick: 'quick', stance: 'open', hold: 'loose', follow: 'sweep' },
  touji: { throws: 'L', bats: 'L', pitchArm: 'three', setup: 'windup', kick: 'high', stance: 'closed', method: 'nostep' },
  unique_shortstop: { bats: 'S', stance: 'open', method: 'pendulum', swingPath: 'inside', follow: 'whip' },
};

// 相手の選手。キーは苗字（rivals.js）
const RIVAL_FORMS = {
  早瀬: { bats: 'L', method: 'pendulum', swingPath: 'down', follow: 'stop' }, 小暮: { stance: 'closed' }, 立花: { stance: 'open' }, 熊谷: { method: 'flamingo' }, 野沢: { method: 'slide' }, 楠: { bats: 'L', method: 'slide' }, 浅井: { stance: 'closed' }, 戸倉: {}, 風間: { pitchArm: 'over', setup: 'windup' },
  笹森: { bats: 'L' }, 白戸: { bats: 'S', stance: 'closed' }, 雪村: { method: 'kannushi', swingPath: 'inside' }, 大沼: { bats: 'L', throws: 'L', stance: 'open', hold: 'carry' }, 鳴海: {}, 三上: { bats: 'L', method: 'pendulum' }, 工藤: { stance: 'closed' }, 葛西: {}, 氷見: { pitchArm: 'under', setup: 'low', kick: 'quick' },
  鍛冶: {}, 金森: { stance: 'open' }, 岩城: { method: 'kannushi' }, 鬼頭: { method: 'flamingo', stance: 'wide', swingPath: 'golf', follow: 'high' }, 轟: { bats: 'L', throws: 'L', method: 'flamingo', follow: 'high' }, 荒巻: {}, 釜石: { bats: 'L', stance: 'open', hold: 'front' }, 石塚: { stance: 'closed' }, 火野: { pitchArm: 'over', setup: 'tornado' },
  水無瀬: { bats: 'S' }, 桂木: { bats: 'L', stance: 'closed' }, 御影: { bats: 'L', method: 'pendulum', swingPath: 'inside', follow: 'sweep' }, 榊原: { method: 'kannushi' }, 藤代: { stance: 'open' }, 綾瀬: { stance: 'closed' }, 六条: { method: 'slide' }, 花房: { bats: 'L', throws: 'L' }, 真壁: { throws: 'L', bats: 'L', pitchArm: 'three', setup: 'relaxed' },
  影山: { bats: 'L', method: 'pendulum' }, 松下: { stance: 'closed' }, 黒部: { stance: 'open' }, 砧: { method: 'kannushi', follow: 'whip' }, 桐谷: { bats: 'L', stance: 'closed' }, 墨田: {}, 灰原: { bats: 'L' }, 夜久: { bats: 'S' }, 氷室: { throws: 'L', bats: 'L', pitchArm: 'side', setup: 'face', kick: 'quick' },
  一文字: { bats: 'L', stance: 'open', method: 'pendulum' }, 如月: { bats: 'S', stance: 'closed' }, 神代: { stance: 'closed', method: 'kannushi' }, 獅子堂: { throws: 'L', bats: 'L', method: 'flamingo', swingPath: 'upper', follow: 'high' }, 龍崎: { method: 'kannushi', hold: 'front' }, 国東: { bats: 'L', method: 'pendulum' }, 宝生: { method: 'slide' }, 八雲: { stance: 'open' }, 天城: { pitchArm: 'over', setup: 'windup', kick: 'high' },
  帆足: { stance: 'narrow', method: 'slide' }, 汐見: { bats: 'L', stance: 'closed', hold: 'crouch' }, 鯨井: { stance: 'wide', method: 'hitch', swingPath: 'upper', follow: 'high' }, 黒サソリ: { hold: 'loose', swingPath: 'chop', follow: 'whip' },
  鰐淵: { hold: 'crouch', method: 'nostep' }, 荒波: { bats: 'L', stance: 'open', swingPath: 'door' }, 磯貝: { stance: 'narrow', hold: 'flat' }, 碇: { hold: 'carry', follow: 'stop' }, シャーク: { setup: 'low', kick: 'pause' },
  速水: { pitchArm: 'three', setup: 'relaxed' }, 冬木: { throws: 'L', bats: 'L', pitchArm: 'over', setup: 'windup' }, 車谷: { pitchArm: 'side', setup: 'face', kick: 'quick' }, 九重: { pitchArm: 'under', kick: 'pause' },
};
// 相手の打者は、書いていなければ、打者の型に合う軌道で振る
const TYPE_PATHS = { slugger: 'upper', pull: 'door', contact: 'inside', speed: 'down' };

// 固有の隊員の所作（routines.js）。性格に合わせる
const OWN_ROUTINES = {
  hero: { batRoutine: 'none', pitchRoutine: 'none' },
  hirata: { batRoutine: 'swing', pitchRoutine: 'arm' }, kuroda: { batRoutine: 'bow', pitchRoutine: 'salute' }, saeki: { batRoutine: 'plate', pitchRoutine: 'breath' },
  gaspar: { batRoutine: 'point', pitchRoutine: 'arm' }, unique_pitcher: { batRoutine: 'feet', pitchRoutine: 'breath' }, unique_shortstop: { batRoutine: 'point', pitchRoutine: 'toss' },
  washio: { batRoutine: 'far', pitchRoutine: 'salute' }, hayase: { batRoutine: 'hop', pitchRoutine: 'salute' }, teim: { batRoutine: 'whirl', pitchRoutine: 'toss' }, touji: { batRoutine: 'core', pitchRoutine: 'blow' },
};
// 相手の主将の所作。苗字で決める。ほかの人は、名前から決まる
const RIVAL_ROUTINES = {
  雪村: { batRoutine: 'gaze' }, 鬼頭: { batRoutine: 'pat' }, 御影: { batRoutine: 'line' }, 氷室: { batRoutine: 'none', pitchRoutine: 'brim' }, 獅子堂: { batRoutine: 'point' },
  天城: { batRoutine: 'bow', pitchRoutine: 'vow' }, 黒サソリ: { batRoutine: 'whirl' }, シャーク: { batRoutine: 'none', pitchRoutine: 'hide' },
};
// ほかの人は、名前で決める（同じ人は、いつも同じ。所作のない人もいる）
function routinesOf(member) {
  const own = OWN_ROUTINES[member?.name === '早瀬' ? 'hayase' : member?.id] ?? (member?.id ? null : RIVAL_ROUTINES[member?.name]); // 早瀬は、相手のときも同じ
  const seed = [...String(member?.name ?? '')].reduce((sum, letter) => sum + letter.codePointAt(0), 0);
  const pick = (choices) => Object.keys(choices)[seed % Object.keys(choices).length];
  return {
    batRoutine: member?.batRoutine ?? own?.batRoutine ?? pick(BAT_ROUTINES),
    pitchRoutine: member?.pitchRoutine ?? own?.pitchRoutine ?? pick(PITCH_ROUTINES),
  };
}

const RECRUIT_BATS = ['R', 'L', 'R', 'R', 'S'];
const RECRUIT_STANCES = ['square', 'open', 'closed'];
const RECRUIT_HOLDS = ['plain', 'plain', 'crouch', 'plain', 'carry', 'flat', 'loose'];

// 補充兵は、id の最後の番号で決める（同じ人は、いつも同じ）
function recruitForm(id) {
  const number = Number(/(\d+)$/.exec(id)?.[1] ?? 0);
  return { bats: RECRUIT_BATS[number % RECRUIT_BATS.length], stance: RECRUIT_STANCES[number % RECRUIT_STANCES.length], hold: RECRUIT_HOLDS[number % RECRUIT_HOLDS.length] };
}

// 隊員に付いている設定（主人公が選んだもの）を、いちばん優先する
export function formOf(member) {
  const id = String(member?.id ?? '');
  const base = OWN_FORMS[id] ?? (/^(mob|bench)_/.test(id) ? recruitForm(id) : !id && { swingPath: TYPE_PATHS[member?.type] ?? 'level', ...RIVAL_FORMS[member?.name] }) ?? {};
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
// 走者がいるときは、振りかぶる投手も、止まった姿（セット）から投げる。runners は「1塁」などの言葉（runners.js）
const heldSetup = (setup) => (SETUPS[setup]?.isFacing ? 'chest' : setup);
export function formsFor(batter, pitcher, tacticId = null, runners = '') {
  const { stance, hold, method, swingPath, follow, batRoutine, batLegend } = formOf(batter);
  const { pitchArm: arm, setup, kick, throws, pitchRoutine, pitchLegend } = formOf(pitcher);
  return {
    batter: { stance, hold, method, path: swingPath, finish: follow, legend: batLegend, routine: batRoutine, swing: TACTIC_SWINGS[tacticId] ?? TYPE_SWINGS[batter?.type] ?? 'normal', isLeft: isLeftBatter(batter, pitcher) },
    pitcher: { arm, setup: getRunnerList(runners).some(Boolean) ? heldSetup(setup) : setup, kick, legend: pitchLegend, routine: pitchRoutine, isLeft: throws === 'L' },
  };
}

// 自操作式では、いつもセットから投げる（映像の途中から始めるので、振りかぶる時間がない）
export const heldForms = (forms) => (forms?.pitcher ? { ...forms, pitcher: { ...forms.pitcher, setup: heldSetup(forms.pitcher.setup) } } : forms);

// いまの場面で、画面に出る打者と投手の形。振り方の強弱が付くのは、自軍の打者だけ
export function formsInScene(match, week, batter, pitcher, tacticId) {
  const isPan = match.half === 'top';
  const forms = formsFor(batter, pitcher, isPan ? tacticId : null, match.runners);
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
  wide: [{ k: -0.02, homer: 0.85 }],
  narrow: [{ when: ({ course }) => course === 'inside', hit: 0.022, k: -0.01 }, { when: ({ course }) => course === 'outside', hit: -0.018, k: 0.01 }],
};
// バットの軌道。コースは、守る側が選んだ所か、相手の投手が投げた所（courseOf）
const PATH_EFFECTS = {
  upper: [{ homer: 1.18, k: 0.018 }],
  down: [{ k: -0.022, homer: 0.82, dp: 1.15 }],
  inside: [{ homer: 0.93 }, { when: ({ tacticId }) => tacticId === 'opposite', hit: 0.02 }, { when: ({ course }) => course === 'inside', hit: 0.014 }],
  door: [{ when: ({ tacticId }) => tacticId === 'pull', homer: 1.3 }, { homer: 1.05 }, { when: ({ course }) => course === 'inside', hit: -0.022, k: 0.02 }],
  golf: [{ homer: 1.3, k: 0.02 }, { when: ({ pitch }) => isFastball(pitch), k: 0.03, hit: -0.02 }],
  chop: [{ when: ({ pitch }) => isFastball(pitch), hit: 0.026, k: -0.015 }, { when: ({ pitch }) => isBreaking(pitch), hit: -0.01, k: 0.012 }],
};
const METHOD_EFFECTS = {
  kannushi: [{ hit: 0.015, homer: 1.12 }, { when: ({ pitch }) => isFastball(pitch), k: 0.05, hit: -0.022 }],
  flamingo: [{ homer: 1.25 }, { when: ({ pitch }) => isBreaking(pitch), k: 0.045, hit: -0.015 }],
  pendulum: [{ hit: 0.026, homer: 0.88 }, { when: ({ pitch }) => isBreaking(pitch), hit: -0.034 }],
  slide: [{ k: -0.012, homer: 0.88 }, { when: ({ pitch }) => isBreaking(pitch), hit: 0.02 }],
  nostep: [{ homer: 0.8 }, { when: ({ pitch }) => isBreaking(pitch), hit: 0.022, k: -0.012 }],
  hitch: [{ homer: 1.2 }, { when: ({ pitch }) => isFastball(pitch), k: 0.04, hit: -0.016 }],
};
const ARM_EFFECTS = {
  over: [{ k: 0.012, walk: 0.008 }],
  side: [{ when: ({ isSameHand }) => isSameHand, hit: -0.012 }, { when: ({ isSameHand }) => !isSameHand, hit: 0.02 }],
  under: [{ k: -0.015, dp: 1.3, homer: 0.8 }],
};
// 竜巻（トルネード）。走者がなければ、球の出どころが見えず、力のある球になるが、四球が増える。走者がいるときと自操作式では、セットから投げるので、強みが消える
const TORNADO = { free: { k: 0.04, hit: -0.012, walk: 0.022 }, held: { walk: 0.008 }, boostKmh: 2, drain: 0.6, runGuard: -0.1 };
const isTornado = (pitcher) => Boolean(pitcher) && formOf(pitcher).setup === 'tornado';
export const isHeldScene = (runners, skill = null) => Boolean(skill) || getRunnerList(runners).some(Boolean);
const legendOf = (pitcher) => (pitcher && PITCH_LEGENDS[formOf(pitcher).pitchLegend]) || {}; // 伝説ノ型（legends.js）
export const setupBoost = (pitcher, isHeld) => (isTornado(pitcher) && !isHeld ? TORNADO.boostKmh : 0) + (legendOf(pitcher).boostKmh ?? 0); // 球速に足す
export const setupDrain = (pitcher) => (isTornado(pitcher) ? TORNADO.drain : 0) + (legendOf(pitcher).drain ?? 0); // 打者1人ごとに、余分に疲れる
export const setupGuard = (pitcher) => (isTornado(pitcher) ? TORNADO.runGuard : 0) + (legendOf(pitcher).runGuard ?? 0); // 負なら、奪塁されやすい

const HAND_EFFECTS = [
  { when: ({ isSameHand }) => isSameHand, hit: -0.008 },
  { when: ({ isSameHand }) => !isSameHand, hit: 0.006 },
  { when: ({ bats }) => bats === 'S', homer: 0.95 },
];

// 相手の投手が投げたコース。4回に1回ずつ、内角と外角に来る。roll は、球種を決めた乱数（新しい乱数は使わない）
export const courseOf = (roll = 0.5) => ['inside', null, 'outside', null][Math.floor(roll * 1e6) % 4];
const HOMER_LIMITS = [0.6, 1.55]; // 長打の形を重ねても、ここまで

// course は、投げたコース（inside・outside）。tacticId は、打つ側の作戦
export function formEffects({ batter, pitcher, pitch, course = null, tacticId = null, isHeld = false }) {
  const { stance, method, swingPath, bats, batLegend } = formOf(batter);
  const { pitchArm: arm, throws } = formOf(pitcher);
  const scene = { pitch, course, tacticId, bats, isSameHand: isLeftBatter(batter, pitcher) === (throws === 'L') };
  const active = [...HAND_EFFECTS, ...(STANCE_EFFECTS[stance] ?? []), ...(METHOD_EFFECTS[method] ?? []), ...(PATH_EFFECTS[swingPath] ?? []), ...(ARM_EFFECTS[arm] ?? []), ...(isTornado(pitcher) ? [isHeld ? TORNADO.held : TORNADO.free] : []), ...(BAT_LEGENDS[batLegend]?.effects ?? []), ...(legendOf(pitcher).effects ?? [])]
    .filter(({ when }) => !when || when(scene));
  const sum = (key) => active.reduce((total, effect) => total + (effect[key] ?? 0), 0);
  const product = (key) => active.reduce((total, effect) => total * (effect[key] ?? 1), 1);
  return { k: sum('k'), hit: sum('hit'), walk: sum('walk'), homer: Math.min(HOMER_LIMITS[1], Math.max(HOMER_LIMITS[0], product('homer'))), dp: product('dp') };
}

// ---- 画面の言葉 ----
export const handLabel = (member) => {
  const { throws, bats } = formOf(member);
  return `${THROWS[throws]}投${BATS[bats]}打`;
};
export const battingLabel = (member) => {
  const { stance, method, swingPath, batLegend } = formOf(member);
  if (BAT_LEGENDS[batLegend]) return `${BAT_LEGENDS[batLegend].name}ノ型`;
  const parts = [stance === 'square' && (method !== 'normal' || swingPath !== 'level') ? '' : STANCES[stance].name, method === 'normal' ? '' : METHODS[method].name.replace('打法', ''), swingPath === 'level' ? '' : PATHS[swingPath].name];
  return parts.filter(Boolean).join('・');
};
export const pitchingLabel = (member) => {
  const { throws, pitchArm } = formOf(member);
  return `${THROWS[throws]}の${ARMS[pitchArm].name.replace('投げ', '')}`;
};
// 所作は、いつものものに、好機と窮地のもの（clutch_routines.js）を足して選べる。見た目だけで、強さは変わらない
const hiragana = (name) => name.replace(/[ァ-ヶ]/g, (letter) => String.fromCharCode(letter.charCodeAt(0) - 96));
const withClutchKinds = (usual, clutch) => ({ ...usual, ...Object.fromEntries(Object.entries(clutch).map(([id, routine]) => [id, { ...routine, name: hiragana(routine.name) }])) });
const withNone = (legends) => ({ none: { name: 'なし', gloss: '' }, ...legends });
export const FORM_CHOICES = {
  pitchLegend: withNone(PITCH_LEGENDS), batLegend: withNone(BAT_LEGENDS),
  setup: SETUPS, kick: KICKS, pitchArm: ARMS, pitchRoutine: withClutchKinds(PITCH_ROUTINES, CLUTCH_PITCH),
  stance: STANCES, hold: HOLDS, method: METHODS, swingPath: PATHS, follow: FINISHES, batRoutine: withClutchKinds(BAT_ROUTINES, CLUTCH_BAT),
};
const notesOf = (choices, plain) => Object.fromEntries(Object.entries(choices).map(([id, { gloss }]) => [id, gloss || plain]));
// 得意と苦手（good・bad）。無いものは、かたよりなし
const traitsOf = (legends) => Object.fromEntries(Object.entries(legends).map(([id, { good, bad }]) => [id, { good, bad }]));
export const FORM_TRAITS = {
  pitchLegend: traitsOf(PITCH_LEGENDS), batLegend: traitsOf(BAT_LEGENDS),
  setup: { tornado: { good: '三振・球の力', bad: '四球・疲れ・走者' } },
  pitchArm: { over: { good: '三振', bad: '四球がやや増える' }, side: { good: '同じ利き手の打者', bad: '逆の利き手の打者' }, under: { good: 'ゴロ・長打を防ぐ', bad: '三振が減る' } },
  stance: {
    open: { good: '三振しにくい', bad: '外角' }, closed: { good: '流し打ち・長打', bad: '内角' }, wide: { good: '三振しにくい', bad: '本塁打が減る' }, narrow: { good: '内角', bad: '外角' },
  },
  method: {
    kannushi: { good: '安打・長打', bad: '速い直球' }, flamingo: { good: '本塁打', bad: '変化球' }, pendulum: { good: '安打', bad: '変化球' }, slide: { good: '変化球', bad: '本塁打が減る' },
    nostep: { good: '変化球', bad: '本塁打が減る' }, hitch: { good: '本塁打', bad: '速い直球' },
  },
  swingPath: {
    upper: { good: '本塁打', bad: '三振が増える' }, down: { good: '三振しにくい', bad: '長打が減る・併殺' }, inside: { good: '流し打ち・内角', bad: '本塁打が少し減る' },
    door: { good: '引っ張りの本塁打', bad: '内角' }, golf: { good: '大きな本塁打', bad: '速い直球・三振' }, chop: { good: '速い直球', bad: '変化球' },
  },
};
export const FORM_NOTES = {
  ...Object.fromEntries(['kick', 'hold', 'follow'].map((key) => [key, notesOf(FORM_CHOICES[key], 'いつもの形')])),
  ...Object.fromEntries(['batRoutine', 'pitchRoutine'].map((key) => [key, notesOf(FORM_CHOICES[key], 'すぐに構える')])),
  ...Object.fromEntries(Object.entries(FORM_TRAITS).map(([key, traits]) => [key, Object.fromEntries(Object.keys(FORM_CHOICES[key]).map((id) => [id, traits[id] ? `得意：${traits[id].good}　苦手：${traits[id].bad}` : key === 'setup' ? FORM_CHOICES.setup[id].gloss : 'かたよりなし']))])),
};

// 欄を1つ変えたときに、選手に付ける設定。伝説ノ型を選ぶと部品がそろい、型を形づくる部品を変えると、型が外れる（振り抜きと所作は、型のまま変えられる）
const LEGENDS = { batLegend: BAT_LEGENDS, pitchLegend: PITCH_LEGENDS };
const SHAPES = { batLegend: ['stance', 'hold', 'method', 'swingPath'], pitchLegend: ['setup', 'kick', 'pitchArm'] };
export function changeForm(key, value) {
  if (LEGENDS[key]) return { [key]: value, ...LEGENDS[key][value]?.parts };
  const legend = Object.keys(SHAPES).find((id) => SHAPES[id].includes(key));
  return { [key]: value, ...(legend ? { [legend]: 'none' } : {}) };
}
