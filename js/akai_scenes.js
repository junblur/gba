// 「赤井三兄弟」の会話。4回続きで、1〜3回目は1人ずつ、補充兵と入れ替わりに来る。書き方は events.js の説明と同じ
// 三人とも「初めまして」と言い、どの場面でも顔が変わらない。違うのは寝癖の数だけ
// reward の swaps: 補充兵と入れ替わる人（だれと替わるかは bench.js の successor）
export const AKAI_SCENES = [
  {
    pages: [
      { put: { hero: 'back', hirata: 'side', recruit: 'edge' }, face: { recruit: 'smirk' }, text: '補充兵の一人に、<em>転属</em>の命令が届いた。' },
      { who: 'recruit', text: '後方の<em>炊事隊</em>です！ 毎日、温かい飯だそうで！' },
      { who: 'hirata', face: { hirata: 'cry' }, text: 'う、<em>うらやましい</em>ッス……。' },
      { put: { hirata: 'near', recruit: 'off', akai_1: 'stand' }, face: { hirata: 'base' }, text: '入れ替わりに、<em>眠そうな男</em>がふらりと現れた。' },
      { who: 'akai_1', text: '初めまして。<em>赤井男</em>だ。……道なら、任せろ。' },
      { who: 'hirata', face: { hirata: 'smirk' }, text: '頼もしいッス！ 陣地は、<em>どっち</em>ッスか？' },
      { who: 'akai_1', text: 'あっちだ。……ほら、<em>旗</em>が見える。' },
      { who: 'hirata', face: { hirata: 'shock', hero: 'shock' }, move: 'jump', text: 'あれは<em>敵の旗</em>ッス！' },
      { who: 'akai_1', face: { hirata: 'base', hero: 'base' }, text: '細かいな。水くみの当番は、<em>くじ</em>で決めよう。' },
      { who: 'hero', face: { hero: 'shock' }, text: '……このくじ、<em>全部はずれ</em>じゃないか。' },
      { who: 'akai_1', text: '当たりなら、<em>俺が先に</em>引いた。' },
    ],
    reward: { luck: -1, swaps: 'akai_1', face: { hero: 'cry', hirata: 'cry' }, text: '<em>赤井男</em>（外野手）が来た！ 貧乏くじで ツキ -1' },
  },
  {
    pages: [
      { put: { hero: 'stand', hirata: 'near', recruit: 'edge' }, face: { recruit: 'smirk' }, text: 'また一人、補充兵が<em>炊事隊</em>へ移っていった。' },
      { put: { recruit: 'off', akai_2: 'stand' }, text: '入れ替わりに、<em>見覚えのある顔</em>がやって来た。' },
      { who: 'akai_2', text: '初めまして。<em>赤井次</em>です。' },
      { who: 'hirata', text: '……いや、<em>この前も</em>来たッスよね？' },
      { who: 'akai_2', text: 'ああ、<em>うまかった</em>。' },
      { who: 'hero', face: { hero: 'shock' }, text: '……何の話だ。' },
      { who: 'akai_2', text: 'そこに置いてあった、<em>五人分の飯</em>の話だろう？' },
      { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: 'みんなの<em>晩飯</em>ッスー！！' },
      { who: 'akai_2', text: 'いい声だ。……で、<em>晩飯</em>はまだか。' },
    ],
    reward: { food: -5, swaps: 'akai_2', face: { hero: 'cry', hirata: 'cry' }, text: '<em>赤井次</em>（遊撃手）が来た！ 飯を食われて 食糧 -5' },
  },
  {
    pages: [
      { put: { hero: 'back', hirata: 'side', recruit: 'edge' }, face: { recruit: 'smirk' }, text: '三人目の補充兵が、<em>炊事隊</em>へ移っていった。' },
      { who: 'hirata', text: '炊事隊、<em>人気</em>ッスね……。' },
      { put: { hirata: 'near', recruit: 'off', akai_3: 'stand' }, text: 'そして、<em>見飽きた顔</em>がやって来た。' },
      { who: 'akai_3', text: 'はい！ 初めまして！ <em>赤井三</em>です！' },
      { who: 'hirata', face: { hirata: 'kiai' }, move: 'jump', text: '初めてじゃないッス！ <em>三回目</em>ッスよ！' },
      { who: 'akai_3', text: 'はい！ <em>初めて</em>です！' },
      { who: 'hero', face: { hirata: 'base' }, text: 'まあいい。その<em>米俵</em>を、倉まで頼む。' },
      { who: 'akai_3', text: 'はい！ 任せてください！' },
      { text: '日が暮れても、米俵は<em>一歩も</em>動いていなかった。' },
      { who: 'akai_3', text: 'はい！ <em>今、忘れました</em>！' },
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
      { put: { akai_2: 'middle' }, who: 'akai_2', text: '飯か。' },
      { put: { akai_3: 'right' }, who: 'akai_3', text: 'はい！' },
      { who: 'hirata', face: { hirata: 'shock', hero: 'shock' }, move: 'jump', text: '<em>ふ、増えたッスーー！！</em>' },
      { who: 'akai_1', text: '俺たちは、<em>三つ子</em>だ。最初に、言わなかったか。' },
      { who: 'hero', text: '<em>誰も</em>、言ってない。' },
      { put: { hirata: 'off', kuroda: 'side' }, face: { hero: 'base' }, text: '騒ぎを聞いて、軍曹がやって来た。' },
      { who: 'kuroda', text: '……<em>寝癖の数</em>だ。一本、二本、三本。' },
      { who: 'hero', face: { hero: 'shock' }, text: '軍曹、<em>最初から</em>知ってたんですか。' },
      { who: 'kuroda', text: '隊員の頭は、<em>毎日</em>数えている。' },
    ],
    reward: { morale: 5, luck: 1, face: { hero: 'smirk' }, text: '<em>赤井三兄弟</em>が勢ぞろい！ 士気 +5 ツキ +1' },
  },
];
