// 段階3bで試合を1打席ずつの部品に作り直す前の実装が出した結果（固定値）。
// 作り直したあとも、点数・回ごとの得点・勝敗・見どころ・試合後の乱数の状態が1つも変わらないことを守る。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRng } from '../js/rng.js';
import { playGame } from '../js/match.js';
import { makeTeam } from './helpers.js';
import { createInitialState, createOpponentTeam } from '../js/data.js';

const golden = JSON.parse(readFileSync(new URL('./fixtures/match-golden.json', import.meta.url), 'utf8'));
const PAIRS = {
  '50対50': () => [makeTeam(50), makeTeam(50)],
  '70対40': () => [makeTeam(70), makeTeam(40)],
  '30対80': () => [makeTeam(30), makeTeam(80)],
  '初期チーム対相手': () => [createInitialState(7).team, createOpponentTeam()],
};

for (const [key, want] of Object.entries(golden)) {
  test(`今の結果と同じ: ${key}`, () => {
    const [pair, seedText] = key.split('/シード');
    const [a, b] = PAIRS[pair]();
    const rng = createRng(Number(seedText));
    const g = playGame(a, b, rng);
    assert.deepEqual(
      { score: g.score, innings: g.innings, winner: g.winner, highlights: g.highlights, rngState: rng.getState() },
      want);
  });
}
