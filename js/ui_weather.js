// 天気と風の見た目。試合の絵の上に降る雨や雪と、風の向きを示す札
import { renderParkCard } from './ui_park.js';
import { duskOf, isCalm, isDusty, parkOf, skyName, windParts, windText, windWord } from './weather.js';

// 風の札。扇形の球場を上から見た絵に、風の向きの矢を重ねる
function renderVane(weather) {
  const degrees = Math.round((windParts(weather).angle * 180) / Math.PI);
  const size = 0.7 + Math.min(1, weather.speed / 8) * 0.5;
  return `<svg viewBox="0 0 40 36" aria-hidden="true"><path class="wx-park" d="M20 34 3 17a24 24 0 0 1 34 0z"/><path class="wx-dirt" d="M20 34 12 26 20 18 28 26z"/>${isCalm(weather) ? '' : `<g transform="translate(20 19) rotate(${degrees}) scale(${size.toFixed(2)})"><path class="wx-arrow" d="M-3 12V-3h-5L0-13 8-3H3v15z"/></g>`}</svg>`;
}

export const renderWeatherTag = (weather) => (weather
  ? `<div class="wx-tag is-${weather.sky}" aria-label="${skyName(weather)}、${windText(weather)}、${windWord(weather)}">${renderVane(weather)}<span><b>${isDusty(weather) ? '砂' : skyName(weather)}</b>${isCalm(weather) ? '無風' : `${weather.speed}米`}</span></div>`
  : '');

// 球場の風の性格
function renderPark(weather) {
  const { name, gloss, note } = parkOf(weather);
  return name ? `<div class="wx-park-line"><b>${name}</b><small>${gloss}</small>の球場<span>${note}</span></div>` : '';
}

// 試合の前の画面に出す2行
export const renderForecast = (weather) => (weather ? `<div class="wx-line">${renderVane(weather)}<b>${skyName(weather)}</b><span>${windText(weather)}</span><em>${windWord(weather)}</em>${isDusty(weather) ? '<em class="is-dust">砂塵</em>' : ''}</div>${renderPark(weather)}${renderParkCard(weather.park)}` : '');

// 雨と雪の動く向き。風が強いほど、ななめに降る
export const weatherClass = (weather, m = {}) => `${weather ? ` wx-${weather.sky}` : ''}${isDusty(weather) ? ' wx-dust' : ''}${duskOf(m) ? ` dusk-${duskOf(m)}` : ''}`;
export const weatherStyle = (weather) => (weather ? `--wx-drift:${Math.round(windParts(weather).side * 14)}px;--wx-side:${windParts(weather).side < 0 ? -1 : 1}` : '');
