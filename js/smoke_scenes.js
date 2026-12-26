// 「泉水・堰口と一服」の会話。書き方は events.js の説明と同じ
const SMOKE_REWARD = { morale: 5, luck: 1, text: '三人で<em>一服</em>した。 士気 +5／ツキ +1' };
export const SMOKE_BONUS = { ability: 'shien', text: '煙の向こうで、呼吸が整った。「<em>紫煙一服</em>」を覚えた！' };

// 1回目は2人の愚痴に居合わせ、2回目は向こうから誘われる。
// bonus は、能力も覚えたときだけ、reward のあとに見せる
export const SMOKE_SCENES = [
  {
    pages: [
      { put: { hero: 'back', unique_pitcher: 'stand', unique_shortstop: 'stand' }, face: { unique_pitcher: 'smirk' }, lit: ['unique_pitcher', 'unique_shortstop'], text: '物陰から、煙と話し声が流れてくる。<em>泉水</em>と<em>堰口</em>だ。' },
      { who: 'unique_shortstop', text: '『戦争は<em>もうすぐ終わる</em>』って、ここへ来る前から聞いてるんすけど。' },
      { who: 'unique_pitcher', text: 'ええ。その『もうすぐ』が、ずいぶん<em>長い</em>んですよ。' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'smirk' }, text: '弾も米も足りないのに、<em>書類</em>だけは山ほど来るんすよ。' },
      { who: 'unique_pitcher', text: '紙で腹がふくれるなら、うちの隊は<em>満腹</em>ですよ。' },
      { who: 'hero', put: { hero: 'stand' }, face: { hero: 'smirk' }, text: '……<em>面白い話</em>をしてるな。' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'shock' }, move: 'jump', text: '何言ってんすか！ 今のは<em>天気</em>の話っすよ！' },
      { who: 'unique_pitcher', text: '<em>汗</em>、すごいですよ。……聞いたからには仲間です。一本どうぞ。' },
      { who: 'hero', put: { hero: 'near' }, face: { unique_shortstop: 'base' }, lit: ['hero', 'unique_pitcher', 'unique_shortstop'], text: 'もらおう。<em>天気</em>の話なら、俺にも山ほどある。' },
    ],
    reward: SMOKE_REWARD,
    bonus: SMOKE_BONUS,
  },
  {
    pages: [
      { put: { hero: 'stand', unique_pitcher: 'stand', unique_shortstop: 'stand' }, face: { unique_pitcher: 'smirk' }, lit: ['unique_pitcher'], text: '任務のあと。物陰で、<em>泉水</em>と<em>堰口</em>がひと休みしている。' },
      { who: 'unique_pitcher', text: 'あ、いいところに。<em>一本</em>、どうです？ 軍曹には内緒ですよ。' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'shock' }, move: 'jump', text: '内緒って、声でかいっすよ！ ……ほら、<em>遠慮なく</em>どうぞ。' },
      { who: 'hero', put: { hero: 'near' }, face: { hero: 'smirk', unique_shortstop: 'base' }, lit: ['hero', 'unique_pitcher', 'unique_shortstop'], text: '悪いな。<em>火</em>、借りるぞ。' },
      { who: 'unique_shortstop', put: { hero: 'stand' }, face: { unique_shortstop: 'smirk' }, text: 'はぁ……。やっと<em>冷や汗</em>が引いたっす。' },
      { who: 'unique_pitcher', text: '明日のことは、明日考えましょう。……<em>朝</em>は、苦手ですけど。' },
      { who: 'hero', text: '試合が終わったら、また<em>三人</em>で吸おう。' },
    ],
    reward: SMOKE_REWARD,
    bonus: SMOKE_BONUS,
  },
];
