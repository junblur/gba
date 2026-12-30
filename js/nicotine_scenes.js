// 「煙草欠乏ス」の会話。泉水と堰口は必ず出て、半分の話にはほかの隊員も来る。書き方は events.js の説明と同じ
// 結末は、一服する・煙草の火で敵に見つかる・煙草の箱を見つける、の3通り。それぞれ2話ずつ
// randomItems: この中のどれか1つをもらう。もらえるもののページの {item} が、その名前になる
import { ITEM_DEFS } from './items.js';
import { BLACK_TOBACCO } from './tobacco.js';

const ALWAYS = { from: 1, to: 200 };
const TOBACCOS = Object.values(ITEM_DEFS).filter(({ id, isTobacco }) => isTobacco && id !== BLACK_TOBACCO).map(({ id }) => id);

const TRIO = { hero: 'stand', unique_pitcher: 'stand', unique_shortstop: 'stand' };
const QUARTET = { hero: 'back', unique_pitcher: 'side', unique_shortstop: 'edge' }; // 間に、もう1人が入る

const SHOT_AT = { stamina: -5, face: { hero: 'cry', unique_pitcher: 'cry', unique_shortstop: 'cry' } };
const BOX = { face: { hero: 'smirk', unique_pitcher: 'smirk', unique_shortstop: 'smirk' }, text: '<em>{item}</em>を拾った！' };

export const NICOTINE_SCENES = [
  // 一服する
  {
    weeks: ALWAYS,
    pages: [
      { put: TRIO, face: { unique_pitcher: 'cry', unique_shortstop: 'cry' }, text: '物陰で、泉水と堰口が<em>空の箱</em>をのぞき込んでいる。' },
      { who: 'unique_pitcher', text: 'ご報告します。……<em>煙草、欠乏</em>であります。' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'kiai' }, text: '三日も吸ってないんすよ！ 手が<em>プルプル</em>するっす！' },
      { who: 'hero', text: '試合で震えられても困る。……ほら、俺の<em>最後の一本</em>だ。' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'shock' }, move: 'jump', text: '何言ってんすか！ <em>最後の</em>は、もらえないっすよ！' },
      { who: 'unique_pitcher', face: { unique_pitcher: 'smirk' }, text: 'では、三人で回しましょう。公平に、<em>一口ずつ</em>です。' },
      { who: 'unique_shortstop', face: { hero: 'smirk', unique_shortstop: 'smirk' }, lit: ['unique_shortstop'], text: '……はぁ。<em>この一口</em>のために、生きてるっす。' },
    ],
    reward: { morale: 5, text: '三人で<em>一服</em>した。士気 +5' },
  },
  {
    weeks: ALWAYS,
    pages: [
      { put: QUARTET, face: { unique_pitcher: 'kiai', unique_shortstop: 'kiai' }, text: '泉水と堰口が、真剣な顔で<em>枯れ葉</em>を紙に巻いている。' },
      { who: 'unique_pitcher', text: '<em>煙草が欠乏</em>したので、代わりを作っています。' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'smirk' }, text: '見た目は<em>完璧</em>っす！ あとは味だけっすね！' },
      { who: 'kuroda', put: { kuroda: 'mid' }, face: { hero: 'shock', unique_pitcher: 'shock', unique_shortstop: 'shock' }, text: '……お前たち、<em>何をしている</em>。' },
      { who: 'unique_shortstop', move: 'jump', text: 'た、焚き火の練習っすよ！ この汗は、<em>火が熱い</em>だけっす！' },
      { who: 'kuroda', text: '火はついておらん。……そんな物は体に悪い。<em>これを吸え</em>。' },
      { who: 'unique_pitcher', face: { hero: 'base', unique_pitcher: 'smirk', unique_shortstop: 'base' }, lit: ['hero', 'unique_pitcher', 'unique_shortstop'], text: '軍曹。……<em>煙草</em>も、体に悪いですよ。' },
      { who: 'kuroda', lit: ['hero', 'unique_pitcher', 'unique_shortstop', 'kuroda'], text: '<em>黙って</em>吸え。' },
    ],
    reward: { morale: 5, face: { hero: 'smirk', unique_shortstop: 'smirk', kuroda: 'smirk' }, text: '軍曹の煙草で<em>一服</em>した。士気 +5' },
  },
  // 煙草の火で、敵に見つかる
  {
    weeks: ALWAYS,
    pages: [
      { put: TRIO, face: { unique_pitcher: 'cry' }, text: '薄暗い林で見張り。泉水と堰口が、<em>そわそわ</em>している。' },
      { who: 'unique_pitcher', text: '<em>ヤニ</em>が切れて、まる二日。もう限界です。' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'smirk' }, move: 'jump', text: 'じゃーん！ 隠してた一本、<em>三人で</em>分けるっすよ！' },
      { who: 'hero', face: { unique_pitcher: 'smirk' }, lit: ['unique_shortstop'], text: '気前がいいな。……でも、<em>その火</em>、目立たないか？' },
      { who: 'unique_shortstop', text: '何言ってんすか！ こんな<em>小さい火</em>、見えるわけ……。' },
      { face: { hero: 'shock', unique_pitcher: 'shock', unique_shortstop: 'shock' }, lit: [], text: '<em>パーン！</em> 弾が、煙草の先をかすめた。' },
      { who: 'unique_pitcher', move: 'jump', text: '<em>見えてます</em>ね。全力で逃げましょう！' },
    ],
    reward: { ...SHOT_AT, text: '走って<em>逃げきった</em>。体力 -5' },
  },
  {
    weeks: ALWAYS,
    pages: [
      { put: { ...QUARTET, hirata: 'mid' }, face: { unique_pitcher: 'cry', unique_shortstop: 'cry' }, text: '見張りの合間。泉水と堰口が、そろって<em>ため息</em>をついた。' },
      { who: 'hirata', text: 'お二人とも、顔が真っ青ッスよ。<em>腹痛</em>ッスか？' },
      { who: 'unique_pitcher', text: 'いえ、<em>ヤニ切れ</em>です。……最後の一本、今、使います。' },
      { who: 'unique_shortstop', face: { unique_pitcher: 'smirk', unique_shortstop: 'smirk' }, lit: ['unique_pitcher', 'unique_shortstop'], text: '半分ずつっすね！ ……はぁ、<em>生き返る</em>っす。' },
      { who: 'hirata', face: { hirata: 'shock' }, text: 'あの……向こうの茂みも、<em>光った</em>ッスよ？' },
      { who: 'hero', face: { hero: 'shock', unique_pitcher: 'shock', unique_shortstop: 'shock' }, lit: [], move: 'jump', text: '<em>敵だ</em>！ 火を消せ！ 伏せろ！' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'cry' }, move: 'jump', text: 'まだ<em>二口</em>しか吸ってないっすよーっ！' },
    ],
    reward: { ...SHOT_AT, face: { ...SHOT_AT.face, hirata: 'cry' }, text: 'はって<em>逃げのびた</em>。体力 -5' },
  },
  // 煙草の箱を見つける
  {
    weeks: ALWAYS,
    randomItems: TOBACCOS,
    pages: [
      { put: TRIO, text: '行軍の休憩中。泉水と堰口が、<em>地面</em>ばかり見ている。' },
      { who: 'hero', text: '二人とも、何か<em>落とした</em>のか？' },
      { who: 'unique_pitcher', text: 'いえ。<em>配給の煙草</em>が尽きたので、吸い殻を探しています。' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'kiai' }, text: '笑いごとじゃないっす！ こっちは<em>命がけ</em>……うわっ！' },
      { face: { hero: 'shock', unique_pitcher: 'shock', unique_shortstop: 'shock' }, text: '堰口が、何かに<em>つまずいた</em>。' },
      { who: 'unique_pitcher', face: { unique_pitcher: 'smirk' }, text: 'お手柄です。足元のそれ、<em>煙草の箱</em>ですよ。' },
      { who: 'unique_shortstop', move: 'jump', text: 'ね、<em>狙いどおり</em>っすよ！ この汗は、気にしないで！' },
      { who: 'unique_shortstop', face: { hero: 'smirk', unique_shortstop: 'smirk' }, text: 'はい、持っててください。<em>みんなで</em>吸う分っす。' },
    ],
    reward: BOX,
  },
  {
    weeks: ALWAYS,
    randomItems: TOBACCOS,
    pages: [
      { put: QUARTET, face: { unique_pitcher: 'cry', unique_shortstop: 'cry' }, text: '泉水と堰口が、そろって<em>しょんぼり</em>している。' },
      { who: 'unique_shortstop', text: '<em>ヤニ</em>が切れたっす……。もう、球も追えないっす……。' },
      { who: 'gaspar', put: { gaspar: 'mid' }, text: 'ミチデ、<em>ヘンナ ハコ</em> ヒロイマシタ。' },
      { who: 'unique_pitcher', face: { unique_pitcher: 'shock', unique_shortstop: 'shock' }, move: 'jump', text: 'そ、それは……<em>煙草の箱</em>じゃないですか！' },
      { who: 'gaspar', text: 'コレ、ワタシノ <em>マクラ</em> デス。' },
      { who: 'unique_shortstop', move: 'jump', text: 'つぶれてるじゃないっすか！ ……あ、<em>中身は無事</em>っす！' },
      { who: 'gaspar', face: { gaspar: 'smirk', unique_pitcher: 'smirk', unique_shortstop: 'smirk' }, text: 'ヨカッタ。<em>ミンナデ</em>、ドウゾ。' },
    ],
    reward: { ...BOX, text: '<em>{item}</em>をもらった！' },
  },
];
