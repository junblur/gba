#!/usr/bin/env python3
"""燃エル男（番外試合の相手、灰燼特攻飛行隊の投手）専用の絵を、作者の絵（tools/art/source/moeruo.webp と moeruo_pitcher.webp）から作る。

使い方: python3 tools/art/moeruo_parts.py  （試合の部品を js/moeruo_art.js に書く）
- 試合: 頭と手と、投手の後ろ姿。帽子はかぶらず、包帯のまま。胴と靴は、対戦相手の共通の絵（rival_parts.py）を部隊の色に染めて使う
  顔を横へ向けると包帯の巻き目がゆがむので、いつも正面の絵にする
- 後ろ姿の見本は「構え」の手だけが包帯なので、投げる手は、どのポーズでも正面の絵の包帯の手を大きくして使う（作者の指定）
試合の「基本」の顔には、見本の6番目「他部隊の兵」（鋭い目）を使う。
"""
import json
import os

from PIL import Image

import rival_parts as rival
import soldier_parts as base
import soldier_pitcher as own
import summer_back
import summer_cap
import tanker_parts as shared

LOOK = 'moeruo'
SOURCE = os.path.join(base.HERE, 'source', f'{LOOK}.webp')
PITCHER_SOURCE = os.path.join(base.HERE, 'source', f'{LOOK}_pitcher.webp')
OUT_JS = os.path.normpath(os.path.join(base.HERE, '..', '..', 'js', f'{LOOK}_art.js'))
STERN = 'rival'                        # 「他部隊の兵」の場所（base.FACES の名前）

INK = (62, 16, 14)
CLOTH, CLOTH_SHADE, SEAM, DIRT = (226, 208, 182), (188, 164, 148), (122, 88, 76), (154, 128, 108)
SKIN, SKIN_SHADE = (252, 184, 134), (234, 142, 100)
HEAD_COLORS = [INK, CLOTH, CLOTH_SHADE, SEAM, DIRT, SKIN, SKIN_SHADE]
HEAD_WIDTH = 57                        # 投手の頭の幅
BACK_JAW = {46: 46, 47: 44}            # 後ろ姿の、あごの下の行と、線の右端の列。この右は肩と腕


def is_sleeve(color):
    """手の絵に写りこんだ、茶色い袖とズボン。"""
    r, g, b = color
    return r < 175 and r > b * 1.7


def figures(names=summer_cap.FACES):
    """表情ごとの全身。"""
    sheet = Image.open(SOURCE).convert('RGB')
    scale = sheet.width / summer_cap.BASE_WIDTH

    def cell(name):
        left, top = base.FACES[name]
        box = [round(v * scale) for v in (left, top, left + base.CELL_W, top + base.CELL_H)]
        return base.to_dots(sheet.crop(box).resize(shared.CELL_PIXELS, Image.NEAREST))
    return base.unify_colors({name: cell(name) for name in names})


def head(im, model):
    whole = base.without_fists(im, model)
    return shared.with_few_colors(base.take(whole, lambda x, y: y < rival.CHIN or y <= rival.CHIN + 1 and x in rival.JAW))


def bandaged_hands(im):
    bare = summer_back.repaint(im, lambda x, y, color: INK if is_sleeve(color) else None)
    return {side: base.take(bare, base.in_hand(side)) for side in base.HANDS}


def pitcher_parts(hand):
    """投手の頭と右手。頭は、右の本塁を見ている「構え」を使う。"""
    sheet = Image.open(PITCHER_SOURCE).convert('RGB')
    back = own.dots(sheet, 'set', (0, 0, HEAD_WIDTH, own.HEAD_ROWS + 1), HEAD_COLORS)
    return {
        f'near_head_back_{LOOK}_rival': own.near(own.without_shoulder(back, BACK_JAW), own.NECK),
        f'near_hand_right_{LOOK}_rival': own.near(hand, base.HANDS['right'], base.NEAR_SCALE),
    }


def build():
    people = figures([*summer_cap.FACES, STERN])
    drawn = {name: head(im, people['base']) for name, im in people.items()}
    heads = {**{name: drawn[name] for name in summer_cap.FACES}, 'base': drawn[STERN]}
    hands = bandaged_hands(people['base'])
    return {
        **{f'head_{LOOK}_{name}_rival': base.encode(im, rival.NECK) for name, im in heads.items()},
        **{f'head_side_{LOOK}_{name}_rival': base.encode(heads[name], rival.NECK) for name in shared.SIDE_FACES},
        **{f'hand_{side}_{LOOK}_rival': base.encode(im, base.HANDS[side]) for side, im in hands.items()},
        **pitcher_parts(hands['right']),
    }


def main():
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write('// 自動生成（tools/art/moeruo_parts.py）。手で直さない。灰燼特攻飛行隊の燃エル男だけに使う。\nexport const MOERUO_ART = {\n')
        for name, part in build().items():
            f.write(f'  {name}: {json.dumps(part, separators=(",", ":"))},\n')
            print(name, part['w'], part['h'], len(part['pal']))
        f.write('};\n')


if __name__ == '__main__':
    main()
