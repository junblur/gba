// 会話の出来事。始まりの「平田との出会い」と、決まった週に起きる「黒田軍曹との初対面」・「ガスパルとの初対面」・「佐伯の写真」・「撃墜された鷲尾を助ける」・「泉水・堰口と一服」・「平田と握り飯」・「早瀬の申し込み」・「同じ釜の飯」・「早瀬の着任」・「北方への転戦命令」・「春に届いた冬服」・「泉水と堰口の稽古」・「平田の稽古」・「ガスパルの特訓」・「鷲尾、四度目の空」・「佐伯の約束」・「黒田軍曹の背中」と、
// たまに起きる「鷲尾と九死一生」・「早瀬と神速」・「平田と漫才」・「食べ物だ！」・「拾い物はなんですか？」・「ヒルがついてるよ」・「煙草欠乏ス」。西方を選ぶと起きる「戦車隊参上！」と、その続きの49・65・72週の話、その結びになる第3戦の前後の話。第4戦の前後の「白手袋のわけ」。
// 任務や休養の結果を閉じたとき（flow.js の closeMissionResult）に、dueEvent が起きるものを選ぶ。
// 途中の出来事は state.event = { id, step, page }。起きた回数は state.eventCounts に、出来事ごとに残す。
import { ABILITY_DEFS } from './abilities.js';
import { FULL_LUCK } from './config.js';
import { leavingFor, succeed } from './akai.js';
import { AKAI_SCENES } from './akai_scenes.js';
import { createHayase, createTeim, createWashio } from './characters.js';
import { MUD_SCENES, RIDE_SCENES, SHIELD_SCENES } from './convoy_scenes.js';
import { BARE_SCENES, GLOVE_SCENES, INVITE_SCENES } from './guard_scenes.js';
import { FEAST_SCENES } from './feast_scenes.js';
import { FIND_SCENES } from './find_scenes.js';
import { FOOD_SCENES } from './food_scenes.js';
import { GASPAR_POWER_SCENES } from './gaspar_scenes.js';
import { addItem, ITEM_DEFS } from './items.js';
import { LEECH_SCENES } from './leech_scenes.js';
import { bringIn } from './lineup.js';
import { NICOTINE_SCENES } from './nicotine_scenes.js';
import { BUDDY_SCENES } from './buddy_scenes.js';
import { PAIR_SCENES } from './pair_scenes.js';
import { CAPTAIN_SCENES } from './kuroda_scenes.js';
import { ALARM_SCENES, CLOCK_SCENES, SIREN_SCENES } from './raid_scenes.js';
import { BRIDGE_SCENES, MINUTES_SCENES, SUMMONS_SCENES } from './bridge_scenes.js';
import { MUSTER_SCENES, RELEASE_SCENES, ROLLCALL_SCENES } from './final_scenes.js';
import { FAMILY_SCENES } from './saeki_scenes.js';
import { MARCH_SCENES, SNOW_SCENES, THAW_SCENES } from './snow_scenes.js';
import { TANK_SCENES } from './tank_scenes.js';
import { ROAST_SCENES, TRUTH_SCENES } from './tanker_scenes.js';
import { WINGS_SCENES } from './washio_scenes.js';
import { TALK_VERSIONS } from './talk_versions.js';
import { TEIM_SCENES } from './teim_scenes.js';
import { ROYAL_MATCH_SCHEDULE } from './royal_match.js';

export const INTRO = 'intro'; // 平田との出会い。入隊届を出した直後に、1回だけ
const KURODA = 'kuroda'; // 黒田軍曹との初対面
export const KURODA_WEEKS = { from: 2, to: 15 }; // 最初の任務か休養のあとに、必ず起きる。途中のセーブでも、最初の試合（16週）までに起きる
const GASPAR = 'gaspar'; // ガスパルとの初対面
export const GASPAR_WEEKS = { from: 3, to: 15 }; // 黒田軍曹の次の週に、必ず起きる
const SAEKI = 'saeki'; // 佐伯が落とした写真を拾う、初対面
export const SAEKI_WEEKS = { from: 5, to: 15 }; // 最初の4週間の任務から戻り、次の任務へ出る前。必ず起きる
const BOND = 'bond'; // 平田と握り飯を分け合い、仲を深める
export const BOND_WEEKS = { from: 10, to: 15 }; // 最初の試合（16週）までに、必ず起きる
const HAYASE = 'hayase'; // 補給先で早瀬に申し込まれ、最初の試合になる
const TRADE = 'trade'; // 補充兵と入れ替わりで、早瀬が自軍に入る
const FEAST = 'feast'; // 同じ釜の飯。第1戦のすぐあと
const MARCH = 'march'; // 北方への転戦命令。第2戦の相手がいる北方へ、必ず移る
export const MARCH_WEEKS = { from: 36, to: 39 }; // ふつうは36週。4週間の派遣が、第2戦（40週）でちょうど終わる
const SNOW = 'snow'; // 春に届いた冬服。第2戦の直前
const THAW = 'thaw'; // その続き。第2戦のすぐあと
export const TRADE_WEEKS = { from: 20, to: 39 }; // 第1戦（16週）の少しあとから、第2戦（40週）の前まで。必ず起きる
const WASHIO = 'washio';
// 1〜3回目が起きる週。最初の試合（16週）に間に合い、まだ呪い島へ渡れない12週までに収める
export const WASHIO_WEEKS = [4, 8, 12];
const TANK = 'tank'; // 戦車隊参上！ 序盤に西方を選んだ人だけが見られる、3回続きの話
export const TANK_WEEKS = { from: 7, to: 35 }; // 出会いの話が終わってから、北方への転戦命令（36週）の前まで。見なかった分は、そのまま終わる
const MUD = 'mud'; // 轟の5台目。補給隊に道をゆずって、泥に沈む
export const MUD_WEEKS = { from: 49, to: 64 }; // ふつうは49週。呪い島にいた人は、出たあとに起きる
const SHIELD = 'shield'; // 6台目。砲撃から補給隊をかばう
export const SHIELD_WEEKS = { from: 65, to: 71 };
const RIDE = 'ride'; // 7台目。西方への転戦命令。第3戦が開かれる西方へ、必ず移る
export const RIDE_WEEKS = { from: 72, to: 75 }; // ふつうは72週。4週間の派遣が、第3戦（76週）でちょうど終わる
const ROAST = 'roast'; // 鬼頭が轟を笑い飛ばす。第3戦の直前
const TRUTH = 'truth'; // 鬼頭が本音を明かす。第3戦のすぐあと
const INVITE = 'invite'; // 司令本部からの招待状。第4戦の4週前
export const INVITE_WEEKS = { from: 100, to: 103 };
const GLOVE = 'glove'; // 御影少尉が、握手を断る。第4戦の直前
const BARE = 'bare'; // 白手袋のわけを明かす。第4戦のすぐあと
export const MIKAGE = 'mikage';
const IS_MIKAGE_DRAWN = Object.hasOwn(TALK_VERSIONS, MIKAGE); // 会話の立ち絵（img/talk/mikage.png）がなければ、第4戦の話を起こさない
const ALARM = 'alarm'; // 南方への転戦命令。大空襲の前の週に、必ず移る
export const RAID_WEEK = 150;
const RAID = 'raid'; // 大空襲。会話ではなく、爆撃が2回続く（flow.js の startRaid）。終わった印だけを eventCounts に残す
const SIREN = 'siren'; // 大空襲の直前の会話
const CLOCK = 'clock'; // 大空襲のすぐあとの会話
const SUMMONS = 'summons'; // 黒鉄大隊との試合のため、南方への転戦命令。黒田が「行きたくない」と言う
export const SUMMONS_WEEKS = { from: 152, to: 155 }; // ふつうは152週。4週間の派遣が、第5戦（156週）でちょうど終わる
const BRIDGE = 'bridge'; // 三分の橋。第5戦の直前
const MINUTES = 'minutes'; // 氷室の手帳のわけを明かす。第5戦のすぐあと
const RELEASE = 'release'; // 最後の命令。「試合を終えたら、任を解く」。最終戦の4週前
export const RELEASE_WEEKS = { from: 196, to: 199 };
const MUSTER = 'muster'; // これまでの宿敵が応援に来る。最終戦の直前
export const ROLLCALL = 'rollcall'; // 全員、いるか。最終戦のすぐあと、終幕の前
const IS_SELECT_DRAWN = ['shishidou', 'amagi'].every((id) => Object.hasOwn(TALK_VERSIONS, id)); // 獅子堂と天城の立ち絵ができるまでは、最終戦の話を起こさない
export const HIMURO = 'himuro';
const IS_HIMURO_DRAWN = Object.hasOwn(TALK_VERSIONS, HIMURO); // 会話の立ち絵（img/talk/himuro.png）ができるまでは、大空襲の前後の会話と、第5戦の話を起こさない
const GAP_WEEKS = 4; // 途中のセーブで週を過ぎていても、続けては起こさない
const MAX_FOOD = 100;
const MAX_MORALE = 100;
const SMOKE = 'smoke'; // 泉水・堰口と一服
export const SMOKE_WEEKS = { from: 6, to: 15 }; // 1回目。最初の試合（16週）までに、必ず起きる
export const SMOKE_AGAIN_CHANCE = 0.1; // 2回目。任務や休養が1回終わるごとの確率
export const SMOKE_ABILITY_CHANCE = 0.1; // 一服で、能力も覚える確率
const RESOLVE = 'resolve'; // 鷲尾と九死一生
export const RESOLVE_CHANCE = 0.05; // 任務や休養が1回終わるごとの確率
const DASH = 'dash'; // 早瀬と神速。1・2回目は走る稽古で、必ず起きる。3回目に覚える
const DASH_LAST_WEEKS = [TRADE_WEEKS.to - 1, TRADE_WEEKS.to]; // 早瀬の着任が遅れたとき、間をあけずに1・2回目を起こす週。第2戦に間に合わせる
export const DASH_ABILITY_CHANCE = 0.05; // 3回目。任務や休養が1回終わるごとの確率
const DASH_ABILITY = 'shinsoku';
const MANZAI = 'manzai'; // 平田と漫才。大ウケするか、だだすべりするかは運しだい
const MANZAI_AUDIENCE = [KURODA, SAEKI, GASPAR]; // 1〜3回目に見せる相手
const MANZAI_FROM_WEEK = 7;
export const MANZAI_CHANCE = 0.2; // 任務や休養が1回終わるごとの確率
export const MANZAI_HIT_CHANCE = 0.5; // 大ウケする確率
const PAIR = 'pair'; // 泉水と堰口の稽古。2人そろって強くなる
const BUDDY = 'buddy'; // 平田の稽古
const POWER = 'power'; // ガスパルの特訓
const WINGS = 'wings'; // 鷲尾、四度目の空
const FAMILY = 'family'; // 佐伯の約束
const CAPTAIN = 'captain'; // 黒田軍曹の背中
// 隊員が強くなる、3回続きの話。1・2回目は必ず起きて能力値が上がり、3回目に能力を覚える
export const TRAININGS = {
  [PAIR]: { scenes: PAIR_SCENES, fromWeek: 41 }, // 第2戦（40週）のあと
  [BUDDY]: { scenes: BUDDY_SCENES, fromWeek: 57 }, // 第2戦と第3戦（76週）の、まん中あたり
  [POWER]: { scenes: GASPAR_POWER_SCENES, fromWeek: 77 }, // 第3戦（76週）のあと
  [WINGS]: { scenes: WINGS_SCENES, fromWeek: 90 }, // 第3戦と第4戦（104週）の、まん中あたり
  [FAMILY]: { scenes: FAMILY_SCENES, fromWeek: 105 }, // 第4戦（104週）のあと
  [CAPTAIN]: { scenes: CAPTAIN_SCENES, fromWeek: 129 }, // 第4戦と第5戦（156週）の、まん中あたり
};
const TRAINING_SURE_TIMES = 2;
export const TRAINING_ABILITY_CHANCE = 0.05; // 3回目。任務や休養が1回終わるごとの確率
const TEIM = 'teim'; // テイムとの出会い。西方だけで起き、3回目で部隊に入る
const TEIM_FROM_WEEK = 7;
export const TEIM_CHANCE = 0.1; // 任務や休養が1回終わるごとの確率
const IS_TEIM_DRAWN = Object.hasOwn(TALK_VERSIONS, TEIM); // 会話の立ち絵（img/talk/teim.png）ができるまでは、起こさない
const JOINERS = { [WASHIO]: createWashio, [TEIM]: createTeim }; // reward の joins に書く名前と、入る隊員
const AKAI = 'akai'; // 赤井三兄弟。1〜3回目に1人ずつ補充兵と入れ替わり、4回目に勢ぞろいする
const AKAI_FROM_WEEK = ROYAL_MATCH_SCHEDULE[0].week + 1; // ベンチの補充兵がそろう、第1戦のあと
export const AKAI_CHANCE = 0.1; // 任務や休養が1回終わるごとの確率
const AKAI_BROTHERS = ['akai_1', 'akai_2', 'akai_3'];
const IS_AKAI_DRAWN = AKAI_BROTHERS.every((id) => Object.hasOwn(TALK_VERSIONS, id));
const FOOD = 'food'; // 食べ物だ！ 何度でも起き、見つかるものは毎回変わる
export const FOOD_CHANCE = 0.1; // 任務や休養が1回終わるごとの確率
const FIND = 'find'; // 拾い物はなんですか？ これも何度でも起きる
export const FIND_CHANCE = 0.1; // 任務や休養が1回終わるごとの確率
const LEECH = 'leech'; // ヒルがついてるよ。これも何度でも起きる
export const LEECH_CHANCE = 0.1; // 任務や休養が1回終わるごとの確率
const NICOTINE = 'nicotine'; // 煙草欠乏ス。泉水と堰口が中心。これも何度でも起きる
export const NICOTINE_CHANCE = 0.1; // 任務や休養が1回終わるごとの確率
// 何度でも起き、中身が毎回変わる出来事。lastFlag: 前に出た話の番号を残す eventFlags の名前
const REPEATABLES = {
  [FOOD]: { scenes: FOOD_SCENES, chance: FOOD_CHANCE, lastFlag: 'lastFood' },
  [FIND]: { scenes: FIND_SCENES, chance: FIND_CHANCE, lastFlag: 'lastFind' },
  [LEECH]: { scenes: LEECH_SCENES, chance: LEECH_CHANCE, lastFlag: 'lastLeech' },
  [NICOTINE]: { scenes: NICOTINE_SCENES, chance: NICOTINE_CHANCE, lastFlag: 'lastNicotine' },
};
const REPEAT_FROM_WEEK = 7;
// 終わったあと、次の話まで4週以上あける出来事。値は、あける相手
const GAP_BEFORE = { [WASHIO]: WASHIO, [TANK]: TANK, [SMOKE]: SMOKE, [TRADE]: DASH, [DASH]: DASH, [MANZAI]: MANZAI, [PAIR]: PAIR, [BUDDY]: BUDDY, [POWER]: POWER, [WINGS]: WINGS, [FAMILY]: FAMILY, [CAPTAIN]: CAPTAIN, [TEIM]: TEIM, [AKAI]: AKAI, [FOOD]: FOOD, [FIND]: FIND, [LEECH]: LEECH, [NICOTINE]: NICOTINE };
const MAX_STAMINA = 100;
const MAX_STAT = 100; // 隊員の能力値の上限
const MIN_STAMINA = 1; // 会話で体力が減っても、力尽きることはない

// 会話の場面。pages は上から順に見せ、最後に reward（もらえるもの）を見せる。
// who: 話す人（なければ地の文）／put: 立つ場所／face: 表情／move: 'jump' は大きく跳ねる
// lit: 煙草をくわえている人（変わるページにだけ、全員分を書く）
// looks: 途中で姿が変わる人と、その絵（img/talk/ の名前）
// sign: 出したままにする部隊の看板の文字／place: 戦線とは別の景色の名前（場面ごと）
// tank: 奥に見える轟の戦車（変わるページにだけ書く。whole は無事、mud は泥に沈んだ姿、wreck は壊れた姿）
// photo: 佐伯の写真がある所（変わるページにだけ書く。null でしまう）
// outcomes: 結果が2つに分かれる話（hit と miss）。pages のあとに続けて見せる。どちらになるかは hitChance で始めに決める
// outcomeOf: それまでの進み方（state）で結果を選ぶ話
// put と face は、変わる人だけを書く。場所と表情の名前は ui_event.js の SPOTS と FACES
export const WASHIO_SCENES = [
  {
    pages: [
      { put: { hero: 'stand' }, text: '煙を上げて、<em>戦闘機</em>が落ちてきた。操縦席に人がいる！' },
      { who: 'hirata', put: { hirata: 'near' }, face: { hirata: 'shock' }, move: 'jump', text: 'まだ動いてるッス！ 引っ張り出すッスよ！' },
      { who: 'washio', put: { washio: 'far', hirata: 'back' }, face: { washio: 'shock', hirata: 'base' }, text: '……生きてる？ おい、俺はまだ<em>生きてる</em>のか！？' },
      { who: 'hero', put: { hero: 'near' }, face: { hero: 'smirk' }, text: '生きてるさ。立てるか？' },
      { who: 'washio', put: { washio: 'stand', hero: 'stand' }, face: { washio: 'base', hero: 'base' }, text: '海軍の<em>鷲尾</em>だ。礼に、焼け残った糧食を持っていけ。' },
    ],
    reward: { food: 15, face: { washio: 'smirk', hirata: 'smirk', hero: 'smirk' }, text: '<em>鷲尾</em>を助けた！ 食糧 +15' },
  },
  {
    pages: [
      { put: { hero: 'stand', washio: 'far' }, face: { washio: 'smirk' }, text: 'また煙だ。近づくと、見覚えのある顔が手を振っている。' },
      { who: 'hirata', put: { hirata: 'near' }, face: { hirata: 'shock', hero: 'shock' }, move: 'jump', text: 'あの人、<em>また落ちてる</em>ッスよ！？' },
      { who: 'washio', put: { washio: 'stand', hirata: 'back' }, face: { hirata: 'base', hero: 'base' }, text: 'よう、また会ったな。上は『機体を失くすな』とさ。俺の<em>命</em>の話は、出なかったよ。' },
      { who: 'hero', put: { hero: 'near' }, text: 'ひどい話だ。……よく生きてたな。' },
      { who: 'washio', put: { washio: 'near', hero: 'stand' }, face: { washio: 'base' }, text: '二度落ちて、二度助かった。この<em>運</em>、少し分けてやる。' },
    ],
    reward: { luck: 1, put: { washio: 'stand' }, face: { washio: 'smirk', hirata: 'smirk', hero: 'smirk' }, text: '<em>鷲尾</em>を助けた！ ツキ +1' },
  },
  {
    pages: [
      { put: { hero: 'stand' }, text: '三度目の<em>墜落</em>。煙の上がる方へ、急いで駆けつけた。' },
      { who: 'hirata', put: { hirata: 'near' }, face: { hirata: 'shock' }, move: 'jump', text: 'あの飛行機、<em>鷲尾</em>さんッスよ！ また落ちたッス！' },
      { who: 'washio', put: { washio: 'far', hirata: 'back' }, face: { washio: 'cry', hero: 'shock', hirata: 'base' }, text: '……隊の連中は、誰も帰ってこなかった。書類じゃ、俺ももう<em>戦死</em>だとよ。' },
      { who: 'hero', put: { hero: 'near' }, face: { hero: 'smirk' }, text: '行く当てがないなら、<em>うちの隊</em>に来い。' },
      { who: 'washio', put: { washio: 'stand', hero: 'stand' }, face: { washio: 'smirk' }, text: '死人に帰る隊はない、か。三度も拾ってくれた所で生きるのも、悪くないな。' },
      { who: 'hirata', put: { hirata: 'near' }, face: { hirata: 'smirk', hero: 'base' }, text: '人手が増えるのは大歓迎でありますよ！' },
      { who: 'washio', put: { washio: 'near', hirata: 'back', hero: 'back' }, face: { washio: 'kiai', hirata: 'shock', hero: 'shock' }, move: 'jump', text: '<em>海軍航空兵、鷲尾</em>！ 今日から世話になる！' },
    ],
    reward: { joins: WASHIO, put: { washio: 'stand', hero: 'stand' }, face: { washio: 'smirk', hirata: 'smirk', hero: 'smirk' }, text: '<em>鷲尾</em>（外野手）が部隊に加わった！' },
  },
];

// 鷲尾が部隊に入ったあとの話。主人公が「九死一生」を覚える
export const RESOLVE_SCENES = [
  {
    pages: [
      { put: { hero: 'stand', washio: 'far' }, text: '任務の帰り道。<em>鷲尾</em>が立ち止まって、空を見上げている。' },
      { who: 'hero', put: { hero: 'near' }, text: 'どうした。空が恋しいか。' },
      { who: 'washio', put: { washio: 'stand' }, text: 'いや。三度落ちて、なぜ<em>俺だけ</em>生きてるのか、考えてた。' },
      { who: 'hero', text: '……答えは出たか？' },
      { who: 'washio', face: { washio: 'smirk' }, text: 'さあな。ただ、落ちるたびに『<em>まだだ</em>』と思った。それだけだ。' },
      { who: 'washio', put: { washio: 'near', hero: 'stand' }, face: { washio: 'kiai', hero: 'shock' }, move: 'jump', text: '野球も同じだろ。<em>もう動けない</em>と思ってからの、一球だ！' },
      { who: 'hero', put: { hero: 'near', washio: 'stand' }, face: { hero: 'kiai', washio: 'smirk' }, text: '……ああ。まだ、<em>降りる</em>わけにはいかないな。' },
    ],
    reward: { ability: 'shihei', put: { hero: 'stand' }, face: { hero: 'smirk' }, text: '「<em>九死一生</em>」を覚えた！ 力尽きる爆撃を、1度だけ耐える' },
  },
];

const SMOKE_REWARD = { morale: 5, luck: 1, text: '三人で<em>一服</em>した。 士気 +5／ツキ +1' };
const SMOKE_BONUS = { ability: 'shien', text: '煙の向こうで、呼吸が整った。「<em>紫煙一服</em>」を覚えた！' };

// 泉水・堰口と一服する。1回目は2人の愚痴に居合わせ、2回目は向こうから誘われる。
// bonus は、能力も覚えたときだけ、reward のあとに見せる
export const SMOKE_SCENES = [
  {
    pages: [
      { put: { hero: 'back', unique_pitcher: 'stand', unique_shortstop: 'stand' }, face: { unique_pitcher: 'smirk' }, lit: ['unique_pitcher', 'unique_shortstop'], text: '物陰から、煙と話し声が流れてくる。<em>泉水</em>と<em>堰口</em>だ。' },
      { who: 'unique_shortstop', text: '『戦争は<em>もうすぐ終わる</em>』って、ここへ来る前から聞いてるんすけど。' },
      { who: 'unique_pitcher', text: 'ええ。その『もうすぐ』が、ずいぶん<em>長い</em>んですよ。' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'smirk' }, text: '弾も米も足りないのに、<em>書類</em>だけは山ほど来るんすよ。' },
      { who: 'unique_pitcher', text: '紙で腹がふくれるなら、うちの隊は<em>満腹</em>ですよ。' },
      { who: 'hero', put: { hero: 'stand' }, face: { hero: 'smirk' }, text: '……<em>面白い話</em>をしてるな。' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'shock' }, move: 'jump', text: '何言ってんすか！ 今のは<em>天気</em>の話っすよ！' },
      { who: 'unique_pitcher', text: '<em>汗</em>、すごいですよ。……聞いたからには仲間です。一本どうぞ。' },
      { who: 'hero', put: { hero: 'near' }, face: { unique_shortstop: 'base' }, lit: ['hero', 'unique_pitcher', 'unique_shortstop'], text: 'もらおう。<em>天気</em>の話なら、俺にも山ほどある。' },
    ],
    reward: SMOKE_REWARD,
    bonus: SMOKE_BONUS,
  },
  {
    pages: [
      { put: { hero: 'stand', unique_pitcher: 'stand', unique_shortstop: 'stand' }, face: { unique_pitcher: 'smirk' }, lit: ['unique_pitcher'], text: '任務のあと。物陰で、<em>泉水</em>と<em>堰口</em>がひと休みしている。' },
      { who: 'unique_pitcher', text: 'あ、いいところに。<em>一本</em>、どうです？ 軍曹には内緒ですよ。' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'shock' }, move: 'jump', text: '内緒って、声でかいっすよ！ ……ほら、<em>遠慮なく</em>どうぞ。' },
      { who: 'hero', put: { hero: 'near' }, face: { hero: 'smirk', unique_shortstop: 'base' }, lit: ['hero', 'unique_pitcher', 'unique_shortstop'], text: '悪いな。<em>火</em>、借りるぞ。' },
      { who: 'unique_shortstop', put: { hero: 'stand' }, face: { unique_shortstop: 'smirk' }, text: 'はぁ……。やっと<em>冷や汗</em>が引いたっす。' },
      { who: 'unique_pitcher', text: '明日のことは、明日考えましょう。……<em>朝</em>は、苦手ですけど。' },
      { who: 'hero', text: '試合が終わったら、また<em>三人</em>で吸おう。' },
    ],
    reward: SMOKE_REWARD,
    bonus: SMOKE_BONUS,
  },
];

// ゲームの始まり。平田と出会い、部隊の名前を知って、最初の任務へ向かう
export const INTRO_SCENES = [
  {
    place: 'depot',
    pages: [
      { put: { hero: 'back', hirata: 'away' }, text: '一枚の<em>召集令状</em>を手に、たどり着いたのは、前線近くの補給基地。' },
      { who: 'hero', put: { hero: 'stand' }, text: '……ここで合ってるのか？ 誰も出てこないぞ。' },
      { who: 'hirata', put: { hirata: 'meet' }, face: { hirata: 'shock', hero: 'shock' }, move: 'jump', text: 'あーっ！ <em>新入りさん</em>ッスね！？ 待ってたッスよ！' },
      { who: 'hirata', face: { hirata: 'smirk', hero: 'base' }, text: '自分は二等兵の<em>平田</em>であります！ 下っ端どうし、仲良くするッス！' },
      { who: 'hero', put: { hero: 'near' }, text: 'ああ、よろしく。……で、ここは<em>何の部隊</em>なんだ？' },
      { who: 'hirata', put: { hero: 'stand' }, face: { hirata: 'kiai' }, move: 'jump', text: 'よくぞ聞いてくれたッス！ <em>うちの部隊にようこそッス！</em>' },
      { who: 'hirata', face: { hero: 'shock' }, sign: '第一補給隊', text: 'その名も、<em>第一補給隊</em>ッス！' },
      { who: 'hero', face: { hero: 'base', hirata: 'smirk' }, text: '補給隊……。鉄砲より<em>米俵</em>をかつぐ隊か。' },
      { who: 'hirata', text: '米も弾も運ぶッス。それと、うちは<em>野球</em>もやるッスよ！' },
      { who: 'hero', face: { hero: 'shock' }, move: 'jump', text: '……<em>野球</em>？' },
      { who: 'hirata', text: '司令官の前で戦う<em>御前試合</em>ッス。最初の試合は、第16週でありますよ！' },
      { who: 'hirata', put: { hirata: 'close' }, face: { hirata: 'shock', hero: 'base' }, text: 'おっと、<em>黒田軍曹</em>が呼んでるッス。さっそく任務ッスよ！' },
      { who: 'hero', put: { hero: 'near' }, face: { hero: 'kiai', hirata: 'smirk' }, text: '着いたその日にか。……よし、<em>行こう</em>！' },
    ],
    reward: { luck: 1, face: { hero: 'smirk' }, text: '相棒の<em>平田</em>と出会った！ ツキ +1' },
  },
];

// 部隊にいるガスパルを、平田が主人公に引き合わせる。平田は慣れていて、動揺するのは主人公だけ。
// ガスパルのせりふは、カタカナの短い言葉にする
export const KURODA_SCENES = [
  {
    place: 'depot',
    pages: [
      { put: { hero: 'back', hirata: 'near' }, face: { hirata: 'shock' }, text: '基地へ戻ると、平田が急に<em>背筋</em>を伸ばした。' },
      { who: 'hirata', put: { hero: 'stand', kuroda: 'far' }, text: 'き、来たッス！ うちの隊長、<em>黒田軍曹</em>ッスよ！' },
      { who: 'kuroda', put: { kuroda: 'stand' }, text: 'お前が新入りか。……<em>足は二本</em>、ついているな。' },
      { who: 'hero', face: { hero: 'shock' }, move: 'jump', text: 'は？ ……はい、<em>二本</em>あります！' },
      { who: 'kuroda', text: 'ならいい。先月の新入りは、三日で<em>病院送り</em>だ。' },
      { who: 'hirata', face: { hirata: 'cry' }, text: '（顔も話も<em>こわい</em>ッスけど、いつもこうなんスよ……）' },
      { who: 'kuroda', face: { kuroda: 'kiai', hirata: 'shock' }, move: 'jump', text: '<em>聞こえているぞ、平田！</em>' },
      { who: 'kuroda', face: { kuroda: 'base', hero: 'base' }, text: '上は『弾を運べ』としか言わん。だが、俺の命令は<em>一つ</em>だ。' },
      { who: 'kuroda', put: { kuroda: 'near' }, text: '<em>生きて戻れ</em>。荷は捨てても、また運べばいい。' },
      { who: 'hero', face: { hero: 'smirk', hirata: 'base' }, text: '……了解。<em>必ず</em>戻ります。' },
      { who: 'kuroda', put: { kuroda: 'stand' }, text: 'うむ。では、本題だ。……お前、<em>野球</em>はできるか？' },
      { who: 'hero', face: { hero: 'shock' }, move: 'jump', text: 'そっちが<em>本題</em>ですか！？' },
      { who: 'hirata', face: { hirata: 'smirk' }, text: '軍曹は、うちの<em>捕手</em>なんスよ。鬼みたいにうまいッス！' },
      { who: 'kuroda', face: { kuroda: 'smirk' }, text: '明日から走り込みだ。今夜は、<em>腹いっぱい</em>食っておけ。' },
    ],
    reward: { morale: 5, face: { hero: 'smirk' }, text: '隊長の<em>黒田軍曹</em>と出会った！ 士気 +5' },
  },
];

export const GASPAR_SCENES = [
  {
    place: 'depot',
    pages: [
      { put: { hero: 'back', hirata: 'back', gaspar: 'far' }, face: { gaspar: 'smirk' }, text: '基地へ戻ると、見慣れない<em>大きな帽子</em>の男が、米俵を運んでいた。' },
      { who: 'hirata', put: { hero: 'stand', hirata: 'near' }, face: { hirata: 'smirk' }, text: 'あ、紹介がまだだったッスね。うちの<em>ガスパル</em>ッス！' },
      { who: 'gaspar', put: { gaspar: 'stand' }, face: { gaspar: 'base' }, text: 'ハジメマシテ！ ワタシ、<em>ガスパル</em>。ニモツ ハコブ、トクイ デス！' },
      { who: 'hero', face: { hero: 'shock' }, move: 'jump', text: '……か、<em>カタコト</em>！？' },
      { who: 'hirata', face: { hirata: 'base' }, text: 'どうかしたッスか？ いつも<em>こんな感じ</em>ッスよ。' },
      { who: 'hero', text: 'いや、どこから来たんだ。その帽子、うちの<em>支給品</em>じゃないだろ。' },
      { who: 'gaspar', face: { gaspar: 'smirk' }, text: 'ボウシ、<em>オキニイリ</em>。アメモ ヒザシモ、ヘッチャラ デス。' },
      { who: 'hero', face: { hero: 'base' }, text: '……<em>答え</em>になってないぞ。平田、お前は気にならないのか？' },
      { who: 'hirata', face: { hirata: 'smirk' }, text: '気になるのは、最初の三日だけッス。米俵を<em>三つ</em>かつぐ、頼れる人ッスよ！' },
      { who: 'gaspar', put: { gaspar: 'near', hirata: 'back' }, face: { gaspar: 'kiai', hirata: 'smirk', hero: 'shock' }, move: 'jump', text: '<em>ヤキュウ</em>モ スキ！ タマ、トオクヘ トバシマス！' },
      { who: 'hero', face: { hero: 'base' }, text: '……もしかして、気にしてる<em>俺のほう</em>がおかしいのか？' },
      { who: 'gaspar', put: { gaspar: 'stand' }, face: { gaspar: 'smirk' }, text: 'シンパイ ナイ。ワタシタチ、モウ <em>ナカマ</em> デス。' },
      { who: 'hero', put: { hero: 'near', hirata: 'near' }, face: { hero: 'smirk' }, text: '……まあ、いいか。<em>二人とも</em>、よろしく頼む。' },
      { who: 'hirata', put: { hero: 'stand' }, face: { hirata: 'shock' }, move: 'jump', text: 'ヨロシク デスッス！ ……あれ、<em>うつった</em>ッス！？' },
    ],
    reward: { luck: 1, face: { hirata: 'smirk' }, text: '<em>ガスパル</em>と打ち解けた！ ツキ +1' },
  },
];

// 最初の試合の直前。補給を届けた先が、対戦相手の第二遊撃隊。早瀬の設定は rivals.js
export const HAYASE_SCENES = [
  {
    pages: [
      { put: { hero: 'back', hirata: 'back' }, text: '補給品を背負って歩くこと半日。ようやく<em>届け先の陣地</em>に着いた。' },
      { who: 'hirata', put: { hirata: 'near' }, text: 'ここッスね。……あれ、誰か<em>すごい速さ</em>で走ってくるッスよ？' },
      { who: 'hayase', put: { hayase: 'stand', hero: 'stand' }, face: { hayase: 'kiai' }, move: 'jump', sign: '第二遊撃隊', text: 'お待ちしておりました！ <em>早瀬伍長</em>であります！' },
      { who: 'hero', text: '第一補給隊だ。米と缶詰、それに<em>薬</em>を届けに来た。' },
      { who: 'hayase', face: { hayase: 'cry' }, text: '米……！ 三日ぶりに、<em>腹いっぱい</em>食えます……！' },
      { who: 'hirata', face: { hirata: 'smirk' }, text: '泣くほどッスか。……おや、荷の底に<em>バットと球</em>もあるッス。' },
      { who: 'hayase', put: { hayase: 'near' }, face: { hayase: 'shock' }, move: 'jump', text: '頼んでいた<em>野球道具</em>！ 本当に届くとは！' },
      { who: 'hayase', face: { hayase: 'kiai' }, text: '補給隊の皆さん！ 自分たちと<em>一試合</em>、お願いできませんか！' },
      { who: 'hero', face: { hero: 'shock' }, move: 'jump', text: '試合！？ 俺たちは、荷物を<em>届けに来ただけ</em>だぞ。' },
      { who: 'hayase', put: { hayase: 'stand' }, face: { hayase: 'smirk' }, text: '自分は隊で<em>「韋駄天」</em>と呼ばれております。足では負けませんよ！' },
      { who: 'hirata', face: { hirata: 'kiai' }, move: 'jump', text: '毎日荷物をかつぐ<em>足腰</em>を、なめてもらっちゃ困るッス！' },
      { who: 'hero', face: { hero: 'base' }, text: '平田、勝手に……。いや、<em>野球</em>か。みんな、やりたいだろうな。' },
      { who: 'hayase', text: '司令官殿も観に来られます。戦のことは忘れて、<em>いい試合</em>を！' },
      { who: 'hero', face: { hero: 'smirk', hirata: 'smirk' }, text: 'ああ、受けて立つ。<em>手加減</em>はしないぞ！' },
    ],
    reward: { morale: 5, face: { hayase: 'smirk' }, text: '部隊が<em>沸き立った</em>！ 士気 +5' },
  },
];

// 補充兵は去り、早瀬が来る。hayase_own は、襟章を自軍の赤に替えた早瀬
export const TRADE_SCENES = [
  {
    place: 'depot',
    pages: [
      { put: { hero: 'stand', hirata: 'near', recruit: 'stand' }, text: 'あの試合からしばらくして、部隊に<em>一枚の辞令</em>が届いた。' },
      { who: 'hirata', text: 'うちの<em>補充兵</em>が、飯炊きの腕を見こまれて第二遊撃隊に移るッス。' },
      { who: 'recruit', face: { recruit: 'kiai' }, text: '向こうでも、腹いっぱい<em>米</em>を食わせてやります！' },
      { who: 'hero', text: '頼もしいな。……<em>達者</em>でな。' },
      { who: 'recruit', face: { recruit: 'cry' }, text: '<em>お世話</em>になりました……！' },
      { put: { recruit: 'off' }, face: { hirata: 'cry' }, text: '補充兵は、何度も振り返りながら<em>去っていった</em>。' },
      { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: '……ぐすっ。で、代わりの人が……あれ、もう<em>土煙</em>が見えるッス！' },
      { who: 'hayase_own', put: { hayase_own: 'near' }, face: { hayase_own: 'kiai' }, move: 'jump', text: '早瀬伍長、<em>ただいま着任</em>しました！ 走ってまいりました！' },
      { who: 'hero', face: { hero: 'shock' }, move: 'jump', text: 'お前か！ 向こうの陣地から、<em>ここまで走って</em>！？' },
      { who: 'hayase_own', put: { hayase_own: 'stand' }, face: { hayase_own: 'smirk' }, text: 'あの試合が忘れられず、<em>自分から</em>志願いたしました！' },
      { who: 'hirata', face: { hirata: 'smirk' }, text: '物好きッスねえ。うちは<em>荷物運び</em>ばっかりッスよ？' },
      { who: 'hayase_own', face: { hayase_own: 'base', hero: 'base' }, text: '米の恩があります。今度は<em>自分が運ぶ番</em>であります！' },
      { who: 'hayase_own', face: { hayase_own: 'smirk' }, text: '襟章も、ほら。もう<em>皆さんと同じ赤</em>であります！' },
      { who: 'hero', face: { hero: 'smirk' }, text: 'よし。その足、<em>頼りにしてる</em>ぞ、早瀬！' },
    ],
    reward: { trades: true, face: { hayase_own: 'smirk' }, text: '補充兵と入れ替わりで、<em>早瀬</em>（内野手）が部隊に加わった！' },
  },
];

// 早瀬が部隊に入ったあとの話。3回目で、主人公が「神速」を覚える。早瀬も、毎回少しずつ強くなる
export const DASH_SCENES = [
  {
    pages: [
      { put: { hero: 'stand' }, text: '夜明け前。誰かの<em>足音</em>が、陣地のまわりを回っている。' },
      { who: 'hayase_own', put: { hayase_own: 'near' }, face: { hayase_own: 'kiai', hero: 'shock' }, move: 'jump', text: 'おはようございます！ ただいま<em>二十周目</em>であります！' },
      { who: 'hero', put: { hayase_own: 'stand' }, face: { hero: 'base', hayase_own: 'base' }, text: '朝から元気だな。……よし、<em>俺も走る</em>。' },
      { put: { hero: 'near', hayase_own: 'off' }, face: { hero: 'kiai' }, move: 'jump', text: '並んで駆け出した。が、早瀬の背中は<em>あっという間</em>に消えた。' },
      { who: 'hayase_own', put: { hero: 'stand', hayase_own: 'near' }, face: { hero: 'cry', hayase_own: 'smirk' }, text: '一周して、<em>追いつきました</em>！ さあ、もう一周であります！' },
      { who: 'hero', text: 'ま、待て……。息が……。' },
    ],
    reward: { morale: 5, grows: { id: HAYASE, stats: { speed: 4 } }, put: { hayase_own: 'stand' }, face: { hero: 'smirk' }, text: '朝まで<em>走りこんだ</em>！ 士気 +5<br>早瀬の走力 +4' },
  },
  {
    pages: [
      { put: { hero: 'stand', hayase_own: 'stand' }, text: '今朝も、早瀬と<em>走りこみ</em>だ。' },
      { who: 'hero', text: '今日は、背中が見えてる時間が<em>少し長かった</em>ぞ。' },
      { who: 'hayase_own', face: { hayase_own: 'smirk' }, text: 'お見事です！ では、伝令の<em>奥の手</em>をお教えします。' },
      { who: 'hayase_own', put: { hayase_own: 'near' }, face: { hayase_own: 'kiai' }, move: 'jump', text: '速さは足ではなく、<em>最初の一歩</em>で決まるのであります！' },
      { who: 'hero', face: { hero: 'shock' }, text: '最初の、一歩……。<em>盗塁</em>と同じか！' },
      { who: 'hirata', put: { hirata: 'near', hayase_own: 'stand' }, face: { hirata: 'smirk', hayase_own: 'base' }, text: '自分は、<em>飯</em>の合図なら最初の一歩が速いッスよ！' },
    ],
    reward: { luck: 1, grows: { id: HAYASE, stats: { meet: 4 } }, face: { hero: 'smirk', hayase_own: 'smirk' }, text: '<em>最初の一歩</em>を教わった！ ツキ +1<br>早瀬の巧打 +4' },
  },
  {
    pages: [
      { put: { hero: 'stand', hayase_own: 'stand' }, text: '荷運びの途中。早瀬が、急に<em>足を止めた</em>。' },
      { who: 'hayase_own', face: { hayase_own: 'shock' }, move: 'jump', text: '……<em>爆音</em>です！ 防空壕まで、二百歩！' },
      { who: 'hero', put: { hero: 'near' }, face: { hero: 'kiai', hayase_own: 'kiai' }, move: 'jump', text: '<em>最初の一歩</em>だ！ 走れ、早瀬！' },
      { put: { hero: 'off', hayase_own: 'off' }, text: '二人は<em>風</em>になった。後ろで、土が高く跳ね上がる。' },
      { who: 'hayase_own', put: { hero: 'near', hayase_own: 'stand' }, face: { hayase_own: 'shock', hero: 'base' }, text: 'はあ、はあ……。じ、自分が、<em>抜かれた</em>……！？' },
      { who: 'hero', put: { hero: 'stand' }, face: { hero: 'smirk' }, text: '教えた奴が、<em>よかった</em>んだよ。' },
      { who: 'hayase_own', put: { hayase_own: 'near' }, face: { hayase_own: 'cry' }, text: '光栄であります……！ 次は、<em>負けません</em>！' },
    ],
    reward: { ability: DASH_ABILITY, grows: { id: HAYASE, ability: 'idaten' }, put: { hayase_own: 'stand' }, face: { hayase_own: 'smirk' }, text: '「<em>神速</em>」を覚えた！<br>早瀬は「<em>韋駄天</em>」を覚えた！' },
  },
];

// 次の任務へ出る前に、佐伯が落とした家族の写真を拾う
export const SAEKI_SCENES = [
  {
    place: 'depot',
    pages: [
      { put: { hero: 'stand', hirata: 'near' }, text: '次の任務へ<em>出発</em>する朝。平田と二人で、荷を確かめていた。' },
      { put: { saeki: 'stand' }, photo: 'ground', text: '荷をかついだ男が通りかかり、<em>何か</em>をひらりと落とした。' },
      { who: 'hero', put: { hero: 'near', hirata: 'back' }, photo: 'hero', text: 'おい、落としたぞ。……<em>写真</em>？' },
      { who: 'hirata', face: { hirata: 'smirk' }, text: '女の人と、小さい子が写ってるッス。<em>いい写真</em>ッスねえ。' },
      { who: 'saeki', face: { saeki: 'shock' }, move: 'jump', text: 'あっ……！ すまない、それは<em>大事なもの</em>なんだ。' },
      { who: 'hirata', text: '<em>佐伯</em>さんッス。うちの隊で、いちばん優しい人ッスよ！' },
      { who: 'saeki', put: { saeki: 'near' }, face: { saeki: 'smirk' }, photo: 'saeki', text: 'ありがとう。……<em>妻と娘</em>だ。この春で、三つになる。' },
      { who: 'hero', put: { hero: 'stand' }, text: 'いつも、<em>持ち歩いてる</em>のか。' },
      { who: 'saeki', face: { saeki: 'base' }, text: '毎朝、『<em>行ってきます</em>』と言うんだ。家を出る時みたいに。' },
      { who: 'hirata', face: { hirata: 'cry' }, text: 'うう……。朝から<em>泣かせないで</em>ほしいッス……！' },
      { who: 'hero', face: { hero: 'smirk' }, text: 'なら、『<em>ただいま</em>』も言わないとな。みんなで帰るぞ。' },
      { who: 'saeki', put: { saeki: 'stand' }, face: { saeki: 'smirk' }, photo: null, text: 'ああ、必ず。……これ、俺の分の<em>乾パン</em>だ。食べてくれ。' },
    ],
    reward: { food: 10, face: { hirata: 'smirk' }, text: '<em>佐伯</em>と打ち解けた！ 食糧 +10' },
  },
];

// 平田と仲を深め、体力が回復する道具をもらう
export const BOND_SCENES = [
  {
    pages: [
      { put: { hero: 'stand' }, face: { hero: 'cry' }, text: '日が暮れた。荷運びで<em>くたくた</em>の腹が、大きく鳴った。' },
      { who: 'hirata', put: { hirata: 'meet' }, face: { hirata: 'smirk', hero: 'base' }, text: 'いい音ッスねえ。隣、<em>いいッスか</em>？' },
      { who: 'hirata', text: 'じゃーん！ 炊事場を手伝って、もらった<em>握り飯</em>ッス！' },
      { who: 'hero', face: { hero: 'shock' }, move: 'jump', text: '四つも！？ ……いいのか、<em>お前の分</em>だろ。' },
      { who: 'hirata', face: { hirata: 'base' }, text: '一人で食う飯は、<em>味がしない</em>んスよ。ほら、半分こッス！' },
      { who: 'hero', put: { hero: 'near' }, face: { hero: 'smirk' }, text: '……うまい。形は、<em>ひどい</em>けどな。' },
      { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: '失礼な！ 母ちゃん直伝の<em>三角</em>ッスよ！' },
      { who: 'hero', text: '<em>丸</em>だろ、これ。' },
      { who: 'hirata', face: { hirata: 'cry' }, text: '……ここに来て、こんなに<em>笑った</em>の、初めてッス。' },
      { who: 'hero', put: { hero: 'stand' }, face: { hero: 'base' }, text: '帰ったら、本物の<em>三角</em>を食わせてくれ。二人で、必ずだ。' },
      { who: 'hirata', put: { hirata: 'close' }, face: { hirata: 'kiai', hero: 'shock' }, move: 'jump', text: '<em>約束</em>ッスよ、相棒！ 残りは道具袋に入れとくッス！' },
    ],
    reward: { item: { id: 'onigiri', count: 2 }, put: { hirata: 'meet' }, face: { hirata: 'smirk', hero: 'smirk' }, text: '<em>平田の握り飯</em>を2つもらった！' },
  },
];

// 平田と漫才をする。1回目は隊の演芸会で黒田軍曹に、2回目は元気のない佐伯に見せる。
// 3回目は、漫才にだけは厳しいガスパルに挑み、大ウケなら能力を覚える
export const MANZAI_SCENES = [
  {
    place: 'depot',
    hitChance: MANZAI_HIT_CHANCE,
    pages: [
      { put: { hero: 'stand', hirata: 'near' }, face: { hirata: 'smirk' }, text: '今夜は、隊の<em>演芸会</em>。平田が、やけに張りきっている。' },
      { who: 'hirata', face: { hirata: 'kiai' }, move: 'jump', text: '相棒！ 二人で<em>漫才</em>をやるッス！ 軍曹を笑わせるッスよ！' },
      { who: 'hero', face: { hero: 'shock' }, move: 'jump', text: 'あの軍曹を！？ <em>無茶</em>言うな！' },
      { who: 'kuroda', put: { kuroda: 'stand' }, text: '……始めろ。<em>三分</em>だけ見てやる。' },
      { who: 'hirata', face: { hirata: 'smirk', hero: 'base' }, text: 'どーもー！ 自分、昨日<em>米俵</em>を十も運んだッス！' },
      { who: 'hero', text: 'すごいじゃないか。<em>どこまで</em>運んだんだ？' },
      { who: 'hirata', text: '<em>夢の中</em>まで！' },
      { who: 'hero', face: { hero: 'kiai' }, move: 'jump', text: '<em>寝てただけ</em>じゃないか！' },
    ],
    outcomes: {
      hit: {
        pages: [
          { who: 'kuroda', face: { kuroda: 'shock' }, text: '…………' },
          { who: 'kuroda', face: { kuroda: 'smirk' }, move: 'jump', text: '……<em>ぶふっ</em>！' },
          { who: 'hirata', face: { hirata: 'shock', hero: 'shock' }, move: 'jump', text: 'わ、<em>笑った</em>ッス！ 軍曹が笑ったッスよ！' },
          { who: 'kuroda', face: { kuroda: 'kiai' }, text: '笑っておらん！ ……<em>もう一本</em>やれ。' },
        ],
        reward: { stamina: 10, luck: 1, face: { hero: 'smirk', hirata: 'smirk', kuroda: 'smirk' }, text: '漫才は<em>大ウケ</em>！ 体力 +10 ツキ +1' },
      },
      miss: {
        pages: [
          { who: 'kuroda', text: '…………' },
          { face: { hero: 'shock', hirata: 'shock' }, text: '<em>風の音</em>だけが、よく聞こえる。' },
          { who: 'kuroda', text: '……今のは、<em>どこで</em>笑えばいい。' },
          { who: 'hirata', face: { hirata: 'cry' }, text: 'せ、<em>説明</em>するのが、いちばんつらいッス……！' },
        ],
        reward: { stamina: -5, luck: -1, face: { hero: 'cry' }, text: '漫才は<em>だだすべり</em>……。体力 -5 ツキ -1' },
      },
    },
  },
  {
    place: 'depot',
    hitChance: MANZAI_HIT_CHANCE,
    pages: [
      { put: { hero: 'stand', hirata: 'near', saeki: 'stand' }, text: '夕飯のあと。<em>佐伯</em>が一人、ぼんやりと空を見ていた。' },
      { who: 'saeki', text: 'ああ、いや……。家からの<em>手紙</em>が、まだ届かなくてな。' },
      { who: 'hirata', face: { hirata: 'kiai' }, move: 'jump', text: '相棒、<em>出番</em>ッス！ とっておきの新ネタ、いくッスよ！' },
      { who: 'hero', face: { hero: 'shock' }, text: 'い、<em>いまか</em>！？' },
      { who: 'hirata', face: { hirata: 'smirk', hero: 'base' }, text: 'どーもー！ 自分、母ちゃんに<em>手紙</em>を書いたッス！' },
      { who: 'hero', text: 'えらいじゃないか。<em>何て</em>書いたんだ？' },
      { who: 'hirata', text: '『母ちゃん、元気ッスか。追伸、<em>住所</em>を忘れたッス』！' },
      { who: 'hero', face: { hero: 'kiai' }, move: 'jump', text: 'それ、<em>どこに</em>出したんだよ！' },
    ],
    outcomes: {
      hit: {
        pages: [
          { who: 'saeki', face: { saeki: 'shock' }, text: '…………' },
          { who: 'saeki', face: { saeki: 'smirk' }, move: 'jump', text: '<em>はっはっは！</em> だ、だめだ、腹が痛い……！' },
          { who: 'hirata', face: { hirata: 'kiai', hero: 'smirk' }, move: 'jump', text: 'よっしゃー！ <em>笑った</em>ッス！' },
          { who: 'saeki', text: 'ありがとう。……次の手紙に、<em>この話</em>を書くよ。' },
        ],
        reward: { stamina: 10, luck: 1, face: { hirata: 'smirk' }, text: '佐伯が<em>大笑い</em>！ 体力 +10 ツキ +1' },
      },
      miss: {
        pages: [
          { who: 'saeki', text: '…………' },
          { who: 'saeki', face: { saeki: 'smirk' }, text: '……うん。<em>よかった</em>。すごく、よかったよ。' },
          { who: 'hirata', face: { hirata: 'cry', hero: 'shock' }, text: 'き、<em>気を遣われた</em>ッス……！ いちばんこたえるッス！' },
          { who: 'saeki', face: { saeki: 'base' }, text: '住所なら、俺も<em>一緒に</em>思い出すよ。' },
          { who: 'hero', face: { hero: 'cry' }, text: '……<em>ネタ</em>なんだ、佐伯。' },
        ],
        reward: { stamina: -5, text: '佐伯に<em>気を遣われた</em>……。体力 -5' },
      },
    },
  },
  {
    place: 'depot',
    hitChance: MANZAI_HIT_CHANCE,
    pages: [
      { put: { hero: 'stand', hirata: 'near', gaspar: 'far' }, face: { hirata: 'smirk' }, text: '平田と<em>ネタ合わせ</em>をしていると、背中に冷たい視線を感じた。' },
      { who: 'gaspar', put: { gaspar: 'stand' }, face: { gaspar: 'smirk' }, text: 'フッ……。ソレ、<em>マンザイ</em>ノ ツモリ デスカ？' },
      { who: 'hero', face: { hero: 'shock' }, text: 'ガ、ガスパル？ なんか、<em>いつもと違う</em>ぞ。' },
      { who: 'gaspar', face: { gaspar: 'kiai' }, move: 'jump', text: 'ワタシ、マンザイニハ <em>ウルサイ</em> デス。シロウト、カエリナサイ！' },
      { who: 'hirata', face: { hirata: 'kiai', hero: 'base' }, move: 'jump', text: '言ったッスね！ 相棒、<em>勝負</em>ッス！' },
      { who: 'hirata', face: { hirata: 'smirk', gaspar: 'base' }, text: 'どーもー！ 自分、<em>泳ぎ</em>が得意なんスよ！' },
      { who: 'hero', text: '初耳だな。<em>どこまで</em>泳げるんだ？' },
      { who: 'hirata', text: '<em>行き</em>だけなら、どこまでもッス！' },
      { who: 'hero', face: { hero: 'kiai' }, move: 'jump', text: '<em>帰って</em>こいよ！' },
    ],
    outcomes: {
      hit: {
        pages: [
          { who: 'gaspar', face: { gaspar: 'shock', hero: 'base' }, text: '…………！' },
          { who: 'gaspar', text: 'イマノ <em>「マ」</em>……。カンペキ、デス……。' },
          { who: 'gaspar', put: { gaspar: 'near' }, face: { gaspar: 'cry', hero: 'shock', hirata: 'shock' }, move: 'jump', text: '<em>シショウ</em>！ ワタシヲ、デシニ シテ クダサイ！' },
          { who: 'hero', text: '急に<em>低く</em>なったな！？' },
        ],
        reward: { ability: 'imon', face: { hero: 'smirk', hirata: 'smirk', gaspar: 'smirk' }, text: '「<em>慰問ノ華</em>」を覚えた！ 試合で投手が疲れにくくなる' },
      },
      miss: {
        pages: [
          { who: 'gaspar', face: { gaspar: 'smirk', hero: 'base' }, text: '……<em>サンジュッテン</em>。' },
          { who: 'gaspar', text: 'ボケ、アサイ。ツッコミ、ハヤイ。<em>「マ」</em>ガ、シンデマス。' },
          { who: 'hirata', face: { hirata: 'cry', hero: 'shock' }, text: 'カタコトなのに、<em>ダメ出し</em>だけ的確ッス……！' },
          { who: 'gaspar', put: { gaspar: 'far' }, text: 'デナオシテ キナサイ。……<em>フッ</em>。' },
        ],
        reward: { stamina: -5, luck: -1, face: { hero: 'cry' }, text: 'ガスパルに<em>完敗</em>……。体力 -5 ツキ -1' },
      },
    },
  },
];

const SCENES = { [AKAI]: AKAI_SCENES, [RELEASE]: RELEASE_SCENES, [MUSTER]: MUSTER_SCENES, [ROLLCALL]: ROLLCALL_SCENES, [SUMMONS]: SUMMONS_SCENES, [BRIDGE]: BRIDGE_SCENES, [MINUTES]: MINUTES_SCENES, [ALARM]: ALARM_SCENES, [SIREN]: SIREN_SCENES, [CLOCK]: CLOCK_SCENES, [INTRO]: INTRO_SCENES, [KURODA]: KURODA_SCENES, [GASPAR]: GASPAR_SCENES, [SAEKI]: SAEKI_SCENES, [BOND]: BOND_SCENES, [HAYASE]: HAYASE_SCENES, [FEAST]: FEAST_SCENES, [MARCH]: MARCH_SCENES, [SNOW]: SNOW_SCENES, [INVITE]: INVITE_SCENES, [GLOVE]: GLOVE_SCENES, [BARE]: BARE_SCENES, [THAW]: THAW_SCENES, [TRADE]: TRADE_SCENES, [SMOKE]: SMOKE_SCENES, [WASHIO]: WASHIO_SCENES, [TANK]: TANK_SCENES, [MUD]: MUD_SCENES, [SHIELD]: SHIELD_SCENES, [RIDE]: RIDE_SCENES, [ROAST]: ROAST_SCENES, [TRUTH]: TRUTH_SCENES, [RESOLVE]: RESOLVE_SCENES, [DASH]: DASH_SCENES, [MANZAI]: MANZAI_SCENES, [PAIR]: PAIR_SCENES, [BUDDY]: BUDDY_SCENES, [POWER]: GASPAR_POWER_SCENES, [WINGS]: WINGS_SCENES, [FAMILY]: FAMILY_SCENES, [CAPTAIN]: CAPTAIN_SCENES, [TEIM]: TEIM_SCENES, [FOOD]: FOOD_SCENES, [FIND]: FIND_SCENES, [LEECH]: LEECH_SCENES, [NICOTINE]: NICOTINE_SCENES };

// いまの出来事の場面。結果が分かれる話は、決まったほうの続きをつなげる
function sceneOf({ id, step, outcome = 'hit' }) {
  const scene = (SCENES[id] ?? WASHIO_SCENES)[step];
  const ending = scene.outcomes?.[outcome];
  return ending ? { ...scene, ...ending, pages: [...scene.pages, ...ending.pages] } : scene;
}

// 墜落した飛行機と煙が見えるのは、鷲尾を助ける出来事だけ
export const hasWreck = ({ event }) => (event?.id ?? WASHIO) === WASHIO;

// 戦線とは別の景色で話すときの、その名前
export const placeOf = ({ event }) => sceneOf(event).place;

// 写真が出てくる話か
export const hasPhoto = ({ event }) => sceneOf(event).pages.some(({ photo }) => photo);

// 戦車が出てくる話か
export const hasTank = ({ event }) => sceneOf(event).pages.some(({ tank }) => tank);

// 出来事に出てくる人
export const castOf = ({ event }) => [...new Set(sceneOf(event).pages.flatMap(({ put = {} }) => Object.keys(put)))];

// 途中で替わる姿の絵の名前
export const looksIn = ({ event }) => [...new Set(sceneOf(event).pages.flatMap(({ looks = {} }) => Object.values(looks)))];

const countOf = ({ eventCounts }, id) => eventCounts?.[id] ?? 0;
const metCount = (state) => countOf(state, WASHIO);

export function isEventDue(state) {
  const { week, front, team = [], eventFlags } = state;
  const met = metCount(state);
  return front !== 'curse' // 呪い島には飛行機が来ない
    && met < WASHIO_SCENES.length
    && week >= Math.max(WASHIO_WEEKS[met], eventFlags?.washioNextWeek ?? 0)
    && !team.some(({ id }) => id === WASHIO);
}

// 決まった週のあいだに必ず1回起きる、隊員との話。その人が部隊にいるときだけ
const isMeetingDue = (state, id, { from, to }, memberId = id) => countOf(state, id) === 0
  && state.week >= from && state.week <= to && Boolean(state.team?.some((member) => member.id === memberId));

const isHayaseDue = (state) => state.week === ROYAL_MATCH_SCHEDULE[0].week && countOf(state, HAYASE) === 0;

// 部隊を去る補充兵。ベンチの控え（bench_）は抜けても補われるので、頭数を埋めている人（mob_）を先に選ぶ
const leavingRecruit = ({ team = [] }) => ['mob_', 'bench_']
  .map((prefix) => team.find(({ id }) => String(id).startsWith(prefix)))
  .find(Boolean);

// 結果で、試合後の会話が変わる試合。値は、結果を残す eventFlags の名前
const MATCH_FLAGS = { [ROYAL_MATCH_SCHEDULE[0].week]: 'firstMatch', [ROYAL_MATCH_SCHEDULE[1].week]: 'secondMatch', [ROYAL_MATCH_SCHEDULE[2].week]: 'thirdMatch', [ROYAL_MATCH_SCHEDULE[3].week]: 'fourthMatch', [ROYAL_MATCH_SCHEDULE[4].week]: 'fifthMatch', [ROYAL_MATCH_SCHEDULE[5].week]: 'finalMatch' };

// 試合の結果を残す。試合後の会話の、はじめのやりとりが変わる
export function rememberMatch(state, { team = 0, enemy = 0 } = {}) {
  const flag = MATCH_FLAGS[state.week];
  if (!flag) return state;
  const result = team === enemy ? 'draw' : team > enemy ? 'win' : 'lose';
  return { ...state, eventFlags: { ...state.eventFlags, [flag]: result } };
}

const areHere = ({ team = [] }, ids) => ids.every((id) => team.some((member) => member.id === id));
const isMarchDue = (state) => state.week >= MARCH_WEEKS.from && state.week <= MARCH_WEEKS.to && countOf(state, MARCH) === 0
  && areHere(state, ['hirata', SAEKI, KURODA]);
const isRideDue = (state) => state.week >= RIDE_WEEKS.from && state.week <= RIDE_WEEKS.to && countOf(state, RIDE) === 0
  && areHere(state, ['hirata']);
const isInviteDue = (state) => state.week >= INVITE_WEEKS.from && state.week <= INVITE_WEEKS.to && countOf(state, INVITE) === 0
  && areHere(state, ['hirata', KURODA]);
const isGloveDue = (state) => state.week === ROYAL_MATCH_SCHEDULE[3].week && countOf(state, GLOVE) === 0 && areHere(state, ['hirata', KURODA]);
const isBareDue = (state) => state.week === ROYAL_MATCH_SCHEDULE[3].week + 1 && countOf(state, BARE) === 0
  && Boolean(state.eventFlags?.fourthMatch) && areHere(state, ['hirata', SAEKI, KURODA]);
// 第4戦の話で、いま起きるもの。なければ null
export const dueGuard = (state) => (isBareDue(state) && BARE) || (isGloveDue(state) && GLOVE) || (isInviteDue(state) && INVITE) || null;
const isAlarmDue = (state) => state.week === RAID_WEEK - 1 && countOf(state, ALARM) === 0 && areHere(state, ['hirata', KURODA]);
// いま届く転戦命令。なければ null
const dueOrder = (state) => (isMarchDue(state) && MARCH) || (isRideDue(state) && RIDE) || (isAlarmDue(state) && ALARM) || null;
// 大空襲がこれから来るか。命令を受けていない途中のセーブでは来ない
export const isRaidDue = (state) => state.week === RAID_WEEK && countOf(state, ALARM) > 0 && countOf(state, RAID) === 0;
export const finishRaid = (eventCounts) => ({ ...eventCounts, [RAID]: 1 });
// 大空襲の前とあとの会話で、いま起きるもの。なければ null
export const dueRaidTalk = (state) => (isRaidDue(state) && countOf(state, SIREN) === 0 && SIREN)
  || (state.week === RAID_WEEK && countOf(state, RAID) > 0 && countOf(state, CLOCK) === 0 && CLOCK) || null;
const isSummonsDue = (state) => state.week >= SUMMONS_WEEKS.from && state.week <= SUMMONS_WEEKS.to && countOf(state, SUMMONS) === 0
  && areHere(state, ['hirata', KURODA]);
const isBridgeDue = (state) => state.week === ROYAL_MATCH_SCHEDULE[4].week && countOf(state, BRIDGE) === 0 && areHere(state, ['hirata', KURODA]);
const isMinutesDue = (state) => state.week === ROYAL_MATCH_SCHEDULE[4].week + 1 && countOf(state, MINUTES) === 0
  && Boolean(state.eventFlags?.fifthMatch) && areHere(state, ['hirata', KURODA]);
// 第5戦の話で、いま起きるもの。なければ null
export const dueBridge = (state) => (isMinutesDue(state) && MINUTES) || (isBridgeDue(state) && BRIDGE) || (isSummonsDue(state) && SUMMONS) || null;
const isReleaseDue = (state) => state.week >= RELEASE_WEEKS.from && state.week <= RELEASE_WEEKS.to && countOf(state, RELEASE) === 0
  && areHere(state, ['hirata', SAEKI, KURODA]);
const isMusterDue = (state) => state.week === ROYAL_MATCH_SCHEDULE[5].week && countOf(state, MUSTER) === 0 && areHere(state, ['hirata', KURODA]);
const isRollcallDue = (state) => state.week === ROYAL_MATCH_SCHEDULE[5].week + 1 && countOf(state, ROLLCALL) === 0
  && Boolean(state.eventFlags?.finalMatch) && areHere(state, ['hirata', KURODA]);
// 最終戦の話で、いま起きるもの。なければ null
export const dueFinal = (state) => (isRollcallDue(state) && ROLLCALL) || (isMusterDue(state) && MUSTER) || (isReleaseDue(state) && RELEASE) || null;
// 轟の5・6台目。轟は、呪い島には来ない
const isConvoyDue = (state, id, { from, to }, ids) => state.front !== 'curse' && countOf(state, id) === 0
  && state.week >= from && state.week <= to && areHere(state, ids);
const isSnowDue = (state) => state.week === ROYAL_MATCH_SCHEDULE[1].week && countOf(state, SNOW) === 0 && areHere(state, ['hirata', KURODA]);
// 結果を残していない途中のセーブでは起きない
const isThawDue = (state) => state.week === ROYAL_MATCH_SCHEDULE[1].week + 1 && countOf(state, THAW) === 0
  && Boolean(state.eventFlags?.secondMatch) && areHere(state, [SAEKI, KURODA]);
const isRoastDue = (state) => state.week === ROYAL_MATCH_SCHEDULE[2].week && countOf(state, ROAST) === 0 && areHere(state, ['hirata']);
const isTruthDue = (state) => state.week === ROYAL_MATCH_SCHEDULE[2].week + 1 && countOf(state, TRUTH) === 0
  && Boolean(state.eventFlags?.thirdMatch) && areHere(state, [KURODA]);

// 第1戦を終えた、その足で起きる。結果を残していない途中のセーブでは起きない
const isFeastDue = (state) => state.week === ROYAL_MATCH_SCHEDULE[0].week + 1 && countOf(state, FEAST) === 0
  && Boolean(state.eventFlags?.firstMatch) && Boolean(leavingRecruit(state)) && state.team.some(({ id }) => id === 'hirata');

function isTradeDue(state) {
  const { week, team = [] } = state;
  return countOf(state, TRADE) === 0 && week >= TRADE_WEEKS.from && week <= TRADE_WEEKS.to
    && !team.some(({ id }) => id === HAYASE) && Boolean(leavingRecruit(state));
}

// 補充兵と早瀬を入れ替える
const tradeForHayase = (state) => replaceMember(state, leavingRecruit(state), createHayase(state.team[0]?.name));

function swapForAkai(state, akaiId) {
  const leaving = leavingFor(state, akaiId);
  if (leaving) replaceMember(state, leaving, succeed(leaving, akaiId, state.team[0]?.name));
}

// 選手が決めた打順は残し、去る人の場所に、来る人を入れる
function replaceMember(state, leaving, joining) {
  state.team = [...state.team.filter((member) => member !== leaving), joining];
  if (leaving && state.savedLineup?.order?.includes(leaving.id)) state.savedLineup = bringIn(state.savedLineup, leaving.id, joining.id);
}

// 主人公の守備位置に関係なく起きる。鷲尾が入ってすぐには起きない
function canLearnResolve({ week, team = [], eventCounts, eventFlags }) {
  return !eventCounts?.[RESOLVE]
    && team.some(({ id }) => id === WASHIO)
    && week >= (eventFlags?.washioNextWeek ?? 0);
}

// 2・3回目は、前の回から4週以上あける。見せる相手が部隊にいるときだけ
function canPlayManzai(state) {
  const met = countOf(state, MANZAI);
  return met < MANZAI_SCENES.length
    && state.week >= Math.max(MANZAI_FROM_WEEK, state.eventFlags?.manzaiNextWeek ?? 0)
    && ['hirata', MANZAI_AUDIENCE[met]].every((id) => state.team?.some((member) => member.id === id));
}

// 西方にいるあいだに起きる。4週以上あけるので、1回の派遣（4週間）で1台ずつになる
function isTankDue(state) {
  const { week, front, eventFlags } = state;
  const met = countOf(state, TANK);
  if (front !== 'west' || met >= TANK_SCENES.length || week > TANK_WEEKS.to) return false;
  if (week < Math.max(TANK_WEEKS.from, eventFlags?.tankNextWeek ?? 0)) return false;
  return areHere(state, castOf({ event: { id: TANK, step: met } }).filter((id) => id !== 'todoroki'));
}

// 何度でも起きる出来事の、いま選べる話の番号。前と同じ話、済んだ1回きりの話、いない隊員が出る話は選ばない
const stepsOf = ({ week, front, team = [], eventFlags = {} }, id) => REPEATABLES[id].scenes
  .map((scene, step) => ({ ...scene, step }))
  .filter(({ weeks, step }) => week >= weeks.from && week <= weeks.to && step !== eventFlags[REPEATABLES[id].lastFlag])
  .filter(({ isWarmOnly, onceFlag }) => !(isWarmOnly && front === 'north') && !eventFlags[onceFlag])
  .filter(({ step }) => castOf({ event: { id, step } }).every((person) => team.some((member) => member.id === person)))
  .map(({ step }) => step);

const canRepeat = (state, id) => state.front !== 'curse' // 呪い島では起きない
  && state.week >= Math.max(REPEAT_FROM_WEEK, state.eventFlags?.[`${id}NextWeek`] ?? 0)
  && stepsOf(state, id).length > 0;

function pickStep(state, id, rng) {
  const steps = stepsOf(state, id);
  return steps[Math.floor(rng() * steps.length)];
}

// 1回目は決まった週に必ず、2回目は1回目から4週以上あけて、たまに起きる
function isSmokeDue({ week, team = [], eventCounts, eventFlags }, rng) {
  const met = eventCounts?.[SMOKE] ?? 0;
  const isTime = met === 0
    ? week >= SMOKE_WEEKS.from && week <= SMOKE_WEEKS.to
    : met < SMOKE_SCENES.length && week >= (eventFlags?.smokeNextWeek ?? 0) && rng() < SMOKE_AGAIN_CHANCE;
  return isTime && ['unique_pitcher', 'unique_shortstop'].every((id) => team.some((member) => member.id === id));
}

// 早瀬が入ってから、4週以上ずつあけて起きる。1・2回目は必ず、3回目は、まだ神速を覚えていなければたまに起きる
function isDashDue(state, rng) {
  const { week, team = [], eventFlags } = state;
  const met = countOf(state, DASH);
  if (met >= DASH_SCENES.length || !team.some(({ id }) => id === HAYASE)) return false;
  const isTime = week >= (eventFlags?.dashNextWeek ?? 0);
  if (met < DASH_LAST_WEEKS.length) return isTime || (week >= DASH_LAST_WEEKS[met] && week <= TRADE_WEEKS.to);
  const isLearnt = team.some(({ id, abilities }) => id === 'hero' && abilities?.some((ability) => ability.id === DASH_ABILITY));
  return isTime && !isLearnt && rng() < DASH_ABILITY_CHANCE;
}

// 隊員が強くなる、続きものの話。4週以上ずつあけて起きる。1・2回目は必ず、3回目はたまに
function isTrainingDue(state, id, rng) {
  const { week, team = [], eventFlags } = state;
  const { scenes, fromWeek } = TRAININGS[id];
  const met = countOf(state, id);
  if (met >= scenes.length || week < Math.max(fromWeek, eventFlags?.[`${id}NextWeek`] ?? 0)) return false;
  const isCastHere = castOf({ event: { id, step: met } }).every((person) => team.some((member) => member.id === person));
  return isCastHere && (met < TRAINING_SURE_TIMES || rng() < TRAINING_ABILITY_CHANCE);
}

// 西方にいるときだけ、4週以上ずつあけて、たまに起きる
export function isTeimDue(state, rng = Math.random) {
  const { week, front, team = [], eventFlags } = state;
  const met = countOf(state, TEIM);
  if (front !== 'west' || met >= TEIM_SCENES.length || week < Math.max(TEIM_FROM_WEEK, eventFlags?.teimNextWeek ?? 0)) return false;
  if (team.some(({ id }) => id === TEIM)) return false;
  const mates = castOf({ event: { id: TEIM, step: met } }).filter((id) => id !== TEIM);
  return areHere(state, mates) && rng() < TEIM_CHANCE;
}

// 赤井三兄弟。替わる補充兵がいて、前の回から4週以上たっているとき。呪い島には来ない
export function isAkaiDue(state, rng) {
  const met = countOf(state, AKAI);
  if (state.front === 'curse' || met >= AKAI_SCENES.length || state.week < Math.max(AKAI_FROM_WEEK, state.eventFlags?.akaiNextWeek ?? 0)) return false;
  const coming = AKAI_BROTHERS[met];
  const isReady = coming ? Boolean(leavingFor(state, coming)) : areHere(state, [...AKAI_BROTHERS, KURODA]);
  return isReady && areHere(state, ['hirata']) && rng() < AKAI_CHANCE;
}

// いま起きる出来事の名前。なければ null
export function dueEvent(state, rng = Math.random) {
  const final = IS_SELECT_DRAWN && dueFinal(state); // 最後の話なので、逃さないよう、いちばん先に起こす
  if (final) return final;
  const raidTalk = IS_HIMURO_DRAWN && dueRaidTalk(state);
  if (raidTalk || isRaidDue(state)) return raidTalk || null; // 大空襲が終わるまで、ほかの出来事は待つ
  if (isFeastDue(state)) return FEAST; // 試合の直後の話なので、いちばん先に起こす
  if (isThawDue(state)) return THAW;
  if (isTruthDue(state)) return TRUTH;
  if (isEventDue(state)) return WASHIO;
  if (isHayaseDue(state)) return HAYASE; // 試合の直前なので、同じ週にほかの出来事があっても起こす
  if (isSnowDue(state)) return SNOW;
  if (isRoastDue(state)) return ROAST;
  const guard = IS_MIKAGE_DRAWN && dueGuard(state); // 招待状も、待たずに届く
  if (guard) return guard;
  const bridge = IS_HIMURO_DRAWN && dueBridge(state); // 命令も、待たずに届く
  if (bridge) return bridge;
  if (state.eventFlags?.lastEventWeek === state.week) return dueOrder(state); // 同じ週に、続けては起こさない。命令だけは待たずに届く
  if (isMeetingDue(state, KURODA, KURODA_WEEKS)) return KURODA;
  if (isMeetingDue(state, GASPAR, GASPAR_WEEKS)) return GASPAR;
  if (isMeetingDue(state, SAEKI, SAEKI_WEEKS)) return SAEKI;
  if (isMeetingDue(state, BOND, BOND_WEEKS, 'hirata')) return BOND;
  if (isTradeDue(state)) return TRADE;
  if (isDashDue(state, rng)) return DASH;
  const order = dueOrder(state);
  if (order) return order; // 早瀬の話（39週まで）を逃さないよう、そのあとに起こす
  if (isTankDue(state)) return TANK;
  if (isConvoyDue(state, MUD, MUD_WEEKS, ['hirata', 'gaspar'])) return MUD;
  if (isConvoyDue(state, SHIELD, SHIELD_WEEKS, ['hirata', KURODA])) return SHIELD;
  const training = Object.keys(TRAININGS).find((id) => isTrainingDue(state, id, rng));
  if (training) return training;
  if (isSmokeDue(state, rng)) return SMOKE;
  if (IS_TEIM_DRAWN && isTeimDue(state, rng)) return TEIM;
  if (canLearnResolve(state) && rng() < RESOLVE_CHANCE) return RESOLVE;
  if (canPlayManzai(state) && rng() < MANZAI_CHANCE) return MANZAI;
  if (IS_AKAI_DRAWN && isAkaiDue(state, rng)) return AKAI;
  return Object.keys(REPEATABLES).find((id) => canRepeat(state, id) && rng() < REPEATABLES[id].chance) ?? null;
}

// 能力も覚えるか、結果がどちらになるか、何をもらうかは始めに決めて残し、途中で読み込み直しても変わらないようにする
export function openEvent(state, id = WASHIO, rng = Math.random) {
  const step = REPEATABLES[id] ? pickStep(state, id, rng) : Math.min(countOf(state, id), SCENES[id].length - 1);
  const isLearnt = state.team?.some(({ abilities }) => abilities?.some((ability) => ability.id === SMOKE_BONUS.ability));
  const isBonus = id === SMOKE && !isLearnt && rng() < SMOKE_ABILITY_CHANCE;
  const { hitChance, riskyFrom = 0, randomItems, outcomeFlag, outcomeOf } = SCENES[id][step];
  const outcome = outcomeOf ? outcomeOf(state) : outcomeFlag ? state.eventFlags?.[outcomeFlag] : hitChance && (state.week < riskyFrom || rng() < hitChance ? 'hit' : 'miss');
  const item = randomItems?.[Math.floor(rng() * randomItems.length)];
  state.event = { id, step, page: 0, ...(isBonus && { isBonus }), ...(outcome && { outcome }), ...(item && { item }) };
  state.screen = 'event';
  return state;
}

// 種類が毎回変わるものは、始めに決めた1つにする
const withItem = (reward, id) => ({ ...reward, item: { id, count: 1 }, text: reward.text.replace('{item}', ITEM_DEFS[id].name) });

const rewardsOf = (event) => {
  const { reward: base, bonus, randomItems } = sceneOf(event);
  const reward = randomItems ? withItem(base, event.item ?? randomItems[0]) : base;
  return event.isBonus ? [reward, bonus] : [reward];
};

// いま見せるページ。put と face は、そのページまでに決まった全員分。最後のページは、もらえるもの
export function eventPage({ event }) {
  const all = [...sceneOf(event).pages, ...rewardsOf(event)];
  const shown = all.slice(0, event.page + 1);
  const { who = null, move = 'hop', text } = shown[shown.length - 1];
  const gather = (key) => Object.assign({}, ...shown.map((page) => page[key]));
  const lit = shown.filter((page) => page.lit).pop()?.lit ?? [];
  const sign = shown.find((page) => page.sign)?.sign ?? null;
  const tank = shown.filter((page) => page.tank).pop()?.tank ?? null;
  const photo = shown.filter((page) => 'photo' in page).pop()?.photo ?? null;
  return { who, move, text, lit, sign, tank, photo, put: gather('put'), face: gather('face'), looks: gather('looks'), isLast: event.page >= all.length - 1 };
}

// 同じ能力は、二重に覚えない
const learn = (member, ability) => {
  const abilities = member.abilities ?? [];
  return abilities.some(({ id }) => id === ability) ? member : { ...member, abilities: [...abilities, ABILITY_DEFS[ability]] };
};

// 隊員を強くする。stats は { 能力値の名前: 上がる数 }、ability は覚える能力、loses は消える弱点
function grow(member, { stats = {}, ability, loses }) {
  const grown = Object.entries(stats)
    .reduce((current, [key, amount]) => ({ ...current, [key]: Math.min(MAX_STAT, (current[key] ?? 0) + amount) }), member);
  const eased = loses ? { ...grown, abilities: (grown.abilities ?? []).filter(({ id }) => id !== loses) } : grown;
  return ability ? learn(eased, ability) : eased;
}

// 命令で戦線を移る。残りの週は、次の試合か、until の週までに合わせる
function marchTo(state, front, until = ROYAL_MATCH_SCHEDULE.find(({ week }) => week > state.week).week) {
  state.front = front;
  state.hasRested = false;
  state.tourWeeksLeft = until - state.week;
  state.visitedFronts = [...new Set([...(state.visitedFronts ?? []), front])];
}

// ability は主人公が覚える能力、grows は強くなるほかの隊員（{ id, stats, ability, loses }。2人以上なら配列）
function giveReward(state, { food = 0, stamina = 0, luck = 0, points = 0, morale = 0, joins = null, trades = false, swaps = null, marchesTo = null, until, item = null, ability = null, grows = [] }) {
  state.food = Math.max(0, Math.min(MAX_FOOD, (state.food ?? 0) + food));
  if (stamina) state.stamina = Math.max(MIN_STAMINA, Math.min(MAX_STAMINA, state.stamina + stamina));
  if (luck > 0) state.luck = Math.max(state.luck ?? 0, Math.min(FULL_LUCK, (state.luck ?? 0) + luck));
  if (luck < 0) state.luck = Math.max(0, (state.luck ?? 0) + luck);
  if (points) state.points = Math.max(0, (state.points ?? 0) + points);
  if (morale) state.morale = Math.min(MAX_MORALE, (state.morale ?? 0) + morale);
  if (joins) state.team = [...state.team, JOINERS[joins](state.team[0]?.name)];
  if (trades) tradeForHayase(state);
  if (swaps) swapForAkai(state, swaps);
  if (marchesTo) marchTo(state, marchesTo, until);
  if (item) addItem(state, item.id, item.count);
  if (ability) state.team = state.team.map((member) => (member.id === 'hero' ? learn(member, ability) : member));
  [grows].flat().forEach((growth) => {
    state.team = state.team.map((member) => (member.id === growth.id ? grow(member, growth) : member));
  });
}

// もらえるもののページに着いたら、もう飛ばすものがない
export const canSkipEvent = ({ event }) => Boolean(event) && event.page < sceneOf(event).pages.length;

// 残りの会話を飛ばして、もらえるもののページへ進む
export function skipToReward(state) {
  if (canSkipEvent(state)) state.event = { ...state.event, page: sceneOf(state.event).pages.length };
  return state;
}

// 次のページへ進む。最後まで見たら、もらえるものを渡して true を返す
export function advanceEvent(state) {
  const { event } = state;
  if (!eventPage(state).isLast) {
    state.event = { ...event, page: event.page + 1 };
    return false;
  }
  const id = event.id ?? WASHIO;
  const { onceFlag } = sceneOf(event);
  rewardsOf(event).forEach((reward) => giveReward(state, reward));
  state.eventCounts = { ...state.eventCounts, [id]: REPEATABLES[id] ? countOf(state, id) + 1 : event.step + 1 };
  state.eventFlags = {
    ...state.eventFlags,
    lastEventWeek: state.week,
    ...(REPEATABLES[id] && { [REPEATABLES[id].lastFlag]: event.step }),
    ...(onceFlag && { [onceFlag]: true }),
    ...(GAP_BEFORE[id] && { [`${GAP_BEFORE[id]}NextWeek`]: state.week + GAP_WEEKS }),
  };
  state.event = null;
  return true;
}
