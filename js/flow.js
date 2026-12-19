// 画面の遷移と、状態の更新。画面（DOM）には依存しない。
// 順序違いの操作や連打は無視する（受け付けたらtrue、無視したらfalseを返す）。
import { createInitialState, createOpponentTeam } from './data.js';
import { createRng } from './rng.js';
import { rollTraining, applyTraining } from './training.js';
import { playGame } from './match.js';
import { TRAINING_MENUS } from './config.js';

// 保存した乱数の状態を復元し、処理のあとの状態を書き戻すための道具
function withRng(state, fn) {
  const rng = createRng(0);
  rng.setState(state.rngState);
  const result = fn(rng);
  return { result, rngState: rng.getState() };
}

export function createFlow(makeSeed) {
  const fresh = () => ({
    screen: 'title',
    state: createInitialState(makeSeed()),
    trained: null,
    match: null,
  });
  let view = fresh();

  // 呼び出し側が内部の状態を書き換えられないように、コピーを返す
  function getView() {
    return JSON.parse(JSON.stringify(view));
  }

  function dispatch(action) {
    const { screen, state } = view;

    // タイトル → 練習選択
    if (action.type === 'START' && screen === 'title') {
      view = { ...view, screen: 'training' };
      return true;
    }

    // 練習選択 → 練習結果（練習を1回だけ抽選して、能力に反映する）
    if (action.type === 'TRAIN' && screen === 'training'
        && Object.prototype.hasOwnProperty.call(TRAINING_MENUS, action.menuId)) {
      const { result: outcome, rngState } = withRng(state, rng => rollTraining(rng, action.menuId));
      const after = applyTraining(state.team, action.menuId, outcome.gain);
      view = {
        screen: 'trained',
        state: { ...state, team: after, rngState },
        trained: { ...outcome, before: state.team, after },
        match: null,
      };
      return true;
    }

    // 練習結果 → 試合結果（試合を1回行い、戦績を1つ増やす）
    if (action.type === 'PLAY' && screen === 'trained') {
      const { result: game, rngState } = withRng(state, rng =>
        playGame(state.team, createOpponentTeam(), rng));
      const key = { away: 'win', home: 'lose', draw: 'draw' }[game.winner];
      view = {
        ...view,
        screen: 'match',
        state: {
          ...state,
          rngState,
          record: { ...state.record, [key]: state.record[key] + 1 },
        },
        match: game,
      };
      return true;
    }

    // 試合結果 → 練習選択（能力と戦績は引き継ぐ）
    if (action.type === 'NEXT' && screen === 'match') {
      view = { ...view, screen: 'training', trained: null, match: null };
      return true;
    }

    // 練習選択・試合結果 → タイトル（新しいシードで初期状態に戻す）
    if (action.type === 'TITLE' && (screen === 'training' || screen === 'match')) {
      view = fresh();
      return true;
    }

    return false;
  }

  return { getView, dispatch };
}
