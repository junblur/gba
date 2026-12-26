"""マルコ（脱走常習の捕虜）専用の立ち絵を、作者の絵（tools/art/source/marco.webp）から作る。

会話の画面だけに使う（talk_parts.py が figures を使い、img/talk/marco.png に書く）。試合には出ないので、試合の部品は作らない。
見本の「呆れ」は、まだ使っていない。縮めるとつぶれる所だけ、見本の形に合わせて整える。
- 口ひげ: 細くて肌にとけるので、同じ場所に濃い茶色で引き直す（「にやり」は、見本と同じく片側が上がる）
- 驚きの飛んだ汗: 黒い点になるので消す
"""
import os

from PIL import Image

import soldier_parts as base
import summer_cap

SOURCE = os.path.join(base.HERE, 'source', 'marco.webp')
SWEAT_BOX = (61, 20, 64, 36)           # 驚きの、飛んだ汗（左, 上, 右, 下）
SIDE_COLUMNS = (2, 63)                 # この外には、体がない
LIP_BOX = (22, 42, 42, 46)             # 口ひげのある所（左, 上, 右, 下）
BEARD, BEARD_DARK, SKIN = (150, 84, 46, 255), (100, 52, 30, 255), (253, 202, 155, 255)
BEARD_HALF = (((0, 0), BEARD_DARK), ((-1, 0), BEARD), ((-2, 0), BEARD), ((-1, 1), BEARD_DARK), ((-2, 1), BEARD_DARK), ((-3, 1), BEARD),
              ((-4, 1), BEARD), ((-4, 2), BEARD_DARK), ((-5, 2), BEARD_DARK), ((-6, 2), BEARD_DARK), ((-7, 1), BEARD_DARK), ((-7, 0), BEARD_DARK))
INNER = (31, 34)                       # 左右のひげの、内側の端の列
TOP = 42                               # ひげの上の端の行
SMIRK_SHIFT = (1, 0)                   # 「にやり」の、左右のひげを下げるドット


def is_mouth(color):
    """口の中の赤と、歯の白。"""
    red, green, blue = color[:3]
    return (red > 190 and green < 130) or min(red, green, blue) > 215


def with_beard(name, im):
    out = im.copy()
    left, top, right, bottom = LIP_BOX
    open_mouth = {(x, y) for y in range(top, bottom) for x in range(left, right) if is_mouth(im.getpixel((x, y)))} if name in ('kiai', 'shock') else set()
    for y in range(top, bottom):
        for x in range(left, right):
            if (x, y) not in open_mouth and not (open_mouth and y == bottom - 1):
                out.putpixel((x, y), SKIN)
    for side, shift in zip((1, -1), SMIRK_SHIFT if name == 'smirk' else (0, 0)):
        for (dx, dy), color in BEARD_HALF:
            spot = (INNER[0] + dx if side == 1 else INNER[1] - dx, TOP + dy + shift)
            if spot not in open_mouth:
                out.putpixel(spot, color)
    return out


def tidy(name, im):
    out = im.copy()
    out.paste((0, 0, 0, 0), (0, 0, SIDE_COLUMNS[0], out.height))
    out.paste((0, 0, 0, 0), (SIDE_COLUMNS[1], 0, out.width, out.height))
    if name == 'shock':
        out.paste((0, 0, 0, 0), SWEAT_BOX)
    return with_beard(name, out)


def figures():
    """表情ごとの全身。"""
    sheet = Image.open(SOURCE).convert('RGB')
    scale = sheet.width / summer_cap.BASE_WIDTH

    def cell(name):
        left, top = base.FACES[name]
        box = [round(v * scale) for v in (left, top, left + base.CELL_W, top + base.CELL_H)]
        return base.to_dots(sheet.crop(box).resize((base.CELL_W, base.CELL_H), Image.NEAREST))
    whole = base.unify_colors({name: cell(name) for name in summer_cap.FACES})
    return {name: tidy(name, im) for name, im in whole.items()}
