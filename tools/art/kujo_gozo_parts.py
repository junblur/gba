"""九条剛（西方参謀長）専用の立ち絵を、作者の絵（tools/art/source/kujo_gozo.webp）から作る。

会話の画面だけに使う（talk_parts.py が figures を使い、img/talk/kujo_gozo.png に書く）。試合には出ないので、試合の部品は作らない。
指揮棒が横に出るので、1人分の幅を84ドットにする。見本の「呆れ」は、まだ使っていない。
- にやり: 見本に口ひげがないので、「基本」の口ひげを移し、口は片側を上げてその下に描く
- 驚きの飛んだ汗: 黒い点になるので消す
"""
import os

from PIL import Image

import soldier_parts as base
import summer_cap

SOURCE = os.path.join(base.HERE, 'source', 'kujo_gozo.webp')
SIDE = 10                              # 左右に足す幅（ドット）
WIDTH = base.CELL_W + SIDE * 2 * base.DOT
GAP_ROWS = (70, 71)                    # 服と靴のあいだ。見本に残る線のにじみを消す
SWEAT_BOX = (70, 20, 84, 36)           # 驚きの、飛んだ汗（左, 上, 右, 下）
BEARD_BOX = (31, 40, 53, 46)           # 「基本」の口ひげのある所
MOUTH_BOX = (36, 43, 50, 47)           # 「にやり」の、見本の口のある所
BEARD_MAX, BEARD_WARMTH = 140, 65      # 口ひげの色の、いちばん明るい成分と、赤みの上限
SMILE = ((38, 47), (39, 47), (40, 47), (41, 47), (42, 47), (43, 47), (44, 46), (45, 46), (46, 45))
SKIN, LIP = (253, 202, 155, 255), (120, 62, 44, 255)


def is_beard(color):
    """肌の影の茶色ではなく、灰色に近い暗い色か。"""
    red, green, blue = color[:3]
    return max(red, green, blue) < BEARD_MAX and red - blue < BEARD_WARMTH


def with_beard(smirk, plain):
    out = smirk.copy()
    out.paste(SKIN, MOUTH_BOX)
    for spot in SMILE:
        out.putpixel(spot, LIP)
    left, top, right, bottom = BEARD_BOX
    for y in range(top, bottom):
        for x in range(left, right):
            if is_beard(plain.getpixel((x, y))):
                out.putpixel((x, y), plain.getpixel((x, y)))
    return out


def tidy(name, im):
    out = im.copy()
    out.paste((0, 0, 0, 0), (0, GAP_ROWS[0], out.width, GAP_ROWS[1]))
    if name == 'shock':
        out.paste((0, 0, 0, 0), SWEAT_BOX)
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
    whole = base.unify_colors({name: cell(name) for name in summer_cap.FACES})
    return {**whole, 'smirk': with_beard(whole['smirk'], whole['base'])}
