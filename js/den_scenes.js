// 鬼哭島の話「井戸の底の灯り」。賭場（den.js）を見つける。胴元は声と狐の面だけで、正体は明かさない
// 書き方は events.js の説明と同じ
export const WELL_SCENES = [
  {
    pages: [
      { put: { hero: 'stand', hirata: 'near' }, text: '水をくみに、島の<em>反対側</em>まで来た。竹やぶの奥に、古い井戸がある。' },
      { who: 'hirata', face: { hirata: 'cry' }, text: '……<em>枯れてる</em>ッス。桶が、カランって鳴ったッス。' },
      { who: 'hero', face: { hero: 'shock' }, text: '待て。底に、<em>灯り</em>が見える。' },
      { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: '枯れ井戸に<em>灯り</em>なんて、あるわけないッス！' },
      { face: { hero: 'kiai' }, text: '二人は、桶の<em>縄</em>につかまって、底へ下りた。' },
      { place: 'den', put: { hirata: 'close' }, face: { hero: 'shock', hirata: 'shock' }, text: '底は、<em>広い部屋</em>になっていた。壁に、狐の面が並んでいる。' },
      { text: '幕の奥から、声だけがした。『さあ、<em>張った、張った</em>』' },
      { who: 'hirata', face: { hirata: 'cry' }, move: 'shiver', text: 'き、<em>狐</em>ッス……。化かされてるッス……。' },
      { text: '『賭けるのは、<em>ツキ</em>だ。当たれば、<em>技</em>を一つやろう』' },
      { who: 'hirata', face: { hirata: 'base' }, text: 'ツキで、<em>技</em>……？ 強くなれるッスか？' },
      { text: '『ただし、<em>赤い目</em>は、悪いくせだ』' },
      { text: '『技は、帰るまで<em>雑嚢</em>に預かりだ。<em>七</em>が出たら、親の総取りよ』' },
      { who: 'hero', put: { hero: 'near' }, face: { hero: 'smirk' }, text: '……<em>面白い</em>。' },
      { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: '軍曹に見つかったら、<em>大目玉</em>ッスよ！？' },
      { who: 'hero', text: 'だから、<em>内緒</em>だ。平田も、横で見てろ。' },
    ],
    reward: { luck: 1, face: { hero: 'smirk', hirata: 'smirk' }, text: '井戸の底の<em>賭場</em>を見つけた！ ツキ +1' },
  },
];
