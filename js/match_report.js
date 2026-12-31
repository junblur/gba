// 戦況報告「前線新聞」の文章。勝負を分けた一打（key_play.js）から、見出しと記事を作る
import { keyPlayOf } from './key_play.js';
import { DOUBLES, TRIPLE } from './out_play.js';

const LATE_INNING = 9;
const DIGITS = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
const HIT_NAMES = { single: '安打', double: '二塁打', triple: '三塁打', homerun: '本塁打' };
const BASE_NAMES = ['一', '二', '三'];

// 199 までの漢数字。0 は「零」
export function kanji(n) {
  if (n === 0) return '零';
  const [hundreds, tens, ones] = [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10];
  const place = (count, unit) => (count === 0 ? '' : `${count === 1 ? '' : DIGITS[count]}${unit}`);
  return `${place(hundreds, '百')}${place(tens, '十')}${DIGITS[ones]}`;
}

const turnOf = ({ inningNum, isOwnBatting, isHome = false }) => `${kanji(inningNum)}回${isOwnBatting !== isHome ? '表' : '裏'}`;

export function runnersText(bases) {
  const on = BASE_NAMES.filter((_, i) => bases[i]);
  return on.length === 0 ? '走者なし' : on.length === 3 ? '満塁' : `走者${on.join('・')}塁`;
}

// 打った側から見た、一打の呼び名。弾は本塁打、打はそのほかの当たり
function featOf({ kind, runs, isOwnBatting, isHome = false, inningNum }, score) {
  const lead = (score.team - score.enemy) * (isOwnBatting ? 1 : -1);
  const tail = kind === 'homerun' ? '弾' : '打';
  if (isOwnBatting === isHome && inningNum >= LATE_INNING && lead <= 0 && lead + runs > 0) return `サヨナラ${tail}`;
  if (lead < 0 && lead + runs > 0) return `逆転${tail}`;
  if (kind === 'homerun' && runs === 4) return '満塁弾';
  if (score.team + score.enemy === 0) return `先制${tail}`;
  if (lead === 0) return `勝ち越し${tail}`;
  if (lead < 0) return lead + runs === 0 ? `同点${tail}` : `反撃${tail}`;
  return `だめ押し${tail}`;
}

// 点の入り方。見出し（name のあと）、小見出し、記事の1文。sorry・loss は、相手に決められたときの見出しと小見出し
function attackWords(play, score) {
  const { kind, runs, batterName: name } = play;
  const gain = runs > 0 ? `${kanji(runs)}点` : '';
  if (kind === 'error') return { feat: '敵失を誘う', sorry: '痛恨の失策', loss: `守りが乱れ${gain ? `、${gain}を失う` : 'る'}`, brief: `相手の失策${runs > 0 ? `で${gain}` : ''}`, story: `${name}の打球が、守りの乱れを誘った。${runs > 0 ? `その間に${gain}が入る。` : ''}` };
  if (kind === 'walk') return { feat: runs > 0 ? '値千金の四球' : '好機を開く', sorry: runs > 0 ? '痛恨の押し出し' : '流れを渡す', loss: `${name}に${runs > 0 ? '押し出しの' : ''}四球`, brief: runs > 0 ? '押し出しで一点' : '四球で出塁', story: `${name}が四球を選んだ。${runs > 0 ? '押し出しで一点が入る。' : ''}` };
  if (!HIT_NAMES[kind]) return { feat: '執念の一点', sorry: '痛い失点', loss: `${name}に${gain || '走者'}を${gain ? '奪われる' : '進められる'}`, brief: `${gain || '走者'}をもぎ取る`, story: `${name}は倒れたが、その間に${gain ? `${gain}をもぎ取った。` : '走者を進めた。'}` };
  if (runs === 0) return { feat: '好機を開く', sorry: '流れを渡す', loss: `${name}に${HIT_NAMES[kind]}を許す`, brief: `流れを呼ぶ${HIT_NAMES[kind]}`, story: `${name}の${HIT_NAMES[kind]}が、試合の流れを呼びこんだ。` };
  const hit = kind !== 'homerun' ? HIT_NAMES[kind] : runs === 1 ? '本塁打' : runs === 4 ? '満塁本塁打' : `${gain}本塁打`;
  return { feat: featOf(play, score), loss: `${name}に${kind === 'homerun' ? '' : `${gain}の`}${hit}を浴びる`, brief: kind === 'homerun' ? hit : `${gain}を呼ぶ${hit}`, story: kind === 'homerun' ? `${name}の打球は、大空へ高く舞い上がり、柵を越えた。${runs === 1 ? '見事な' : ''}${hit}である。` : `${name}の${hit}で、${gain}が入った。` };
}

function defenseWords({ kind, label, diver, batterName }, pitcherName) {
  if (diver) return { name: diver, feat: '好捕で救う', brief: `${batterName}の当たりを好捕`, story: `${batterName}の鋭い当たりに、${diver}が飛びついた。白球は、しっかりと手の中にあった。` };
  if (kind === 'strikeout') return { name: pitcherName, feat: '三振で断つ', brief: `${batterName}を三振に取る`, story: `${pitcherName}は一歩も引かず、${batterName}を三振に斬って取った。` };
  if (label === TRIPLE) return { name: pitcherName, feat: '奇跡の三重殺', brief: `${batterName}を三重殺に取る`, story: `${batterName}の打球が内野へ転がった。三塁、二塁、一塁。一球で、三つの死を奪う三重殺であった。` };
  if (DOUBLES.includes(label)) return { name: pitcherName, feat: '併殺で断つ', brief: `${batterName}を併殺に取る`, story: `${pitcherName}は${batterName}に内野へ打たせ、一気に二つの死を奪った。` };
  return { name: pitcherName, feat: '危機を断つ', brief: `${batterName}を打ち取る`, story: `${pitcherName}は落ち着いて、${batterName}を打ち取った。` };
}

const failWords = ({ kind, label, batterName: name }) => {
  const word = kind === 'strikeout' ? '三振' : label === TRIPLE ? TRIPLE : DOUBLES.includes(label) ? '併殺' : '凡退';
  return { feat: `好機に${word}`, brief: `${name}、${word}に倒れる`, story: `${name}は力いっぱい戦ったが、${word}に倒れた。` };
};

// 紙面の余白に入るだけ、書き足す文。前にあるものから順に使う
const ARTICLE_LETTERS = 94;
function extrasOf({ kind, runs, isOwnBatting }, isGood, line) {
  const reaction = !isGood ? (isOwnBatting ? '味方の席は、静まり返った。' : '相手の歓声が、球場に響いた。')
    : !isOwnBatting ? '仲間が駆け寄り、その背中をたたいた。'
      : kind === 'homerun' ? '仲間は総出で、本塁へ出迎えた。' : runs > 0 ? '味方の席から、大きな歓声が上がった。' : '味方の席が、一気に沸き立った。';
  return [reaction, ...(line ? [`安打は我が隊${kanji(line.team.hits)}本、相手${kanji(line.enemy.hits)}本。`] : [])];
}
const lettersOf = (texts) => [...texts.join('')].length;

const scoreText = ({ team, enemy }) => `${kanji(team)}対${kanji(enemy)}`;

function closing({ team, enemy }, isGood) {
  if (team === enemy) return `試合は${scoreText({ team, enemy })}の引き分け。両軍、一歩もゆずらなかった。`;
  if (!isGood) return `試合は${scoreText({ team, enemy })}で敗れた。次こそは、と隊員たちは静かに誓った。`;
  const praise = team - enemy === 1 ? '一点の重みを知る、苦しい勝利だった。' : enemy === 0 ? '相手に一点も与えない、見事な勝利だった。' : 'この場面が、勝負を分けた。';
  return `試合は${scoreText({ team, enemy })}。${praise}`;
}

// 見出し・小見出し・記事。記録のない古い試合では null
export function newsOf(match, team = []) {
  const key = match && keyPlayOf(match);
  if (!key) return null;
  const { play, before, score } = key;
  const isGood = key === match.keyPlays.team; // 自軍に良い一打か
  const pitcherName = team.find(({ id }) => id === play.ownMemberId)?.name ?? '我が隊';
  const words = isGood === play.isOwnBatting ? attackWords(play, score) : isGood ? defenseWords(play, pitcherName) : failWords(play);
  const lead = score.team - score.enemy;
  const gap = score.team + score.enemy === 0 ? '両軍無得点の' : lead === 0 ? '同点の' : lead < 0 ? `${kanji(-lead)}点を追う` : `${kanji(lead)}点を先行する`;
  const outs = ['無死', '一死', '二死'][before.outs] ?? '';
  const mood = play.inningNum >= LATE_INNING ? '土壇場で' : before.bases.every(Boolean) && play.kind !== 'homerun' ? '満塁の場面、' : before.outs === 2 ? '二死から' : '';
  const [opening, ending] = [`${gap}${turnOf(play)}、${outs}${runnersText(before.bases)}。${words.story}`, closing(match.score, isGood)];
  const extras = extrasOf(play, isGood, match.line).reduce((kept, text) => (lettersOf([opening, ...kept, text, ending]) <= ARTICLE_LETTERS ? [...kept, text] : kept), []);
  return {
    key,
    isGood,
    result: match.score.team > match.score.enemy ? 'win' : match.score.team === match.score.enemy ? 'draw' : 'lose',
    headline: isGood ? `${words.name ?? play.batterName}、${words.feat}！` : `無念、${words.sorry ?? words.feat}`,
    subline: `${turnOf(play)}、${isGood ? mood + words.brief : words.loss ?? words.brief}`,
    article: [opening, ...extras, ending].join(''),
  };
}
