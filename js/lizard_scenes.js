// 闇競蜥蜴へ入るときと、帰るときの会話。in＝はじめて、back＝また来た、mid＝途中で帰る、out＝三レース終わり
// 会話。[だれ, 顔, 文, 暗いか]
export const LIZARD_TALKS = {
  in: [
    ['shimazaki', 'kiai', 'おい、貴様ら！！ <em>飯は食ったのか</em>！！'],
    ['hirata', 'shock', 'く、食ったッス！'],
    ['shimazaki', 'base', '……そうか。<em>よく噛んだか</em>。'],
    ['can', '', '林の奥で、空き缶が鳴った。'],
    ['shimazaki', 'base', '……静かに。泥濘号が、いま、<em>まばたきをした</em>。', 1],
    ['hirata', 'shock', 'だ、<em>誰ッスか</em>、この人……！', 1],
    ['shimazaki', 'base', 'あいつは雨の夜に生まれた。だから、晴れの日は走る理由がない。……わかるか、<em>そこの単勝</em>。', 1],
    ['hero', 'shock', '……<em>自分</em>のことか？', 1],
    ['shimazaki', 'smirk', '<em>闇競蜥蜴</em>だ。三レース。賭けるのは、ピョーだけ。', 1],
    ['shimazaki', 'base', '声は出すな。あいつらに届くのは、<em>念だけ</em>だ。', 1],
  ],
  out: [
    ['can', '', '林の奥で、空き缶が鳴った。'],
    ['shimazaki', 'kiai', '貴様ら！！ <em>地べたに座るな</em>！！ 腹を冷やすぞ！！'],
    ['hirata', 'shock', '<em>戻った</em>ッス！'],
    ['shimazaki', 'base', '……俺は、<em>何か言っていたか</em>。'],
    ['hirata', 'base', '<em>ずっと</em>言ってたッス。'],
    ['shimazaki', 'kiai', '<em>忘れろ</em>！！'],
  ],
  mid: [['shimazaki', 'base', '行け。……あいつらは、<em>待つのも競走</em>だと思っている。', 1]],
  back: [
    ['can', '', '林の奥で、また空き缶が鳴った。'],
    ['hirata', 'shock', 'ま、<em>また鳴った</em>ッス……！', 1],
    ['shimazaki', 'smirk', '……待っていたぞ。<em>お前ではない</em>。蜥蜴に言った。', 1],
  ],
};
