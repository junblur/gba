// 結末「全員で帰る」。200週を終えたあとの、夕焼けの帰り道と、帰還者の名簿。画面は ui_homeward.js
// 最終戦の勝ち負けで変わるのは、名簿の試合結果の1行だけ。途中帰還では出ない
import { CLINIC_SCENES } from './clinic_scenes.js';
import { TOTAL_WEEKS } from './config.js';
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

export const homePageOf = (state) => Math.min(state.homePage ?? 0, homewardLines(state).length); // 文のあとの1ページが、名簿
export const isRosterPage = (state) => homePageOf(state) === homewardLines(state).length;
export const nextHomePage = (state) => Math.min(homePageOf(state) + 1, homewardLines(state).length);

// 歩く順。黒田は最後尾なので、いちばん後ろに並べる
export function marchOrder({ team = [] }) {
  const isLast = ({ id }) => id === KURODA;
  return [...team.filter((member) => !isLast(member)), ...team.filter(isLast)];
}

export const finalResult = ({ eventFlags }) => RESULTS[eventFlags?.finalMatch] ?? null;
