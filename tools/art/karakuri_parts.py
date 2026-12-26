"""Dr.カラクリ（軍医の孤島）専用の立ち絵を、作者の絵（tools/art/source/karakuri.webp）から作る。

会話と手術の画面だけに使う（talk_parts.py が figures を使い、img/talk/karakuri.png に書く）。試合には出ないので、試合の部品は作らない。
横に広がる白髪が切れないよう、1人分の幅を76ドットにする。横へ向けると片眼鏡がゆがむので、いつも正面のままにする。
見本の「呆れ」は、まだ使っていない。
"""
import os

from PIL import Image

import soldier_parts as base
import summer_cap

SOURCE = os.path.join(base.HERE, 'source', 'karakuri.webp')
SIDE = 6                               # 左右に足す幅（ドット）
WIDTH = base.CELL_W + SIDE * 2 * base.DOT
GAP_ROWS = (70, 71)                    # 服と靴のあいだ。見本に残る線のにじみを消す
SHOCK_LENS = (27, 35, 31, 38)          # 驚きの瞳。見本の丸い瞳は、縮めると笑った口に見えるので、点に描き直す
SHOCK_PUPIL = (28, 35, 30, 37)
EYE_WHITE, PUPIL = (253, 253, 253, 255), (56, 42, 39, 255)


def tidy(name, im):
    out = im.copy()
    out.paste((0, 0, 0, 0), (0, GAP_ROWS[0], out.width, GAP_ROWS[1]))
    if name == 'shock':
        out.paste(EYE_WHITE, SHOCK_LENS)
        out.paste(PUPIL, SHOCK_PUPIL)
    return out


def figures():
    """表情ごとの全身。"""
    sheet = Image.open(SOURCE).convert('RGB')
    scale = sheet.width / summer_cap.BASE_WIDTH

    def cell(name):
        left, top = base.FACES[name]
        left -= SIDE * base.DOT
        box = [round(v * scale) for v in (left, top, left + WIDTH, top + base.CELL_H)]
        return tidy(name, base.to_dots(sheet.crop(box).resize((WIDTH, base.CELL_H), Image.NEAREST)))
    return base.unify_colors({name: cell(name) for name in summer_cap.FACES})
