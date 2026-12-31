"""樺山（北方守備隊長）専用の立ち絵を、作者の絵（tools/art/source/kabayama.webp）から作る。

会話の画面だけに使う（talk_parts.py が使い、img/talk/ に書く）。
驚きで両手が横に出るので、1人分の幅を84ドットにする。見本の「呆れ」は目を伏せた顔。1枚だけなので、どの表情を選んでも同じ絵にする（img/talk/kabayama_calm.png）。
"""
import os

from PIL import Image

import soldier_parts as base
import summer_cap

SOURCE = os.path.join(base.HERE, 'source', 'kabayama.webp')
SIDE = 10                              # 左右に足す幅（ドット）
WIDTH = base.CELL_W + SIDE * 2 * base.DOT


def cells(source=SOURCE):
    """見本の6つの表情。飯盒の男（tin_man_parts.py）も、同じ切り出し方を使う。"""
    sheet = Image.open(source).convert('RGB')
    scale = sheet.width / summer_cap.BASE_WIDTH

    def cell(name):
        left, top = base.FACES[name]
        left -= SIDE * base.DOT
        box = [round(v * scale) for v in (left, top, left + WIDTH, top + base.CELL_H)]
        return base.to_dots(sheet.crop(box).resize((WIDTH, base.CELL_H), Image.NEAREST))
    return base.unify_colors({name: cell(name) for name in base.FACES})


def figures():
    """表情ごとの全身。"""
    whole = cells()
    return {name: whole[name] for name in summer_cap.FACES}


def calm_figures():
    """目を伏せた顔。"""
    calm = cells()['rival']
    return {name: calm for name in summer_cap.FACES}
