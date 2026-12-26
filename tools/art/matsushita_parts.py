"""松下（黒鉄大隊の上等兵）専用の立ち絵を、作者の絵（tools/art/source/matsushita.webp）から作る。

会話の画面だけに使う（talk_parts.py が使い、img/talk/ に書く）。
驚きで両手が横に出るので、1人分の幅を84ドットにする。見本の「呆れ」は、まだ使っていない。
- そばかす: 縮めると消えるので描き直す
- 男泣きの飛んだ涙: 黒い点になるので消す
"""
import os

from PIL import Image

import soldier_parts as base
import summer_cap

SOURCE = os.path.join(base.HERE, 'source', 'matsushita.webp')
SIDE = 10                              # 左右に足す幅（ドット）
WIDTH = base.CELL_W + SIDE * 2 * base.DOT

FRECKLE = (222, 146, 100, 255)
FRECKLES = ((25, 40), (28, 41), (26, 43), (58, 40), (55, 41), (57, 43))
FRECKLED = ('base', 'smirk', 'shock')
TEAR_BOXES = ((13, 43, 19, 49), (66, 43, 72, 49))   # 男泣きの、飛んだ涙（左, 上, 右, 下）


def cells():
    """見本の6つの表情。"""
    sheet = Image.open(SOURCE).convert('RGB')
    scale = sheet.width / summer_cap.BASE_WIDTH

    def cell(name):
        left, top = base.FACES[name]
        left -= SIDE * base.DOT
        box = [round(v * scale) for v in (left, top, left + WIDTH, top + base.CELL_H)]
        return base.to_dots(sheet.crop(box).resize((WIDTH, base.CELL_H), Image.NEAREST))
    return base.unify_colors({name: cell(name) for name in base.FACES})


def tidy(name, im):
    out = im.copy()
    if name in FRECKLED:
        for spot in FRECKLES:
            out.putpixel(spot, FRECKLE)
    if name == 'cry':
        for box in TEAR_BOXES:
            out.paste((0, 0, 0, 0), box)
    return out


def figures():
    """表情ごとの全身。"""
    whole = cells()
    return {name: tidy(name, whole[name]) for name in summer_cap.FACES}
