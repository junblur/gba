// テスト用のチームを作る。全員の打撃系4項目がv。投手はstuffとcontrolもv、投手以外は20。
const POS = ['投', '捕', '一', '二', '三', '遊', '左', '中', '右'];

export function makeTeam(v) {
  return {
    name: `テスト${v}`,
    players: POS.map((pos, i) => ({
      id: `h${i + 1}`,
      name: `選手${i + 1}`,
      pos,
      stats: {
        contact: v, power: v, speed: v, fielding: v,
        stuff: pos === '投' ? v : 20,
        control: pos === '投' ? v : 20,
      },
    })),
  };
}

// 入れ子のオブジェクトを、すべて書き換え不可にする（関数が入力を書き換えないことの確認用）
export function deepFreeze(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o)) deepFreeze(v);
  }
  return o;
}

// ---- 保存の試験用: 練習選択・練習結果・試合結果の各画面の「保存すべき部分」を、実際の関数で組み立てる ----
import { createInitialState, createOpponentTeam } from '../js/data.js';
import { createRng } from '../js/rng.js';
import { rollTraining, applyTraining } from '../js/training.js';
import { playGame } from '../js/match.js';

export function samplePersisted(resume, seed = 7) {
  const s0 = createInitialState(seed);
  let out;
  if (resume === 'training') {
    out = { resume, state: s0, trained: null, match: null };
  } else {
    const rng = createRng(0);
    rng.setState(s0.rngState);
    const outcome = rollTraining(rng, 'batting');
    const after = applyTraining(s0.team, 'batting', outcome.gain);
    const trained = { ...outcome, before: s0.team, after };
    const s1 = { ...s0, team: after, rngState: rng.getState() };
    if (resume === 'trained') {
      out = { resume, state: s1, trained, match: null };
    } else {
      const game = playGame(after, createOpponentTeam(), rng);
      const key = { away: 'win', home: 'lose', draw: 'draw' }[game.winner];
      const s2 = { ...s1, rngState: rng.getState(), record: { ...s1.record, [key]: 1 } };
      const { log, ...saved } = game;   // 打席の記録は保存しない
      out = { resume, state: s2, trained, match: saved };
    }
  }
  return JSON.parse(JSON.stringify(out));   // 試験側で自由に書き換えられるよう、独立した複製にする
}

// ---- 画面の試験用: DOMの代わりになる、最小の偽物 ----
import { createFlow } from '../js/flow.js';
import { mount } from '../js/ui.js';

const unescapeHtml = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

// 本物のDOMと同じく、innerHTML を代入すると要素が作り直され、入力欄の中身は HTML に書かれた内容に戻る。
// 要素は、描かれているときだけ querySelector で取れる。
export function makeFakeRoot() {
  const els = {
    '#import-text': { value: '' },
    '#export-text': { value: '', select() { this.selected = true; } },
    '#save-status': { textContent: '' },
    '#copy-status': { textContent: '' },
    '#replay-head': { textContent: '' },
    '#replay-body': { textContent: '' },
    'canvas[data-replay]': { dataset: { replay: '1' }, style: {} },
  };
  let html = '';
  return {
    els,
    handler: null,
    get innerHTML() { return html; },
    set innerHTML(v) {
      html = v;
      for (const [sel, el] of Object.entries(els)) {
        const id = sel.slice(1);
        if ('value' in el) {
          const m = html.match(new RegExp(`<textarea[^>]*id="${id}"[^>]*>([\\s\\S]*?)</textarea>`));
          el.value = m ? unescapeHtml(m[1]) : '';
        }
        if ('textContent' in el) el.textContent = '';
      }
    },
    addEventListener(type, fn) { this.handler = fn; },
    querySelector(sel) {
      if (sel === 'canvas[data-replay]') return html.includes('data-replay') ? els[sel] : null;
      return html.includes(`id="${sel.slice(1)}"`) ? (els[sel] || null) : null;
    },
    // data-action を持つボタンを押した形
    tap(action, menu) {
      const dataset = menu ? { action, menu } : { action };
      this.handler({ target: { closest: () => ({ dataset }) } });
    },
    // data-ui を持つボタン（画面の中だけで処理するもの）を押した形
    // 押したボタンの形（文字を書き換えたかを見られるよう、返す）
    tapUi(ui) {
      const btn = { dataset: { ui }, textContent: undefined };
      this.handler({ target: { closest: () => btn } });
      return btn;
    },
  };
}

// 画面を組み立てる。時計は自由に進められる（advance は連打ロックを越える）。
export function setupUi({ persisted = null, notice, seed = 123, lockMs = 400, ...mountOpts } = {}) {
  let t = 0;
  const flow = createFlow(() => seed, persisted, { notice });
  const root = makeFakeRoot();
  mount(root, flow, { now: () => t, lockMs, ...mountOpts });
  return {
    root, flow,
    advance: (ms = 500) => { t += ms; },
    setTime: v => { t = v; },
    // 操作を順に押す。1回ごとに時計を進める。['TRAIN', 'batting'] のように配列でメニューも渡せる。
    steps(...list) {
      for (const s of list) {
        if (Array.isArray(s)) root.tap(s[0], s[1]); else root.tap(s);
        t += 500;
      }
    },
  };
}

// 非同期の後始末（Promise の then）がすべて終わるまで待つ
export const flush = () => new Promise(r => setTimeout(r, 0));
