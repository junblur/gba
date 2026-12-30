// 鬼哭島の話「九つの棚」。初めて上陸したとき、道具が3種類そろったとき、すべてそろったときに、1回ずつ起きる。書き方は events.js の説明と同じ
// 島の守備隊は九人。いちばん声の大きい男が、伝令として一人だけ島を出た。九つ目の棚の主は、帝国選抜隊の獅子堂
// 島では、それが誰かを明かさない。3回目まで見た人だけに、最終戦のあと（final_scenes.js）でわかる
import { hasBadTool } from './island.js';

const KURODA = 'kuroda';
const SAEKI = 'saeki';

const POLISHED = [
  { put: { hero: 'stand', hirata: 'near', kuroda: 'stand' }, text: '小屋の床に、見つけた<em>五つの道具</em>を並べた。' },
  { who: 'hirata', text: '傷だらけッスね……。でも、<em>使い込んだ</em>傷ッス。' },
  { who: KURODA, face: { kuroda: 'kiai' }, text: '<em>布と油</em>を出せ。磨くぞ。' },
  { face: { hero: 'smirk', kuroda: 'base' }, text: '三人は黙って磨いた。<em>革の匂い</em>が、戻ってきた。' },
  { who: KURODA, text: '道具は、<em>使われんと哭く</em>。' },
  { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: 'じゃあ、哭いてたのは……<em>この道具</em>ッスか！？' },
  { who: 'hero', face: { hero: 'base' }, text: '風だよ。……<em>たぶん</em>、風だ。' },
  { who: 'hero', face: { hero: 'kiai', hirata: 'base' }, text: '守備隊のみなさん。この道具、<em>試合で使わせてください</em>。' },
  { face: { hero: 'shock', hirata: 'shock', kuroda: 'shock' }, text: 'その時、島の風が、<em>ぴたりと止んだ</em>。' },
  { who: 'hirata', face: { hero: 'smirk', hirata: 'cry', kuroda: 'base' }, text: '……<em>応援団</em>も、ひと休みッスかね。' },
  { who: KURODA, face: { kuroda: 'smirk' }, text: '九つ目の棚は、<em>空けておけ</em>。帰ってくるかもしれん。' },
];
const SMILES = { hero: 'smirk', hirata: 'smirk', kuroda: 'smirk' };

export const ISLAND_SCENES = [
  {
    pages: [
      { put: { hero: 'stand', hirata: 'near' }, text: '鬼哭島。風が、<em>人の声</em>のように哭く。' },
      { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: '相棒！ いま、誰か<em>泣いた</em>ッスよね！？' },
      { who: 'hero', text: '風だ。……<em>たぶん</em>、風だ。' },
      { who: 'hirata', face: { hirata: 'cry' }, text: '『たぶん』は、<em>いらない</em>ッス！' },
      { face: { hirata: 'base' }, text: '鳥居の奥に、古い小屋。壁には、<em>棚が九つ</em>あった。' },
      { who: KURODA, put: { kuroda: 'stand' }, text: '……<em>島の守備隊</em>の小屋だ。九人いたと聞く。' },
      { who: 'hirata', text: '棚の名札に、守備位置が書いてあるッス。<em>野球の道具</em>の棚ッスよ！' },
      { who: 'hero', text: '八つは、道具の<em>跡</em>だけ残ってる。中身は、どこへ行ったんだ。' },
      { who: 'hirata', text: '九つ目は、跡もないッス。<em>名札</em>も、はがしてあるッス。' },
      { who: KURODA, text: 'その一人は、道具を<em>持って出た</em>んだろう。' },
      { who: 'hirata', face: { hirata: 'shock' }, text: '……残りの、<em>八人</em>は？' },
      { who: KURODA, text: '……道具なら、六つは<em>船乗り</em>が持ち出したそうだ。北へ、西へ、南へとな。' },
      { who: 'hirata', face: { hirata: 'base' }, text: 'じゃあ、あとの二つは<em>この島</em>に、まだあるッスね。' },
      { who: KURODA, text: '……道具を見つけたら、<em>拾ってやれ</em>。雨ざらしは、かわいそうだ。' },
      { who: 'hero', text: '使う分だけ、<em>借りていこう</em>。残りは、ここで休ませる。' },
    ],
    reward: { morale: 5, face: { hero: 'kiai', hirata: 'kiai' }, text: '島と、各地の戦線で<em>道具</em>を探そう！<br>持ち出しは、試合用3つと任務用2つまで 士気 +5' },
  },
  {
    pages: [
      { put: { hero: 'stand', hirata: 'near' }, text: '泣き声をたどると、岩の<em>ほら穴</em>に着いた。' },
      { who: 'hirata', face: { hirata: 'shock' }, text: 'こ、<em>この奥</em>ッス……。声は、この奥からッス……！' },
      { who: 'hero', face: { hero: 'kiai' }, text: '行くぞ。……平田、<em>袖を放せ</em>。' },
      { who: 'hirata', face: { hirata: 'kiai' }, move: 'jump', text: 'これは、<em>袖のほうが</em>つかまってきたッス！' },
      { face: { hero: 'base', hirata: 'base' }, text: '奥には誰もいない。岩のすき間で、<em>風</em>が鳴っていた。' },
      { who: 'hirata', face: { hirata: 'smirk' }, text: 'ほら、風ッス。<em>最初から</em>知ってたッス。' },
      { who: SAEKI, put: { saeki: 'stand' }, text: '岩の棚に、<em>日誌</em>があった。守備隊の隊長が書いたものだ。' },
      { who: SAEKI, face: { hirata: 'base' }, text: '『風の声がうるさい。皆は<em>応援団</em>と呼んで、笑っている』' },
      { who: SAEKI, text: '『食糧、あと十日。舟は<em>一人乗り</em>が一つ』' },
      { who: SAEKI, text: '『<em>いちばん声の大きい男</em>を、伝令に出す。助けを呼べ、と命じた』' },
      { who: SAEKI, face: { saeki: 'cry', hirata: 'shock' }, text: '『……間に合わぬのは、わかっている。<em>一人でも</em>、帰したかった』' },
      { who: 'hirata', face: { hirata: 'cry' }, text: 'その人……<em>わけ</em>を、知ってるッスかね。' },
      { who: 'hero', text: '……知らないまま、<em>どこかで</em>生きてる。きっと。' },
    ],
    reward: { luck: 1, face: { hero: 'smirk', hirata: 'smirk', saeki: 'smirk' }, text: '風の声は、もう<em>怖くなかった</em>。 ツキ +1' },
  },
  {
    outcomeOf: (state) => (hasBadTool(state) ? 'mended' : 'shiny'),
    pages: POLISHED,
    outcomes: {
      mended: { pages: [], reward: { morale: 5, mendsTools: true, face: SMILES, text: '<em>悪い道具</em>が、良い道具に生まれ変わった！ 士気 +5' } },
      shiny: { pages: [], reward: { morale: 5, face: SMILES, text: '<em>五つの道具</em>が、ぴかぴかになった！ 士気 +5' } },
    },
  },
];
