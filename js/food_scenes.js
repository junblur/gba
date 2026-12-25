// 「食べ物だ！」の会話。戦地で食べ物を見つけ、道具袋に入れる。書き方は events.js の説明と同じ
// weeks: 見つかる週（いつでもどれか4種類）。週が進むほど、食べ物が質素になる
// isWarmOnly: 雪の北方戦線では見つからない
// riskyFrom: この週より前は、必ずうまくいく
const LAST_WEEK = 200;

const found = (id, name) => ({ item: { id, count: 1 }, text: `<em>${name}</em>を道具袋に入れた！` });

export const FOOD_SCENES = [
  {
    weeks: { from: 1, to: 76 },
    pages: [
      { put: { hero: 'stand', hirata: 'back' }, text: '敵が引き払った陣地に、<em>見慣れない缶</em>が落ちていた。' },
      { who: 'hirata', put: { hirata: 'near' }, face: { hirata: 'kiai' }, move: 'jump', text: '<em>食べ物</em>ッス！ 相棒、食べ物ッスよ！' },
      { who: 'hero', put: { hero: 'near' }, text: '敵の携帯食料か。字が読めないな。<em>何の肉</em>だ？' },
      { who: 'gaspar', put: { gaspar: 'stand' }, face: { gaspar: 'smirk' }, text: 'ダイジョウブ。コレ、ギュウニク。……<em>タブン</em>。' },
      { who: 'hero', face: { hero: 'shock' }, move: 'jump', text: '<em>多分</em>！？' },
    ],
    reward: { ...found('enemy_ration', '敵の携帯食料'), face: { hero: 'base', hirata: 'smirk' } },
  },
  {
    weeks: { from: 1, to: 127 },
    pages: [
      { put: { hero: 'stand', hirata: 'near' }, text: '道ばたの木に、<em>赤い実</em>がなっている。' },
      { who: 'hirata', face: { hirata: 'kiai' }, move: 'jump', text: '赤くて丸い……<em>食べ物</em>ッス！' },
      { who: 'saeki', put: { saeki: 'stand' }, text: '待て。まず、<em>俺が</em>かじってみよう。' },
      { who: 'hero', face: { hero: 'shock' }, move: 'jump', text: 'よせ、お前には<em>家族</em>がいるだろ！' },
      { who: 'saeki', face: { saeki: 'smirk' }, text: '……うん、甘い。<em>娘</em>にも食べさせたいな。' },
    ],
    reward: { ...found('fruit', 'くだもの'), face: { hero: 'smirk', hirata: 'smirk' } },
  },
  {
    weeks: { from: 1, to: LAST_WEEK },
    riskyFrom: 102,
    hitChance: 0.5,
    pages: [
      { put: { hero: 'stand', hirata: 'near' }, text: '荒れた<em>畑</em>に、作物が少しだけ残っていた。' },
      { who: 'hirata', text: '<em>食べ物</em>ッス！ でもこれ、誰かの畑ッスよね……。' },
      { who: 'unique_shortstop', put: { unique_shortstop: 'stand' }, face: { unique_shortstop: 'smirk' }, text: '<em>代金</em>、多めに置いときましょう。それなら文句ないっすよ！' },
      { who: 'hero', text: 'そうだな。すまん、<em>少しだけ</em>もらうぞ。' },
    ],
    outcomes: {
      hit: {
        pages: [
          { who: 'hirata', face: { hirata: 'smirk' }, text: '小さいけど、<em>土のいい匂い</em>がするッス！' },
        ],
        reward: { ...found('field_crop', 'はたけの作物'), face: { hero: 'smirk' } },
      },
      miss: {
        pages: [
          { face: { hero: 'shock', hirata: 'shock', unique_shortstop: 'shock' }, text: '『<em>泥棒</em>ーッ！』 銃声が、頭の上をかすめた。' },
          { who: 'unique_shortstop', move: 'jump', text: '代金、置いたじゃないっすか！ ほら、<em>走って走って</em>！' },
        ],
        reward: { stamina: -2, luck: -1, face: { hirata: 'cry' }, text: '<em>手ぶら</em>で逃げ帰った……。体力 -2 ツキ -1' },
      },
    },
  },
  {
    weeks: { from: 1, to: LAST_WEEK },
    isWarmOnly: true,
    pages: [
      { put: { hero: 'stand', hirata: 'near' }, text: '岩の上で、大きな<em>トカゲ</em>が日なたぼっこをしている。' },
      { who: 'hirata', text: '<em>食べ物</em>ッス！ ……食べ物、ッスよね？' },
      { who: 'hero', face: { hero: 'shock' }, text: '俺に<em>聞くな</em>！' },
      { who: 'kuroda', put: { kuroda: 'stand' }, text: '騒ぐな。よく焼け。<em>鶏</em>と思えば、鶏だ。' },
      { who: 'hirata', face: { hirata: 'shock' }, text: '隊長、<em>食べたことある人</em>の目ッス……！' },
    ],
    reward: { ...found('lizard', 'トカゲ'), face: { hero: 'base', hirata: 'smirk' } },
  },
  {
    weeks: { from: 77, to: LAST_WEEK },
    pages: [
      { put: { hero: 'stand', hirata: 'near' }, text: '空の米俵の陰で、<em>何か</em>が素早く走った。' },
      { who: 'unique_shortstop', put: { unique_shortstop: 'stand' }, face: { unique_shortstop: 'kiai' }, move: 'jump', text: '捕った！ 遊撃手の<em>守備</em>、なめないでくださいよ！' },
      { who: 'hero', text: '見事だ。……で、それ、<em>ネズミ</em>だぞ。' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'shock' }, text: '……し、<em>知ってて</em>捕ったんすよ！ この汗は、暑いだけっす！' },
      { who: 'hirata', face: { hirata: 'smirk' }, text: 'よく焼けば、<em>食べ物</em>ッス！' },
    ],
    reward: { ...found('rat', 'ネズミ'), face: { unique_shortstop: 'smirk' } },
  },
  {
    weeks: { from: 128, to: LAST_WEEK },
    isWarmOnly: true,
    pages: [
      { put: { hero: 'stand', hirata: 'near' }, text: '石をどけると、<em>なめくじ</em>が一匹、じっとしていた。' },
      { who: 'hirata', text: '……<em>食べ物</em>ッス。' },
      { who: 'hero', face: { hero: 'shock' }, text: '平田、<em>目</em>が笑ってないぞ。' },
      { who: 'gaspar', put: { gaspar: 'stand' }, face: { gaspar: 'smirk' }, text: 'ヨーク ヤケバ、ダイジョウブ。……<em>タブン</em>。' },
      { who: 'hero', move: 'jump', text: 'お前の<em>多分</em>が、いちばん怖いんだよ！' },
    ],
    reward: { ...found('slug', 'なめくじ'), face: { hero: 'cry', hirata: 'cry' } },
  },
];
