// 結末「全員で帰る」。200週を終えたあとの、夕焼けの帰り道と、帰還者の名簿。画面は ui_homeward.js
// 最終戦の勝ち負けで変わるのは、名簿の試合結果の1行だけ。途中帰還では出ない。怪異ルートの2つの結末（kaii_end.js）だけは、ページが替わる
import { CLINIC_SCENES } from './clinic_scenes.js';
import { TOTAL_WEEKS } from './config.js';
import { ENDINGS, endingOf, FUTAE } from './kaii.js';
import { MARCO_VISITS } from './marco_scenes.js';
import { TAICHO_MEET } from './taicho.js';

const KURODA = 'kuroda';
const SAEKI = 'saeki';
const HIRATA = 'hirata';
const SHORTSTOP = 'unique_shortstop';
const SAEKI_PROMISE = 'seikan'; // 佐伯の「必ズ還ル」。手紙の返事の話を見た人だけが覚えている
const RESULTS = { win: '勝利', lose: '敗北', draw: '引き分け' };

const memberOf = ({ team = [] }, id) => team.find((member) => member.id === id);
const hasAbility = (member, abilityId) => (member?.abilities ?? []).some((ability) => (ability?.id ?? ability) === abilityId);

const hasFinished = ({ eventCounts }, id, visits) => (eventCounts?.[id] ?? 0) >= visits; // 約束の話を、最後まで見たか

export const isHomeward = ({ screen, week }) => screen === 'ending' && week > TOTAL_WEEKS;

// 帰り道の文。1つが1ページで、幅320の画面でも2行に収める。隊にいない人のことは書かない
export function homewardLines(state) {
  const saeki = memberOf(state, SAEKI);
  const hasKuroda = Boolean(memberOf(state, KURODA));
  return [
    '<em>戦いの終わった</em>、夕焼けの道。<br>第一補給隊が、帰っていく。',
    hasKuroda && '黒田軍曹は、今日も<em>いちばん後ろ</em>。<br>前の背中を、数えている。',
    memberOf(state, HIRATA) && hasKuroda && '平田「<em>九人分</em>、米は何合ッスか？」<br>黒田「……<em>一俵</em>だ」',
    saeki && (hasAbility(saeki, SAEKI_PROMISE)
      ? '佐伯が娘へ書いた返事は、一行。<br>『<em>かならず かえる</em>』。もう、すぐだ。'
      : '佐伯は、もう走りだしそうだ。<br><em>娘</em>が、待っている。'),
    hasFinished(state, 'marco', MARCO_VISITS) && '道ばたに、真新しい看板。<br>『<em>マルコの店</em> お代はタダ、<span class="tk-keep">デース！</span>』',
    hasFinished(state, TAICHO_MEET, 1) && memberOf(state, SHORTSTOP) && '堰口の横を、<em>タイチョー</em>が歩く。<br>「……うちは、もうすぐっすよ」',
    hasFinished(state, 'dolls', CLINIC_SCENES.length) && '帰ったら、<em>大きい舟</em>を借りる。<br>先生を、迎えに行くのだ。',
    '道に伸びた影を、もう一度数える。<br>……<em>全員、いる</em>。',
  ].filter(Boolean);
}

// 生還の、帰り道の前に見せる「故郷の沖」。view は、sea が船べり、water が水面。look は、水に映る顔（0 ふつう・1 首に影・2 札とにやり）
const offingPages = (state) => [
  { view: 'sea', text: '船は、<em>故郷の沖</em>に着いた。' },
  { view: 'water', look: 0, text: '船べりから、<em>水面をのぞいた</em>。' },
  { view: 'water', look: 1, text: '水面の{hero}の首に、<br><em>何かが、ゆれている</em>。' },
  { view: 'water', look: 2, text: '割れたはずの、<em>三〇七札</em>だった。' },
  { view: 'water', look: 2, text: '自分の首に、手をやる。<br>……<em>何も、かかっていない</em>。' },
  { view: 'water', look: 2, text: 'どこかで、飯盒が鳴った。『<em>カタン</em>。』' },
  { view: 'water', look: 2, badge: FUTAE, text: '{hero}は、固有の能力<br><em>「二重人格」</em>を覚えた。' },
  { view: 'water', look: 2, text: `能力値が、<em>すべて5</em>上がった。${typeof state.team?.[0]?.speedKmh === 'number' ? '<br>球速が、<em>2km/h</em>上がった。' : ''}` },
];

// 異界還リの帰り道。hero は、away が列にいない、back がいま現れた、here がいちばん後ろを歩いている
const LOST_PAGES = [
  { hero: 'away', text: '<em>戦いの終わった</em>、夕焼けの道。' },
  { hero: 'away', text: '黒田軍曹は、三度、背中を数えた。<br>……<em>一人、足りない</em>。' },
  { hero: 'away', text: '平田「飯、<em>まだ冷めてない</em>ッスよ……。<br>相棒……。」' },
  { hero: 'away', text: '軍曹が、もう一度、数えた。<br>……<em>数が、合った</em>。' },
  { hero: 'back', text: '{hero}が、<em>いちばん後ろ</em>を歩いていた。' },
  { hero: 'here', text: '平田「相棒！！<br><em>どこ行ってたッスか！！</em>」' },
  { hero: 'here', text: '{hero}「……<em>遠く</em>だ。<br>飯は、まだあるか。」' },
  { hero: 'here', text: '平田「大盛りッス！<br>……相棒、<em>手が冷たい</em>ッス。」' },
];

// 名簿の前までのページ
export function homePages(state) {
  if (endingOf(state) === ENDINGS.lost) return LOST_PAGES;
  const march = homewardLines(state).map((text) => ({ text }));
  return endingOf(state) === ENDINGS.back ? [...offingPages(state), ...march] : march;
}
export const homePageOf = (state) => Math.min(state.homePage ?? 0, homePages(state).length); // 文のあとの1ページが、名簿
export const isRosterPage = (state) => homePageOf(state) === homePages(state).length;
export const nextHomePage = (state) => Math.min(homePageOf(state) + 1, homePages(state).length);
export const isAtSea = (state) => isHomeward(state) && Boolean(homePages(state)[homePageOf(state)]?.view); // 故郷の沖か

// 歩く順。黒田は最後尾なので、いちばん後ろに並べる
export function marchOrder({ team = [] }) {
  const isLast = ({ id }) => id === KURODA;
  return [...team.filter((member) => !isLast(member)), ...team.filter(isLast)];
}

export const finalResult = ({ eventFlags }) => RESULTS[eventFlags?.finalMatch] ?? null;
