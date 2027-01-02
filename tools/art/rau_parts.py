#!/usr/bin/env python3
"""ラウ（番外試合の相手、密林義勇団の主将で中堅手）専用の絵を、作者の絵（tools/art/source/rau.webp）から作る。

使い方: python3 tools/art/rau_parts.py  （試合の部品を js/rau_art.js に書く）
頭（結んだ髪もふくむ）と手を使う。矢筒は、顔の横にはみ出すので外す。胴と靴は、対戦相手の共通の絵（rival_parts.py）を部隊の色に染めて使う。
投手ではないので、後ろ姿はない。6番目の絵「呆れ」は、試合では使わない。
"""
import json
import os

from PIL import Image

import rival_parts as rival
import soldier_parts as base
import summer_cap
import tanker_parts as shared

LOOK = 'rau'
SOURCE = os.path.join(base.HERE, 'source', f'{LOOK}.webp')
OUT_JS = os.path.normpath(os.path.join(base.HERE, '..', '..', 'js', f'{LOOK}_art.js'))


def figures(names=summer_cap.FACES):
    """表情ごとの全身。"""
    sheet = Image.open(SOURCE).convert('RGB')
    scale = sheet.width / summer_cap.BASE_WIDTH

    def cell(name):
        left, top = base.FACES[name]
        box = [round(v * scale) for v in (left, top, left + base.CELL_W, top + base.CELL_H)]
        return base.to_dots(sheet.crop(box).resize(shared.CELL_PIXELS, Image.NEAREST))
    return base.unify_colors({name: cell(name) for name in names})


CHEEK = {**dict.fromkeys(range(42, 47), 12), 47: 15, 48: 16, 49: 18, 50: 19}     # 矢筒の右の端。行ごとの、顔の左の端の列
EAR = 52                               # 右の耳の外の列。この外と下は、結んだ髪だけを残す
TAIL = (44, 57, 48)                    # 結んだ髪の、上と下の行と、左の端の列


def head(im, model):
    """顔と前髪。矢筒と、飛んだ汗は外す。結んだ髪は、どの表情でも「基本」のものを使う。"""
    whole = base.without_fists(im, model)
    face = base.take(whole, lambda x, y: CHEEK.get(y, 0) <= x <= EAR + 4 * (y < 42) and (y < rival.CHIN or y <= rival.CHIN + 1 and x in rival.JAW))
    top, bottom, left = TAIL
    hair = base.take(model, lambda x, y: top <= y < bottom and x >= (EAR - 2 if y < rival.CHIN else left) and sum(model.getpixel((x, y))[:3]) < 230)
    hair.alpha_composite(face)
    return shared.with_few_colors(hair)


def build():
    people = figures()
    heads = {name: head(im, people['base']) for name, im in people.items()}
    hands = {side: base.take(people['base'], base.in_hand(side)) for side in base.HANDS}
    return {
        **{f'head_{LOOK}_{name}_rival': base.encode(im, rival.NECK) for name, im in heads.items()},
        **{f'head_side_{LOOK}_{name}_rival': base.encode(heads[name], rival.NECK) for name in shared.SIDE_FACES},
        **{f'hand_{side}_{LOOK}_rival': base.encode(im, base.HANDS[side]) for side, im in hands.items()},
    }


def main():
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write('// 自動生成（tools/art/rau_parts.py）。手で直さない。密林義勇団のラウだけに使う。\nexport const RAU_ART = {\n')
        for name, part in build().items():
            f.write(f'  {name}: {json.dumps(part, separators=(",", ":"))},\n')
            print(name, part['w'], part['h'], len(part['pal']))
        f.write('};\n')


if __name__ == '__main__':
    main()
