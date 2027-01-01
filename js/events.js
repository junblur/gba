// 会話の出来事。始まりの「平田との出会い」と、決まった週に起きる「黒田軍曹との初対面」・「ガスパルとの初対面」・「佐伯の写真」・「撃墜された鷲尾を助ける」・「泉水・堰口と一服」・「平田と握り飯」・「早瀬の申し込み」・「同じ釜の飯」・「早瀬の着任」・「北方への転戦命令」・「春に届いた冬服」・「泉水と堰口の稽古」・「平田の稽古」・「ガスパルの特訓」・「鷲尾、四度目の空」・「佐伯の約束」・「黒田軍曹の背中」と、
// たまに起きる「鷲尾と九死一生」・「早瀬と神速」・「平田と漫才」・「食べ物だ！」・「拾い物はなんですか？」・「ヒルがついてるよ」・「煙草欠乏ス」・「雪の夜の見張り」・「またお世話になります」（マルコ）・「気合ガ足ラン」（九条剛）・「顔が怖い」（島崎）・「お茶を一杯」（九条司）・「火の番」（樺山）・「黒サソリ参上」「約束の一球」「悪党の頼みごと」（黒サソリ）・「壊した数くらべ」「空飛ぶ戦車」「乗る物のない夜」（鷲尾と轟）・「島の夜」「肝試し」「十個目の棚」（鬼哭島）・「夜明けの決闘」「煙草と口笛」「今日のエース」（泉水とテイム）・「隊長には内緒で」（桐谷と松下）・お助け犬「タイチョー」の話。西方を選ぶと起きる「戦車隊参上！」と、その続きの49・65・72週の話、その結びになる第3戦の前後の話。第4戦の前後の「白手袋のわけ」。
// 任務や休養の結果を閉じたとき（flow.js の closeMissionResult）に、dueEvent が起きるものを選ぶ。
// 途中の出来事は state.event = { id, step, page }。起きた回数は state.eventCounts に、出来事ごとに残す。
import { ABILITY_DEFS } from './abilities.js';
import { AMBUSH_GUESTS, AMBUSH_SCENES } from './ambush_scenes.js';
import { FULL_LUCK, STATUS_DEFAULT, STATUS_INJURED } from './config.js';
import { leavingFor, succeed } from './akai.js';
import { AKAI_SCENES } from './akai_scenes.js';
import { createHayase, createTeim, createTouji, createWashio } from './characters.js';
import { MUD_SCENES, RIDE_SCENES, SHIELD_SCENES } from './convoy_scenes.js';
import { dueLesson, LESSON_SCENES } from './pitch_lessons.js';
import { teachBall } from './special_balls.js';
import { BARE_SCENES, GLOVE_SCENES, INVITE_SCENES } from './guard_scenes.js';
import { FEAST_SCENES } from './feast_scenes.js';
import { FIND_SCENES } from './find_scenes.js';
import { FOOD_SCENES } from './food_scenes.js';
import { GASPAR_POWER_SCENES } from './gaspar_scenes.js';
import { addItem, ITEM_DEFS } from './items.js';
import { countGoodTools, countTools, TOOL_KINDS } from './island.js';
import { ISLAND_SCENES, LAST_TOOL_SCENES } from './island_scenes.js';
import { addSense, DEEPS, dueKaii, isTagPlaced, isTwinDue, noteDeparture, OMEN, OMENS, TAG_TWIN } from './kaii.js';
import { DEEP_SCENES } from './kaii_deep_scenes.js';
import { BOWL_SCENES } from './kaii_bowl_scenes.js';
import { END_SCENES } from './kaii_end_scenes.js';
import { OMEN_SCENES } from './kaii_omen_scenes.js';
import { KAII_SCENES } from './kaii_scenes.js';
import { WELL_SCENES } from './den_scenes.js';
import { DARE_SCENES, ISLE_NIGHT_SCENES, SHELF_SCENES } from './isle_night_scenes.js';
import { CLINIC_SCENES } from './clinic_scenes.js';
import { LEECH_SCENES } from './leech_scenes.js';
import { WATCH_SCENES } from './watch_scenes.js';
import { bringIn } from './lineup.js';
import { KIAI_GUESTS, KIAI_SCENES } from './kiai_scenes.js';
import { RADIO_GUESTS, RADIO_MATES, RADIO_SCENES, RADIO_WEEKS } from './radio_scenes.js';
import { SHIMAZAKI_GUESTS, SHIMAZAKI_SCENES } from './shimazaki_scenes.js';
import { ACE_SCENES, DUEL_SCENES, WHISTLE_SCENES } from './ace_scenes.js';
import { BONFIRE_GUESTS, BONFIRE_SCENES } from './bonfire_scenes.js';
import { CAT_GUESTS, CAT_SCENES } from './cat_scenes.js';
import { missionPay } from './pyo.js';
import { PYO_GUIDE_SCENES } from './pyo_scenes.js';
import { dueTaicho, rollLearner, rollPyo, TAICHO, TAICHO_CHANCE, TAICHO_HOME, TAICHO_MEET, TAICHO_WEEKS, LEARN_CHANCE, withLearner, withPyo } from './taicho.js';
import { TAICHO_GUESTS, TAICHO_HOME_SCENES, TAICHO_MEET_SCENES, TAICHO_SCENES } from './taicho_scenes.js';
import { TEA_GUESTS, TEA_SCENES } from './tea_scenes.js';
import { MARCO_GUESTS, MARCO_SCENES } from './marco_scenes.js';
import { NICOTINE_SCENES } from './nicotine_scenes.js';
import { BUDDY_SCENES } from './buddy_scenes.js';
import { PAIR_SCENES } from './pair_scenes.js';
import { CAPTAIN_SCENES } from './kuroda_scenes.js';
import { ALARM_SCENES, CLOCK_SCENES, SIREN_SCENES } from './raid_scenes.js';
import { BRIDGE_SCENES, MINUTES_SCENES, SUMMONS_SCENES } from './bridge_scenes.js';
import { AWARDS } from './medal_defs.js';
import { dueMedal } from './medals.js';
import { AWARD_SCENES } from './medal_scenes.js';
import { MUSTER_SCENES, RELEASE_SCENES, ROLLCALL_SCENES } from './final_scenes.js';
import { FAMILY_SCENES } from './saeki_scenes.js';
import { MARCH_SCENES, SNOW_SCENES, THAW_SCENES } from './snow_scenes.js';
import { SNOWMAN_SCENES } from './snowman_scenes.js';
import { COUNT_SCENES, FLYING_SCENES, NIGHT_SCENES, WRECKS_GUESTS } from './wrecks_scenes.js';
import { TANK_SCENES } from './tank_scenes.js';
import { ROAST_SCENES, TRUTH_SCENES } from './tanker_scenes.js';
import { WINGS_SCENES } from './washio_scenes.js';
import { duePirate, PIRATE_BONUS, PIRATE_FLAGS, PIRATE_TALKS, PIRATE_WEEKS } from './pirate_events.js';
import { TALK_VERSIONS } from './talk_versions.js';
import { SCORPION_GUESTS, SCORPION_SCENES } from './scorpion_scenes.js';
import { FAVOR_SCENES, RAIDER_SCENES, REMATCH_SCENES, VILLAIN_GUESTS } from './villain_scenes.js';
import { TEIM_SCENES } from './teim_scenes.js';
import { BLOOD_SCENES, TOUJI_GUESTS, TOUJI_SCENES } from './touji_scenes.js';
import { CARGO_SCENES, DASH_SCENES, HAYASE_SCENES, TRADE_SCENES } from './hayase_scenes.js';
import { MANZAI_SCENES } from './manzai_scenes.js';
import { BOND_SCENES, GASPAR_SCENES, INTRO_SCENES, KURODA_SCENES, SAEKI_SCENES } from './meeting_scenes.js';
import { RESOLVE_SCENES, WASHIO_SCENES } from './rescue_scenes.js';
import { SMOKE_SCENES } from './smoke_scenes.js';
import { SHEEP_MATES, SHEEP_SCENES, SHEEP_WEEKS } from './sheep_scenes.js';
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
const CARGO = 'cargo'; // 荷の底の包み。南方への転戦命令。第1戦の相手がいる南方へ、必ず移る
export const CARGO_WEEKS = { from: 12, to: 15 }; // ふつうは12週。4週間の派遣が、第1戦（16週）でちょうど終わる
const HAYASE = 'hayase'; // 補給先で早瀬に申し込まれ、最初の試合になる
const TRADE = 'trade'; // 補充兵と入れ替わりで、早瀬が自軍に入る
const FEAST = 'feast'; // 同じ釜の飯。第1戦のすぐあと
const MARCH = 'march'; // 北方への転戦命令。第2戦の相手がいる北方へ、必ず移る
export const MARCH_WEEKS = { from: 36, to: 39 }; // ふつうは36週。4週間の派遣が、第2戦（40週）でちょうど終わる
const SNOW = 'snow'; // 春に届いた冬服。第2戦の直前
const THAW = 'thaw'; // その続き。第2戦のすぐあと
const SNOWMAN = 'snowman'; // 雪だるまの見張り。第2戦のあと、北方にいるあいだだけ見られる、3回続きの話
export const TRADE_WEEKS = { from: 20, to: 39 }; // 第1戦（16週）の少しあとから、第2戦（40週）の前まで。必ず起きる
const WASHIO = 'washio';
// 1〜3回目が起きる週。最初の試合（16週）に間に合い、まだ鬼哭島へ渡れない12週までに収める
export const WASHIO_WEEKS = [4, 8, 12];
const TANK = 'tank'; // 戦車隊参上！ 序盤に西方を選んだ人だけが見られる、3回続きの話
export const TANK_WEEKS = { from: 7, to: 35 }; // 出会いの話が終わってから、北方への転戦命令（36週）の前まで。見なかった分は、そのまま終わる
const MUD = 'mud'; // 轟の5台目。補給隊に道をゆずって、泥に沈む
export const MUD_WEEKS = { from: 49, to: 64 }; // ふつうは49週。鬼哭島にいた人は、出たあとに起きる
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
export const SHEEP = 'sheep'; // 羊を連れた、西方の3回続きの話。1回目は西方への転戦命令で、2回目でもう4週とどまる
const ALARM = 'alarm'; // 南方への転戦命令。大空襲の前の週に、必ず移る
export const RAID_WEEK = 150;
const RAID = 'raid'; // 大空襲。会話ではなく、爆撃が2回続く（flow.js の startRaid）。終わった印だけを eventCounts に残す
const SIREN = 'siren'; // 大空襲の直前の会話
const CLOCK = 'clock'; // 大空襲のすぐあとの会話
const SUMMONS = 'summons'; // 黒鉄大隊との試合のため、南方への転戦命令。黒田が「行きたくない」と言う
export const SUMMONS_WEEKS = { from: 152, to: 155 }; // ふつうは152週。4週間の派遣が、第5戦（156週）でちょうど終わる
const BRIDGE = 'bridge'; // 三分の橋。第5戦の直前
const MINUTES = 'minutes'; // 氷室の手帳のわけを明かす。第5戦のすぐあと
export const BONFIRE = 'bonfire'; // 火の番。北方守備隊長の樺山が、消さずにいる焚き火。北方にいるあいだだけ見られる、3回続きの話
export const BONFIRE_FROM = [41, 129, 129]; // 1〜3回目が起き始める週。2回目からは「四年前の冬」の話をするので、そう呼べるころまで待つ
export const CAT = 'cat'; // 隊長には内緒で。氷室の部下と、氷室のあとをつける。1回だけ
export const CAT_WEEKS = { from: 160, to: 195 }; // 第5戦の話が終わってから、最後の命令（196週）の前まで
const RELEASE = 'release'; // 最後の命令。「二百週の日没で戦いを止め、任を解く」。最終戦の4週前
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
const DASH = 'dash'; // 早瀬と神速。1・2回目は走る稽古で、必ず起きる。3回目に早瀬が強くなり、主人公もまれに覚える
const DASH_LAST_WEEKS = [TRADE_WEEKS.to - 1, TRADE_WEEKS.to]; // 早瀬の着任が遅れたとき、間をあけずに1・2回目を起こす週。第2戦に間に合わせる
export const DASH_THIRD_WEEK = 40; // 3回目は、この週から（作者の指定）
export const DASH_THIRD_CHANCE = 0.05; // 3回目が、任務や休養1回ごとに起きる確率
export const DASH_ABILITY_CHANCE = 0.2; // 3回目で、主人公も「神速」を覚える確率
const MANZAI = 'manzai'; // 平田と漫才。大ウケするか、だだすべりするかは運しだい
const MANZAI_AUDIENCE = [KURODA, SAEKI, GASPAR]; // 1〜3回目に見せる相手
const MANZAI_FROM_WEEK = 7;
export const MANZAI_CHANCE = 0.2; // 任務や休養が1回終わるごとの確率
const PAIR = 'pair'; // 泉水と堰口の稽古。2人そろって強くなる
const BUDDY = 'buddy'; // 平田の稽古
const POWER = 'power'; // ガスパルの特訓
const WINGS = 'wings'; // 鷲尾、四度目の空
const FAMILY = 'family'; // 佐伯の約束
const CAPTAIN = 'captain'; // 黒田軍曹の背中
const SCORPION = 'scorpion'; // 黒サソリの果たし状。テイムが入った人だけ
// 隊員が強くなる、3回続きの話。1・2回目は必ず起きて能力値が上がり、3回目に能力を覚える
// front: この戦線にいるときだけ起きる／guests: 隊員ではない登場人物と小物／after: この話が終わってから4週以上あける
export const TRAININGS = {
  [PAIR]: { scenes: PAIR_SCENES, fromWeek: 41 }, // 第2戦（40週）のあと
  [BUDDY]: { scenes: BUDDY_SCENES, fromWeek: 57 }, // 第2戦と第3戦（76週）の、まん中あたり
  [POWER]: { scenes: GASPAR_POWER_SCENES, fromWeek: 77 }, // 第3戦（76週）のあと
  [WINGS]: { scenes: WINGS_SCENES, fromWeek: 90 }, // 第3戦と第4戦（104週）の、まん中あたり
  [FAMILY]: { scenes: FAMILY_SCENES, fromWeek: 105 }, // 第4戦（104週）のあと
  [CAPTAIN]: { scenes: CAPTAIN_SCENES, fromWeek: 129 }, // 第4戦と第5戦（156週）の、まん中あたり
  [SCORPION]: { scenes: SCORPION_SCENES, fromWeek: 17, toWeek: PIRATE_WEEKS.from - 1, front: 'west', guests: SCORPION_GUESTS, after: 'teim' }, // 第1戦（16週）のあと。テイムと会うのと同じ西方だけ。「次は、試合で会おうぜ」と言うので、番外試合の話が始まる前まで
};
const TRAINING_SURE_TIMES = 2;
export const TRAINING_ABILITY_CHANCE = 0.05; // 3回目。任務や休養が1回終わるごとの確率
const TEIM = 'teim'; // テイムとの出会い。西方だけで起き、3回目で部隊に入る
const TEIM_FROM_WEEK = 7;
export const TEIM_CHANCE = 0.1; // 任務や休養が1回終わるごとの確率
const IS_TEIM_DRAWN = Object.hasOwn(TALK_VERSIONS, TEIM); // 会話の立ち絵（img/talk/teim.png）ができるまでは、起こさない
export const TOUJI = 'touji'; // 凍司との出会い。北方だけで起き、3回目で部隊に入る
export const TOUJI_FROM_WEEK = MARCH_WEEKS.from + 1; // 北方への転戦命令のあと
export const TOUJI_CHANCE = 0.2; // 任務や休養が1回終わるごとの確率
export const BLOOD = 'blood'; // 狼の血。凍司が入って4週以上たつと、北方で1回だけ起きる
export const BLOOD_CHANCE = 0.1; // 任務や休養が1回終わるごとの確率
export const BLOOD_ABILITY_CHANCE = 0.03; // 狼の血で、主人公が「狼ノ血脈」も覚える確率
const JOINERS = { [WASHIO]: createWashio, [TEIM]: createTeim, [TOUJI]: createTouji }; // reward の joins に書く名前と、入る隊員
const AKAI = 'akai'; // 赤井三兄弟。1〜3回目に1人ずつ補充兵と入れ替わり、4回目に勢ぞろいする
const AKAI_FROM_WEEK = ROYAL_MATCH_SCHEDULE[0].week + 1; // ベンチの補充兵がそろう、第1戦のあと
export const AKAI_CHANCE = 0.1; // 任務や休養が1回終わるごとの確率
const AKAI_BROTHERS = ['akai_1', 'akai_2', 'akai_3'];
const IS_AKAI_DRAWN = AKAI_BROTHERS.every((id) => Object.hasOwn(TALK_VERSIONS, id));
export const ISLAND = 'island'; // 九つの棚。鬼哭島だけで起きる
export const ISLE_NIGHT = 'isle_night'; // 島の夜。鬼哭島にいるあいだ、何度でも起きる
export const ISLE_NIGHT_CHANCE = 0.2; // 任務や休養が1回終わるごとの確率
export const DARE = 'dare'; // 肝試し。九つの棚の1回目のあと、哭き声の正体がわかる2回目の前に、1回だけ
export const WELL = 'well'; // 井戸の底の灯り。九つの棚の1回目のあとに、1回だけ。見ると、賭場（den.js）へ行ける
export const SHELF = 'shelf'; // 十個目の棚。九つの棚の3回目のあとに、1回だけ
export const LAST_TOOL = 'last_tool'; // 八つ目。前の版で九つの棚を3回目まで見た人が、良い道具を8つそろえたときに、1回だけ
const LEGACY = 'kyuuhou'; // 九つの棚の3回目か、八つ目で覚える「九棚遺志」
const ISLAND_TOOLS = [0, 3]; // 1・2回目が起きる、見つけた道具の種類の数。悪い物も数える。3回目は、良い物が8つそろったとき
const hasAllTools = (state) => countGoodTools(state) === TOOL_KINDS.length;
export const DOLLS = 'dolls'; // 人形の名前。軍医の孤島を訪れるたびに、手術の前に1回ずつ進む
const FOOD = 'food'; // 食べ物だ！ 何度でも起き、見つかるものは毎回変わる
export const FOOD_CHANCE = 0.1; // 任務や休養が1回終わるごとの確率
const FIND = 'find'; // 拾い物はなんですか？ これも何度でも起きる
export const FIND_CHANCE = 0.1; // 任務や休養が1回終わるごとの確率
const LEECH = 'leech'; // ヒルがついてるよ。これも何度でも起きる
export const LEECH_CHANCE = 0.1; // 任務や休養が1回終わるごとの確率
const NICOTINE = 'nicotine'; // 煙草欠乏ス。泉水と堰口が中心。これも何度でも起きる
export const NICOTINE_CHANCE = 0.1; // 任務や休養が1回終わるごとの確率
const WATCH = 'watch'; // 雪の夜の見張り。北方にいるときだけ、何度でも起きる
export const WATCH_CHANCE = 0.2; // 任務や休養が1回終わるごとの確率
export const AMBUSH = 'ambush'; // 吹雪の銃声。北方でゲリラに襲われる。何度でも起きる
export const AMBUSH_CHANCE = 0.1; // 任務や休養が1回終わるごとの確率
export const AMBUSH_LATE = { fromWeek: 100, chance: 0.15 }; // 戦いが長引くと、起きやすくなる
export const AMBUSH_GOOD_CHANCE = 0.4; // 良い結果になる割合。話を選ぶ前に決める（作者の指定）
export const MARCO = 'marco'; // またお世話になります。脱走常習の捕虜マルコ。5回目が最終回
export const MARCO_FROM_WEEK = 20;
export const MARCO_CHANCE = 0.1; // 任務や休養が1回終わるごとの確率
const IS_MARCO_DRAWN = Object.hasOwn(TALK_VERSIONS, MARCO); // 会話の立ち絵（img/talk/marco.png）ができるまでは、起こさない
export const KIAI = 'kiai'; // 気合ガ足ラン。本部の九条剛が、無茶な命令で体力を削る。何度でも起きる
export const KIAI_CHANCE = 0.1; // 任務や休養が1回終わるごとの確率
const IS_KUJO_DRAWN = Object.hasOwn(TALK_VERSIONS, 'kujo_gozo'); // 会話の立ち絵（img/talk/kujo_gozo.png）ができるまでは、起こさない
export const SHIMAZAKI = 'shimazaki'; // 顔が怖い。南方の島崎曹長が、怒鳴りながら親切にしてくれる。南方にいるときだけ、何度でも起きる
export const SHIMAZAKI_CHANCE = 0.1; // 任務や休養が1回終わるごとの確率
const IS_SHIMAZAKI_DRAWN = Object.hasOwn(TALK_VERSIONS, SHIMAZAKI); // 会話の立ち絵（img/talk/shimazaki.png）ができるまでは、起こさない
export const RADIO = 'radio'; // 大本営発表のラジオ。南方にいるときだけ、何度でも起きる
export const RADIO_CHANCE = 0.1; // 任務や休養が1回終わるごとの確率
export const RADIO_GOOD_CHANCE = 0.5; // 良い結果になる割合。話を選ぶ前に決める
export const AWARD = 'award'; // 勲章授与。条件を満たして司令本部へ帰ると、九条司が渡しに来る（medals.js）
export const PYO_GUIDE = 'pyo_guide'; // ピョーって何だ？ 司令本部へ帰ると、軍票と交換所を教わる。1回だけ
export const TEA = 'tea'; // お茶を一杯。司令本部へ帰ると、九条司がにこやかに無理を言う。何度でも起きる
export const TEA_CHANCE = 0.1; // 司令本部へ帰るたびの確率
const IS_TSUKASA_DRAWN = Object.hasOwn(TALK_VERSIONS, 'kujo_tsukasa'); // 会話の立ち絵（img/talk/kujo_tsukasa.png）がなければ、起こさない
export const DUEL = 'duel'; // 夜明けの決闘。泉水とテイムが、先発を賭けて投げ合う。1回だけ
export const DUEL_FROM_WEEK = ROYAL_MATCH_SCHEDULE[0].week + 1; // 第1戦のあと。テイムが入って4週以上たってから
export const WHISTLE = 'whistle'; // 煙草と口笛。その続きで、二人の夜の見張り。1回だけ
export const PITCHERS_CHANCE = 0.2; // 上の2つの、任務や休養が1回終わるごとの確率
export const WRECK_COUNT = 'wreck_count'; // 壊した数くらべ。鷲尾と轟の話。第3戦のあとに、1回だけ
export const FLYING = 'flying'; // 空飛ぶ戦車。その続きに、1回だけ
export const NO_RIDE = 'no_ride'; // 乗る物のない夜。そのまた続きに、1回だけ
export const WRECKS_WEEKS = { from: ROYAL_MATCH_SCHEDULE[2].week + 2, to: 195 }; // 鬼頭が轟の本当のことを明かしたあと、最後の命令の前まで
export const REMATCH = 'rematch'; // 約束の一球。黒サソリが投げ、主人公が打つ。果たし状の3回目のあとに、1回だけ
export const FAVOR = 'favor'; // 悪党の頼みごと。その続きに、1回だけ
export const RAIDER = 'raider'; // 黒サソリ参上。果たし状が届いたあと、西方で何度でも起きる
export const RAIDER_CHANCE = 0.1; // 任務や休養が1回終わるごとの確率
export const ACE = 'ace'; // 今日のエース。決闘のあと、二人が毎回ちがう勝負をする。何度でも起きる
export const ACE_CHANCE = 0.1; // 任務や休養が1回終わるごとの確率
// 何度でも起き、中身が毎回変わる出来事。lastFlag: 前に出た話の番号を残す eventFlags の名前／front: この戦線にいるときだけ起きる／fromWeek: 起き始める週（なければ REPEAT_FROM_WEEK）／guests: 部隊の人ではない出演者／after: この話を見た人だけ／late: この週からの確率／goodChance: 良い話（場面の isGood）になる割合
// 場面に visits があれば、それまでに起きた回数がその間のときだけ選ぶ。isReady があれば、その条件（state を渡す）がそろったときだけ
// rareChance: めったに起きない話（場面の isRare）になる割合
const HOME = 'home'; // 戦線ではなく、司令本部へ帰ったときだけ起きる印。state.front には入らないので、dueEvent では起きない
const REPEATABLES = {
  [WATCH]: { scenes: WATCH_SCENES, chance: WATCH_CHANCE, lastFlag: 'lastWatch', front: 'north' },
  [AMBUSH]: { scenes: AMBUSH_SCENES, chance: AMBUSH_CHANCE, late: AMBUSH_LATE, goodChance: AMBUSH_GOOD_CHANCE, lastFlag: 'lastAmbush', front: 'north', guests: AMBUSH_GUESTS },
  [FOOD]: { scenes: FOOD_SCENES, chance: FOOD_CHANCE, lastFlag: 'lastFood' },
  [FIND]: { scenes: FIND_SCENES, chance: FIND_CHANCE, lastFlag: 'lastFind' },
  [LEECH]: { scenes: LEECH_SCENES, chance: LEECH_CHANCE, lastFlag: 'lastLeech' },
  [NICOTINE]: { scenes: NICOTINE_SCENES, chance: NICOTINE_CHANCE, lastFlag: 'lastNicotine' },
  [MARCO]: { scenes: MARCO_SCENES, chance: MARCO_CHANCE, lastFlag: 'lastMarco', fromWeek: MARCO_FROM_WEEK, guests: MARCO_GUESTS },
  [KIAI]: { scenes: KIAI_SCENES, chance: KIAI_CHANCE, lastFlag: 'lastKiai', guests: KIAI_GUESTS },
  [SHIMAZAKI]: { scenes: SHIMAZAKI_SCENES, chance: SHIMAZAKI_CHANCE, lastFlag: 'lastShimazaki', front: 'south', guests: SHIMAZAKI_GUESTS },
  [RADIO]: { scenes: RADIO_SCENES, chance: RADIO_CHANCE, goodChance: RADIO_GOOD_CHANCE, lastFlag: 'lastRadio', front: 'south', fromWeek: RADIO_WEEKS.from, guests: RADIO_GUESTS, mates: RADIO_MATES },
  [ISLE_NIGHT]: { scenes: ISLE_NIGHT_SCENES, chance: ISLE_NIGHT_CHANCE, lastFlag: 'lastIsleNight', front: 'curse' },
  [RAIDER]: { scenes: RAIDER_SCENES, chance: RAIDER_CHANCE, lastFlag: 'lastRaider', front: 'west', guests: VILLAIN_GUESTS, after: SCORPION },
  [ACE]: { scenes: ACE_SCENES, chance: ACE_CHANCE, lastFlag: 'lastAce', after: DUEL },
  [TAICHO]: { scenes: TAICHO_SCENES, chance: TAICHO_CHANCE, rareChance: LEARN_CHANCE, lastFlag: 'lastTaicho', fromWeek: TAICHO_WEEKS.from, guests: TAICHO_GUESTS, after: TAICHO_MEET },
  [TEA]: { scenes: TEA_SCENES, chance: TEA_CHANCE, lastFlag: 'lastTea', front: HOME, guests: TEA_GUESTS },
};
const REPEAT_FROM_WEEK = 7;
// 終わったあと、次の話まで4週以上あける出来事。値は、あける相手
const GAP_BEFORE = { [WASHIO]: WASHIO, [TANK]: TANK, [SNOWMAN]: SNOWMAN, [BONFIRE]: BONFIRE, [SMOKE]: SMOKE, [TRADE]: DASH, [DASH]: DASH, [MANZAI]: MANZAI, [PAIR]: PAIR, [BUDDY]: BUDDY, [POWER]: POWER, [WINGS]: WINGS, [FAMILY]: FAMILY, [CAPTAIN]: CAPTAIN, [SCORPION]: SCORPION, [TEIM]: TEIM, [TOUJI]: TOUJI, [AKAI]: AKAI, [FOOD]: FOOD, [FIND]: FIND, [LEECH]: LEECH, [NICOTINE]: NICOTINE, [WATCH]: WATCH, [AMBUSH]: AMBUSH, [RADIO]: RADIO, [MARCO]: MARCO, [KIAI]: KIAI, [SHIMAZAKI]: SHIMAZAKI, [TEA]: TEA, [TAICHO_MEET]: TAICHO, [TAICHO]: TAICHO, [DUEL]: WHISTLE, [WHISTLE]: ACE, [ACE]: ACE, [ISLE_NIGHT]: ISLE_NIGHT, [DARE]: DARE, [WELL]: WELL, [SHELF]: SHELF, [LAST_TOOL]: LAST_TOOL, [REMATCH]: FAVOR, [FAVOR]: FAVOR, [RAIDER]: RAIDER, ...Object.fromEntries([TAG_TWIN, ...OMENS, ...DEEPS].map((id) => [id, OMEN])), [WRECK_COUNT]: FLYING, [FLYING]: NO_RIDE };
const MAX_STAMINA = 100;
const MAX_STAT = 100; // 隊員の能力値の上限
const MAX_SPEED_KMH = 165; // 球速だけは、別の上限
const MIN_STAMINA = 1; // 会話で体力が減っても、力尽きることはない

// 会話の場面。pages は上から順に見せ、最後に reward（もらえるもの）を見せる。
// who: 話す人（なければ地の文）／put: 立つ場所／face: 表情／move: 'jump' は大きく跳ねる
// lit: 煙草をくわえている人（変わるページにだけ、全員分を書く）
// looks: 途中で姿が変わる人と、その絵（img/talk/ の名前）
// sign: 出したままにする部隊の看板の文字／place: 戦線とは別の景色の名前（場面ごと。途中で替わる話は、替わるページに書く。null と書けば、いまの戦線へ戻る）
// tank: 奥に見える轟の戦車（変わるページにだけ書く。whole は無事、mud は泥に沈んだ姿、wreck は壊れた姿、boat は浜の舟、海王団の船は、offing が沖、dock が桟橋に着く所、ship が泊まった姿、leave が離れる所、gone が沖へ帰る姿、wing は翼を付けた姿、fly は浮いた姿、pond は池に落ちた姿）
// noise: そのページで1回だけ鳴らす音（js/tank_data.js・js/crash_data.js・js/gunfire_data.js の名前。勲章授与と、最終戦のあとの点呼は siren）／loop: くり返す音（エンジン・残り火）の入／切。書かなければ、戦車が whole の間だけ鳴る（どちらも js/talk_sound.js）
// hush: そのページから、環境音を止める。false と書いたページで、また流す。静かな場面では、話す人に move: 'still' と書くと、跳ねない
// red: 景色を赤くする。false と書くまで続く
// night: 夜にする。朝になるページに false と書くまで続く／dark: そのページだけ、真っ暗にして人も消す（どちらも青い幕をかけるだけで、景色の絵は替えない）
// shivers: そのページで、話していなくても震える人や物／named: 名札に、いつもと違う名前を出す
// unmet: まだ見ていない出来事（id）があるときだけ、text の代わりに見せる文（{ id, text }）
// choices: 選ぶページ。ボタンに出す言葉を並べる。選ぶまで先へ進めず、飛ばしても、ここで止まる
// lineup・build: 並ぶ順番を始めに決め（event.order）、選んだ人（event.answer）と合わせて、場面を組み立てる話（kaii_omen_scenes.js の「名前を呼べ」）。人を選ばない話は、lineup の代わりに、ボタンの順の答えを answers に書く
// curtain: そのページの、賭場の紅い幕。closed は閉じたまま、opening は開く、closing は閉じる。閉じている間は、人も見えない
// tagged: 三〇七札を九つ目の棚に置いているときだけ、text の代わりに見せる文
// cheers: そのページで、話していなくても跳ねて喜ぶ人
// shakes: そのページで画面が揺れる
// puffs: そのページで、弾や雪の当たった所に雪煙が上がる
// falls: 墜落した機体が、そのページで空から落ちてくる
// gift: 吹き出しに出す物の絵（js/item_icon.js の名前。変わるページにだけ書く。2つ並べるなら配列。null でしまう）。もらえるものに item があれば、書かなくても出る
// photo: 佐伯の写真がある所（変わるページにだけ書く。null でしまう）
// bonus: 主人公が能力も覚えたときだけ、もらえるもののあとに見せるページ（2ページ以上なら配列）
// outcomes: 結果が2つに分かれる話（hit と miss）。pages のあとに続けて見せる。どちらになるかは hitChance で始めに決める
// outcomeOf: それまでの進み方（state）で結果を選ぶ話。outcomes の名前は、hit と miss でなくてよい
// hasPyo・hasLearner: ピョーの額や、能力を覚える人を、始めに決める話（taicho.js）
// reward は、2ページに分けるなら配列
// put と face は、変わる人だけを書く。場所と表情の名前は ui_event.js の SPOTS と FACES
const SCENES = { ...LESSON_SCENES, ...KAII_SCENES, ...OMEN_SCENES, ...DEEP_SCENES, ...END_SCENES, ...BOWL_SCENES, ...PIRATE_TALKS, [TAICHO_MEET]: TAICHO_MEET_SCENES, [TAICHO]: TAICHO_SCENES, [TAICHO_HOME]: TAICHO_HOME_SCENES, [SHEEP]: SHEEP_SCENES, [AMBUSH]: AMBUSH_SCENES, [RADIO]: RADIO_SCENES, [AWARD]: AWARD_SCENES, [PYO_GUIDE]: PYO_GUIDE_SCENES, [TOUJI]: TOUJI_SCENES, [BLOOD]: BLOOD_SCENES, [SNOWMAN]: SNOWMAN_SCENES, [AKAI]: AKAI_SCENES, [RELEASE]: RELEASE_SCENES, [MUSTER]: MUSTER_SCENES, [ROLLCALL]: ROLLCALL_SCENES, [SUMMONS]: SUMMONS_SCENES, [BRIDGE]: BRIDGE_SCENES, [MINUTES]: MINUTES_SCENES, [ALARM]: ALARM_SCENES, [SIREN]: SIREN_SCENES, [CLOCK]: CLOCK_SCENES, [INTRO]: INTRO_SCENES, [KURODA]: KURODA_SCENES, [GASPAR]: GASPAR_SCENES, [SAEKI]: SAEKI_SCENES, [BOND]: BOND_SCENES, [CARGO]: CARGO_SCENES, [HAYASE]: HAYASE_SCENES, [FEAST]: FEAST_SCENES, [MARCH]: MARCH_SCENES, [SNOW]: SNOW_SCENES, [INVITE]: INVITE_SCENES, [GLOVE]: GLOVE_SCENES, [BARE]: BARE_SCENES, [THAW]: THAW_SCENES, [TRADE]: TRADE_SCENES, [SMOKE]: SMOKE_SCENES, [WASHIO]: WASHIO_SCENES, [TANK]: TANK_SCENES, [MUD]: MUD_SCENES, [SHIELD]: SHIELD_SCENES, [RIDE]: RIDE_SCENES, [ROAST]: ROAST_SCENES, [TRUTH]: TRUTH_SCENES, [RESOLVE]: RESOLVE_SCENES, [DASH]: DASH_SCENES, [MANZAI]: MANZAI_SCENES, [PAIR]: PAIR_SCENES, [BUDDY]: BUDDY_SCENES, [POWER]: GASPAR_POWER_SCENES, [WINGS]: WINGS_SCENES, [FAMILY]: FAMILY_SCENES, [CAPTAIN]: CAPTAIN_SCENES, [SCORPION]: SCORPION_SCENES, [TEIM]: TEIM_SCENES, [ISLAND]: ISLAND_SCENES, [DOLLS]: CLINIC_SCENES, [FOOD]: FOOD_SCENES, [FIND]: FIND_SCENES, [LEECH]: LEECH_SCENES, [NICOTINE]: NICOTINE_SCENES, [WATCH]: WATCH_SCENES, [MARCO]: MARCO_SCENES, [KIAI]: KIAI_SCENES, [SHIMAZAKI]: SHIMAZAKI_SCENES, [TEA]: TEA_SCENES, [BONFIRE]: BONFIRE_SCENES, [CAT]: CAT_SCENES, [DUEL]: DUEL_SCENES, [WHISTLE]: WHISTLE_SCENES, [ACE]: ACE_SCENES, [ISLE_NIGHT]: ISLE_NIGHT_SCENES, [DARE]: DARE_SCENES, [WELL]: WELL_SCENES, [SHELF]: SHELF_SCENES, [LAST_TOOL]: LAST_TOOL_SCENES, [REMATCH]: REMATCH_SCENES, [FAVOR]: FAVOR_SCENES, [RAIDER]: RAIDER_SCENES, [WRECK_COUNT]: COUNT_SCENES, [FLYING]: FLYING_SCENES, [NO_RIDE]: NIGHT_SCENES };

// いまの出来事の場面。結果が分かれる話は、決まったほうの続きをつなげる
function sceneOf(event) {
  const { id, step, outcome = 'hit' } = event;
  const scene = (SCENES[id] ?? WASHIO_SCENES)[step];
  if (scene.build) return { ...scene, ...scene.build(event) };
  const ending = scene.outcomes?.[outcome];
  return ending ? { ...scene, ...ending, pages: [...scene.pages, ...ending.pages] } : scene;
}

// 墜落した飛行機と煙が見えるのは、鷲尾を助ける出来事だけ
export const hasWreck = ({ event }) => (event?.id ?? WASHIO) === WASHIO;

// 戦線とは別の景色で話すときの、その名前。ページに place があれば、そこから景色が替わる
export function placeOf({ event }) {
  const { pages, place } = sceneOf(event);
  const changed = pages.slice(0, (event.page ?? 0) + 1).findLast((page) => page.place !== undefined);
  return changed ? changed.place : place;
}

// 紅い幕が出てくる話か
export const hasCurtain = ({ event }) => sceneOf(event).pages.some(({ curtain }) => curtain);

// 写真が出てくる話か
export const hasPhoto = ({ event }) => sceneOf(event).pages.some(({ photo }) => photo);

// 戦車が出てくる話か
export const hasTank = ({ event }) => sceneOf(event).pages.some(({ tank }) => tank);

// 音が付く話か（浜の舟には、音がない）
export const hasNoise = ({ event }) => sceneOf(event).pages.some(({ noise }) => noise);

// 雪煙が上がる話か
export const hasPuffs = ({ event }) => sceneOf(event).pages.some(({ puffs }) => puffs);

// 週の帯を出さない話か
export const isTimeless = ({ event }) => Boolean(sceneOf(event).hasNoWeek);

// 出来事に出てくる人
export const castOf = ({ event }) => [...new Set(sceneOf(event).pages.flatMap(({ put = {} }) => Object.keys(put)))];

// 途中で替わる姿の絵の名前
export const looksIn = ({ event }) => [...new Set(sceneOf(event).pages.flatMap(({ looks = {} }) => Object.values(looks)))];

const countOf = ({ eventCounts }, id) => eventCounts?.[id] ?? 0;
const metCount = (state) => countOf(state, WASHIO);

export function isEventDue(state) {
  const { week, front, team = [], eventFlags } = state;
  const met = metCount(state);
  return front !== 'curse' // 鬼哭島には飛行機が来ない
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
const MATCH_FLAGS = { [ROYAL_MATCH_SCHEDULE[0].week]: 'firstMatch', [ROYAL_MATCH_SCHEDULE[1].week]: 'secondMatch', [ROYAL_MATCH_SCHEDULE[2].week]: 'thirdMatch', [ROYAL_MATCH_SCHEDULE[3].week]: 'fourthMatch', [ROYAL_MATCH_SCHEDULE[4].week]: 'fifthMatch', [ROYAL_MATCH_SCHEDULE[5].week]: 'finalMatch', ...PIRATE_FLAGS };

// 試合の結果を残す。試合後の会話の、はじめのやりとりが変わる
export function rememberMatch(state, { team = 0, enemy = 0 } = {}) {
  const flag = MATCH_FLAGS[state.week];
  if (!flag) return state;
  const result = team === enemy ? 'draw' : team > enemy ? 'win' : 'lose';
  return { ...state, eventFlags: { ...state.eventFlags, [flag]: result } };
}

const areHere = ({ team = [] }, ids) => ids.every((id) => team.some((member) => member.id === id));
const isCargoDue = (state) => state.week >= CARGO_WEEKS.from && state.week <= CARGO_WEEKS.to && countOf(state, CARGO) === 0
  && areHere(state, ['hirata', SAEKI, KURODA]);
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
const isSheepDue = (state) => {
  const { from, to } = SHEEP_WEEKS[countOf(state, SHEEP)] ?? {};
  return state.week >= from && state.week <= to && areHere(state, SHEEP_MATES);
};
// いま届く転戦命令。なければ null
const dueOrder = (state) => (isCargoDue(state) && CARGO) || (isMarchDue(state) && MARCH) || (isRideDue(state) && RIDE) || (isSheepDue(state) && SHEEP) || (isAlarmDue(state) && ALARM) || null;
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
// 轟の5・6台目。轟は、鬼哭島には来ない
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

// 北方にいるあいだに起きる。冬服の話の続きなので、第2戦のあとの話（THAW）を見た人だけ。4週以上あける
export function isSnowmanDue(state) {
  const met = countOf(state, SNOWMAN);
  if (state.front !== 'north' || met >= SNOWMAN_SCENES.length || countOf(state, THAW) === 0) return false;
  if (state.week < (state.eventFlags?.snowmanNextWeek ?? 0)) return false;
  const isMate = (id) => id !== 'yukimura' && !id.startsWith('snow');
  return areHere(state, castOf({ event: { id: SNOWMAN, step: met } }).filter(isMate));
}

// 北方にいるあいだに起きる。4週以上あけるので、1回の派遣で1話ずつ進む
export function isBonfireDue(state) {
  const met = countOf(state, BONFIRE);
  if (state.front !== 'north' || met >= BONFIRE_SCENES.length) return false;
  if (state.week < Math.max(BONFIRE_FROM[met], state.eventFlags?.bonfireNextWeek ?? 0)) return false;
  return areHere(state, castOf({ event: { id: BONFIRE, step: met } }).filter((id) => !BONFIRE_GUESTS.includes(id)));
}

// 第5戦のあとの話（MINUTES）で、氷室が「三分」待っていたことを知った人だけ。鬼哭島では起きない
export function isCatDue(state) {
  const { week, front } = state;
  if (front === 'curse' || week < CAT_WEEKS.from || week > CAT_WEEKS.to) return false;
  if (countOf(state, CAT) > 0 || countOf(state, MINUTES) === 0) return false;
  return areHere(state, castOf({ event: { id: CAT, step: 0 } }).filter((id) => !CAT_GUESTS.includes(id)));
}

// 泉水とテイムの話が、いま起きてよいか（確率は含めない）。煙草と口笛は、決闘を見た人だけ
export function canPitchersMeet(state, id) {
  const { week, front, eventFlags } = state;
  if (front === 'curse' || countOf(state, id) > 0 || (id === WHISTLE && countOf(state, DUEL) === 0)) return false;
  if (week < Math.max(DUEL_FROM_WEEK, eventFlags?.teimNextWeek ?? 0, eventFlags?.[`${id}NextWeek`] ?? 0)) return false;
  return areHere(state, castOf({ event: { id, step: 0 } }));
}

// 黒サソリと投げ合う話。果たし状を3回とも見た人だけに、西方で、4週以上あけて順に1回ずつ起きる
export function dueVillain(state) {
  const { week, front, eventFlags } = state;
  if (front !== 'west' || countOf(state, SCORPION) < SCORPION_SCENES.length) return null;
  const id = [REMATCH, FAVOR].find((tale) => countOf(state, tale) === 0);
  if (!id || week < Math.max(eventFlags?.scorpionNextWeek ?? 0, eventFlags?.favorNextWeek ?? 0)) return null;
  const members = castOf({ event: { id, step: 0 } }).filter((person) => !VILLAIN_GUESTS.includes(person));
  return areHere(state, members) ? id : null;
}

// 鷲尾と轟の話。4週以上あけて、順に1回ずつ起きる
export function dueWrecks(state) {
  const { week, front, eventFlags } = state;
  if (front === 'curse' || week < WRECKS_WEEKS.from || week > WRECKS_WEEKS.to) return null;
  const id = [WRECK_COUNT, FLYING, NO_RIDE].find((tale) => countOf(state, tale) === 0);
  if (!id || week < (eventFlags?.[`${id}NextWeek`] ?? 0)) return null;
  return areHere(state, castOf({ event: { id, step: 0 } }).filter((person) => !WRECKS_GUESTS.includes(person))) ? id : null;
}

const hasLegacy = ({ team = [] }) => team.some(({ id, abilities = [] }) => id === 'hero' && abilities.some((ability) => (ability?.id ?? ability) === LEGACY));

// 鬼哭島で1回だけ起きる話。九つの棚（ISLAND）の進み具合で決まる
export function dueIsleTale(state) {
  if (state.front !== 'curse') return null;
  const seen = countOf(state, ISLAND);
  const tales = [seen === 1 && DARE, seen === ISLAND_SCENES.length && SHELF, seen > 0 && WELL, seen === ISLAND_SCENES.length && hasAllTools(state) && !hasLegacy(state) && LAST_TOOL].filter(Boolean); // 見られる間が短い話を先にする
  return tales.find((id) => countOf(state, id) === 0 && areHere(state, castOf({ event: { id, step: 0 } }))) ?? null;
}

// 何度でも起きる出来事の、いま選べる話の番号。前と同じ話、済んだ1回きりの話、いない隊員が出る話は選ばない
const stepsOf = ({ week, front, team = [], eventFlags = {}, eventCounts, food }, id) => REPEATABLES[id].scenes
  .map((scene, step) => ({ ...scene, step }))
  .filter(({ weeks, step }) => week >= weeks.from && week <= weeks.to && step !== eventFlags[REPEATABLES[id].lastFlag])
  .filter(({ visits }) => !visits || (countOf({ eventCounts }, id) >= visits.from && countOf({ eventCounts }, id) <= visits.to))
  .filter(({ isReady }) => !isReady || isReady({ team, food }))
  .filter(({ needsHealthy }) => !needsHealthy || team.some(({ id: person, status }) => person === needsHealthy && status === STATUS_DEFAULT))
  .filter(({ metEvent }) => !metEvent || countOf({ eventCounts }, metEvent) > 0) // その人に、もう会っているときだけ
  .filter(({ isWarmOnly, isColdOnly, onceFlag }) => !(isWarmOnly && front === 'north') && !(isColdOnly && front !== 'north') && !eventFlags[onceFlag])
  .filter(({ step }) => castOf({ event: { id, step } }).every((person) => REPEATABLES[id].guests?.includes(person) || team.some((member) => member.id === person)))
  .map(({ step }) => step);

const canRepeat = (state, id) => (state.front !== 'curse' || REPEATABLES[id].front === 'curse') // 鬼哭島では、島の夜だけが起きる
  && (REPEATABLES[id].front ?? state.front) === state.front
  && areHere(state, REPEATABLES[id].mates ?? []) // mates: 話に出なくても、隊にいないと起きない人
  && (!REPEATABLES[id].after || countOf(state, REPEATABLES[id].after) > 0)
  && state.week >= Math.max(REPEATABLES[id].fromWeek ?? REPEAT_FROM_WEEK, state.eventFlags?.[`${id}NextWeek`] ?? 0)
  && stepsOf(state, id).length > 0;

// 九条剛が、いま来てよいか（確率は含めない）
export const canMeetKujo = (state) => canRepeat(state, KIAI);

// 司令本部へ帰ったときに、ピョーの説明を聞くか。途中のセーブでも、次に帰ったときに1回だけ起きる
export const isPyoGuideDue = (state) => countOf(state, PYO_GUIDE) === 0 && areHere(state, castOf({ event: { id: PYO_GUIDE, step: 0 } }));

// 司令本部へ帰ったときに、九条司に呼ばれるか。その週にほかの出来事があったら、呼ばれない
export const isTeaDue = (state, rng = Math.random) => IS_TSUKASA_DRAWN && state.eventFlags?.lastEventWeek !== state.week
  && canRepeat({ ...state, front: HOME }, TEA) && rng() < TEA_CHANCE;

// 島崎曹長が、いま来てよいか（確率は含めない）
export const canMeetShimazaki = (state) => canRepeat(state, SHIMAZAKI);

// マルコの話が、いま起きてよいか（確率は含めない）
export const canMeetMarco = (state) => canRepeat(state, MARCO);

const repeatChance = ({ week }, { chance, late }) => (late && week >= late.fromWeek ? late.chance : chance);

function pickStep(state, id, rng) {
  const { scenes, goodChance, rareChance } = REPEATABLES[id];
  const all = stepsOf(state, id);
  const [mark, chance] = rareChance === undefined ? ['isGood', goodChance] : ['isRare', rareChance];
  const isHit = chance !== undefined && rng() < chance;
  const side = chance === undefined ? all : all.filter((step) => Boolean(scenes[step][mark]) === isHit);
  const steps = side.length > 0 ? side : all;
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

// 早瀬が入ってから、4週以上ずつあけて起きる。1・2回目は必ず、3回目は40週目から、たまに起きる
function isDashDue(state, rng) {
  const { week, team = [], eventFlags } = state;
  const met = countOf(state, DASH);
  if (met >= DASH_SCENES.length || !team.some(({ id }) => id === HAYASE)) return false;
  const isTime = week >= (eventFlags?.dashNextWeek ?? 0);
  if (met < DASH_LAST_WEEKS.length) return isTime || (week >= DASH_LAST_WEEKS[met] && week <= TRADE_WEEKS.to);
  return isTime && week >= DASH_THIRD_WEEK && rng() < DASH_THIRD_CHANCE;
}

// 隊員が強くなる、続きものの話。4週以上ずつあけて起きる。1・2回目は必ず、3回目はたまに
function isTrainingDue(state, id, rng) {
  const { week, eventFlags } = state;
  const { scenes, fromWeek, toWeek = Infinity, front, guests = [], after = id } = TRAININGS[id];
  if ((front && front !== state.front) || week > toWeek) return false;
  const met = countOf(state, id);
  if (met >= scenes.length || week < Math.max(fromWeek, eventFlags?.[`${id}NextWeek`] ?? 0, eventFlags?.[`${after}NextWeek`] ?? 0)) return false;
  const isCastHere = areHere(state, castOf({ event: { id, step: met } }).filter((person) => !guests.includes(person)));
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

// 凍司と出会う話が、いま起きてよいか（確率は含めない）。4週以上ずつあける。3回目は、樺山の焚き火（BONFIRE）を見た人だけ
export function canMeetTouji(state) {
  const met = countOf(state, TOUJI);
  if (state.front !== 'north' || met >= TOUJI_SCENES.length || areHere(state, [TOUJI])) return false;
  if (state.week < Math.max(TOUJI_FROM_WEEK, state.eventFlags?.toujiNextWeek ?? 0)) return false;
  if (met === TOUJI_SCENES.length - 1 && countOf(state, BONFIRE) === 0) return false;
  return areHere(state, castOf({ event: { id: TOUJI, step: met } }).filter((id) => !TOUJI_GUESTS.includes(id)));
}

// 狼の血が、いま起きてよいか（確率は含めない）
export const canShareBlood = (state) => state.front === 'north' && countOf(state, BLOOD) === 0
  && state.week >= (state.eventFlags?.toujiNextWeek ?? 0) && areHere(state, castOf({ event: { id: BLOOD, step: 0 } }));

// 鬼哭島の話。1回目は上陸してすぐ、2・3回目は道具がそろった任務のあとに、必ず起きる
export function isIslandDue(state) {
  const met = countOf(state, ISLAND);
  const isReady = met < ISLAND_TOOLS.length ? countTools(state) >= ISLAND_TOOLS[met] : hasAllTools(state);
  return state.front === 'curse' && met < ISLAND_SCENES.length && isReady && areHere(state, castOf({ event: { id: ISLAND, step: met } }));
}

// 軍医の孤島の話が、まだ残っているか
export const isDollsDue = (state) => countOf(state, DOLLS) < CLINIC_SCENES.length && areHere(state, ['hirata']);

// 赤井三兄弟。替わる補充兵がいて、前の回から4週以上たっているとき。鬼哭島には来ない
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
  const pirate = duePirate(state); // 番外試合の話も、待たずに起こす
  if (pirate) return pirate;
  if (isIslandDue(state)) return ISLAND; // 島を離れると見られないので、待たせない
  if (isTwinDue(state)) return TAG_TWIN;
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
  if (isSnowmanDue(state)) return SNOWMAN;
  if (isConvoyDue(state, MUD, MUD_WEEKS, ['hirata', 'gaspar'])) return MUD;
  if (isConvoyDue(state, SHIELD, SHIELD_WEEKS, ['hirata', KURODA])) return SHIELD;
  const isle = dueIsleTale(state);
  if (isle) return isle;
  if (isBonfireDue(state)) return BONFIRE; // 期限のある轟の話を先にする
  if (isCatDue(state)) return CAT;
  const taicho = dueTaicho(state);
  if (taicho) return taicho;
  const training = Object.keys(TRAININGS).find((id) => isTrainingDue(state, id, rng));
  if (training) return training;
  const villain = dueVillain(state);
  if (villain) return villain;
  const wrecks = dueWrecks(state);
  if (wrecks) return wrecks;
  const kaii = dueKaii(state, rng);
  if (kaii) return kaii;
  const lesson = dueLesson(state, rng); // めったに起きないので、ほかの確率の話より先に選ぶ
  if (lesson) return lesson;
  if (isSmokeDue(state, rng)) return SMOKE;
  if (IS_TEIM_DRAWN && isTeimDue(state, rng)) return TEIM;
  if (canMeetTouji(state) && rng() < TOUJI_CHANCE) return TOUJI;
  if (canShareBlood(state) && rng() < BLOOD_CHANCE) return BLOOD;
  const pitchers = [DUEL, WHISTLE].find((id) => canPitchersMeet(state, id));
  if (pitchers && rng() < PITCHERS_CHANCE) return pitchers;
  if (canLearnResolve(state) && rng() < RESOLVE_CHANCE) return RESOLVE;
  if (canPlayManzai(state) && rng() < MANZAI_CHANCE) return MANZAI;
  if (IS_AKAI_DRAWN && isAkaiDue(state, rng)) return AKAI;
  return Object.keys(REPEATABLES).filter((id) => (id !== MARCO || IS_MARCO_DRAWN) && (id !== KIAI || IS_KUJO_DRAWN) && (id !== SHIMAZAKI || IS_SHIMAZAKI_DRAWN)).find((id) => canRepeat(state, id) && rng() < repeatChance(state, REPEATABLES[id])) ?? null;
}

const BONUS_CHANCES = { [SMOKE]: SMOKE_ABILITY_CHANCE, [DASH]: DASH_ABILITY_CHANCE, [BLOOD]: BLOOD_ABILITY_CHANCE, ...PIRATE_BONUS }; // 会話の bonus（主人公が能力も覚える）が付く確率

// 並ぶ順番を決める
const shuffle = (list, rng) => list.map((id) => ({ id, at: rng() })).sort((a, b) => a.at - b.at).map(({ id }) => id);

// 能力も覚えるか、結果がどちらになるか、何をもらうかは始めに決めて残し、途中で読み込み直しても変わらないようにする
export function openEvent(state, id = WASHIO, rng = Math.random) {
  const step = id === AWARD ? AWARDS.indexOf(dueMedal(state)) : REPEATABLES[id] ? pickStep(state, id, rng) : Math.min(countOf(state, id), SCENES[id].length - 1);
  const { bonus, bonusOn, hitChance, riskyFrom = 0, randomItems, outcomeFlag, outcomeOf, hasPyo, hasLearner, lineup, reward } = SCENES[id][step];
  const isLearnt = state.team?.some((member) => member.id === 'hero' && member.abilities?.some(({ id: owned }) => [bonus].flat().some((page) => page?.ability === owned)));
  const outcome = outcomeOf ? outcomeOf(state) : outcomeFlag ? state.eventFlags?.[outcomeFlag] : hitChance && (state.week < riskyFrom || rng() < hitChance ? 'hit' : 'miss');
  const isBonus = Boolean(bonus) && !isLearnt && (!bonusOn || bonusOn === outcome) && rng() < BONUS_CHANCES[id]; // bonusOn は、bonus が付く結果（outcome）
  const item = randomItems?.[Math.floor(rng() * randomItems.length)];
  state.event = { id, step, page: 0, ...(isBonus && { isBonus }), ...(outcome && { outcome }), ...(item && { item }), ...(hasPyo && { pyo: rollPyo(rng) }), ...(hasLearner && { learner: rollLearner(state, rng) }), ...(lineup && { order: shuffle(lineup, rng) }) };
  state.screen = 'event';
  if (reward?.isLanded && state.front !== reward.marchesTo) state.passage = 'out'; // 着いたあとの話なので、先に船を見せる
  return state;
}

// 種類が毎回変わるものは、始めに決めた1つにする
const withItem = (reward, id) => ({ ...reward, item: { id, count: 1 }, text: reward.text.replace('{item}', ITEM_DEFS[id].name) });

const rewardsOf = (event) => {
  const { reward: base, bonus, randomItems } = sceneOf(event);
  const given = randomItems ? withItem(base, event.item ?? randomItems[0]) : base;
  const paid = event.pyo ? withPyo(given, event.pyo) : given;
  const reward = event.learner ? withLearner(paid, event.learner) : paid;
  return (event.isBonus ? [reward, bonus] : [reward]).flat();
};

// いま見せるページ。put と face は、そのページまでに決まった全員分。最後のページは、もらえるもの
export function eventPage(state) {
  const { event } = state;
  const all = [...sceneOf(event).pages, ...rewardsOf(event)];
  const shown = all.slice(0, event.page + 1);
  const { who = null, move = 'hop', text, tagged, unmet, noise = null, falls = false, shakes = false, puffs = false, cheers = [], shivers = [], named = null, dark = false, choices = null, curtain = null, ability = null, showsAbility = false } = shown[shown.length - 1];
  const gather = (key) => Object.assign({}, ...shown.map((page) => page[key]));
  const lit = shown.filter((page) => page.lit).pop()?.lit ?? [];
  const sign = shown.find((page) => page.sign)?.sign ?? null;
  const tank = shown.filter((page) => page.tank).pop()?.tank ?? null;
  const loopAt = shown.filter((page) => page.tank || 'loop' in page).pop();
  const hasLoop = loopAt?.loop ?? loopAt?.tank === 'whole';
  const photo = shown.filter((page) => 'photo' in page).pop()?.photo ?? null;
  const giver = shown.filter((page) => 'gift' in page || page.item).pop();
  const gift = giver?.item?.id ?? giver?.gift ?? null;
  const isHushed = shown.findLast((page) => 'hush' in page)?.hush ?? false;
  const isNight = shown.findLast((page) => 'night' in page)?.night ?? false;
  const isRed = shown.findLast((page) => 'red' in page)?.red ?? false;
  const line = (tagged && isTagPlaced(state) && tagged) || (unmet && countOf(state, unmet.id) === 0 && unmet.text) || text;
  return { who, named, move, cheers, shivers, isHushed, isNight, isRed, isDark: dark, choices, curtain, text: line, lit, sign, tank, noise, hasLoop, falls, shakes, puffs, photo, gift, put: gather('put'), face: gather('face'), looks: gather('looks'), marks: gather('marks'), badge: showsAbility ? ability : null, isLast: !choices && event.page >= all.length - 1 };
}

// 同じ能力は、二重に覚えない
const learn = (member, ability) => {
  const abilities = member.abilities ?? [];
  return abilities.some(({ id }) => id === ability) ? member : { ...member, abilities: [...abilities, ABILITY_DEFS[ability]] };
};

// 隊員を強くする。stats は { 能力値の名前: 上がる数 }、ability は覚える能力、loses は消える弱点
export function grow(member, { stats = {}, ability, loses }) {
  const grown = Object.entries(stats)
    .reduce((current, [key, amount]) => ({ ...current, [key]: Math.min(key === 'speedKmh' ? MAX_SPEED_KMH : MAX_STAT, (current[key] ?? 0) + amount) }), member);
  const eased = loses ? { ...grown, abilities: (grown.abilities ?? []).filter(({ id }) => id !== loses) } : grown;
  return ability ? learn(eased, ability) : eased;
}

// 命令で戦線を移る。残りの週は、次の試合か、until の週までに合わせる。もうその戦線にいるときと、会話の前に着いているとき（isLanded）は、船を出さない
function marchTo(state, front, until = ROYAL_MATCH_SCHEDULE.find(({ week }) => week > state.week).week, isLanded = false) {
  if (!isLanded && state.front !== front) state.passage = 'out';
  noteDeparture(state, front);
  state.front = front;
  state.hasRested = false;
  state.tourWeeksLeft = until - state.week;
  state.visitedFronts = [...new Set([...(state.visitedFronts ?? []), front])];
}

// ability は主人公が覚える能力、teaches は特別な球を覚える人（{ id, ball }）、cures は主人公のケガと病気が治る、injures は負傷する隊員、grows は強くなるほかの隊員（{ id, stats, ability, loses }。2人以上なら配列）
function giveReward(state, { pyo = 0, food = 0, stamina = 0, luck = 0, points = 0, morale = 0, joins = null, trades = false, swaps = null, marchesTo = null, until, isLanded = false, item = null, ability = null, teaches = null, cures = false, injures = null, grows = [], sense = 0 }) {
  state.food = Math.max(0, Math.min(MAX_FOOD, (state.food ?? 0) + food));
  if (pyo) Object.assign(state, missionPay(state, pyo)); // 任務の分と同じく、司令本部へ帰ったときに受け取る
  if (stamina) state.stamina = Math.max(MIN_STAMINA, Math.min(MAX_STAMINA, state.stamina + stamina));
  if (luck > 0) state.luck = Math.max(state.luck ?? 0, Math.min(FULL_LUCK, (state.luck ?? 0) + luck));
  if (luck < 0) state.luck = Math.max(0, (state.luck ?? 0) + luck);
  if (points) state.points = Math.max(0, (state.points ?? 0) + points);
  if (morale) state.morale = Math.max(0, Math.min(MAX_MORALE, (state.morale ?? 0) + morale));
  if (sense) addSense(state, sense);
  if (joins) state.team = [...state.team, JOINERS[joins](state.team[0]?.name)];
  if (trades) tradeForHayase(state);
  if (swaps) swapForAkai(state, swaps);
  if (marchesTo) marchTo(state, marchesTo, until, isLanded);
  if (item) addItem(state, item.id, item.count);
  if (cures) state.team = state.team.map((member) => (member.id === 'hero' ? { ...member, status: STATUS_DEFAULT } : member));
  if (injures) state.team = state.team.map((member) => (member.id === injures ? { ...member, status: STATUS_INJURED } : member));
  if (ability) state.team = state.team.map((member) => (member.id === 'hero' ? learn(member, ability) : member));
  if (teaches) state.team = state.team.map((member) => (member.id === teaches.id ? teachBall(member, teaches.ball) : member));
  [grows].flat().forEach((growth) => {
    state.team = state.team.map((member) => (member.id === growth.id ? grow(member, growth) : member));
  });
}

// 飛ばした先のページ。まだ選んでいなければ、選ぶページで止まる
function skipTarget(event) {
  const { pages } = sceneOf(event);
  const choiceAt = event.answer ? -1 : pages.findIndex(({ choices }) => choices);
  if (choiceAt >= 0) return choiceAt;
  return rewardsOf(event).length > 0 ? pages.length : pages.length - 1; // もらえるもののない話では、最後のページ
}

// もらえるもののページに着いたら、もう飛ばすものがない
export const canSkipEvent = ({ event }) => Boolean(event) && event.page < skipTarget(event);

// 選ぶページで、左から index 番目（人か、答え）を選んで、続きへ進む
export function chooseInTalk(state, index) {
  const { event } = state;
  if (!event) return state;
  const answer = (event.order ?? sceneOf(event).answers)?.[index];
  if (answer && eventPage(state).choices) state.event = { ...event, answer, page: event.page + 1 };
  return state;
}

// 残りの会話を飛ばして、もらえるもののページ（選ぶ話では、その前の選ぶページ）へ進む
export function skipToReward(state) {
  if (canSkipEvent(state)) state.event = { ...state.event, page: skipTarget(state.event) };
  return state;
}

// 次のページへ進む。最後まで見たら、もらえるものを渡して true を返す
export function advanceEvent(state) {
  const { event } = state;
  if (eventPage(state).choices) return false; // 選ぶまで進めない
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
