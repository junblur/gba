// 判定と結果を書いた、縦書きの紙（命令書）。大きな場面の「号外」は style.css で見た目を変える
import { renderMessageIcon } from './ui_command.js';

function createLine(doc, className, text) {
  const line = doc.createElement('span');
  line.className = className;
  line.textContent = text;
  return line;
}

export function createCallPaper(doc, { title, gloss, detail, icon }) {
  const paper = doc.createElement('span');
  paper.className = 'fx-banner';
  const lines = [['fx-title', title], ['fx-gloss', gloss], ['fx-detail', detail]];
  paper.append(...lines.filter(([, text]) => text).map(([className, text]) => createLine(doc, className, text)));
  if (icon) paper.insertAdjacentHTML('afterbegin', renderMessageIcon(icon)); // 伝令の絵
  return paper;
}
