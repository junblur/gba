// 画面の上の帯。週・ピョー・体力・ツキと、食糧・士気のゲージ。絵は img/hud/（tools/art/hud_icons.py）と img/pyo/（tools/art/pyo_icons.py）
const SLOTS = 10;
const MAX_VALUE = 100;
const HALF_HEART = MAX_VALUE / SLOTS / 2; // 体力は、ハート半分（5）ずつ見せる
const LOW_VALUE = 25; // これ以下なら、ゲージを赤くして知らせる

export const PYO_ICON = '<i class="pyo-icon" aria-hidden="true"></i>'; // 軍票「ピョー」の札。数字の横に置く
export const PYO_NOTE = '<i class="pyo-large" aria-hidden="true"></i>'; // 大きい札。賞状と、交換所で飛ぶ札

const clamp = (value, max) => Math.max(0, Math.min(max, value ?? 0));

const icons = (name, looks) => looks.map((look) => `<i class="hud-dot is-${name} is-${look}"></i>`).join('');

// 体力が少しでも残っていれば、ハートを半分は残す
function heartLooks(stamina) {
  const value = clamp(stamina, MAX_VALUE);
  const halves = value > 0 ? Math.max(1, Math.round(value / HALF_HEART)) : 0;
  return Array.from({ length: SLOTS }, (_, i) => (halves >= (i + 1) * 2 ? 'full' : halves > i * 2 ? 'half' : 'empty'));
}

const starLooks = (luck) => Array.from({ length: SLOTS }, (_, i) => (i < Math.floor(clamp(luck, SLOTS)) ? 'full' : 'empty'));

const renderRow = (label, kind, name, looks, value) => `
        <div class="hud-meter-row" role="img" aria-label="${label} ${value}">
          <span class="hud-label label-${kind}">${label}</span>
          <span class="hud-icons">${icons(name, looks)}</span>
        </div>`;

function renderGauge(label, kind, amount) {
  const value = Math.round(clamp(amount, MAX_VALUE));
  return `
      <div class="hud-gauge is-${kind}${value <= LOW_VALUE ? ' is-low' : ''}" role="img" aria-label="${label} ${value}／${MAX_VALUE}">
        <span class="hud-label label-${kind}">${label}</span>
        <i class="hud-pic"></i>
        <span class="hud-bar-track"><i style="width:${value}%"></i></span>
      </div>`;
}

// 士気は隊全体のもの。試合で、隊員全員の調子に効く
export function renderStatusHeader({ week, pyo = 0, stamina, luck, food, morale }) {
  return `
    <div class="hud-bar">
      <div class="hud-week-box">
        <div class="hud-week"><span class="hud-week-num">${week}</span><span class="hud-week-unit">週</span></div>
        <div class="hud-pyo" role="img" aria-label="ピョー ${pyo}">${PYO_ICON}<b>${pyo}</b></div>
      </div>
      <div class="hud-meter-box">${renderRow('体力', 'hp', 'heart', heartLooks(stamina), `${Math.round(clamp(stamina, MAX_VALUE))}／${MAX_VALUE}`)}${renderRow('ツキ', 'luck', 'star', starLooks(luck), `${Math.floor(clamp(luck, SLOTS))}／${SLOTS}`)}
      </div>${renderGauge('食糧', 'food', food)}${renderGauge('士気', 'morale', morale)}
    </div>
  `;
}
