// 手術を選ぶ前の「手術承諾書」。手術記録（clinic_record.js）とそろいの紙で見返りと痛手を見くらべ、手術を選ぶと主人公の拇印が押される
import { STAMINA_COST, TREATMENTS } from './clinic.js';
import { TALK_VERSIONS } from './talk_versions.js';
import { renderStageHero } from './ui_event.js';

const DOCTOR = 'karakuri';
const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeText = (text) => String(text ?? '').replace(/[&<>"']/g, (letter) => ESCAPES[letter]); // 名前は、選手が自由に付けられる
const signed = (amount) => (amount > 0 ? `+${amount}` : `${amount}`);
const chanceText = ({ chance }) => `<b>${Math.round(chance * 100)}%</b>`;
const DIGITS = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
// 週の数を漢字にする（60 → 六十、128 → 百二十八）
export function kanjiNumber(value) {
  const place = (digit, unit) => (digit === 0 ? '' : `${digit === 1 ? '' : DIGITS[digit]}${unit}`);
  return `${place(Math.floor(value / 100), '百')}${place(Math.floor(value / 10) % 10, '十')}${DIGITS[value % 10]}`;
}

function sideEffects({ points = 0, luck = 0, stamina = 0 }) {
  return [points && `経験点${signed(points)}`, luck && `ツキ${signed(luck)}`, stamina && `体力${signed(stamina)}`]
    .filter(Boolean).map((text) => `<span>${text}</span>`).join('');
}

const renderRow = (treatment, isAsked) => `
              <tr class="${isAsked ? 'is-asked' : ''}">
                <th scope="row">${treatment.label}${chanceText(treatment)}</th>
                <td class="is-good">${sideEffects(treatment.success)}</td>
                <td class="is-bad">${sideEffects(treatment.fail)}</td>
              </tr>`;

// 危険な手術は、何が起きるかを書かない。刷ってあった説明を、博士が塗りつぶして書きなぐっている
const SCRAWL = '細カイコトハ気ニスルナ！';
const renderRiskyRow = (treatment, isAsked) => `
              <tr class="is-risky ${isAsked ? 'is-asked' : ''}">
                <th scope="row" colspan="3">${treatment.label}${chanceText(treatment)}<i class="cc-scrawl" role="img" aria-label="博士の走り書き「${SCRAWL}」"></i></th>
              </tr>`;

// asking は、確かめている手術。その行に印を付ける
export function renderConsent({ team: [hero], week }, asking = null) {
  const rows = Object.entries(TREATMENTS).map(([id, treatment]) => (treatment.isRisky ? renderRiskyRow : renderRow)(treatment, id === asking)).join('');
  return `
      <div class="rw-stage cr-stage cc-stage">
        <div class="rw-paper cr-paper cc-paper">
          <h2>手術承諾書</h2><span class="cc-cost">受けると体力-${STAMINA_COST}</span>
          <table>
            <thead><tr><th scope="col">手術</th><th scope="col">成功すると</th><th scope="col">失敗すると</th></tr></thead>
            <tbody>${rows}
            </tbody>
          </table>
          <div class="cc-sign">
            <p>上記ノ手術ヲ受クルコトヲ承諾ス</p>
            <p>第${kanjiNumber(week)}週<span>患者　${escapeText(hero.name)}</span></p>
            <i class="cc-print" aria-hidden="true">拇印</i>
          </div>
        </div>
        ${renderStageHero('smirk', DOCTOR)}<i class="cl-doll" style="background-image:url('img/talk/doll.png?v=${TALK_VERSIONS.doll}')"></i>
      </div>`;
}

export const SIGN_MS = 520; // 拇印を押してから、手術の帯が出るまで
export const pressPrint = (root) => root.querySelector('.cc-print')?.classList.add('is-pressed');
