#!/usr/bin/env python3
"""シャーク（番外試合の相手、海王団の船長・投手）専用の絵を、作者の絵（tools/art/source/shark.webp と shark_pitcher.webp）から作る。

使い方: python3 tools/art/shark_parts.py  （試合の部品を js/shark_art.js に書く）
- 会話の画面: 見本のままの全身（talk_parts.py が figures を使い、img/talk/shark.png に書く）
- 試合: 頭と手と、投手の後ろ姿。帽子はかぶらない（作者の絵のとおり）。胴と靴は、対戦相手の共通の絵（rival_parts.py）を海王団の色に染めて使う
  前髪が乱れるので、顔は横へ向けず、いつも正面の絵にする
試合の「基本」の顔には、見本の6番目「他部隊の兵」（鋭い目）を使う。
"""
import json
import os

from PIL import Image

import rival_parts as rival
import soldier_parts as base
import soldier_pitcher as own
import summer_cap
import tanker_parts as shared

LOOK = 'shark'
SOURCE = os.path.join(base.HERE, 'source', f'{LOOK}.webp')
PITCHER_SOURCE = os.path.join(base.HERE, 'source', f'{LOOK}_pitcher.webp')
OUT_JS = os.path.normpath(os.path.join(base.HERE, '..', '..', 'js', 'shark_art.js'))
STERN = 'rival'                        # 「他部隊の兵」の場所（base.FACES の名前）

INK = (62, 16, 14)
HAIR, HAIR_LIGHT, HAIR_SHADE, HAIR_SHINE = (40, 80, 152), (66, 118, 184), (32, 44, 100), (74, 178, 208)
SKIN, SKIN_SHADE = (254, 190, 136), (238, 146, 98)
HEAD_COLORS = [INK, HAIR, HAIR_LIGHT, HAIR_SHADE, HAIR_SHINE, SKIN, SKIN_SHADE]
HEAD_WIDTH = 57                        # 投手の頭の、髪の先までの幅
BACK_JAW = {46: 46, 47: 44}            # 後ろ姿の、あごの下の行と、線の右端の列。この右は肩と腕


def is_hair(color):
    """青い髪。外周にあっても、服の輪郭の色には変えない。"""
    r, g, b = color
    return b > g > r and b > r + 30


def figures(names=summer_cap.FACES):
    """表情ごとの全身。"""
    sheet = Image.open(SOURCE).convert('RGB')
    scale = sheet.width / summer_cap.BASE_WIDTH

    def cell(name):
        left, top = base.FACES[name]
        box = [round(v * scale) for v in (left, top, left + base.CELL_W, top + base.CELL_H)]
        return base.to_dots(sheet.crop(box).resize(shared.CELL_PIXELS, Image.NEAREST), is_hair)
    return base.unify_colors({name: cell(name) for name in names})


def head(im, model):
    whole = base.without_fists(im, model)
    return shared.with_few_colors(base.take(whole, lambda x, y: y < rival.CHIN or y <= rival.CHIN + 1 and x in rival.JAW))


def pitcher_parts():
    """投手の頭と右手。頭は、右の本塁を見ている「構え」を使う。"""
    sheet = Image.open(PITCHER_SOURCE).convert('RGB')
    back = own.dots(sheet, 'set', (0, 0, HEAD_WIDTH, own.HEAD_ROWS + 1), HEAD_COLORS)
    return {
        f'near_head_back_{LOOK}_rival': own.near(own.without_shoulder(back, BACK_JAW), own.NECK),
        f'near_hand_right_{LOOK}_rival': own.near(own.hand(sheet, (SKIN, SKIN_SHADE)), own.HAND),
    }


def build():
    people = figures([*summer_cap.FACES, STERN])
    drawn = {name: head(im, people['base']) for name, im in people.items()}
    heads = {**{name: drawn[name] for name in summer_cap.FACES}, 'base': drawn[STERN]}
    return {
        **{f'head_{LOOK}_{name}_rival': base.encode(im, rival.NECK) for name, im in heads.items()},
        **{f'head_side_{LOOK}_{name}_rival': base.encode(heads[name], rival.NECK) for name in shared.SIDE_FACES},
        **{f'hand_{side}_{LOOK}_rival': part for side, part in shared.hands(people['base']).items()},
        **pitcher_parts(),
    }


def main():
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write('// 自動生成（tools/art/shark_parts.py）。手で直さない。海王団のシャークだけに使う。\nexport const SHARK_ART = {\n')
        for name, part in build().items():
            f.write(f'  {name}: {json.dumps(part, separators=(",", ":"))},\n')
            print(name, part['w'], part['h'], len(part['pal']))
        f.write('};\n')


if __name__ == '__main__':
    main()
