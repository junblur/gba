// 「平田と漫才」の会話。1回目は隊の演芸会で黒田軍曹に、2回目は元気のない佐伯に見せる。
// 3回目は、漫才にだけは厳しいガスパルに挑み、大ウケなら能力を覚える。書き方は events.js の説明と同じ
export const MANZAI_HIT_CHANCE = 0.5; // 大ウケする確率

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
