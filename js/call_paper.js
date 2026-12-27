// 判定と結果を書いた、縦書きの紙（命令書）。大きな場面の「号外」は style.css で見た目を変える
function createLine(doc, className, text) {
  const line = doc.createElement('span');
  line.className = className;
  line.textContent = text;
  return line;
}

export function createCallPaper(doc, { title, gloss, detail }) {
  const paper = doc.createElement('span');
  paper.className = 'fx-banner';
  const lines = [['fx-title', title], ['fx-gloss', gloss], ['fx-detail', detail]];
  paper.append(...lines.filter(([, text]) => text).map(([className, text]) => createLine(doc, className, text)));
  return paper;
}
