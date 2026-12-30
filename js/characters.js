// js/characters.js
// 主要登場人物・初期補給部隊員（ユニーク枠）定義

import { ABILITY_DEFS } from './abilities.js';
import { AKAI_MEMBERS } from './akai.js';
import { STATUS_DEFAULT } from './config.js';

/**
 * 初期から自部隊（第一補給隊）に所属するユニーク隊員
 * ※全員ロストなし（isUnique: true）。被弾・病気時は状態異常で一時離脱する。
 */
export const INITIAL_UNIQUE_MEMBERS = [
  {
    id: 'hirata',
    name: '平田',
    nameMark: '圭',
    rank: '二等兵',
    role: '相棒',
    pos: '外',
    subPos: ['二'],
    isUnique: true,
    status: STATUS_DEFAULT,
    trajectory: 2,
    meet: 42,
    power: 45,
    speed: 55,
    arm: 48,
    defense: 50,
    errorAvoid: 45,
    abilities: [ABILITY_DEFS.kouki_up],
    personality: '素朴で愚痴っぽい相棒。語尾「〜ッスね」「〜でありますよ」',
    lines: {
      base: '「今日もまた配給が少ねぇッスね……。」',
      happy: '「やったでありますよ！ これで少しは息がつけます！」',
      pinch: '「ヒィィ……！ また上から降ってきたッス！」',
    },
  },
  {
    id: 'kuroda',
    name: '黒田',
    nameMark: '源',
    rank: '軍曹',
    role: '部隊長',
    pos: '捕',
    subPos: ['一'],
    isUnique: true,
    status: STATUS_DEFAULT,
    trajectory: 3,
    meet: 52,
    power: 62,
    speed: 38,
    arm: 65,
    defense: 60,
    errorAvoid: 58,
    abilities: [ABILITY_DEFS.meisanbo, ABILITY_DEFS.shiki_up],
    personality: '現場叩き上げのリアリスト。上層部と部下の板挟み。',
    lines: {
      base: '「生きて帰ることだけ考えろ。いいな。」',
      happy: '「よくやった。今夜くらいは少し休め。」',
      pinch: '「伏せろ！ ぼやぼやしてると吹き飛ぶぞ！」',
    },
  },
  {
    id: 'saeki',
    name: '佐伯',
    nameMark: '誠',
    rank: '一等兵',
    role: '良心枠',
    pos: '三',
    subPos: ['外'],
    isUnique: true,
    status: STATUS_DEFAULT,
    trajectory: 2,
    meet: 54,
    power: 50,
    speed: 48,
    arm: 52,
    defense: 55,
    errorAvoid: 55,
    abilities: [ABILITY_DEFS.teppeki],
    personality: '家族思いで実直。殺伐とした部隊の良心。',
    lines: {
      base: '「これ、俺の分の半分。よかったら食べてくれ。」',
      happy: '「国に手紙が書けそうだ。きっと喜んでくれる。」',
      pinch: '「みんな無事でいてくれ……！」',
    },
  },
  {
    id: 'gaspar',
    name: 'ガスパル',
    nameMark: '補',
    rank: '補給兵',
    role: '異色枠',
    pos: '一',
    subPos: ['外'],
    isUnique: true,
    status: STATUS_DEFAULT,
    trajectory: 3,
    meet: 48,
    power: 66,
    speed: 44,
    arm: 50,
    defense: 46,
    errorAvoid: 40,
    abilities: [ABILITY_DEFS.taihou, ABILITY_DEFS.ensen],
    personality: '敵軍側にいそうな飄々とした異色の隊員。',
    lines: {
      base: '「オヤ、キョウモ イイ テンキ デスネ。」',
      happy: '「ウマイ！ コレハ ゴチソウ デス。」',
      pinch: '「オー、アブナイ！ マタ アタルトコロ ダッタ。」',
    },
  },
  {
    id: 'unique_pitcher',
    name: '泉水',
    nameMark: '純',
    rank: '一等兵',
    role: '気配り投手',
    pos: '投',
    subPos: [],
    isUnique: true,
    status: STATUS_DEFAULT,
    speedKmh: 132,
    control: 58,
    staminaStat: 45,
    breakingBalls: [{ name: 'スライダー', lv: 2 }],
    abilities: [
      ABILITY_DEFS.neoki,
      ABILITY_DEFS.kaifuku_slow_e,
      ABILITY_DEFS.keidan,
    ],
    personality: '空気を読むのがうまいが、朝に弱い。',
    lines: {
      base: '「ふぁ……あ、軍曹の眉間が寄ってますね。茶を淹れてきますよ。自分の目覚ましも兼ねて。」',
      happy: '「今日はすっきり目が覚めました。今のうちに投げておきますね。」',
      pinch: '「すみません、今日はどうにも起き上がれなくて……。」',
    },
  },
  {
    id: 'unique_shortstop',
    name: '堰口',
    nameMark: '俊',
    rank: '一等兵',
    role: '万能内野手',
    pos: '遊',
    subPos: ['外', '捕'],
    isUnique: true,
    status: STATUS_DEFAULT,
    trajectory: 2,
    meet: 50,
    power: 44,
    speed: 60,
    arm: 54,
    defense: 58,
    errorAvoid: 56,
    abilities: [
      ABILITY_DEFS.kouki_weak_e,
      ABILITY_DEFS.choushi_kyokutan,
    ],
    personality: '段取りがうまく、誰にでもくだけた口調ですかさず言い返す。強気なわりに、よく冷や汗をかく。',
    lines: {
      base: '「配給の帳尻、全部合わせときましたよ。……汗？ 暑いだけっすよ！」',
      happy: '「見ました？ 今週の段取り、完璧っすよ。……ふぅ、汗かいた。」',
      pinch: '「何言ってんすか、全然平気っすよ！ ……この汗は、気にしないでください。」',
    },
  },
];

// 出来事で、あとから部隊に入る隊員（events.js）
const WASHIO_MEMBER = {
  id: 'washio',
  name: '鷲尾',
  nameMark: '亮',
  rank: '海軍航空兵',
  matchRank: '飛曹', // 飛行兵曹の略
  role: '不死身の航空兵',
  pos: '外',
  subPos: ['二'],
  isUnique: true,
  status: STATUS_DEFAULT,
  trajectory: 2,
  meet: 56,
  power: 46,
  speed: 72,
  arm: 68,
  defense: 64,
  errorAvoid: 58,
  abilities: [], // 「不死身」は、40週目からの任務でまれに覚える（ability_awards.js の rollRareAbility）
  personality: '何度撃墜されても帰ってくる。人の命を軽く見る上層部には冷ややか。',
  lines: {
    base: '「空も地べたも同じさ。生きて帰った奴の勝ちだ。」',
    happy: '「いい風だ。今日は落ちる気がしない。」',
    pinch: '「なに、また拾われただけだ。すぐ戻る。」',
  },
};

// 第1戦の宿敵（rivals.js）。第1戦のあと、補充兵と入れ替わりで入る
const HAYASE_MEMBER = {
  id: 'hayase',
  name: '早瀬',
  nameMark: '駿',
  rank: '伍長',
  role: '韋駄天',
  pos: '二', // 第1戦で相手だったときは遊撃手。自軍の遊撃は堰口が守る
  subPos: ['遊', '外'],
  isUnique: true,
  status: STATUS_DEFAULT,
  trajectory: 1,
  meet: 52,
  power: 36,
  speed: 78,
  arm: 52,
  defense: 58,
  errorAvoid: 52,
  abilities: [ABILITY_DEFS.kouki_up],
  personality: '元は第二遊撃隊の伝令。足が自慢の、まっすぐな若手。米の恩を忘れない。',
  lines: {
    base: '「早瀬伍長、いつでも走れます！ 次の届け先はどこでありますか！」',
    happy: '「今日は足が軽い！ もう一往復、行ってまいります！」',
    pinch: '「なんの、これしき……。足さえ無事なら、自分は走れます！」',
  },
};

// 西方で3回会うと入る（teim_scenes.js）。本職は投手で、二塁手もできる。野手なみに打てるので、打撃の力も持つ
const TEIM_MEMBER = {
  id: 'teim',
  name: 'テイム',
  nameMark: '西',
  rank: '義勇兵',
  role: '西部の早撃ち',
  pos: '投',
  subPos: ['二', '外'],
  isUnique: true,
  status: STATUS_DEFAULT,
  trajectory: 3,
  meet: 54,
  power: 54,
  speed: 56,
  arm: 62,
  defense: 52,
  errorAvoid: 50,
  speedKmh: 144,
  control: 42,
  staminaStat: 30,
  breakingBalls: [{ name: 'シュート', lv: 4 }],
  abilities: [ABILITY_DEFS.hayauchi],
  personality: '戦争そっちのけで、西部の宿敵「黒サソリ」を追ってきた男。敵も味方も気にせず、誰にでも気さく。',
  lines: {
    base: '「やあ、いい朝だね。ところで、この人相書きの男を見なかったかい？」',
    happy: '「いい風だ。馬で荒野を駆けた朝を思い出すよ。」',
    pinch: '「平気さ。黒サソリを捕まえるまで、僕は倒れない。」',
  },
};

// 北方で3回会うと入る（touji_scenes.js）。本職は左投手で、外野も守れる。ケガも病気もしない（illness.js の isTough）
const TOUJI_MEMBER = {
  id: 'touji',
  name: '凍司',
  nameMark: '狼',
  rank: '一等兵',
  role: '凍土の左腕',
  pos: '投',
  subPos: ['外'],
  isUnique: true,
  status: STATUS_DEFAULT,
  trajectory: 2,
  meet: 44,
  power: 50,
  speed: 62,
  arm: 64,
  defense: 48,
  errorAvoid: 46,
  speedKmh: 140,
  control: 50,
  staminaStat: 38,
  breakingBalls: [{ name: 'フォーク', lv: 3 }],
  abilities: [ABILITY_DEFS.okami, ABILITY_DEFS.jinzou],
  personality: '北の果ての研究所から戻った、樺山隊長の元部下。口数は少ないが、球を握ると目の色が変わる。ケガも病気もしない。',
  lines: {
    base: '「……ミャーチ（球）を、寄こせ。体は、もうできている。」',
    happy: '「……ハラショー（いいぞ）。今日は、指がよくかかる。」',
    pinch: '「ニェット（いや）。まだ、投げられる。」',
  },
};

// 専用の設定を持つ隊員の全員
export const UNIQUE_MEMBERS = [...INITIAL_UNIQUE_MEMBERS, WASHIO_MEMBER, HAYASE_MEMBER, TEIM_MEMBER, ...AKAI_MEMBERS, TOUJI_MEMBER];

// 階級の決まっていない隊員（主人公・補充兵）は二等兵
const DEFAULT_RANK = '二等兵';
const MATCH_RANK_LENGTH = 2;

// 試合の画面に出す階級。場所がせまいので2文字以内にする（一等兵 → 一等、軍曹はそのまま）
export const matchRankOf = ({ rank = DEFAULT_RANK, matchRank = rank }) => matchRank.slice(0, MATCH_RANK_LENGTH);

// 名前は苗字だけ。試合では名前で隊員を見分けるので、主人公と同じなら nameMark（名前の一文字）を足す
export function memberName({ name, nameMark }, heroName) {
  return name === heroName ? `${name}${nameMark}` : name;
}

// 部隊に入れるための写し。能力が上がっても、元の設定は変わらない。
// 投手交代では2人目が登板するので、投手を先頭（主人公の次）に並べる
export function createUniqueMembers(heroName) {
  const isPitcher = ({ pos }) => pos === '投';
  return [
    ...INITIAL_UNIQUE_MEMBERS.filter(isPitcher),
    ...INITIAL_UNIQUE_MEMBERS.filter((member) => !isPitcher(member)),
  ].map((member) => ({ ...structuredClone(member), name: memberName(member, heroName) }));
}

const createMember = (member, heroName) => ({ ...structuredClone(member), name: memberName(member, heroName) });
export const createWashio = (heroName) => createMember(WASHIO_MEMBER, heroName);
export const createHayase = (heroName) => createMember(HAYASE_MEMBER, heroName);
export const createTeim = (heroName) => createMember(TEIM_MEMBER, heroName);
export const createTouji = (heroName) => createMember(TOUJI_MEMBER, heroName);

/**
 * イベント・他部隊・特殊枠の主要NPC定義
 */
export const NPC_DEFS = {
  // トラブル三兄弟（ランダムイベント）
  akai_1: { id: 'akai_1', name: '赤井男', rank: '補給兵', side: 'ally', role: '三兄弟・長男' },
  akai_2: { id: 'akai_2', name: '赤井次', rank: '補給兵', side: 'ally', role: '三兄弟・次男' },
  akai_3: { id: 'akai_3', name: '赤井三', rank: '補給兵', side: 'ally', role: '三兄弟・三男' },

  // 軍の幹部・他兵科
  washio: { id: 'washio', name: '鷲尾 亮太', rank: '海軍航空兵', side: 'ally', role: '不死身の航空兵' },
  todoroki: { id: 'todoroki', name: '轟 健太郎', rank: '伍長', side: 'ally', role: '不運な戦車長' },
  kujo_tsukasa: { id: 'kujo_tsukasa', name: '九条司', rank: '大本営少佐', side: 'ally', role: '後方のエリート' },
  kabayama: { id: 'kabayama', name: '樺山 鉄蔵', rank: '北方守備隊長', side: 'ally', role: '北方戦線隊長' },
  kujo_gozo: { id: 'kujo_gozo', name: '九条剛', rank: '西方参謀長', side: 'ally', role: '西方戦線参謀長' },
  shimazaki: { id: 'shimazaki', name: '島崎 徳次郎', rank: '南方曹長', side: 'ally', role: '南方戦線曹長' },

  // 敵軍・特殊枠
  marco: { id: 'marco', name: 'マルコ', rank: '敵軍兵士', side: 'enemy', role: '脱走常習の捕虜' },
  himuro: { id: 'himuro', name: '氷室 征二郎', rank: '隊長', side: 'enemy', team: '黒鉄大隊', role: '冷徹な敵指揮官' },
  kiritani: { id: 'kiritani', name: '桐谷', rank: '副官', side: 'enemy', team: '黒鉄大隊', role: '敵軍副官' },
  matsushita: { id: 'matsushita', name: '松下', rank: '兵士', side: 'enemy', team: '黒鉄大隊', role: '敵軍兵士' },
  karakuri: { id: 'karakuri', name: 'Dr.カラクリ', rank: '軍医', side: 'special', role: '孤島のマッド軍医' },
};

/**
 * サブポジション適性に応じた守備力倍率を返す
 */
export function getPositionFitRate(member, targetPos) {
  if (!member || !targetPos) return 0.6;
  if (member.pos === targetPos) return 1.0;
  if (Array.isArray(member.subPos) && member.subPos.includes(targetPos)) return 0.88;
  return 0.6;
}
