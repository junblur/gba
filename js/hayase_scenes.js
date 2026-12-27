// 早瀬の会話。第1戦の前の、南方への転戦命令（CARGO_SCENES）、試合の申し込み、着任、「神速」の稽古。早瀬の設定は rivals.js と characters.js、書き方は events.js の説明と同じ
const HAYASE = 'hayase'; // 強くなる人
export const DASH_ABILITY = 'shinsoku'; // 3回目に、主人公がまれに覚える能力

// 荷の底の包み。注文書の「球とバット」が、試合の申し込み（HAYASE_SCENES）につながる
// もう南方にいるときにも通じるように、「移る」とは言わせない
export const CARGO_SCENES = [
  {
    place: 'depot',
    pages: [
      { put: { hero: 'back', kuroda: 'mid', saeki: 'edge' }, text: '補給基地で、黒田軍曹が<em>一枚の紙</em>を見ていた。' },
      { who: 'kuroda', text: '<em>転戦命令</em>だ。次の任地は、<em>南方</em>。' },
      { who: 'hirata', put: { hirata: 'side' }, face: { hirata: 'smirk' }, move: 'jump', text: '南方！ <em>ヤシの実</em>、食い放題ッス！' },
      { who: 'kuroda', face: { hirata: 'shock' }, text: '仕事だ。<em>第二遊撃隊</em>に、米が届いておらん。' },
      { who: 'saeki', text: '前の荷は、大雨で<em>道ごと流れた</em>そうだ。' },
      { who: 'kuroda', face: { hirata: 'base' }, text: '四週で荷を集め、<em>十六週</em>に届ける。' },
      { who: 'saeki', face: { saeki: 'shock' }, text: 'これが注文書だ。米、缶詰、薬……<em>ん？</em>' },
      { who: 'hero', text: '佐伯、<em>どうした</em>？' },
      { who: 'saeki', face: { saeki: 'base' }, text: 'いちばん下に、小さく<em>『球とバット』</em>とある。' },
      { who: 'hirata', face: { hirata: 'smirk' }, text: '腹ぺこなのに、球ッスか？ <em>書き間違い</em>ッスよ！' },
      { text: '黒田軍曹は、しばらく<em>その字</em>を見ていた。' },
      { who: 'kuroda', text: '書いてあるものは、<em>全部</em>運べ。' },
      { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: 'ええっ、<em>これも</em>ッスか！？' },
      { who: 'kuroda', text: '米だけで、<em>人は生きておらん</em>。' },
      { face: { hirata: 'base' }, text: '軍曹は小さな包みを、荷の<em>いちばん底</em>に入れた。' },
      { who: 'hero', face: { hero: 'smirk' }, text: '……軍曹、いま<em>笑って</em>ませんでしたか。' },
      { who: 'kuroda', face: { kuroda: 'kiai' }, move: 'jump', text: '無駄口をたたくな。<em>荷造り</em>だ。' },
    ],
    reward: { stamina: 30, marchesTo: 'south', face: { hirata: 'kiai' }, text: '<em>米と小さな包み</em>を積んで、南方へ！ 体力 +30' },
  },
];

// 最初の試合の直前。補給を届けた先が、対戦相手の第二遊撃隊
export const HAYASE_SCENES = [
  {
    place: 'south',
    pages: [
      { put: { hero: 'back', hirata: 'back' }, text: '<em>四週かけて集めた荷</em>を背負い、歩くこと半日。ようやく<em>届け先の陣地</em>に着いた。' },
      { who: 'hirata', put: { hirata: 'near' }, text: 'ここッスね。……あれ、誰か<em>すごい速さ</em>で走ってくるッスよ？' },
      { who: 'hayase', put: { hayase: 'stand', hero: 'stand' }, face: { hayase: 'kiai' }, move: 'jump', sign: '第二遊撃隊', text: 'お待ちしておりました！ <em>早瀬伍長</em>であります！' },
      { who: 'hero', text: '第一補給隊だ。米と缶詰、それに<em>薬</em>を届けに来た。' },
      { who: 'hayase', face: { hayase: 'cry' }, text: '米……！ 三日ぶりに、<em>腹いっぱい</em>食えます……！' },
      { who: 'hirata', face: { hirata: 'smirk' }, text: '泣くほどッスか。……そうだ、<em>荷の底</em>に、バットと球もあるッス。' },
      { who: 'hayase', put: { hayase: 'near' }, face: { hayase: 'shock' }, move: 'jump', text: '頼んでいた<em>野球道具</em>！ 本当に届くとは！' },
      { who: 'hayase', text: '叱られる覚悟で、<em>小さく書いた</em>のであります！' },
      { who: 'hirata', face: { hirata: 'shock' }, text: '書き間違いじゃ、<em>なかった</em>ッス……！' },
      { who: 'hayase', face: { hayase: 'kiai' }, text: '補給隊の皆さん！ 自分たちと<em>一試合</em>、お願いできませんか！' },
      { who: 'hero', face: { hero: 'shock' }, move: 'jump', text: '試合！？ 俺たちは、荷物を<em>届けに来ただけ</em>だぞ。' },
      { who: 'hayase', put: { hayase: 'stand' }, face: { hayase: 'smirk' }, text: '自分は隊で<em>「韋駄天」</em>と呼ばれております。足では負けませんよ！' },
      { who: 'hirata', face: { hirata: 'kiai' }, move: 'jump', text: '毎日荷物をかつぐ<em>足腰</em>を、なめてもらっちゃ困るッス！' },
      { who: 'hero', face: { hero: 'base' }, text: '平田、勝手に……。いや、<em>野球</em>か。みんな、やりたいだろうな。' },
      { who: 'hayase', text: '司令官殿も観に来られます。戦のことは忘れて、<em>いい試合</em>を！' },
      { who: 'hero', face: { hero: 'smirk', hirata: 'smirk' }, text: 'ああ、受けて立つ。<em>手加減</em>はしないぞ！' },
    ],
    reward: { morale: 5, face: { hayase: 'smirk' }, text: '部隊が<em>沸き立った</em>！ 士気 +5' },
  },
];

// 補充兵は去り、早瀬が来る。hayase_own は、襟章を自軍の赤に替えた早瀬
export const TRADE_SCENES = [
  {
    place: 'depot',
    pages: [
      { put: { hero: 'stand', hirata: 'near', recruit: 'stand' }, text: 'あの試合からしばらくして、部隊に<em>一枚の辞令</em>が届いた。' },
      { who: 'hirata', text: 'うちの<em>補充兵</em>が、飯炊きの腕を見こまれて第二遊撃隊に移るッス。' },
      { who: 'recruit', face: { recruit: 'kiai' }, text: '向こうでも、腹いっぱい<em>米</em>を食わせてやります！' },
      { who: 'hero', text: '頼もしいな。……<em>達者</em>でな。' },
      { who: 'recruit', face: { recruit: 'cry' }, text: '<em>お世話</em>になりました……！' },
      { put: { recruit: 'off' }, face: { hirata: 'cry' }, text: '補充兵は、何度も振り返りながら<em>去っていった</em>。' },
      { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: '……ぐすっ。で、代わりの人が……あれ、もう<em>土煙</em>が見えるッス！' },
      { who: 'hayase_own', put: { hayase_own: 'near' }, face: { hayase_own: 'kiai' }, move: 'jump', text: '早瀬伍長、<em>ただいま着任</em>しました！ 走ってまいりました！' },
      { who: 'hero', face: { hero: 'shock' }, move: 'jump', text: 'お前か！ 向こうの陣地から、<em>ここまで走って</em>！？' },
      { who: 'hayase_own', put: { hayase_own: 'stand' }, face: { hayase_own: 'smirk' }, text: 'あの試合が忘れられず、<em>自分から</em>志願いたしました！' },
      { who: 'hirata', face: { hirata: 'smirk' }, text: '物好きッスねえ。うちは<em>荷物運び</em>ばっかりッスよ？' },
      { who: 'hayase_own', face: { hayase_own: 'base', hero: 'base' }, text: '米の恩があります。今度は<em>自分が運ぶ番</em>であります！' },
      { who: 'hayase_own', face: { hayase_own: 'smirk' }, text: '襟章も、ほら。もう<em>皆さんと同じ赤</em>であります！' },
      { who: 'hero', face: { hero: 'smirk' }, text: 'よし。その足、<em>頼りにしてる</em>ぞ、早瀬！' },
    ],
    reward: { trades: true, face: { hayase_own: 'smirk' }, text: '補充兵と入れ替わりで、<em>早瀬</em>（内野手）が部隊に加わった！' },
  },
];

// 早瀬が部隊に入ったあとの話。3回目で、主人公がまれに「神速」を覚える（bonus）。早瀬は、毎回少しずつ強くなる
export const DASH_SCENES = [
  {
    pages: [
      { put: { hero: 'stand' }, text: '夜明け前。誰かの<em>足音</em>が、陣地のまわりを回っている。' },
      { who: 'hayase_own', put: { hayase_own: 'near' }, face: { hayase_own: 'kiai', hero: 'shock' }, move: 'jump', text: 'おはようございます！ ただいま<em>二十周目</em>であります！' },
      { who: 'hero', put: { hayase_own: 'stand' }, face: { hero: 'base', hayase_own: 'base' }, text: '朝から元気だな。……よし、<em>俺も走る</em>。' },
      { put: { hero: 'near', hayase_own: 'off' }, face: { hero: 'kiai' }, move: 'jump', text: '並んで駆け出した。が、早瀬の背中は<em>あっという間</em>に消えた。' },
      { who: 'hayase_own', put: { hero: 'stand', hayase_own: 'near' }, face: { hero: 'cry', hayase_own: 'smirk' }, text: '一周して、<em>追いつきました</em>！ さあ、もう一周であります！' },
      { who: 'hero', text: 'ま、待て……。息が……。' },
    ],
    reward: { morale: 5, grows: { id: HAYASE, stats: { speed: 4 } }, put: { hayase_own: 'stand' }, face: { hero: 'smirk' }, text: '朝まで<em>走りこんだ</em>！ 士気 +5<br>早瀬の走力 +4' },
  },
  {
    pages: [
      { put: { hero: 'stand', hayase_own: 'stand' }, text: '今朝も、早瀬と<em>走りこみ</em>だ。' },
      { who: 'hero', text: '今日は、背中が見えてる時間が<em>少し長かった</em>ぞ。' },
      { who: 'hayase_own', face: { hayase_own: 'smirk' }, text: 'お見事です！ では、伝令の<em>奥の手</em>をお教えします。' },
      { who: 'hayase_own', put: { hayase_own: 'near' }, face: { hayase_own: 'kiai' }, move: 'jump', text: '速さは足ではなく、<em>最初の一歩</em>で決まるのであります！' },
      { who: 'hero', face: { hero: 'shock' }, text: '最初の、一歩……。<em>盗塁</em>と同じか！' },
      { who: 'hirata', put: { hirata: 'near', hayase_own: 'stand' }, face: { hirata: 'smirk', hayase_own: 'base' }, text: '自分は、<em>飯</em>の合図なら最初の一歩が速いッスよ！' },
    ],
    reward: { luck: 1, grows: { id: HAYASE, stats: { meet: 4 } }, face: { hero: 'smirk', hayase_own: 'smirk' }, text: '<em>最初の一歩</em>を教わった！ ツキ +1<br>早瀬の巧打 +4' },
  },
  {
    pages: [
      { put: { hero: 'stand', hayase_own: 'stand' }, text: '荷運びの途中。早瀬が、急に<em>足を止めた</em>。' },
      { who: 'hayase_own', face: { hayase_own: 'shock' }, move: 'jump', text: '……<em>爆音</em>です！ 防空壕まで、二百歩！' },
      { who: 'hero', put: { hero: 'near' }, face: { hero: 'kiai', hayase_own: 'kiai' }, move: 'jump', text: '<em>最初の一歩</em>だ！ 走れ、早瀬！' },
      { put: { hero: 'off', hayase_own: 'off' }, text: '二人は<em>風</em>になった。後ろで、土が高く跳ね上がる。' },
      { who: 'hayase_own', put: { hero: 'near', hayase_own: 'stand' }, face: { hayase_own: 'shock', hero: 'base' }, text: 'はあ、はあ……。じ、自分が、<em>抜かれた</em>……！？' },
      { who: 'hero', put: { hero: 'stand' }, face: { hero: 'smirk' }, text: '教えた奴が、<em>よかった</em>んだよ。' },
      { who: 'hayase_own', put: { hayase_own: 'near' }, face: { hayase_own: 'cry' }, text: '光栄であります……！ 次は、<em>負けません</em>！' },
    ],
    reward: { grows: { id: HAYASE, ability: 'idaten' }, put: { hayase_own: 'stand' }, face: { hayase_own: 'smirk' }, text: '早瀬は「<em>韋駄天</em>」を覚えた！' },
    bonus: { ability: DASH_ABILITY, text: '最初の一歩が、体に染みついた。<br>「<em>神速</em>」を覚えた！' },
  },
];
