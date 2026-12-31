// 最終戦（200週）の、帝国選抜隊との会話「全員、いるか」。最後の命令（RELEASE_SCENES）、試合の直前（MUSTER_SCENES）、すぐあと（ROLLCALL_SCENES）に1回ずつ起きる
// 轟の「全員いるか」・黒田の三人・氷室の手帳が、最後の点呼につながる。選抜隊が「一人だけ生き残った者の集まり」であることは、試合後まで明かさない
// 帰れるのは、二百週の日没に戦いが終わるから（作者の指定）。どちらが勝ったかと、国の名前は書かない。実際の終戦の日を思わせる「正午」と「放送」も使わない
// 試合前は、これまでの宿敵が応援に来る。前の話を見ていない途中のセーブでも通じるように書く
// 獅子堂の「基本」は大笑いの顔。静かな場面は、looks で shishidou_calm に替える
// 試合後の、はじめのやりとりだけ、試合の結果（win・lose・draw）で変わる。書き方は events.js の説明と同じ
import { MEDAL } from './ability_awards.js';
import { isTagPlaced } from './kaii.js';
import { GOLD_MEDAL } from './medal_defs.js';
import { GOLD_PAGES } from './medal_scenes.js';

const KURODA = 'kuroda';
const SAEKI = 'saeki';
const YUKIMURA = 'yukimura';
const KITOU = 'kitou';
const TODOROKI = 'todoroki';
const MIKAGE = 'mikage';
const HIMURO = 'himuro';
const SHISHIDOU = 'shishidou';
const AMAGI = 'amagi';

// どの戦線にいても届くので、場所のことは言わせない
export const RELEASE_SCENES = [
  {
    place: 'depot',
    pages: [
      { put: { hero: 'back', hirata: 'side', kuroda: 'mid', saeki: 'edge' }, text: '黒田軍曹が、<em>一枚の命令書</em>を持ってきた。' },
      { who: KURODA, text: '二百週に、<em>御前大試合</em>がある。相手は、帝国選抜隊だ。' },
      { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: '全軍の<em>精鋭</em>ッス！ 軍神も、不沈もいるッス！' },
      { who: KURODA, text: '……続きがある。<em>静かに</em>聞け。' },
      { who: KURODA, text: '『二百週の日没をもって、<em>戦いを止める</em>』' },
      { who: 'hirata', face: { hirata: 'base' }, text: 'トメル……？ <em>何を</em>止めるんスか？' },
      { who: 'hero', face: { hero: 'shock' }, text: '……戦だ。<em>戦が、終わる</em>んだ。' },
      { who: KURODA, face: { hirata: 'shock' }, text: '『各隊の<em>任を解く</em>』。……勝っても負けても、<em>帰れる</em>。' },
      { who: 'hirata', face: { hirata: 'cry' }, text: '……<em>飯の支度</em>、手につかないッス。' },
      { who: SAEKI, face: { saeki: 'cry' }, text: '……娘に、<em>帰る</em>と書ける。' },
      { who: KURODA, face: { hero: 'base' }, text: 'まだ早い。あと四週間。<em>日没までは、戦</em>だ。' },
      { who: KURODA, face: { kuroda: 'kiai', hirata: 'base', saeki: 'base' }, text: '一人も欠けるな。<em>全員で</em>帰る。……これが、最後の命令だ。' },
    ],
    reward: { morale: 5, face: { hero: 'kiai', hirata: 'kiai', saeki: 'kiai' }, text: '<em>全員で帰る</em>と、誓いあった！ 士気 +5' },
  },
];

// 天城が名乗ってからのやりとり
const NAMED = [
  { who: AMAGI, put: { amagi: 'edge' }, face: { hirata: 'base', amagi: 'base', hero: 'base' }, text: '中尉の<em>天城</em>だ。……よくぞ、<em>全員で</em>来た。' },
  { who: 'hero', text: '<em>全員</em>で、ですか？' },
  { who: AMAGI, text: '……いや。よい試合にしよう。' },
  { who: KURODA, put: { shishidou: 'off', kuroda: 'facing' }, face: { kuroda: 'base' }, text: '……あの九人の<em>背嚢</em>。隊の名が、全部ちがう。' },
  { who: 'hirata', text: '<em>選抜隊</em>だから、当たり前ッスよ？' },
  { who: KURODA, text: '……ああ。<em>そうだな</em>。' },
];
// 「沈まぬ球」（pitch_lesson_scenes.js）で、名乗る前の天城に会っていた人だけ
const REUNION = [
  { who: 'hero', put: { amagi: 'edge' }, face: { hero: 'shock', hirata: 'base' }, move: 'jump', text: 'あっ！ <em>あの夜の、中尉さん</em>！' },
  { who: AMAGI, face: { amagi: 'smirk' }, text: '約束だ。今日は、<em>名乗ろう</em>。' },
];

export const MUSTER_SCENES = [
  {
    place: 'hq',
    outcomeOf: ({ eventCounts }) => (eventCounts?.lesson_rise ? 'met' : 'hit'),
    outcomes: { hit: { pages: NAMED }, met: { pages: [...REUNION, ...NAMED] } },
    pages: [
      { put: { hero: 'back', hirata: 'side', kuroda: 'facing' }, text: '二百週目の朝。今日の<em>日没</em>で、<span class="tk-keep">戦いが終わる。</span>' },
      { who: 'hirata', text: '最後の日に、<em>野球</em>ッスか。……いい日ッスね。' },
      { who: 'hero', face: { hero: 'smirk' }, text: 'ああ。鉄砲より、<em>ずっといい</em>。' },
      { face: { hero: 'base' }, text: '観客席には、<em>見覚えのある顔</em>がいた。' },
      { who: YUKIMURA, put: { yukimura: 'edge' }, text: '……冬を、越せた。<em>隊の全員</em>で、応援に来た。' },
      { who: KITOU, put: { kuroda: 'off', yukimura: 'off', kitou: 'mid', todoroki: 'edge' }, face: { hirata: 'smirk' }, move: 'jump', text: 'わしらも来たぞ！ <em>歩いて</em>な！' },
      { who: 'hero', text: '<em>戦車</em>は、どうしたんです？' },
      { who: TODOROKI, face: { todoroki: 'smirk' }, text: '八台目か？ <em>聞くな！</em>' },
      { who: MIKAGE, put: { kitou: 'off', todoroki: 'off', kuroda: 'facing', mikage: 'edge' }, looks: { mikage: 'mikage_bare' }, face: { mikage: 'smirk' }, text: '本日は<em>素手</em>で、拍手をお送りします。' },
      { who: HIMURO, put: { mikage: 'off', himuro: 'edge' }, looks: { himuro: 'himuro_watch' }, text: '定刻より、<em>三分早く</em>着いた。……時計の狂いだ。' },
      { who: KURODA, face: { kuroda: 'smirk' }, text: 'よく狂う<em>時計</em>ですな。' },
      { who: SHISHIDOU, put: { kuroda: 'off', himuro: 'off', shishidou: 'mid' }, face: { hirata: 'shock', shishidou: 'base' }, move: 'jump', text: '<em>がはは！</em> にぎやかな隊だ！ 俺が獅子堂よ！' },
      { who: SHISHIDOU, face: { shishidou: 'kiai' }, text: '貴様らの<em>二百週</em>、この一振りで受けて立つ！' },
    ],
    reward: { morale: 5, face: { hero: 'kiai', hirata: 'kiai', kuroda: 'kiai' }, text: '<em>最後の試合</em>が、始まる！ 士気 +5' },
  },
];

const OPENINGS = {
  win: [
    { who: SHISHIDOU, face: { shishidou: 'base' }, text: '<em>がはは！</em> 負けた、負けた！ 見事だ！' },
    { who: 'hero', face: { hero: 'smirk' }, text: '全員で、<em>打ち勝ちました</em>。' },
  ],
  lose: [
    { who: SHISHIDOU, face: { shishidou: 'base' }, text: '<em>がはは！</em> 勝ったが、肝が冷えたわ！' },
    { who: 'hero', face: { hero: 'cry' }, text: '<em>あと一歩</em>が、届きませんでした。' },
  ],
  draw: [
    { who: SHISHIDOU, face: { shishidou: 'base' }, text: '<em>がはは！</em> 決着つかずとは、しぶとい奴らめ！' },
    { who: 'hero', face: { hero: 'smirk' }, text: 'しぶといのが、<em>取り柄</em>です。' },
  ],
};

// 鬼哭島の「九つの棚」を3回目まで見た人だけの、続きのやりとり。伝令として一人だけ島を出たのが、獅子堂
const ISLAND_PARTS = 3;
const NINTH_SHELF = [
  { who: SHISHIDOU, looks: { shishidou: 'shishidou_calm' }, face: { shishidou: 'base', hero: 'base' }, text: '……貴様。その道具は、<em>鬼哭島の棚</em>のものだな。' },
  { who: SHISHIDOU, face: { hero: 'shock' }, text: 'あの島の風は……<em>まだ、哭いているか</em>。' },
  { who: 'hero', face: { hero: 'base' }, text: 'いいえ。道具を磨いたら、<em>止みました</em>。' },
  { who: 'hero', text: '……九つ目の棚は、<em>空けてあります</em>。' },
  { who: SHISHIDOU, looks: { shishidou: 'shishidou' }, face: { shishidou: 'cry' }, text: '……そうか。……<em>そうか</em>。' },
];
const islandKey = (result) => `${result}Island`;
// 三〇七札（kaii.js）を、九つ目の棚に置いたままの人
const TAGGED_SHELF = [
  ...NINTH_SHELF.slice(0, 3),
  { who: 'hero', text: '……九つ目の棚で、<em>札を一枚</em>、預かってもらっています。' },
  { who: SHISHIDOU, looks: { shishidou: 'shishidou' }, face: { shishidou: 'cry' }, text: '……そうか。あの席も、<em>一人</em>ではないか。' },
];
const taggedKey = (result) => `${result}Tagged`;

const ROLLCALL = [
  { who: SHISHIDOU, looks: { shishidou: 'shishidou_calm' }, face: { hero: 'base' }, text: '……いいな、貴様らは。<em>帰る隊</em>がある。' },
  { who: 'hirata', text: '選抜隊にも、<em>元の隊</em>があるッスよね？' },
  { who: AMAGI, text: '<em>もう、ない</em>。ここの九人は、皆……<em>最後の一人</em>だ。' },
  { face: { hero: 'shock', hirata: 'shock' }, text: '背嚢の九つの名は、<em>もうない隊</em>の名だった。' },
  { who: AMAGI, text: '私の艦は、三度沈んだ。三度とも、<em>私だけ</em>が浮いていた。' },
  { who: AMAGI, text: '『<em>不沈</em>』とは、そういう名だ。' },
  { who: SHISHIDOU, text: '軍神も同じよ。<em>残った者</em>に、勝手に付く。' },
  { who: KURODA, put: { hirata: 'off', kuroda: 'side' }, face: { hero: 'base', hirata: 'base' }, text: '……中尉殿。<em>点呼</em>を、とってもよろしいか。' },
  { who: AMAGI, face: { amagi: 'shock' }, text: '点呼？ 我らには、<em>呼ぶ隊</em>が……。' },
  { who: KURODA, text: '今日、<em>同じ球</em>を追った。なら、<em>同じ隊</em>だ。' },
  { put: { shishidou: 'off', hirata: 'side', kuroda: 'facing' }, text: 'いつも最後尾の軍曹が、<em>みんなの前</em>に立った。' },
  { who: KURODA, face: { kuroda: 'kiai' }, move: 'jump', text: '<em>全員、いるか！！</em>' },
  { who: 'hirata', face: { hirata: 'kiai' }, move: 'jump', text: '平田、<em>いるッス！！</em>' },
  { who: 'hero', face: { hero: 'kiai' }, move: 'jump', text: '<em>ここに、います！！</em>' },
  { text: '観客席の奥でも、轟が<em>いちばん大きく</em>答えた。' },
  { who: SHISHIDOU, put: { hirata: 'off', kuroda: 'side', shishidou: 'mid' }, looks: { shishidou: 'shishidou' }, face: { shishidou: 'cry' }, move: 'jump', text: '……獅子堂！ <em>ここに、いるぞ！！</em>' },
  { text: '一人、また一人。声が<em>九つ</em>になるまで、軍曹は待った。' },
  { who: AMAGI, face: { amagi: 'cry' }, text: '……天城。……<em>おります</em>。' },
  { who: KURODA, face: { kuroda: 'cry' }, text: '……よし。<em>全員、いる</em>。' },
];

// 日没のサイレン。空襲とまちがえて全員が伏せるが、戦いの終わりの知らせ。景色は、ここから夕焼けの司令本部
const DUCKED = { hero: 'duck', kuroda: 'duck', shishidou: 'duck', amagi: 'duck' };
const STANDING = { hero: 'back', hirata: 'off', kuroda: 'side', shishidou: 'mid', amagi: 'edge' };
const SUNSET = [
  { place: 'hq_dusk', face: { hero: 'base', kuroda: 'base', shishidou: 'smirk', amagi: 'smirk' }, text: '日が、<em>沈んでいく</em>。……そのとき。' },
  { noise: 'siren', shakes: true, cheers: ['hero', 'kuroda', 'shishidou', 'amagi'], face: { hero: 'shock', kuroda: 'shock', shishidou: 'shock', amagi: 'shock' }, text: '<em>サイレン</em>が、鳴りひびいた！' },
  { who: KURODA, face: { kuroda: 'kiai' }, move: 'jump', text: '<em>伏せろ！！</em>' },
  { put: DUCKED, shakes: true, text: '全員が、とっさに<em>地面へ伏せた</em>。' },
  { put: { hirata: 'duck', kuroda: 'off' }, face: { hirata: 'shock' }, text: '一つ、二つ、三つ。……<em>何も、落ちてこない</em>。' },
  { who: 'hirata', text: '……敵機、<em>来ない</em>ッスよ？' },
  { who: AMAGI, face: { amagi: 'base' }, text: '日没だ。……<em>戦いが終わった</em>、その知らせだ。' },
  { who: SHISHIDOU, face: { hero: 'base', hirata: 'base', shishidou: 'base' }, move: 'jump', text: '<em>がはは！</em> 軍神も不沈も、そろって伏せたわ！' },
  { face: { hero: 'cry', hirata: 'cry', amagi: 'cry' }, text: 'だれからともなく、笑いだした。<em>笑いながら、泣いていた</em>。' },
  { who: 'hirata', face: { hirata: 'base', shishidou: 'smirk' }, text: '……<em>静か</em>ッスね。' },
  { who: 'hero', face: { hero: 'smirk' }, text: 'ああ。……<em>静か</em>だな。' },
  { who: KURODA, put: STANDING, face: { kuroda: 'smirk' }, text: '全員、起きろ。……もう、<em>伏せなくていい</em>。' },
];

const PROMISE = [
  { who: AMAGI, face: { amagi: 'smirk', shishidou: 'smirk', hero: 'smirk' }, text: '軍曹。その点呼……<em>また</em>、聞きに行ってもよいか。' },
  { who: KURODA, face: { kuroda: 'smirk' }, text: '<em>飯の時刻</em>に来てください。九人分、多めに炊きます。' },
];

export const ROLLCALL_SCENES = [
  {
    place: 'hq',
    // eventFlags に残した最終戦の結果と、鬼哭島の話を最後まで見たかで、会話を選ぶ
    outcomeOf: (state) => {
      const result = state.eventFlags.finalMatch;
      if ((state.eventCounts?.island ?? 0) < ISLAND_PARTS) return result;
      return isTagPlaced(state) ? taggedKey(result) : islandKey(result);
    },
    pages: [
      { put: { hero: 'back', hirata: 'side', shishidou: 'mid', amagi: 'edge' }, face: { shishidou: 'smirk' }, text: '御前大試合が、終わった。<em>最後の整列</em>だ。' },
    ],
    outcomes: Object.fromEntries(Object.entries(OPENINGS).flatMap(([result, opening]) => [
      [result, { pages: [...opening, ...ROLLCALL, ...SUNSET, ...PROMISE, ...GOLD_PAGES] }],
      [islandKey(result), { pages: [...opening, ...ROLLCALL, ...NINTH_SHELF, ...SUNSET, ...PROMISE, ...GOLD_PAGES] }],
      [taggedKey(result), { pages: [...opening, ...ROLLCALL, ...TAGGED_SHELF, ...SUNSET, ...PROMISE, ...GOLD_PAGES] }],
    ])),
    // 金糸勲章と、次の主人公にも引き継ぐ「生還勲章」。このあと勲記を見せて、終幕へ続く
    reward: { item: { id: GOLD_MEDAL, count: 1 }, ability: MEDAL, face: { hero: 'smirk' }, text: '<em>第一補給隊</em>、任務完了。……全員で、<em>帰ろう</em>！' },
  },
];
