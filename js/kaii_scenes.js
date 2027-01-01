// 怪異ルートの会話（1段目）。起きる条件は kaii.js。書き方は events.js の説明と同じ
// 死を直接言うのは、このルートの「白い落下傘」から（作者の指定）。体・顔・血は描かず、落下傘の布と軍靴だけを見せる
import { FIRST_SENSE, TAG, TAG_BODY, TAG_FIND, TAG_SEAT, TAG_TWIN } from './kaii.js';

const KURODA = 'kuroda';
const SAEKI = 'saeki';
const SECOND_TAG = 'tag_soil'; // 墓の土が付いた、二枚目の札

const FIND_SCENES = [
  {
    pages: [
      { put: { hero: 'stand', hirata: 'near', kuroda: 'stand' }, text: '南方の道。平田の円匙が、<em>硬いもの</em>に当たった。' },
      { who: 'hirata', face: { hirata: 'smirk' }, move: 'jump', gift: TAG, text: 'お宝ッス！ ……って、<em>認識票</em>ッスか。' },
      { who: 'hero', face: { hirata: 'base' }, text: '名前がない。番号だけだ。『<em>三〇七</em>』' },
      { who: 'hirata', unmet: { id: 'akai', text: 'ひどい錆ッス。<em>何十年も</em>、埋まってたみたいッス。' }, text: 'この番号……<em>どこかで聞いた</em>ッス。でも、ひどい錆ッス。' },
      { who: KURODA, gift: null, text: '……妙だな。この形は、<em>今年から</em>の物だ。' },
      { who: 'hirata', face: { hirata: 'shock', hero: 'shock' }, move: 'jump', text: 'じゃあ、なんで<em>錆びてる</em>ッスか！？' },
      { who: KURODA, face: { hero: 'base', hirata: 'base' }, text: '……捨てるなよ。それは、<em>誰か</em>だ。' },
    ],
    reward: { item: { id: TAG, count: 1 }, text: '<em>「三〇七札」</em>を拾った。' },
  },
];

const SEAT_SCENES = [
  {
    pages: [
      { put: { hero: 'stand', hirata: 'near', kuroda: 'stand' }, gift: TAG, text: '九つ目の棚に、札を<em>近づけた</em>。' },
      { face: { hero: 'shock' }, gift: null, text: 'なぜだか、<em>吸い込まれるように</em>、手が札を置いていた。' },
      { who: KURODA, text: '……そこは、<em>人の席</em>だぞ。' },
      { who: 'hero', text: '……すみません。<em>手が、勝手に</em>。' },
      { who: KURODA, face: { hero: 'base' }, text: '……一枚だけだ。<em>席は、取るな</em>。' },
      { who: 'hirata', face: { hirata: 'shock' }, text: '軍曹。いま、<em>誰に</em>言ったッスか？' },
    ],
    reward: { text: '黒田は、答えなかった。' },
  },
];

// 軍靴が見えたページから、音を止め（hush）、話す人も跳ねさせない（move: 'still'）
const BODY_SCENES = [
  {
    pages: [
      { put: { hero: 'back', hirata: 'side', cloth_flat: 'ground' }, text: '朝の水くみ場に、<em>白い落下傘</em>が落ちていた。' },
      { who: 'hirata', face: { hirata: 'smirk' }, move: 'jump', text: '上等の布ッス！ <em>ふんどし</em>が、十枚は作れるッス！' },
      { who: 'hero', text: '待て。ゆうべ、<em>飛行機の音</em>はしなかったぞ。' },
      { who: 'hirata', text: '細かいことは、いいッス！ そっち、<em>持って</em>……' },
      { put: { cloth_flat: 'off', cloth: 'ground', toe: 'ground' }, face: { hero: 'shock', hirata: 'shock' }, hush: true, text: '布の端から、<em>軍靴</em>が出ていた。' },
      { who: 'hirata', move: 'still', text: '……相棒。これ、<em>重い</em>ッス。' },
      { who: KURODA, put: { kuroda: 'edge' }, face: { hero: 'base', hirata: 'base' }, move: 'still', text: '下がれ。……<em>俺が見る</em>。' },
      { text: '軍曹は布を少しだけめくり、<em>長いこと</em>、動かなかった。' },
      { who: KURODA, move: 'still', text: '……<em>死んでいる</em>。' },
      { who: 'hirata', face: { hirata: 'cry' }, move: 'still', text: '……こいつ、<em>炊事隊</em>に行った、<em>炊飯係</em>ッス。' },
      { who: 'hirata', move: 'still', text: 'また炊いてって、<em>約束</em>したッスよ……。笑ってたッスよ……。' },
      { who: 'hero', move: 'still', text: '炊事隊は、<em>三日も先</em>だ。どうして、ここに。' },
      { who: KURODA, move: 'still', gift: 'tag_clean', text: '傷はない。……札の番号は、『<em>三〇七</em>』。' },
      { who: 'hero', move: 'still', gift: null, text: '……棚の札と、<em>同じ番号</em>だ。' },
      { face: { kuroda: 'cry' }, text: '黒田は名を知っていた。<em>一度だけ</em>、呼んだ。' },
      { text: '返事は、なかった。' },
      { put: { cloth: 'off', toe: 'off', kuroda: 'mid' }, face: { kuroda: 'base', hirata: 'base' }, text: '三人で、丘に埋めた。札は、<em>首にかけたまま</em>にした。' },
      { who: SAEKI, put: { saeki: 'edge' }, move: 'still', text: '……炊事隊から、<em>返事の電報</em>だ。' },
      { who: SAEKI, face: { hero: 'shock' }, move: 'still', text: '『<em>ソノ者ナラ、今朝モ、<br>飯ヲ炊イテイル</em>』' },
      { who: 'hirata', face: { hirata: 'shock' }, move: 'still', text: 'じゃあ、埋めたのは……。<em>炊飯係、<ruby>擬キ<rt>もどき</rt></ruby></em>ッスか……？' }, // このあと、死体のことは、どの段でも「炊飯係擬キ」と呼ぶ
    ],
    reward: { morale: -5, face: { hero: 'base' }, text: '誰も、<em>何も言わなかった</em>。<br>士気 -5' },
  },
];

// 二枚目の札は、主人公にだけ見える。平田が話すページでは、一枚しか出さない
const TWIN_SCENES = [
  {
    pages: [
      { put: { hero: 'stand', hirata: 'near' }, text: '小屋の戸が、<em>開いていた</em>。閉めて出たはずだった。' },
      { who: 'hero', face: { hero: 'shock' }, gift: [TAG, SECOND_TAG], text: '……札が、<em>二枚</em>ある。' },
      { who: 'hirata', gift: TAG, text: 'え？ <em>一枚</em>ッスよ。' },
      { who: 'hero', gift: [TAG, SECOND_TAG], text: '二枚目は、錆びていない。……<em>土</em>が、付いている。' },
      { who: 'hirata', face: { hirata: 'shock' }, gift: TAG, text: '相棒。……<em>どこを</em>見てるッスか？' },
      { text: 'まばたきをすると、札は<em>一枚</em>に戻っていた。' },
      { who: 'hero', face: { hero: 'base' }, gift: null, text: '……いや。<em>見間違い</em>だ。' },
    ],
    reward: { sense: FIRST_SENSE, gift: TAG, text: '九つ目の棚に、<em>「気配」</em>を感じるようになった。' },
  },
];

export const KAII_SCENES = { [TAG_FIND]: FIND_SCENES, [TAG_SEAT]: SEAT_SCENES, [TAG_BODY]: BODY_SCENES, [TAG_TWIN]: TWIN_SCENES };
