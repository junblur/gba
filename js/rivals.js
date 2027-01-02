// 対戦相手6部隊と、番外試合（extra_matches.js）の海王団・灰燼特攻飛行隊・密林義勇団の名簿と設定。並びは打順（1番から）で、9番が投手。
// catching は守りの確かさ（捕球と肩力）。低いほど失策が多い（fielding_skill.js）。
// type は shift.js の BATTER_TYPES。meet・power は、チームの戦力（enemyPower）への上乗せ。
// adjust は、特殊能力で強くなりすぎる分を基礎の力から引く調整。能力を変えたら、ここも見直す。
// adjust.speed は、部隊の全員の足に足す分。rises は、疲れ切ると1度だけ立ち上がる投手（ash_rise.js）。
// legs は走者が走る割合、reliever は控え投手（いない部隊は、宿敵の投手が最後まで投げる）、move は宿敵の固有戦術（rival_staff.js）。
// balance は、投手の疲れ・球速・采配と、自軍の固有の技（unique_moves.js）で変わった分を、安打の確率で戻す調整。attack は相手の安打、defend は自軍の安打への足し引き。
// 試合のセーブには入れず、チーム名から毎回引く（前のセーブの試合もそのまま続けられる）
import { ABILITY_DEFS } from './abilities.js';
import { matchRankOf } from './characters.js';
import { battingBonus, pitchingBonus } from './match_abilities.js';
import { BATTER_TYPES } from './shift.js';
import { withLegends } from './rival_legends.js';

const DEFAULT_TEAM = '第二遊撃隊';
const DEFAULT_POWER = 50;
// 打者の型ごとの、ねらい方。特殊能力（大砲・必中打者など）が働く場面を決める
export const TYPE_TACTICS = { pull: 'pull', slugger: 'swing', contact: 'contact' };

const RIVAL_TEAMS = {
  第二遊撃隊: {
    branch: '斥候', trait: '俊足と小技で足もとを崩す。',
    catching: 30,
    smallBall: 1.8, // バントの多さ
    adjust: { batting: 0, pitching: 0 },
    legs: 0.2,
    balance: { attack: -0.002, defend: -0.067 },
    reliever: { name: '速水', rank: '上等兵', pos: '投', type: 'normal', staminaStat: 32 },
    players: [
      { name: '早瀬', look: 'hayase', rank: '伍長', pos: '遊', type: 'speed', meet: 4, abilities: ['kouki_up'], rival: {
        epithet: '韋駄天', profile: '伝令で鍛えた足が自慢の、まっすぐな若手。',
        line: '第二遊撃隊、早瀬伍長であります！ 足だけは、どこの隊にも負けません！',
        move: { name: '疾風', line: '足で、かき回すであります！' } } },
      { name: '小暮', rank: '上等兵', pos: '二', type: 'contact' },
      { name: '立花', rank: '伍長', pos: '外', type: 'pull' },
      { name: '熊谷', rank: '軍曹', pos: '一', type: 'slugger' },
      { name: '野沢', rank: '上等兵', pos: '三', type: 'normal' },
      { name: '楠', rank: '一等兵', pos: '外', type: 'speed' },
      { name: '浅井', rank: '伍長', pos: '捕', type: 'normal' },
      { name: '戸倉', rank: '一等兵', pos: '外', type: 'normal' },
      { name: '風間', rank: '兵長', pos: '投', type: 'normal', staminaStat: 44, abilities: ['keidan'] },
    ],
  },
  北嶺守備隊: {
    branch: '雪国の歩兵', trait: '堅い守りで粘り、好機を待つ。',
    catching: 42,
    smallBall: 1.2,
    adjust: { batting: 0, pitching: -11 },
    legs: 0.05,
    balance: { attack: -0.002, defend: -0.072 },
    reliever: { name: '冬木', rank: '上等兵', pos: '投', type: 'normal', staminaStat: 38 },
    players: [
      { name: '笹森', rank: '上等兵', pos: '外', type: 'speed' },
      { name: '白戸', rank: '兵長', pos: '二', type: 'contact' },
      { name: '雪村', look: 'yukimura', rank: '曹長', pos: '捕', type: 'contact', power: 6, abilities: ['meisanbo'], rival: {
        epithet: '氷壁', profile: '吹雪の陣地を守り抜いた、寡黙な女房役。',
        line: '北の冬は長い。待つことなら、我々は負けん。',
        move: { name: '雪解', line: '……待った甲斐が、あった。' } } },
      { name: '大沼', rank: '軍曹', pos: '一', type: 'slugger' },
      { name: '鳴海', rank: '伍長', pos: '三', type: 'pull' },
      { name: '三上', rank: '上等兵', pos: '外', type: 'contact' },
      { name: '工藤', rank: '伍長', pos: '遊', type: 'normal', abilities: ['teppeki'] },
      { name: '葛西', rank: '一等兵', pos: '外', type: 'normal' },
      { name: '氷見', rank: '兵長', pos: '投', type: 'normal', staminaStat: 55, abilities: ['neoki'] },
    ],
  },
  鉄甲連隊: {
    branch: '戦車兵', trait: '小細工なし。一発で試合を決める。',
    catching: 45,
    smallBall: 0.3,
    adjust: { batting: -3, pitching: 0 },
    legs: 0.02,
    balance: { attack: -0.003, defend: -0.069 },
    reliever: { name: '車谷', rank: '伍長', pos: '投', type: 'normal', staminaStat: 36 },
    players: [
      { name: '鍛冶', rank: '兵長', pos: '二', type: 'contact' },
      { name: '金森', rank: '伍長', pos: '外', type: 'pull' },
      { name: '岩城', rank: '軍曹', pos: '三', type: 'pull', abilities: ['kouki_up'] },
      { name: '鬼頭', look: 'kitou', rank: '軍曹', pos: '一', type: 'slugger', abilities: ['taihou'], rival: {
        epithet: '重戦車', profile: '豪放な戦車長。直球勝負しか頭にない。',
        line: '小細工は無用！ 一発で吹き飛ばしてくれるわ！',
        move: { name: '突貫', line: 'わしの重戦車、止めてみい！' } } },
      { name: '轟', look: 'todoroki', rank: '伍長', pos: '外', type: 'slugger' },
      { name: '荒巻', rank: '曹長', pos: '捕', type: 'normal', abilities: ['shiki_up'] },
      { name: '釜石', rank: '上等兵', pos: '外', type: 'pull' },
      { name: '石塚', rank: '上等兵', pos: '遊', type: 'normal' },
      { name: '火野', rank: '軍曹', pos: '投', type: 'normal', staminaStat: 52, abilities: ['shittou'] },
    ],
  },
  近衛独立隊: {
    branch: '儀仗兵', trait: '隙のない巧打と、乱れぬ守り。',
    catching: 58,
    smallBall: 1,
    adjust: { batting: -1, pitching: -13 },
    legs: 0.08,
    balance: { attack: -0.003, defend: -0.069 },
    reliever: { name: '九重', rank: '伍長', pos: '投', type: 'normal', staminaStat: 42 },
    players: [
      { name: '水無瀬', rank: '軍曹', pos: '遊', type: 'speed', abilities: ['teppeki'] },
      { name: '桂木', rank: '伍長', pos: '二', type: 'contact' },
      { name: '御影', look: 'mikage', rank: '少尉', pos: '外', type: 'contact', abilities: ['hitchu'], rival: {
        epithet: '白手袋', profile: '礼儀正しいが、打席では一切手を抜かない。',
        line: '補給隊の諸君、お手柔らかに。……無論、手心は加えぬが。',
        move: { name: '抜刀', line: '手心は加えぬと、申し上げた。' } } },
      { name: '榊原', rank: '曹長', pos: '一', type: 'slugger', abilities: ['kouki_up'] },
      { name: '藤代', rank: '軍曹', pos: '三', type: 'pull' },
      { name: '綾瀬', rank: '伍長', pos: '外', type: 'contact' },
      { name: '六条', rank: '曹長', pos: '捕', type: 'normal', abilities: ['meisanbo'] },
      { name: '花房', rank: '兵長', pos: '外', type: 'normal' },
      { name: '真壁', rank: '軍曹', pos: '投', type: 'normal', staminaStat: 63, abilities: ['okubyo'] },
    ],
  },
  黒鉄大隊: {
    branch: '工兵', trait: '冷徹な投手戦。少ない点を守りきる。',
    catching: 64,
    smallBall: 1.3,
    adjust: { batting: -1, pitching: -20 },
    legs: 0.07,
    balance: { attack: -0.002, defend: -0.088 },
    players: [
      { name: '影山', rank: '軍曹', pos: '遊', type: 'speed', abilities: ['teppeki'] },
      { name: '松下', rank: '上等兵', pos: '二', type: 'contact', abilities: ['haisui'] },
      { name: '黒部', rank: '曹長', pos: '三', type: 'pull' },
      { name: '砧', rank: '軍曹', pos: '一', type: 'slugger', abilities: ['taihou'] },
      { name: '桐谷', rank: '少尉', pos: '捕', type: 'contact', abilities: ['meisanbo'] },
      { name: '墨田', rank: '伍長', pos: '外', type: 'pull' },
      { name: '灰原', rank: '伍長', pos: '外', type: 'normal' },
      { name: '夜久', rank: '兵長', pos: '外', type: 'normal' },
      { name: '氷室', look: 'himuro', rank: '大尉', pos: '投', type: 'normal', staminaStat: 72, abilities: ['goudan', 'kiki'], rival: {
        epithet: '黒鉄の頭脳', profile: '冷徹で合理的な戦術家。自らマウンドに立つ隊長。',
        line: '勝敗は、始まる前に決している。確認作業に入ろう。',
        move: { name: '定刻', line: '時間だ。ここで終わらせる。' } } },
    ],
  },
  帝国選抜隊: {
    branch: '全軍の精鋭', trait: '投打に穴なし。最後に立ちはだかる壁。',
    catching: 80,
    smallBall: 1,
    adjust: { batting: -9, pitching: -24 },
    legs: 0.1,
    balance: { attack: 0.003, defend: -0.055 },
    players: [
      { name: '一文字', rank: '曹長', pos: '遊', type: 'speed', abilities: ['kyokugei'] },
      { name: '如月', rank: '軍曹', pos: '二', type: 'contact', abilities: ['shiki_up'] },
      { name: '神代', rank: '曹長', pos: '外', type: 'contact', abilities: ['hitchu'] },
      { name: '獅子堂', look: 'shishidou', rank: '曹長', pos: '一', type: 'slugger', abilities: ['kessenya', 'taihou'], rival: {
        epithet: '軍神', profile: '全軍にその名を知られた、豪快な主砲。',
        line: '貴様らの二百週、この一振りで受けて立つ！',
        move: { name: '咆哮', line: 'この一振り、受けてみよ！' } } },
      { name: '龍崎', rank: '曹長', pos: '三', type: 'pull' },
      { name: '国東', rank: '軍曹', pos: '外', type: 'contact' },
      { name: '宝生', rank: '准尉', pos: '捕', type: 'normal', abilities: ['meisanbo'] },
      { name: '八雲', rank: '軍曹', pos: '外', type: 'normal' },
      { name: '天城', look: 'amagi', rank: '中尉', pos: '投', type: 'normal', staminaStat: 85, abilities: ['goudan', 'kiki'], rival: {
        epithet: '不沈', profile: '負け知らずの大投手。相手への敬意を忘れない。',
        line: 'よくぞ生きて、ここまで来た。全力でお相手いたす。',
        move: { name: '静水', line: 'ここからは、一球も譲りません。' } } },
    ],
  },
  海王団: {
    branch: '海賊', trait: 'じっと待ち、隙を見せた所へ食いつく。',
    catching: 68,
    smallBall: 0.8,
    adjust: { batting: -4, pitching: -22 },
    legs: 0.12,
    balance: { attack: 0, defend: -0.072 },
    players: [
      { name: '帆足', rank: '水夫', pos: '遊', type: 'speed' },
      { name: '汐見', rank: '航海', pos: '二', type: 'contact' },
      { name: '鯨井', rank: '甲板', pos: '一', type: 'pull' },
      { name: '黒サソリ', look: 'scorpion', rank: '客分', pos: '外', type: 'slugger', abilities: ['taihou', 'dokubari'], rival: {
        epithet: '毒針', profile: '海賊っぽいからと船に乗った、西部の悪党。',
        line: '約束どおり、来てやったぜ。',
        move: { name: '毒針', line: 'もらったぜ！' } } },
      { name: '鰐淵', rank: '砲手', pos: '捕', type: 'normal', abilities: ['meisanbo'] },
      { name: '荒波', rank: '水夫', pos: '三', type: 'pull' },
      { name: '磯貝', rank: '水夫', pos: '外', type: 'normal' },
      { name: '碇', rank: '水夫', pos: '外', type: 'normal' },
      { name: 'シャーク', look: 'shark', rank: '船長', pos: '投', type: 'normal', staminaStat: 78, abilities: ['kokuu', 'intimidate', 'funayoi'], rival: {
        epithet: '宇宙海賊', profile: '海賊船を宇宙船と言い張る船長。波に弱い。',
        line: '……待っていた。獲物は、自分から来る。',
        move: { name: '背びれ', line: '……もう、遅い。' } } },
    ],
  },
  灰燼特攻飛行隊: {
    branch: '航空兵', trait: '低く、速く。塁の上を飛びまわって、かき回す。',
    catching: 60,
    smallBall: 1.7,
    adjust: { batting: 4, pitching: -10, speed: 12 },
    legs: 0.26,
    balance: { attack: 0.02, defend: -0.115 },
    players: [
      { name: '隼田', rank: '操縦士', pos: '遊', type: 'speed', abilities: ['steal_pro'] },
      { name: '羽鳥', rank: '偵察員', pos: '二', type: 'contact', speed: 8 },
      { name: '鷹取', rank: '操縦士', pos: '外', type: 'speed', abilities: ['shinsoku'] },
      { name: '雷門', rank: '爆撃手', pos: '一', type: 'pull', abilities: ['taihou'] },
      { name: '雲井', rank: '航空兵', pos: '外', type: 'normal', speed: 6 },
      { name: '早坂', rank: '機銃手', pos: '三', type: 'speed' },
      { name: '灰谷', rank: '整備兵', pos: '捕', type: 'normal' },
      { name: '天野', rank: '通信兵', pos: '外', type: 'speed' },
      { name: '燃エル男', look: 'moeruo', rank: '飛行隊長', pos: '投', type: 'normal', staminaStat: 48, abilities: ['fujimi', 'sogekishu', 'head_hunt'], rises: true, rival: {
        epithet: '撃墜王', profile: '何度墜ちても帰ってくる航空兵。球を持つと、口が悪い。',
        line: '今日は、良い試合にしましょう。',
        move: { name: '火ノ玉', line: '墜としてやンよォ！' } } },
    ],
  },
  密林義勇団: {
    branch: '義勇兵', trait: '葉にまぎれ、音もなく忍びより、一瞬でしとめる。',
    catching: 55,
    smallBall: 1.6,
    adjust: { batting: 4, pitching: 8, speed: 8 },
    balance: { attack: 0.02, defend: -0.07 },
    players: [
      { name: '蔦谷', rank: '義勇兵', pos: '遊', type: 'speed' },
      { name: '根津', rank: '斥候', pos: '二', type: 'contact', speed: 6 },
      { name: '樹神', rank: '義勇兵', pos: '外', type: 'normal' },
      { name: 'ラウ', look: 'rau', rank: '狩人', pos: '外', type: 'contact', speed: 14, abilities: ['hitchu'], hunts: true, guard: { arm: 90, defense: 62 }, rival: {
        epithet: '密林ノ狩人', profile: '神出鬼没の、密林の狩人。葉にまぎれ、矢のような球を投げる。',
        line: '……森は、もう君たちを見ている。',
        move: { name: '一矢必中', line: '……見えた。' } } },
      { name: '雨森', rank: '義勇兵', pos: '一', type: 'pull', abilities: ['taihou'] },
      { name: '沢渡', rank: '伝令', pos: '外', type: 'speed' },
      { name: '笹倉', rank: '義勇兵', pos: '三', type: 'normal' },
      { name: '蓮見', rank: '衛生兵', pos: '捕', type: 'normal' },
      { name: '樫村', rank: '義勇兵', pos: '投', type: 'normal', staminaStat: 55, abilities: ['sogekishu'] },
    ],
  },
};

function toPlayer(player, index, { smallBall, adjust }) {
  const type = BATTER_TYPES[player.type];
  return {
    ...player,
    spot: index + 1,
    typeName: type.name,
    tendency: type.tendency,
    trajectory: type.trajectory,
    meet: type.meet + (player.meet ?? 0) + adjust.batting,
    power: type.power + (player.power ?? 0) + adjust.batting,
    speed: (type.speed ?? 0) + (player.speed ?? 0) + (adjust.speed ?? 0),
    control: adjust.pitching,
    safety: type.safety,
    smallBall,
    abilities: (player.abilities ?? []).map((id) => ABILITY_DEFS[id]),
    title: `${player.name} ${matchRankOf(player)}`,
  };
}

const TEAMS = Object.fromEntries(Object.entries(RIVAL_TEAMS).map(([name, team]) =>
  [name, { ...team, name, players: team.players.map((player, i) => toPlayer(player, i, team)),
    ...(team.reliever ? { reliever: toPlayer(team.reliever, team.players.length - 1, team) } : {}) }]));

// 対戦（versus.js）で相手になる、ほかの人の部隊。物語の試合では null
let guestTeam = null;
export const setGuestTeam = (team) => { guestTeam = team; };
export const guestTeamOf = ({ isGuest }) => (isGuest ? guestTeam : null);

// 知らないチーム名でも試合を続けられるよう、既定の名簿を返す（team_colors.js と同じ）
export function rivalTeam(name) {
  if (guestTeam && guestTeam.name === name) return guestTeam;
  return Object.hasOwn(TEAMS, name) ? TEAMS[name] : TEAMS[DEFAULT_TEAM];
}

// 試合に出ている9人。継投のあとは、控え投手が投手の打順に入る
export function nineOf({ enemyTeam, enemyRelief, awakened }) {
  const { players, reliever } = rivalTeam(enemyTeam);
  return withLegends(enemyRelief && reliever ? players.map((player) => (player.pos === '投' ? reliever : player)) : players, awakened); // 本気になった主将は、伝説ノ型になる
}

export function enemyBatterOf(m) {
  const players = nineOf(m);
  const { enemyBatterIndex = 0 } = m;
  return players[enemyBatterIndex % players.length];
}

export const enemyPitcherOf = (m) => nineOf(m).find(({ pos }) => pos === '投');

// 特殊能力を除いた、相手の打者のもとの力
export const enemyBattingStats = (m, { trajectory, meet, power, speed }) => {
  const base = m.enemyPower ?? DEFAULT_POWER;
  return { trajectory, meet: base + meet, power: base + power, speed: base + speed };
};

// 名札に出す、相手投手の力。能力の分を adjust で引いてあるので、捕手やいつも効く能力を足した、実際に近い値にする
const CALM_SCENE = { inning: 5, isScoring: false, lead: 0 };
export const enemyPitchingStats = (m) => ({ stamina: enemyPitcherOf(m).staminaStat, control: enemyPitching(m, CALM_SCENE).control });

// 相手の打席の力。scene は自軍から見た場面なので、点差の向きを逆にする
export function enemyBatting(m, scene) {
  const batter = enemyBatterOf(m);
  const team = nineOf(m);
  const { bonus, labels } = battingBonus({
    team, batter, pitcher: enemyPitcherOf(m),
    scene: { ...scene, lead: -scene.lead, tacticId: TYPE_TACTICS[batter.type], conditions: m.enemyConditions ?? {}, suppressRed: false },
  });
  const stats = enemyBattingStats(m, batter);
  return {
    batter, labels,
    meet: stats.meet + (bonus.meet ?? 0),
    power: stats.power + (bonus.power ?? 0),
    speed: stats.speed,
    swingMiss: bonus.swingMiss ?? 0,
    bonus,
  };
}

// 相手の守りの力。ownMeet・ownPower は、自軍の打者の力を変える量
export function enemyPitching(m, scene) {
  const pitcher = enemyPitcherOf(m);
  const team = nineOf(m);
  const { bonus, labels } = pitchingBonus({ team, pitcher, scene: { ...scene, lead: -scene.lead, conditions: m.enemyConditions ?? {}, suppressRed: false } });
  return {
    pitcher, labels,
    control: (m.enemyPower ?? DEFAULT_POWER) + pitcher.control + (bonus.control ?? 0),
    ownMeet: bonus.enemyMeet ?? 0,
    ownPower: bonus.enemyPower ?? 0,
    defense: bonus.defense ?? 0,
    strikeout: bonus.strikeout ?? 0,
    walkGiven: bonus.walkGiven ?? 0,
    bonus,
  };
}
