// 時代に合わせた野球の言葉に、小さく添える今の言い方。キーは作戦・シフト・方向の id
export const TACTIC_GLOSS = {
  bunt: 'バント', squeeze: 'スクイズ', safety: 'セーフティ', steal: '盗塁', hit_and_run: 'エンドラン', center: 'センター返し', contact: 'ミート', slash: 'バスター', wait: '待球',
};
export const SHIFT_GLOSS = { bunt: 'バント', dp: 'ゲッツー', pull: 'プル', shallow: 'テキサス' };
export const SIDE_GLOSS = { push: 'プッシュ' };

const KANJI = ['零', '一', '二', '三'];
export const countStrikes = (n) => `よし${KANJI[n]}本`;
export const countBalls = (n) => `だめ${KANJI[n]}つ`;
