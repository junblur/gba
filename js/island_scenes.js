// 鬼哭島の話「九つの棚」。初めて上陸したとき、道具が3種類そろったとき、良い道具が8つそろったときに、1回ずつ起きる。書き方は events.js の説明と同じ
// 島の守備隊は九人。いちばん声の大きい男が、伝令として一人だけ島を出た。九つ目の棚の主は、帝国選抜隊の獅子堂
// 島では、それが誰かを明かさない。3回目まで見た人だけに、最終戦のあと（final_scenes.js）でわかる

const KURODA = 'kuroda';
const SAEKI = 'saeki';

// 名札は守備位置。九つ目だけが、一塁
const LINED_UP = { who: 'hirata', face: { hirata: 'smirk' }, move: 'jump', text: '投、捕、二、三、遊。外野も三人、<em>そろった</em>ッス！' };
const NO_FIRST = { who: 'hero', face: { hero: 'base' }, text: '……足りないのは、<em>一塁</em>だけか。' };
const LEGACY_REWARD = { ability: 'kyuuhou', morale: 5, face: { hero: 'smirk', hirata: 'smirk', kuroda: 'smirk' }, text: '主人公が、<em>「九棚遺志」</em>を覚えた！<br>士気 +5' };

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
    pages: [
      { put: { hero: 'stand', hirata: 'near', kuroda: 'stand' }, text: '持ち出した分も並べると、棚に<em>八つの道具</em>がそろった。' },
      { who: 'hirata', text: '傷だらけッスね……。でも、<em>使い込んだ</em>傷ッス。' },
      { who: KURODA, face: { kuroda: 'kiai' }, text: '<em>布と油</em>を出せ。磨くぞ。' },
      { face: { hero: 'smirk', kuroda: 'base' }, text: '三人は黙って磨いた。<em>革の匂い</em>が、戻ってきた。' },
      LINED_UP,
      NO_FIRST,
      { who: KURODA, face: { hirata: 'base' }, text: '九つ目の棚は、<em>空けておけ</em>。帰ってくるかもしれん。', tagged: '九つ目の棚は、<em>札だけ</em>にしておけ。帰ってくるかもしれん。' },
      { who: KURODA, text: '道具は、<em>使われんと哭く</em>。' },
      { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: 'じゃあ、哭いてたのは……<em>この道具</em>ッスか！？' },
      { who: 'hero', face: { hero: 'kiai', hirata: 'base' }, text: '守備隊のみなさん。この道具、<em>試合で使わせてください</em>。' },
      { face: { hero: 'shock', hirata: 'shock', kuroda: 'shock' }, text: 'その時、島の風が、<em>ぴたりと止んだ</em>。' },
      { who: 'hero', text: '……いま、<em>『頼んだぞ』</em>って、聞こえなかったか。' },
      { who: 'hirata', face: { hirata: 'cry', kuroda: 'base' }, move: 'jump', text: '風ッス！ <em>たぶん</em>、風ッス！' },
      { who: 'hero', face: { hero: 'smirk', kuroda: 'smirk' }, text: '『たぶん』は、<em>いらない</em>んじゃなかったか。' },
    ],
    reward: LEGACY_REWARD,
  },
];

// 八つ目。前の版で3回目まで見た人だけの、短い場面
export const LAST_TOOL_SCENES = [
  {
    pages: [
      { put: { hero: 'stand', hirata: 'near', kuroda: 'stand' }, text: '小屋の棚に、<em>最後の道具</em>を置いてみた。' },
      LINED_UP,
      NO_FIRST,
      { who: KURODA, face: { hirata: 'base' }, text: 'そこは、<em>空けておけ</em>。', tagged: 'そこは、<em>札だけ</em>にしておけ。' },
      { face: { hero: 'shock', hirata: 'shock' }, text: '止んだはずの風が、<em>一度だけ</em>、吹いた。' },
      { who: 'hirata', face: { hirata: 'base' }, text: '……いまの、<em>応援団</em>ッスかね。' },
      { who: 'hero', face: { hero: 'smirk' }, text: 'ああ。……<em>たぶん</em>な。' },
    ],
    reward: LEGACY_REWARD,
  },
];
