// 特別な球を教わる6つの話の会話。いつ起きるか、だれが何を教えるかは pitch_lessons.js
// 書き方は events.js の説明と同じ。ページは、一緒に特訓する仲間（mate）で話す人と言葉が変わるので、関数で書く
// 敵の投手のだれが投げる球かは pitch_types.js の RIVAL_PITCHES とそろえる（①風間 ②氷見 ③火野 ④真壁 ⑤氷室 ⑥天城）
// ③と⑥は、その球を投げる試合より先に起きることも、あとに起きることもある。どちらでも通じるように書く
const PITCHER = 'unique_pitcher';
const TEIM = 'teim';
const TOUJI = 'touji';
const MARCO = 'marco';
const YUKIMURA = 'yukimura';
const SCORPION = 'scorpion';
const MIKAGE = 'mikage';
const HIMURO = 'himuro';
const OFFICER = 'officer'; // 名乗る前の天城。名前の札は「？？？」になる

// その仲間のページ。lines は { 仲間: ページ }
const say = (mate, lines) => ({ who: mate, ...lines[mate] });

// ① 爪曲球「くるくるデース」
export const clawPages = () => [
  { put: { hero: 'back', hirata: 'side', [PITCHER]: 'facing', [MARCO]: 'edge', pot: 'fire' }, text: '湯気の立つ鍋の前で、マルコが<em>麺を巻いて</em>いた。' },
  { who: MARCO, text: 'どうも、マルコ、デース！ 今日は、<em>巻き方の授業</em>デース！' },
  { who: 'hirata', face: { hirata: 'shock' }, text: '食べ方に、<em>授業</em>があるッスか？' },
  { who: MARCO, face: { [MARCO]: 'smirk' }, move: 'jump', text: '爪を立てて、<em>くるっ！</em> ……ほら、落ちない！' },
  { who: PITCHER, face: { hirata: 'base' }, text: '……その指。風間さんの、<em>あの球の握り</em>ですね。' },
  { who: MARCO, face: { [MARCO]: 'base' }, text: 'おお！ あれは、<em>私の故郷の投げ方</em>デース！' },
  { who: 'hero', face: { hero: 'shock' }, move: 'jump', text: '<em>先に言えよ！</em> 散々、苦しんだんだぞ！' },
  { put: { pot: 'off', ball: 'air' }, face: { hero: 'kiai', [PITCHER]: 'kiai' }, text: '鍋を火から下ろして、特訓が始まった。<em>日が傾いていく</em>。' },
  { who: PITCHER, put: { ball: 'mitt' }, face: { [PITCHER]: 'smirk' }, text: 'おや。……<em>手元で、すとん</em>と落ちましたね。' },
  { who: MARCO, face: { [MARCO]: 'shock', hero: 'smirk' }, move: 'jump', text: '<em>完璧な茹で加減</em>デース！ ……あっ、麺がのびた！' },
];

// ② 速滑球「千球の答え」
export const slidePages = () => [
  { put: { hero: 'back', [PITCHER]: 'facing', [YUKIMURA]: 'edge' }, text: '荷を受け取りに来た雪村が、投球練習を<em>黙って見ていた</em>。' },
  { who: YUKIMURA, text: '……その滑球。<em>曲がるのが、早い</em>。' },
  { who: PITCHER, face: { [PITCHER]: 'shock' }, text: 'おや。<em>見ただけで</em>、わかりますか。' },
  { who: YUKIMURA, text: '氷見の球を、受けてきた。……<em>千球では、きかん</em>。' },
  { who: 'hero', face: { hero: 'shock', [PITCHER]: 'base' }, text: '敵に教えて、<em>いいんですか？</em>' },
  { who: YUKIMURA, face: { [YUKIMURA]: 'smirk' }, text: '冬服の礼だ。……<em>利子が、まだだった</em>。' },
  { who: YUKIMURA, face: { [YUKIMURA]: 'base', hero: 'kiai', [PITCHER]: 'kiai' }, text: '曲げようとするな。待て。<em>手元まで、待て</em>。' },
  { place: 'depot_night', put: { ball: 'mitt' }, text: '雪村がミットを構えた。日が沈んでも、<em>乾いた音</em>が続いた。' },
  { who: YUKIMURA, face: { [YUKIMURA]: 'smirk' }, text: '……<em>いい音だ</em>。' },
  { who: PITCHER, put: { ball: 'off' }, face: { [PITCHER]: 'smirk', hero: 'smirk' }, text: '待つのは得意です。……<em>朝も、よく待たせます</em>ので。' },
];

// ③ 速逃球「サソリの針」。黒サソリは「約束の一球」のあとに来るので、テイムは必ず隊にいる
export const jamPages = () => [
  { put: { hero: 'back', target: 'hirata', ball: 'target', [TEIM]: 'edge' }, gift: 'sting', text: '的に、球が<em>めり込んで</em>いた。その上に、サソリの印。' },
  { who: TEIM, face: { [TEIM]: 'shock' }, text: 'この<em>曲がり方</em>……。黒サソリだ！' },
  { who: SCORPION, put: { target: 'off', ball: 'off', [TEIM]: 'duel', [SCORPION]: 'duel' }, gift: null, face: { [SCORPION]: 'smirk' }, text: '<em>遅いぜ</em>、早撃ち坊や。' },
  { who: SCORPION, text: '鉄甲の<em>火野</em>を、知ってるか。あの球は、俺が仕込んだ。' },
  { who: 'hero', face: { hero: 'shock' }, move: 'jump', text: '悪党が、<em>先生</em>だったのか！？' },
  { who: SCORPION, face: { [SCORPION]: 'base' }, text: '<em>麦酒一杯</em>の、約束でな。……まだ、もらってねえ。' },
  { who: TEIM, face: { [TEIM]: 'base', hero: 'base' }, text: '<em>僕にも</em>、教えてくれないか。' },
  { who: SCORPION, face: { [SCORPION]: 'kiai' }, text: '……打者の懐だ。逃げずに、<em>刺せ</em>。' },
  { put: { ball: 'air' }, face: { [TEIM]: 'kiai', hero: 'kiai' }, text: '二つの影が、夕日の中で<em>投げ続けた</em>。' },
  { who: SCORPION, put: { ball: 'off' }, face: { [SCORPION]: 'smirk' }, text: 'ハッ、<em>いい針だ</em>。……礼はいらねえ。麦酒でいい。' },
  { who: TEIM, face: { [TEIM]: 'smirk', hero: 'smirk' }, text: '待っててくれ。<em>十数えるより</em>、早く行くよ。' },
];

// ④ 速沈球「素手の握り」
export const sinkPages = (mate) => [
  { put: { hero: 'back', [mate]: 'facing', [MIKAGE]: 'edge' }, text: '<em>白手袋を外した</em>御影が、球を一つ手にしていた。' },
  { who: MIKAGE, text: '夜分にすまぬ。<em>球を、握りに</em>来た。' },
  { who: 'hero', face: { hero: 'shock' }, text: '<em>少尉どの</em>が、投げるんですか？' },
  { who: MIKAGE, text: '真壁に教えたのは、私だ。……手袋をしてからは、<em>投げておらぬ</em>。' },
  { ...say(mate, { [TOUJI]: { text: '……<em>見せてくれ</em>。' }, [PITCHER]: { text: '<em>拝見</em>しても、よろしいですか。' } }), face: { hero: 'base' } },
  { who: MIKAGE, text: '力はいらぬ。<em>静かに、置くように</em>放るのだ。' },
  { put: { ball: 'fallen' }, face: { hero: 'shock' }, text: '球は音もなく、<em>低く沈んだ</em>。' },
  { ...say(mate, { [TOUJI]: { text: '……<em>冷たい手</em>でも、投げられるか。' }, [PITCHER]: { text: '私の手は、<em>朝なら</em>もっと冷たいですよ。' } }), face: { hero: 'base' } },
  { who: MIKAGE, face: { [MIKAGE]: 'smirk' }, text: 'かまわぬ。<em>生きている手</em>だ。' },
  { put: { ball: 'air' }, face: { hero: 'kiai', [mate]: 'kiai' }, text: '二人の球が、<em>同じ所へ</em>沈んでいく。' },
  { ...say(mate, { [TOUJI]: { text: '……<em>ハラショー（いいぞ）</em>。' }, [PITCHER]: { text: 'お見事です。……沈むのに、<em>品</em>がありますね。' } }), put: { ball: 'off' }, face: { hero: 'smirk', [mate]: 'smirk' } },
];

// ⑤ 揺球「答えの出ない球」
export const swayPages = (mate) => [
  { put: { hero: 'back', [mate]: mate === TEIM ? 'duel' : 'facing', [HIMURO]: 'edge' }, looks: { [HIMURO]: 'himuro_note' }, text: '氷室大尉が、<em>手帳をにらんで</em>立っていた。' },
  { who: HIMURO, text: 'この球だけは、<em>計算が合わない</em>。' },
  say(mate, { [TEIM]: { text: 'やあ、大尉。<em>何度、試した</em>んだい？' }, [PITCHER]: { text: 'おや、大尉どの。<em>何度、お試し</em>に？' } }),
  { who: HIMURO, text: '<em>二百と十二球</em>。落ちた場所は、すべて違う。' },
  { who: 'hero', face: { hero: 'shock' }, text: '投げた本人にも、<em>わからない</em>んですか？' },
  { who: HIMURO, looks: { [HIMURO]: HIMURO }, text: 'そうだ。回転を殺す。あとは、<em>風が決める</em>。' },
  { who: HIMURO, face: { hero: 'base' }, text: '……答えの出ない式を、<em>一人で持つ</em>のは疲れた。' },
  { put: { ball: 'air' }, face: { hero: 'shock', [mate]: 'shock' }, text: 'ゆらり、ゆらり。球が揺れて、<em>全員が受けそこなった</em>。' },
  { ...say(mate, { [TEIM]: { text: 'はは！ これは、<em>賭け</em>だね。気に入ったよ。' }, [PITCHER]: { text: '空気は読めても、<em>この球は読めません</em>ね。' } }), put: { ball: 'passed' }, face: { [mate]: 'smirk', hero: 'smirk' } },
  { who: HIMURO, place: 'depot_night', looks: { [HIMURO]: 'himuro_watch' }, text: '……三分だけのつもりが、<em>日が暮れた</em>。' },
  { who: 'hero', text: '時計、<em>遅れてますね</em>。' },
  { who: HIMURO, looks: { [HIMURO]: HIMURO }, face: { [HIMURO]: 'smirk' }, text: '……<em>そのようだ</em>。' },
];

// ⑥ 昇球「沈まぬ球」。名乗るのは、最終戦（final_scenes.js の MUSTER_SCENES）
export const risePages = (mate) => [
  { put: { hero: 'back', [mate]: 'facing', [OFFICER]: 'edge', ball: 'over' }, text: '夜の端で、<em>見知らぬ中尉</em>が空へ球を放っていた。' },
  { who: OFFICER, put: { ball: 'off' }, text: '……すまない。<em>人のいる所</em>で、投げたくなった。' },
  { who: 'hero', face: { hero: 'shock' }, text: '今の球……。<em>浮きませんでしたか？</em>' },
  { who: OFFICER, text: '沈むものを、見すぎてな。……<em>沈まぬ球</em>を、探した。' },
  { ...say(mate, { [TOUJI]: { text: '……<em>どう投げる</em>。' }, [PITCHER]: { text: 'どう投げるのか、<em>うかがっても？</em>' } }), face: { hero: 'base' } },
  { who: OFFICER, text: '上から、強く叩く。最後まで、<em>指を離すな</em>。' },
  { put: { ball: 'air' }, face: { hero: 'kiai', [mate]: 'kiai' }, text: '夜空に、白い球が<em>何度も伸びていく</em>。' },
  { ...say(mate, { [TOUJI]: { text: '……<em>落ちない</em>。' }, [PITCHER]: { text: '……<em>落ちてきません</em>ね。眠気も、飛びました。' } }), face: { [mate]: 'smirk' } },
  { who: OFFICER, put: { ball: 'off' }, face: { [OFFICER]: 'smirk' }, text: 'ああ。君たちの球は、いい。……<em>にぎやか</em>だ。' },
  { who: 'hero', face: { hero: 'base' }, text: 'あの、<em>お名前は？</em>' },
  { who: OFFICER, face: { [OFFICER]: 'base' }, text: '……次に会うときに、名乗ろう。それまで、<em>沈むな</em>。' },
];
