// 「赤井三兄弟」の会話。4回続きで、1〜3回目は1人ずつ、補充兵と入れ替わりに来る。書き方は events.js の説明と同じ
// 三人とも「初めまして」と言う。見た目の違いは寝癖の数だけで、1〜3回目に1か所ずつ伏線がある
// 長男は得意げに歩み寄り、次男は飯の話でだけ顔が動き、三男は返事のたびに跳ねる
// 1回目に去るのは「炊飯係」（bench.js）。札の番号は、怪異ルートの三〇七札と同じ（kaii_scenes.js の「白い落下傘」で、死体が首にかけている）
// reward の swaps: 補充兵と入れ替わる人（だれと替わるかは bench.js の successor）
import { TAG_FIND } from './kaii.js';

// 炊飯係が去ったあと、赤井男が来る
const ELDEST_PAGES = [
  { who: 'hirata', gift: null, face: { hirata: 'smirk', hero: 'base' }, move: 'jump', text: '戻ったら、<em>また炊いて</em>ほしいッス！ 約束ッスよ！' },
  { put: { hirata: 'near', cook: 'off', akai_1: 'far' }, face: { hirata: 'base' }, text: '入れ替わりに、<em>眠そうな男</em>がふらりと現れた。' },
  { put: { akai_1: 'stand' }, text: '頭のてっぺんに、寝癖が<em>一本</em>立っている。' },
  { who: 'akai_1', put: { akai_1: 'near' }, face: { akai_1: 'smirk' }, text: '初めまして。<em>赤井男</em>だ。……道なら、任せろ。' },
  { who: 'hirata', face: { hirata: 'smirk' }, text: '頼もしいッス！ 陣地は、<em>どっち</em>ッスか？' },
  { who: 'akai_1', put: { akai_1: 'away' }, face: { akai_1: 'kiai' }, text: 'あっちだ。……ほら、<em>旗</em>が見える。' },
  { who: 'hirata', face: { hirata: 'shock', hero: 'shock' }, move: 'jump', text: 'あれは<em>敵の旗</em>ッス！' },
  { who: 'akai_1', put: { akai_1: 'stand' }, face: { akai_1: 'base', hirata: 'base', hero: 'base' }, text: '細かいな。水くみの当番は、<em>くじ</em>で決めよう。' },
  { who: 'hero', face: { hero: 'shock' }, text: '……このくじ、<em>全部はずれ</em>じゃないか。' },
  { who: 'akai_1', put: { akai_1: 'near' }, face: { akai_1: 'smirk' }, text: '当たりなら、<em>俺が先に</em>引いた。' },
];
const SAME_NUMBER = { who: 'hero', face: { hero: 'shock' }, text: '三〇七……？ 拾った札と、<em>同じ番号</em>だ。' };

export const AKAI_SCENES = [
  {
    outcomeOf: ({ eventCounts }) => (eventCounts?.[TAG_FIND] ? 'tagged' : 'hit'), // 錆びた札を先に拾った人だけ、番号に気づく
    pages: [
      { put: { hero: 'back', hirata: 'side', cook: 'edge' }, face: { cook: 'smirk' }, text: '<em>炊飯係</em>に、転属の命令が届いた。' },
      { who: 'cook', text: '後方の<em>炊事隊</em>です！ 毎日、温かい飯だそうで！' },
      { who: 'hirata', face: { hirata: 'cry' }, text: 'う、<em>うらやましい</em>ッス……。' },
      { who: 'cook', gift: 'tag_clean', text: '新しい札も、もらいました！ 番号は、<em>三〇七</em>です！' },
    ],
    outcomes: { hit: { pages: ELDEST_PAGES }, tagged: { pages: [SAME_NUMBER, ...ELDEST_PAGES] } },
    reward: { luck: -1, swaps: 'akai_1', face: { hero: 'cry', hirata: 'cry' }, text: '<em>赤井男</em>（外野手）が来た！ 貧乏くじで ツキ -1' },
  },
  {
    pages: [
      { put: { hero: 'stand', hirata: 'near', recruit: 'edge' }, face: { recruit: 'smirk' }, text: 'また一人、補充兵が<em>炊事隊</em>へ移っていった。' },
      { put: { recruit: 'off', akai_2: 'far' }, text: '入れ替わりに、<em>見覚えのある顔</em>がやって来た。' },
      { who: 'akai_2', put: { akai_2: 'stand' }, text: '初めまして。<em>赤井次</em>です。' },
      { who: 'hirata', text: '……いや、<em>この前も</em>来たッスよね？' },
      { who: 'hirata', text: 'あれ、寝癖が<em>増えた</em>ッスか？' },
      { who: 'akai_2', put: { akai_2: 'near' }, face: { akai_2: 'smirk' }, text: 'ああ、<em>うまかった</em>。' },
      { who: 'hero', face: { hero: 'shock' }, text: '……何の話だ。' },
      { who: 'akai_2', face: { akai_2: 'base' }, text: 'そこに置いてあった、<em>五人分の飯</em>の話だろう？' },
      { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: 'みんなの<em>晩飯</em>ッスー！！' },
      { who: 'akai_2', put: { akai_2: 'stand' }, face: { akai_2: 'cry' }, text: 'いい声だ。……で、<em>晩飯</em>はまだか。' },
    ],
    reward: { food: -5, swaps: 'akai_2', face: { hero: 'cry', hirata: 'cry' }, text: '<em>赤井次</em>（遊撃手）が来た！ 飯を食われて 食糧 -5' },
  },
  {
    pages: [
      { put: { hero: 'back', hirata: 'side', recruit: 'edge' }, face: { recruit: 'smirk' }, text: '三人目の補充兵が、<em>炊事隊</em>へ移っていった。' },
      { who: 'hirata', text: '炊事隊、<em>人気</em>ッスね……。' },
      { put: { hirata: 'near', recruit: 'off', akai_3: 'far' }, text: 'そして、<em>見飽きた顔</em>がやって来た。' },
      { who: 'akai_3', put: { akai_3: 'near' }, face: { akai_3: 'kiai' }, move: 'jump', text: 'はい！ 初めまして！ <em>赤井三</em>です！' },
      { who: 'hirata', face: { hirata: 'kiai' }, move: 'jump', text: '初めてじゃないッス！ <em>三回目</em>ッスよ！' },
      { who: 'akai_3', move: 'jump', text: 'はい！ <em>初めて</em>です！' },
      { who: 'hero', face: { hirata: 'base' }, text: '……寝癖、<em>ひどくなってないか</em>。' },
      { who: 'akai_3', face: { akai_3: 'smirk' }, move: 'jump', text: 'はい！ <em>生まれつき</em>です！' },
      { who: 'hero', text: 'まあいい。その<em>米俵</em>を、倉まで頼む。' },
      { who: 'akai_3', put: { akai_3: 'away' }, face: { akai_3: 'kiai' }, move: 'jump', text: 'はい！ 任せてください！' },
      { face: { akai_3: 'base' }, text: '日が暮れても、米俵は<em>一歩も</em>動いていなかった。' },
      { who: 'akai_3', put: { akai_3: 'near' }, face: { akai_3: 'smirk' }, move: 'jump', text: 'はい！ <em>今、忘れました</em>！' },
      { who: 'hero', face: { hero: 'cry', hirata: 'cry' }, text: '……返事だけは、<em>満点</em>だな。' },
    ],
    reward: { stamina: -5, swaps: 'akai_3', text: '<em>赤井三</em>（外野手）が来た！ 俵を代わりに運んで 体力 -5' },
  },
  {
    pages: [
      { put: { hero: 'back', hirata: 'side' }, text: '朝の点呼。平田が、<em>帳面</em>を見てうなっている。' },
      { who: 'hirata', text: 'おかしいッス。<em>赤井の名</em>が、三つもあるッス。' },
      { who: 'hero', text: '書き間違いだろう。あいつは<em>一人</em>だ。' },
      { put: { akai_1: 'left' }, who: 'akai_1', text: '呼んだか。' },
      { put: { akai_2: 'middle' }, who: 'akai_2', face: { akai_2: 'smirk' }, text: '飯か。' },
      { put: { akai_3: 'right' }, who: 'akai_3', face: { akai_3: 'kiai' }, move: 'jump', text: 'はい！' },
      { who: 'hirata', face: { hirata: 'shock', hero: 'shock' }, move: 'jump', text: '<em>ふ、増えたッスーー！！</em>' },
      { who: 'akai_1', put: { akai_1: 'front' }, face: { akai_1: 'smirk', akai_2: 'base', akai_3: 'base' }, text: '俺たちは、<em>三つ子</em>だ。最初に、言わなかったか。' },
      { who: 'hero', text: '<em>誰も</em>、言ってない。' },
      { put: { hirata: 'off', kuroda: 'side', akai_1: 'left' }, face: { hero: 'base', akai_1: 'base' }, text: '騒ぎを聞いて、軍曹がやって来た。' },
      { who: 'kuroda', text: '……<em>寝癖の数</em>だ。一本、二本、三本。' },
      { who: 'hero', face: { hero: 'shock' }, text: '軍曹、<em>最初から</em>知ってたんですか。' },
      { who: 'kuroda', text: '隊員の頭は、<em>毎日</em>数えている。' },
      { put: { kuroda: 'off', hirata: 'side' }, who: 'hirata', face: { hirata: 'base', hero: 'base' }, text: '寝癖を<em>直したら</em>、どうなるッスか？' },
      { who: 'akai_1', put: { akai_1: 'lost' }, face: { akai_1: 'shock' }, move: 'jump', text: '……俺は、<em>誰だ</em>。' },
    ],
    reward: { morale: 5, luck: 1, face: { hero: 'smirk', akai_1: 'smirk', akai_2: 'smirk', akai_3: 'kiai' }, put: { akai_1: 'left' }, text: '<em>赤井三兄弟</em>が勢ぞろい！ 士気 +5 ツキ +1' },
  },
];
