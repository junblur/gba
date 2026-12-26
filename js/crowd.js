// 得点ボードの下に並ぶ、うしろ姿の観客。自軍側は夏帽の兵隊、相手側はチームの色の帽子
import { teamStyle } from './team_colors.js';

const CAP = ['..oooooo..', '.occcccco.', 'occllcccco', 'occccccCCo', 'oCCCCCCCCo', '.obbbbbbo.', '.ohhhhhho.', '.oh.hh.ho.', 'ossssssso.', 'ssssssssss', 'sSssssssSs', 'sSssssssSs'];
const OWN = { c: '#a89a4c', C: '#857837', l: '#c4b768', b: '#6b5f2b', s: '#7c7440', S: '#5e5830' };
const COLS = 7;
const ROWS = 6;

const paletteOf = (teamName) => {
  if (!teamName) return OWN;
  const { colors, main } = teamStyle(teamName);
  return { c: colors?.cap ?? main, C: colors?.capShade ?? main, l: colors?.capLight ?? main, b: colors?.brim ?? main, s: colors?.cloth ?? main, S: colors?.clothShade ?? main };
};

export function drawCrowd(canvas, teamName) {
  const width = COLS * 11;
  const height = ROWS * 9 + 8;
  Object.assign(canvas, { width, height });
  const context = canvas.getContext?.('2d');
  if (!context) return;
  const colors = { o: '#1a1712', h: '#2a211b', ...paletteOf(teamName) };
  for (let row = 0; row < ROWS; row++) {
    for (let col = -1; col <= COLS; col++) {
      const left = col * 11 + (row % 2 ? 5 : 0);
      const top = row * 9 + ((col * 7 + row * 5) % 3 + 3) % 3; // 背の高さを少しずつ変える
      CAP.forEach((line, y) => [...line].forEach((key, x) => {
        if (key === '.') return;
        context.fillStyle = colors[key];
        context.fillRect(left + x, top + y, 1, 1);
      }));
    }
  }
}
