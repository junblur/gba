// 1球ごとの判定を、試合画面に出す（札・カウントの灯り・球数・メッセージ欄）。
// ストライクは「よし」、ボールは「だめ」、ファウルは「圏外」と呼ぶ
import { createCallPaper } from './call_paper.js';
import { pitchTypeOf } from './pitch_types.js';
import { countBalls, countStrikes } from './words.js';

const CALL_LABELS = {
  ball: { tone: 'ball', title: ({ balls }) => countBalls(balls) },
  looking: { tone: 'strike', title: ({ strikes }) => countStrikes(strikes), detail: '見逃し' },
  swinging: { tone: 'strike', title: ({ strikes }) => countStrikes(strikes), detail: '空振り' },
  foul: { tone: 'foul', title: () => '圏外' },
};

export function describePitchCall({ call, balls, strikes }, number) {
  const { tone, title: readTitle, detail = '' } = CALL_LABELS[call];
  const title = readTitle({ balls, strikes });
  const label = detail ? `${title}（${detail}）` : title;
  return { tone, title, detail, message: `${number}球目：${label}　悪球${balls} 正球${strikes}` };
}

function lightLamps(stage, rowIndex, className, count) {
  const row = stage.querySelectorAll('.rm-bso-row')[rowIndex];
  row?.querySelectorAll('.rm-lamp').forEach((lamp, i) => lamp.classList.toggle(className, i < count));
}

function createBanner(doc, label) {
  const layer = doc.createElement('span');
  layer.className = `fx-layer fx-call fx-call-${label.tone}`;
  layer.setAttribute('aria-hidden', 'true'); // 同じ判定がメッセージ欄にも出る
  layer.append(createCallPaper(doc, label));
  return layer;
}

// 球種と速さの札。投げた球の横に、少しのあいだ出す
export function showPitchTag(root, pitch) {
  const scene = root.querySelector('.rm-scene');
  if (!scene || !pitch?.kmh) return;
  const { name, gloss } = pitchTypeOf(pitch.type);
  scene.querySelector('.pt-tag')?.remove();
  const tag = root.createElement('span');
  tag.className = `pt-tag${pitch.type ? ' is-breaking' : ''}`;
  for (const [className, text] of [['pt-name', name], ['pt-gloss', gloss], ['pt-kmh', `${pitch.kmh}粁`]]) {
    if (!text) continue;
    const part = root.createElement('span');
    part.className = className;
    part.textContent = text;
    tag.append(part);
  }
  scene.append(tag);
}

// 内野飛球（インフィールドフライ）の宣告。フライが上がっているうちに出す
export function showFlyCall(root) {
  const scene = root.querySelector('.rm-scene');
  if (!scene) return;
  const call = root.createElement('p');
  call.className = 'fy-call';
  call.innerHTML = '<b>内野飛球！</b><span>捕る前に、打者アウト</span>';
  scene.append(call);
}

// number は、この打席の何球目か。basePitches は、この打席の前までの球数
export function showPitchCall(root, pitch, number, basePitches) {
  const stage = root.querySelector('.rm-field-stage');
  if (!stage) return;
  const label = describePitchCall(pitch, number);
  lightLamps(stage, 0, 'is-ball', pitch.balls);
  lightLamps(stage, 1, 'is-strike', pitch.strikes);

  const pitchCount = stage.querySelector('.is-pitcher .rm-p-meta');
  if (pitchCount) pitchCount.textContent = `球数${basePitches + number}`;
  const message = root.querySelector('.msg-inner');
  if (message) message.textContent = label.message;

  stage.querySelector('.fx-call')?.remove();
  stage.querySelector('.rm-scene')?.append(createBanner(root, label));
  showPitchTag(root, pitch);
}
