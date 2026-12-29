// 船の差し込み。戦線へ渡るときと司令本部へ帰るときの貨物船と、迎えの船が来ないとき（帰還の延期）の桟橋。
// どこへ行くかや延期になるかは、始める前に決まっている。ここは見せるだけ（時間と飛ばし方は insert.js）
export const VOYAGE_MS = 2600;
export const STRANDED_MS = 4000;

// 見せる船の差し込みを受け取り、state からは消す（セーブに残すと、開き直したときにまた流れるため）
export function takePassage(state) {
  const { passage = null } = state;
  delete state.passage;
  return passage;
}

const TITLES = { out: '出航', home: '帰還' };
const PUFFS = [0, 1, 2, 3];

const renderSmoke = () => PUFFS.map((i) => `<i class="vo-smoke" style="--i:${i}"></i>`).join('');

// kind は、out（戦線へ）か home（司令本部へ）。帰りは、同じ絵を左右に返す
export const renderVoyage = (kind) => `
    <button type="button" class="so-insert vo-insert is-${kind}" data-action="skip-insert" aria-label="${TITLES[kind]}。押すと先へ進む" style="--total:${VOYAGE_MS}ms">
      <span class="vo-band">
        <span class="vo-scene">
          <span class="vo-sea"></span>
          <span class="vo-ship">
            ${renderSmoke()}<i class="vo-back"></i><i class="vo-hull"></i>
            <b class="vo-man is-hirata"></b><b class="vo-man is-hero"></b>
          </span>
          <span class="vo-wave"></span>
        </span>
        <strong class="so-title vo-title">${TITLES[kind]}</strong>
      </span>
    </button>`;

export const renderStranded = () => `
    <button type="button" class="so-insert vo-insert is-stranded" data-action="skip-insert" aria-label="迎えの船が来ない。押すと先へ進む" style="--total:${STRANDED_MS}ms">
      <span class="vo-band">
        <span class="vo-pier"></span>
        <span class="vo-far">${renderSmoke()}<i></i></span>
        <span class="vo-waiting"><b class="vo-wait is-hirata"></b><b class="vo-wait is-hero"></b></span>
        <small class="vo-shout">おーい！</small>
        <span class="vo-night"></span>
        <strong class="so-title vo-title">迎船、来ズ</strong>
      </span>
    </button>`;

// 差し込みの種類ごとの、音の名前・絵・長さ
export const passageScene = (kind) => (kind === 'stranded'
  ? { sound: 'stranded', html: renderStranded(), totalMs: STRANDED_MS }
  : { sound: 'sail', html: renderVoyage(kind), totalMs: VOYAGE_MS });
