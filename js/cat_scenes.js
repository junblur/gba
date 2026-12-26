// 「隊長には内緒で」の会話。黒鉄大隊の桐谷と松下に誘われて、氷室大尉のあとをつける。第5戦のあとに1回だけ。書き方は events.js の説明と同じ
// 口調の決まり: 桐谷は報告書のように話す。松下はのんびり。氷室は冷たく短い
export const CAT_GUESTS = ['kiritani', 'matsushita', 'himuro', 'cat']; // 部隊の人ではないので、隊にいるかを調べない

export const CAT_SCENES = [
  {
    place: 'depot',
    pages: [
      { who: 'matsushita', put: { hero: 'back', hirata: 'side', matsushita: 'mid', kiritani: 'edge' }, text: 'いたいた。補給隊の皆さん、<em>内緒の話</em>がありまして。' },
      { who: 'kiritani', text: '報告します。隊長が毎朝六時、<em>一人で消えます</em>。' },
      { who: 'hirata', face: { hirata: 'shock', matsushita: 'smirk' }, move: 'jump', text: 'あの氷室大尉が？ <em>怪しい</em>ッス！' },
      { put: { hero: 'back', hirata: 'crouch', matsushita: 'hide', kiritani: 'hide' }, face: { hirata: 'base', matsushita: 'base' }, text: '四人で、<em>そっと</em>後をつけた。' },
      { who: 'himuro', put: { himuro: 'edge' }, looks: { himuro: 'himuro_watch' }, text: '……六時。定刻だ。<em>食え</em>。' },
      { put: { cat: 'ground' }, looks: { himuro: 'himuro' }, text: '氷室の足元で、<em>猫が一匹</em>、魚を食べている。' },
      { who: 'hero', face: { hero: 'shock', hirata: 'shock' }, text: '……<em>猫</em>？' },
      { who: 'kiritani', text: '昨日は猫が<em>遅刻</em>しました。隊長は、<em>待ちました</em>。' },
      { who: 'hero', face: { hero: 'base' }, text: '<em>何分</em>？' },
      { who: 'matsushita', face: { matsushita: 'smirk', hirata: 'smirk' }, text: '<em>三分</em>です。' },
      { who: 'himuro', text: '……そこの四人。<em>隠れるのが下手だ</em>。' },
      { who: 'hirata', face: { hero: 'shock', hirata: 'shock', matsushita: 'shock', kiritani: 'shock' }, move: 'jump', text: 'み、見てないッス！ <em>猫なんて</em>見てないッス！' },
      { who: 'himuro', text: 'そうか。……では、<em>明日は魚を持ってこい</em>。' },
    ],
    reward: { morale: 5, luck: 1, face: { hero: 'smirk', hirata: 'smirk', matsushita: 'smirk', kiritani: 'smirk' }, text: '猫の<em>朝飯係</em>だ！ 士気 +5 ツキ +1' },
  },
];
