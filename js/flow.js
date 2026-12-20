// 画面の遷移と、状態の更新。画面（DOM）にも、保存の入れ物にも依存しない。
// 操作の一覧は TRANSITIONS の表。表にない操作、いまの画面で受け付けない操作は無視する
// （受け付けたらtrue、無視したらfalseを返し、無視したときは状態を一切変えない）。
//
// View（画面の状態）:
//   screen        いま見ている画面
//   resume        「つづきから」で戻る画面（training / trained / match）。未開始なら null
//   state         ゲームの状態（保存の対象）
//   trained match 練習結果・試合結果の画面に出す内容（保存の対象）。match.log（打席の記録）は画面の中だけで、保存しない
//   notice pendingImport exportText importText   一時的な表示用（保存しない）
//   replayPending 試合の直後に、再生を1回だけ見せるための印（保存しない）。PLAY で true、REPLAY_DONE か、結果画面（match）を離れたら false。
// 不変条件: screen が training / trained / match のとき、resume は screen と同じ。
import { createInitialState, createOpponentTeam } from './data.js';
import { createRng } from './rng.js';
import { rollTraining, applyTraining } from './training.js';
import { playGame } from './match.js';
import { exportTeam, importTeam } from './teamio.js';
import { TRAINING_MENUS, IMPORT_MAX_CHARS } from './config.js';

const clone = o => JSON.parse(JSON.stringify(o));
const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

// 保存した乱数の状態を復元し、処理のあとの状態を書き戻すための道具
function withRng(state, fn) {
  const rng = createRng(0);
  rng.setState(state.rngState);
  const result = fn(rng);
  return { result, rngState: rng.getState() };
}

// 一時的な表示用の項目の初期値
const transient = notice => ({ notice: notice === undefined ? null : notice, pendingImport: null, exportText: null, importText: '' });

// 操作ごとの「受け付ける画面（from）」「追加の条件（when）」「適用（run）」。
// run は、お知らせを空にした View を受け取り、新しい View を返す（元の View は書き換えない）。
function buildTransitions(makeSeed) {
  const fresh = () => createInitialState(makeSeed());
  return {
    START: {
      from: ['title'], when: v => v.resume === null,
      run: v => ({ ...v, screen: 'training', resume: 'training' }),
    },
    CONTINUE: {
      from: ['title'], when: v => v.resume !== null,
      run: v => ({ ...v, screen: v.resume }),
    },
    NEW_ASK: {
      from: ['title'], when: v => v.resume !== null,
      run: v => ({ ...v, screen: 'confirmNew' }),
    },
    NEW_NO: { from: ['confirmNew'], run: v => ({ ...v, screen: 'title' }) },
    NEW_YES: {
      from: ['confirmNew'],
      run: v => ({ ...v, screen: 'training', resume: 'training', state: fresh(), trained: null, match: null }),
    },

    BACKUP: { from: ['title'], run: v => ({ ...v, screen: 'backup', ...transient() }) },
    BACK: { from: ['backup'], run: v => ({ ...v, screen: 'title', ...transient() }) },
    EXPORT: { from: ['backup'], run: v => ({ ...v, exportText: exportTeam(v.state.team) }) },
    IMPORT_CHECK: {
      from: ['backup'], when: (v, a) => typeof a.text === 'string',
      run: (v, a) => {
        if (a.text.length > IMPORT_MAX_CHARS) {
          return { ...v, importText: '', notice: `文字列が長すぎます（${IMPORT_MAX_CHARS}文字まで）。書き出した文字列だけを貼り付けてください。` };
        }
        const r = importTeam(a.text);
        if (!r.ok) return { ...v, importText: a.text, notice: r.message };
        return { ...v, screen: 'confirmImport', pendingImport: r.team, importText: a.text };
      },
    },
    IMPORT_NO: { from: ['confirmImport'], run: v => ({ ...v, screen: 'backup', pendingImport: null }) },
    IMPORT_YES: {
      from: ['confirmImport'], when: v => v.pendingImport !== null,
      // チームだけを置き換える。戦績と乱数の状態は変えない。前の結果画面は古いチームのものなので捨てる。
      run: v => ({
        ...v, screen: 'title', resume: 'training',
        state: { ...v.state, team: v.pendingImport }, trained: null, match: null,
        ...transient('チームを読み込みました。'),
      }),
    },
    ERASE_ASK: { from: ['backup'], run: v => ({ ...v, screen: 'confirmErase' }) },
    ERASE_NO: { from: ['confirmErase'], run: v => ({ ...v, screen: 'backup' }) },
    ERASE_YES: {
      from: ['confirmErase'],
      run: () => ({
        screen: 'title', resume: null, state: fresh(), trained: null, match: null,
        ...transient('保存データを消しました。'),
      }),
    },

    // 練習を1回だけ抽選して、能力に反映する
    TRAIN: {
      from: ['training'], when: (v, a) => typeof a.menuId === 'string' && hasOwn(TRAINING_MENUS, a.menuId),
      run: (v, a) => {
        const { result: outcome, rngState } = withRng(v.state, rng => rollTraining(rng, a.menuId));
        const after = applyTraining(v.state.team, a.menuId, outcome.gain);
        return {
          ...v, screen: 'trained', resume: 'trained',
          state: { ...v.state, team: after, rngState },
          trained: { ...outcome, before: v.state.team, after }, match: null,
        };
      },
    },
    // 試合を1回行い、戦績を1つ増やす
    PLAY: {
      from: ['trained'],
      run: v => {
        const { result: game, rngState } = withRng(v.state, rng => playGame(v.state.team, createOpponentTeam(), rng));
        const key = { away: 'win', home: 'lose', draw: 'draw' }[game.winner];
        return {
          ...v, screen: 'match', resume: 'match',
          state: { ...v.state, rngState, record: { ...v.state.record, [key]: v.state.record[key] + 1 } },
          match: game,
          replayPending: Array.isArray(game.log) && game.log.length > 0,
        };
      },
    },
    // 再生が終わった（または飛ばした）。結果の画面を見せる。内容は変えない
    REPLAY_DONE: {
      from: ['match'], when: v => v.replayPending === true,
      run: v => ({ ...v, replayPending: false }),
    },
    // 能力と戦績は引き継ぐ
    NEXT: {
      from: ['match'],
      run: v => ({ ...v, screen: 'training', resume: 'training', trained: null, match: null }),
    },
    // タイトルへ戻る。初期化はしない（resume と結果はそのまま残る）
    TITLE: { from: ['training', 'match'], run: v => ({ ...v, screen: 'title' }) },
  };
}

// makeSeed: 新しいゲームを始めるときの乱数のもと。persisted: 保存から復元するときの内容（getPersistedの形）。
// opts.notice: 最初にタイトルへ出すお知らせ。
export function createFlow(makeSeed, persisted = null, opts = {}) {
  const TRANSITIONS = buildTransitions(makeSeed);
  let view = persisted
    ? {
      screen: 'title', resume: persisted.resume,
      state: clone(persisted.state), trained: clone(persisted.trained), match: clone(persisted.match),
      replayPending: false,
      ...transient(opts.notice),
    }
    : {
      screen: 'title', resume: null,
      state: createInitialState(makeSeed()), trained: null, match: null,
      replayPending: false,
      ...transient(opts.notice),
    };

  // 呼び出し側が内部の状態を書き換えられないように、コピーを返す
  function getView() {
    return clone(view);
  }

  // 保存すべき部分。未開始（保存するものがない）なら null。
  function getPersisted() {
    if (view.resume === null) return null;
    // 試合結果の打席の記録（log）は、画面の中だけのもの。保存には含めない。
    let match = view.match;
    if (match) { const { log, ...rest } = match; match = rest; }
    return clone({ resume: view.resume, state: view.state, trained: view.trained, match });
  }

  function dispatch(action) {
    const t = action && hasOwn(TRANSITIONS, action.type) ? TRANSITIONS[action.type] : null;
    if (!t || !t.from.includes(view.screen)) return false;
    if (t.when && !t.when(view, action)) return false;
    const next = t.run({ ...view, notice: null }, action);
    // 再生の印は、試合の結果画面にいる間だけ有効
    view = { ...next, replayPending: next.screen === 'match' && next.replayPending === true };
    return true;
  }

  return { getView, getPersisted, dispatch };
}
