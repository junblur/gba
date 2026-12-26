"""桐谷（黒鉄大隊の少尉）専用の立ち絵を、作者の絵（tools/art/source/kiritani.webp）から作る。

会話の画面だけに使う（talk_parts.py が使い、img/talk/kiritani.png に書く）。見本の「呆れ」は、まだ使っていない。
"""
import os

from PIL import Image

import soldier_parts as base
import summer_cap

SOURCE = os.path.join(base.HERE, 'source', 'kiritani.webp')


def cells():
    """見本の6つの表情。"""
    sheet = Image.open(SOURCE).convert('RGB')
    scale = sheet.width / summer_cap.BASE_WIDTH

    def cell(name):
        left, top = base.FACES[name]
        box = [round(v * scale) for v in (left, top, left + base.CELL_W, top + base.CELL_H)]
        return base.to_dots(sheet.crop(box).resize((base.CELL_W, base.CELL_H), Image.NEAREST))
    return base.unify_colors({name: cell(name) for name in base.FACES})


def figures():
    """表情ごとの全身。"""
    whole = cells()
    return {name: whole[name] for name in summer_cap.FACES}
