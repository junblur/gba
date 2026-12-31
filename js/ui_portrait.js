// js/ui_portrait.js
// 名簿に出す隊員の顔（腰から上）。会話の画面と同じ絵を使い、元気がないときは泣き顔にする

import { STATUS_DEFAULT } from './config.js';
import { renderFace } from './face_image.js';
import { mixedLookOf } from './mixed_looks.js';
import { lookOf, OWN_LOOK } from './player_looks.js';
import { TALK_VERSIONS } from './talk_versions.js';

const TALK_IMAGES = { [OWN_LOOK]: 'hero', hayase: 'hayase_own' }; // 会話の絵の名前が、試合の絵と違う人
const WIDE_IMAGES = ['gaspar', 'teim', 'touji']; // 帽子のつばや、はねた髪の分、幅が広い絵
const FACE = { fine: 0, unwell: 4 };    // img/talk/ の絵の、左からの並び（基本と男泣き）

export function renderPortrait({ id, isUnique, status }) {
  if (mixedLookOf(id)) return `<span class="portrait">${renderFace(id)}</span>`; // 会話の絵がない、選抜隊の選手
  const look = lookOf(id);
  const image = TALK_IMAGES[look] ?? look;
  const face = (status || STATUS_DEFAULT) === STATUS_DEFAULT ? FACE.fine : FACE.unwell;
  const isRecruit = isUnique === false;
  return `<span class="portrait${isRecruit ? ' is-recruit' : ''}" title="${isRecruit ? '補充兵' : '固有キャラ'}"><i class="portrait-art${WIDE_IMAGES.includes(image) ? ' is-wide' : ''}" style="--face:${face};background-image:url('img/talk/${image}.png?v=${TALK_VERSIONS[image]}')"></i></span>`;
}
