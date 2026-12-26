#!/usr/bin/env python3
"""天城中尉（帝国選抜隊の宿敵・投手）専用の絵を、作者の絵（tools/art/source/amagi.webp と amagi_pitcher.webp）から作る。

使い方: python3 tools/art/amagi_parts.py  （試合の部品を js/amagi_art.js に書く）
- 会話の画面: 見本のままの全身（talk_parts.py が figures を使い、img/talk/amagi.png に書く）
- 試合: 頭と手と、投手の後ろ姿。帽子はかぶらず、後ろで結んだ髪も頭と一緒に動かす。胴と靴は、対戦相手の共通の絵（rival_parts.py）を使う
  顔を横へ向けると前髪の白い筋がゆがむので、いつも正面の絵にする
襟章は、ほかの部隊の人と同じ青にする。見本の6番目「呆れ」と、後ろ姿の amagi_back.webp は、まだ使っていない。
"""
import json
import os

from PIL import Image

import rival_parts as rival
import soldier_parts as base
import soldier_pitcher as own
import summer_cap
import tanker_parts as shared

SOURCE = os.path.join(base.HERE, 'source', 'amagi.webp')
PITCHER_SOURCE = os.path.join(base.HERE, 'source', 'amagi_pitcher.webp')
OUT_JS = os.path.normpath(os.path.join(base.HERE, '..', '..', 'js', 'amagi_art.js'))
LOOK = 'amagi'

INK = (66, 21, 14)
HAIR, HAIR_LIGHT, HAIR_SHADE, HAIR_LINE = (64, 84, 126), (98, 122, 168), (45, 58, 96), (28, 38, 66)
SKIN, SKIN_SHADE = (254, 200, 150), (236, 146, 104)
HEAD_COLORS = [INK, HAIR, HAIR_LIGHT, HAIR_SHADE, HAIR_LINE, SKIN, SKIN_SHADE]
COAT = (140, 120, 58)
SWEAT_BOX = (59, 0, 64, 40)            # 驚きの、飛んだ汗の範囲。縮めると黒い点になるので消す
TAIL_BOX = (45, 42, 60, 56)            # 正面の絵で、結んだ髪のある範囲（左, 上, 右, 下）
BACK_TAIL_BOX = (0, own.HEAD_ROWS, 21, 55)     # 投手の後ろ姿で、頭の下へ垂れる結んだ髪の範囲
BACK_WIDTH = 58                        # 投手の頭の、前髪の先までの幅


def is_hair(color):
    """紺の髪。外周にあっても、服の輪郭の色には変えない。"""
    r, g, b = color
    return b > g and b > r + 8


def figures():
    """表情ごとの全身。"""
    sheet = Image.open(SOURCE).convert('RGB')

    def cell(name):
        left, top = base.FACES[name]
        im = shared.tidy(base.to_dots(sheet.crop((left, top, left + base.CELL_W, top + base.CELL_H)), is_hair))
        if name == 'shock':
            im.paste((0, 0, 0, 0), SWEAT_BOX)
        return im
    return base.unify_colors({name: cell(name) for name in summer_cap.FACES})


def tail(model):
    """結んだ髪。手が重ならない「基本」の絵から取り、どの表情にも使う。"""
    return base.take(model, lambda x, y: summer_cap.is_in(TAIL_BOX, x, y) and is_hair(model.getpixel((x, y))[:3]))


def head(im, model):
    whole = base.without_fists(im, model)
    out = base.take(whole, lambda x, y: y < rival.CHIN or y <= rival.CHIN + 1 and x in rival.JAW)
    hair = tail(model)
    out.paste(hair, (0, 0), hair)
    return shared.with_few_colors(out)


BACK_JAW = {45: 43, 46: 40}     # 後ろ姿の、あごの下の行と、線の右端の列。この右は肩と腕


def pitcher_parts():
    """投手の頭と右手。頭は、右の本塁を見ている「構え」を使う。"""
    sheet = Image.open(PITCHER_SOURCE).convert('RGB')
    back = own.dots(sheet, 'set', (0, 0, BACK_WIDTH, own.HEAD_ROWS), HEAD_COLORS)
    back = own.without_shoulder(back, BACK_JAW)
    hanging = own.dots(sheet, 'set', BACK_TAIL_BOX, [*HEAD_COLORS, COAT])
    hanging = base.take(hanging, lambda x, y: is_hair(hanging.getpixel((x, y))[:3]))
    back.paste(hanging, (0, 0), hanging)
    return {
        f'near_head_back_{LOOK}_rival': own.near(back, own.NECK),
        f'near_hand_right_{LOOK}_rival': own.near(own.hand(sheet, (SKIN, SKIN_SHADE)), own.HAND),
    }


def build():
    people = figures()
    heads = {name: head(im, people['base']) for name, im in people.items()}
    return {
        **{f'head_{LOOK}_{name}_rival': base.encode(im, rival.NECK) for name, im in heads.items()},
        **{f'head_side_{LOOK}_{name}_rival': base.encode(heads[name], rival.NECK) for name in shared.SIDE_FACES},
        **{f'hand_{side}_{LOOK}_rival': part for side, part in shared.hands(people['base']).items()},
        **pitcher_parts(),
    }


def main():
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write('// 自動生成（tools/art/amagi_parts.py）。手で直さない。天城中尉だけに使う。\nexport const AMAGI_ART = {\n')
        for name, part in build().items():
            f.write(f'  {name}: {json.dumps(part, separators=(",", ":"))},\n')
            print(name, part['w'], part['h'], len(part['pal']))
        f.write('};\n')


if __name__ == '__main__':
    main()
