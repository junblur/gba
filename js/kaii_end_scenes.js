// 怪異ルートの会話（4段目「終戦の夜・幕の向こう・2つの結末」）。起きる条件は kaii.js、進む順は kaii_end.js。書き方は events.js の説明と同じ
// 三〇七札は、審判擬キ（審判の姿をまねた、密林の怪異）が作った「席」で、2枚ある。土の付いた札には、眠ったままの炊飯係の魂がいて、錆びた札は空いている
// 席の動き: 取り込まれて二つとも埋まる → 分離で赤井男の席が空く → 生還なら札ごと壊れ、異界還リなら炊飯係が消えて、主人公が座る
// 死体（炊飯係擬キ）が現れるわけは、だれにも言わせない
import { BEYOND, IKAI, LAST_NIGHT, OMEN_RADIO, RETURN, TAG, VANISH, YEARS_LATER } from './kaii.js';

const HIRATA = 'hirata';
const KURODA = 'kuroda';
const ELDEST = 'akai_1'; // 赤井男
const TIN_MAN = 'tin_man';
const UMPIRE = 'umpire';
const FOX = 'fox';
const JUNGLE = 'south';
const SECOND_TAG = 'tag_soil'; // 土の付いた、炊飯係の札
export const HOME = 'home'; // みんなと帰る
export const TO_ISLAND = 'island'; // 島へ寄る

const crimson = (word) => ({ who: UMPIRE, named: '審判擬キ', text: `『<span class="k-crimson">${word}</span>』` });
const LINE = { hero: 'line', hirata: 'line', kuroda: 'line', akai_1: 'line' }; // 4人が左に並び、右の端に審判擬キか飯盒の男が立つ
const FELL = { hero: 'down', hirata: 'down', kuroda: 'down', akai_1: 'down' }; // 倒れて、立てない

// ===== 終戦の夜 =====
const NIGHT_START = [
  { put: { hero: 'back', hirata: 'side', kuroda: 'edge', akai_1: 'off' }, text: '最後の夜。船は、<em>明日の朝</em>に出る。' },
  { who: HIRATA, face: { hirata: 'smirk' }, move: 'jump', text: '帰ったら、<em>白い飯</em>ッス！ 腹いっぱい食うッス！' },
  { text: '黒田は、寝ている背中を数えていた。……<em>もう一度</em>、数えた。' },
  { who: KURODA, face: { hirata: 'shock' }, text: '……<em>一人、多い</em>。' },
  { hush: true, put: { cloth: 'ground', toe: 'ground' }, text: '列の端に、<em>白い落下傘</em>。……布の端から、<em>軍靴</em>が出ていた。' },
  { who: HIRATA, move: 'still', text: 'す、<em>炊飯係擬キ</em>ッス……！！ なんで、ここに……！' },
  { who: KURODA, face: { kuroda: 'shock' }, move: 'still', text: '……<em>あの日と、同じ靴</em>だ。' },
  { put: { akai_1: 'sea', cloth: 'off', toe: 'off' }, face: { kuroda: 'base' }, text: 'その時、赤井男が、<em>暗い海</em>へ歩きだした。' },
  { who: ELDEST, text: '<em>呼んでいる</em>。……俺の、席だ。' },
  { who: 'hero', face: { hero: 'kiai' }, move: 'jump', text: '止まれ、<em>赤井男！！</em>' },
  { dark: true, put: { ...LINE, tin_man: 'off' }, text: '{hero}は、赤井男の<em>腕をつかんだ</em>。' },
  { who: TIN_MAN, put: { tin_man: 'edge' }, face: { tin_man: 'kiai', hero: 'shock' }, move: 'jump', text: '<em>放すな！！</em> 連れていかれるぞ。' },
  { who: 'hero', text: '飯盒の……。<em>だれが</em>、呼んでるんですか。' },
  { who: TIN_MAN, face: { tin_man: 'base' }, text: '<em>審判<ruby>擬キ<rt>もどき</rt></ruby></em>じゃ。審判の姿をまねた、<em>密林の怪異</em>よ。' },
  { who: TIN_MAN, text: '<em>三〇七札</em>は、あれが作った<em>席</em>じゃ。席は、<em>二つ</em>ある。' },
  { who: HIRATA, face: { hirata: 'cry' }, unmet: { id: OMEN_RADIO, text: '炊飯係は、炊事隊に<em>いるはず</em>ッスよ……？' }, text: '炊飯係は、炊事隊で<em>眠ったまま</em>ッスよね……？' },
  { who: TIN_MAN, face: { tin_man: 'cry' }, text: '体は、<em>生きて眠っておる</em>。魂だけが、<em>一つ目の席</em>じゃ。' },
  { who: KURODA, face: { kuroda: 'shock' }, text: 'それで、<em>一人、多い</em>のか。' },
  { who: TIN_MAN, face: { tin_man: 'base', kuroda: 'base' }, text: '<em>二つ目</em>に呼ばれたのが、赤井男じゃ。……海を越えれば、<em>声は届かん</em>。' },
  { who: 'hero', face: { hero: 'base' }, text: '炊飯係と赤井男を、<em>取り返す方法</em>は。' },
  { who: TIN_MAN, face: { tin_man: 'kiai' }, text: '審判擬キを<em>弱らせて</em>、札を<em>投げ込め</em>。席が壊れて、魂は<em>帰れる</em>。' },
  { who: 'hero', face: { hero: 'smirk' }, text: '……<em>ど真ん中</em>に、ですね。' },
  { who: TIN_MAN, face: { tin_man: 'smirk', hirata: 'base' }, text: '<em>全力の、まっすぐ</em>でな。……と、飯盒が言うておる。' },
  { put: { tin_man: 'off' }, face: { hero: 'base' }, choices: ['みんなと帰る', '島へ寄る'], text: '海の向こうに、<em>鬼哭島の灯り</em>が見える。' },
];

const NIGHT_ENDS = {
  [HOME]: [
    { who: 'hero', text: '……帰ろう。赤井男を、<em>船に乗せる</em>。' },
    { who: KURODA, text: '炊飯係もだ。<em>眠ったままでも、連れて帰る</em>。' },
    { who: ELDEST, text: '……<em>オレが帰るのは、どっちだ</em>。' },
    { who: HIRATA, face: { hirata: 'smirk' }, move: 'jump', text: '<em>こっち</em>ッス！ 家のほうッス！' },
    { text: '島の灯りは、<em>朝まで</em>消えなかった。' },
  ],
  [TO_ISLAND]: [
    { who: KURODA, text: '炊飯係も、<em>うちの隊員</em>だ。……<em>魂を、置いては帰れん</em>。' },
    { who: HIRATA, face: { hirata: 'kiai' }, move: 'jump', text: '自分も行くッス！ <em>約束の飯</em>、まだ食ってないッス！' },
    { who: 'hero', face: { hero: 'kiai' }, text: '朝の船までに、<em>全員で</em>戻るぞ。' },
    { who: ELDEST, text: '道なら、<em>任せろ</em>。' },
    { who: HIRATA, face: { hirata: 'shock' }, text: '……いま、<em>ちゃんと島を</em>指したッス。' },
    { text: '小さな舟を、<em>夜の海</em>へ出した。' },
  ],
};
const buildNight = ({ answer }) => ({ pages: [...NIGHT_START, ...(NIGHT_ENDS[answer] ?? [])], reward: [] });

// ===== 幕の向こう。このあと、最後の勝負へ =====
const BEYOND_PAGES = [
  { night: true, hush: true, put: { ...LINE, akai_1: 'turned', cloth_alive: 'off', umpire: 'right_off', fox: 'air_off' }, text: '幕をくぐると、そこは<em>南方の密林</em>だった。' },
  { who: HIRATA, face: { hirata: 'shock' }, move: 'jump', text: '賭場の奥ッスよね！？ <em>なんで密林</em>ッスか！？' },
  { text: '目の前に、炊飯係擬キを<em>埋めた場所</em>があった。' },
  { put: { cloth_alive: 'right', toe: 'right' }, text: '白い落下傘が、<em>息をしていた</em>。端に、<em>あの軍靴</em>が見えた。' },
  { gift: SECOND_TAG, text: '布の上に、<em>土の付いた札</em>が、置いてあった。' },
  { who: 'hero', gift: [TAG, SECOND_TAG], text: '『三〇七』……。炊飯係の札だ。<em>二枚、そろった</em>。' },
  { gift: null, text: '{hero}は、<em>土の付いた札</em>も、懐に入れた。' },
  { who: ELDEST, put: { akai_1: 'line' }, face: { akai_1: 'smirk' }, text: '席が、<em>空いている</em>。……俺が、座ればいい。' },
  { who: HIRATA, face: { hirata: 'cry' }, text: '赤井さんの声じゃ、<em>ない</em>ッス……。' },
  { dark: true, put: { cloth_alive: 'off', toe: 'off', umpire: 'right' }, text: 'その時、闇から、<em>審判擬キ</em>が現れた。' },
  { ...crimson('メジハ'), face: { hero: 'shock' } },
  { who: 'hero', text: '『<em>ハジメ</em>』……。試合の、合図だ。' },
  { put: { fox: 'air' }, text: '暗闇に、<em>狐の面</em>が浮かんだ。' },
  { who: HIRATA, face: { hirata: 'shock' }, move: 'jump', text: 'き、<em>狐</em>ッス！！ なんで、ここにいるッスか！？' },
  { who: FOX, face: { fox: 'smirk' }, text: '<em>うちの客</em>に、手を出されたのでな。' },
  { who: FOX, face: { fox: 'base' }, text: '客に<em>死なれては困る</em>。……賭ける者が、いなくなる。' },
  { who: FOX, text: '今夜は、<em>客人の側に賭ける</em>ぞ。' },
  { who: HIRATA, face: { hirata: 'cry' }, text: 'お化けに、狐に……。もう、<em>わけがわからないッス</em>……。' },
  { who: HIRATA, face: { hirata: 'kiai' }, move: 'jump', text: 'こうなったら、<em>やってやるッス！！</em>' },
  { who: 'hero', face: { hero: 'kiai', kuroda: 'kiai' }, move: 'jump', text: '弱らせて、<em>二枚の札を投げ込む</em>。……いくぞ！' },
];

// ===== 生還。勝って、気配が80未満 =====
const RETURN_PAGES = [
  { night: true, hush: true, red: true, put: { ...LINE, umpire: 'right', tin_man: 'off', fox: 'air_off', tag: 'grip_off', ghost: 'mist_off', cloth_flat: 'off', signaler: 'off' }, marks: { umpire: 'weak' }, text: '審判擬キの姿が、<em>ゆらいだ</em>。' },
  { face: { hero: 'kiai' }, text: '飯盒の男の声がした。『<em>今じゃ！！</em> 札を、投げ込め！』' },
  { put: { tag: 'grip' }, text: '{hero}は、<em>二枚の札</em>を重ねて、ボールのように握った。' },
  { who: 'hero', put: { tag: 'hit' }, move: 'jump', text: '<em>ど真ん中だ！！</em>' },
  { face: { umpire: 'out', hirata: 'shock', kuroda: 'shock' }, text: '審判擬キの手が、<em>勝手に</em>上がった。' },
  crimson('シヨ'),
  { who: 'hero', face: { hero: 'smirk' }, text: '『<em>ヨシ</em>』。……ど真ん中の、<em>判定</em>だ。' },
  { red: false, put: { umpire: 'right_off' }, marks: { tag: 'broken' }, text: '札が、<em>二枚とも割れた</em>。審判擬キは、霧になって消えた。' },
  { put: { tag: 'hit_off', ghost: 'mist' }, face: { hero: 'shock', hirata: 'shock', kuroda: 'base' }, text: '霧の中に、<em>だれか</em>が立っていた。……向こうが、<em>透けている</em>。' },
  { text: '黒田が、<em>炊飯係の名前</em>を呼んだ。' },
  { who: 'ghost', face: { ghost: 'smirk', hirata: 'cry', kuroda: 'cry' }, move: 'still', text: '<em>はい！</em>' },
  { put: { ghost: 'mist_off' }, text: '温かい風が、<em>海のほうへ</em>抜けていった。……炊飯係は、もう<em>いなかった</em>。' },
  { put: { cloth_flat: 'right' }, text: '白い落下傘が、地面に落ちていた。……<em>軍靴は、もうない</em>。' },
  { who: TIN_MAN, put: { cloth_flat: 'off', tin_man: 'edge' }, face: { tin_man: 'cry', hero: 'base' }, text: '席は、壊れた。……<em>もう、だれも座らん</em>。' },
  { who: ELDEST, face: { akai_1: 'shock' }, text: '……腹が減った。<em>オレが帰るのは、どっちだ</em>。' },
  { who: HIRATA, face: { hirata: 'smirk', kuroda: 'smirk' }, move: 'jump', text: '<em>戻ったッス！！</em> いつもの赤井さんッス！' },
  { who: TIN_MAN, face: { tin_man: 'smirk', hero: 'smirk' }, text: '<em>早う、帰れ</em>。……飯が、冷めるぞ。' },
  { who: FOX, put: { fox: 'air' }, face: { fox: 'smirk' }, text: '賭けは、<em>客人の勝ち</em>だ。……また、来るがいい。' },
  { who: HIRATA, night: false, hush: false, put: { fox: 'air_off', tin_man: 'off' }, face: { akai_1: 'base' }, move: 'jump', text: '影、<em>人数ぴったり</em>ッス！ 船も、待ってるッス！' },
  { who: 'signaler', put: { signaler: 'edge' }, face: { signaler: 'smirk' }, text: '<em>電報</em>です！ 炊事隊と、九条少佐から！' },
  { text: '『<em>炊飯係、目ヲ覚マシタ。<br>約束ノ飯ヲ、炊イテイル</em>』' },
  { who: HIRATA, face: { hirata: 'cry' }, text: '約束、<em>覚えてた</em>ッス……。大盛りッス……！' },
  { text: '『<em>三〇七ハ、消エタママデス。<br>数字ノ上デモ、全員デス</em>』' },
  { text: '全員で、<em>朝の船</em>に乗った。' },
];

// ===== 異界還リ。負けたか、気配が80以上 =====
const VANISH_START = { night: true, hush: true, red: true, put: { ...LINE, umpire: 'right', tin_man: 'off', tag: 'grip_off' } };
const loseWith = (start) => [
  { ...VANISH_START, face: { hero: 'shock', hirata: 'shock', kuroda: 'shock' }, text: start },
  { dark: true, put: FELL, text: '灯りが消えた。……<em>だれも、立てない</em>。' },
];
const VANISH_WAYS = {
  two: loseWith('最後の目は、<em>二</em>だった。'), // 二の目の必殺で負けた
  other: loseWith('最後の目が、<em>届かなかった</em>。'),
  one: loseWith('審判擬キが、赤井男を<em>吐き出した</em>。……影が、<em>笑っていた</em>。'), // 一面で負けた
  win: [ // 勝ったが、気配が80以上
    { ...VANISH_START, marks: { umpire: 'weak' }, face: { hero: 'kiai' }, text: '審判擬キの姿が、<em>ゆらいだ</em>。……今だ。' },
    { who: 'hero', put: { tag: 'grip' }, face: { hero: 'shock' }, text: '二枚の札が、<em>手から離れない</em>……！' },
    { dark: true, put: { ...FELL, tag: 'grip_off' }, marks: { umpire: null }, text: '札から、冷たい風が吹いた。……<em>だれも、立てない</em>。' },
  ],
};
const VANISH_PAGES = [
  { who: HIRATA, face: { hirata: 'cry', hero: 'cry', kuroda: 'cry' }, move: 'shiver', text: 'もう、無理ッス……。<em>帰りたい</em>ッス……。' },
  { who: KURODA, move: 'still', text: '……<em>立て</em>。全員で、<em>帰るんだ</em>……。' },
  { text: '札の中で、炊飯係の<em>気配が消えた</em>。……席が、<em>二つとも空いた</em>。' },
  crimson('タラヒ'),
  { who: HIRATA, move: 'shiver', text: '『<em>ヒラタ</em>』……。自分の、<em>名前</em>ッス……。' },
  { who: TIN_MAN, put: { umpire: 'right_off', tin_man: 'edge' }, face: { tin_man: 'kiai', hero: 'shock' }, move: 'jump', text: '<em>返事をするな！！</em> 席に、座らされるぞ！' },
  { put: { umpire: 'right', tin_man: 'off' }, face: { hirata: 'shock' }, text: '平田の口が、<em>勝手に</em>開いた。『は……』' },
  { put: { hero: 'line' }, face: { hero: 'kiai' }, text: '{hero}が、<em>立ち上がった</em>。' },
  { who: 'hero', move: 'jump', text: '<em>待て！！</em> 平田の代わりに、<em>俺が座る！！</em>' },
  { who: HIRATA, move: 'shiver', text: '相棒！？ 呼ばれたのは、<em>自分ッス！！</em>' },
  { face: { umpire: 'out' }, text: '審判擬キは、<em>片手を上げた</em>。' },
  crimson('メダ'),
  { face: { umpire: 'base', hero: 'base' }, marks: { hero: 'thin' }, text: '{hero}が、札に<em>吸い込まれていく</em>。……席が、<em>一つ埋まった</em>。' },
  { who: 'hero', face: { hero: 'smirk' }, move: 'still', text: '平田。……<em>飯、先に食ってろ</em>。' },
  { red: false, put: { umpire: 'right_off' }, marks: { hero: 'lost' }, face: { hirata: 'cry' }, text: '審判擬キも、{hero}も、<em>いなくなった</em>。' },
  { text: '炊事隊では、炊飯係の寝床が、<em>空になっていた</em>。' },
  { who: ELDEST, put: { akai_1: 'line' }, face: { akai_1: 'shock' }, text: '……腹が減った。なあ、<em>なんで泣いてるんだ</em>。' },
];
const buildVanish = ({ outcome }) => ({ pages: [...(VANISH_WAYS[outcome] ?? VANISH_WAYS.two), ...VANISH_PAGES], reward: [] });

// ===== 数十年後。帰り道のすぐあと =====
const YEARS_SCENE = {
  hasNoWeek: true, // 戦のあとなので、週の帯を出さない
  place: JUNGLE,
  pages: [
    { put: { hero: 'off' }, text: '<em>数十年後</em>。南方の森で、旅人が道に迷った。' },
    { put: { hero: 'forest' }, text: '若い兵隊が、<em>道を教えてくれた</em>という。' },
    { text: '軍服も、顔も、<em>あのころのまま</em>だった。' },
    { gift: 'tag_clean', text: '名を聞くと、首の札を見せた。<span class="tk-keep">『<em>三〇七</em>』</span>' },
    { who: 'hero', gift: null, face: { hero: 'smirk' }, move: 'still', text: '<em>早く、帰れ</em>。……飯が、冷めるぞ。' },
  ],
  reward: { ability: IKAI, showsAbility: true, text: '{hero}は、固有の能力<br><em>「異界還リ」</em>を覚えた。' },
};

export const END_SCENES = {
  [LAST_NIGHT]: [{ place: 'depot_night', answers: [HOME, TO_ISLAND], build: buildNight }],
  [BEYOND]: [{ place: JUNGLE, pages: BEYOND_PAGES, reward: [] }],
  [RETURN]: [{ place: JUNGLE, pages: RETURN_PAGES, reward: [] }],
  [VANISH]: [{ place: JUNGLE, outcomeOf: ({ kaii }) => (kaii?.hasWon ? 'win' : kaii?.lostBy ?? 'two'), build: buildVanish }],
  [YEARS_LATER]: [YEARS_SCENE],
};
