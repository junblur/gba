// 休養するときの差し込み。ドラム缶の風呂に主人公と平田がつかる。ふだんは2人でほっこりし、たまに平田の湯だけが熱くなる
// どちらになるかは、爆撃や回復の量とは関係なく決める（手がかりにしないため。時間と飛ばし方は insert.js）
import { placeClass } from './sortie.js';

export const BATH_MS = { cozy: 3300, hot: 2900 };
export const HOT_CHANCE = 0.1;

export const pickBath = (random = Math.random) => (random() < HOT_CHANCE ? 'hot' : 'cozy');

const PUFFS = [0, 1, 2].map((i) => `<i class="ba-steam" style="--i:${i}"></i>`).join('');

const renderTub = (who) => `
          <span class="ba-tub is-${who}">
            ${PUFFS}<i class="ba-back"></i><b class="ba-man"></b><i class="ba-drum"></i><i class="ba-spill"></i><i class="ba-fire"></i>${who === 'hirata' ? '<i class="ba-splash"></i>' : ''}<i class="ba-steam is-front"></i>
          </span>`;

export const renderBath = (front, kind) => `
    <button type="button" class="so-insert ba-insert is-${kind}" data-action="skip-insert" aria-label="休養。押すと先へ進む" style="--total:${BATH_MS[kind]}ms">
      <span class="ba-band ${placeClass(front)}">
        <span class="ba-warm"></span>
        <span class="ba-stage">${renderTub('hero')}${renderTub('hirata')}
        </span>
        ${kind === 'cozy' ? '<small class="ba-sigh">極楽、極楽</small>' : ''}<strong class="so-title ba-title">休養</strong>
      </span>
    </button>`;
