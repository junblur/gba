"""九条司（大本営の少佐）専用の立ち絵を、作者の絵（tools/art/source/kujo_tsukasa.webp）から作る。

会話の画面だけに使う（talk_parts.py が figures と calm_figures を使い、img/talk/ に書く）。試合には出ないので、試合の部品は作らない。
見本の「呆れ」は、笑うのをやめた真顔。1枚だけなので、どの表情を選んでも同じ絵にする。
- 湯のみのお茶: 背景と同じ緑なので、切り抜くと穴が開く。口のまわりを描き直す
- 驚きの飛んだお茶: 離れた2粒は黒い点になるので消す
"""
import os

from PIL import Image

import soldier_parts as base
import summer_cap

SOURCE = os.path.join(base.HERE, 'source', 'kujo_tsukasa.webp')
GAP_ROWS = (70, 71)                    # 服と靴のあいだ。見本に残る線のにじみを消す

INK, WHITE, RIM, GRAY = (58, 24, 18, 255), (255, 255, 255, 255), (224, 226, 228, 255), (188, 193, 197, 255)
TEA, TEA_LIGHT = (141, 159, 84, 255), (166, 184, 119, 255)
CUP_LEFT, CUP_TOP = 6, 49
CUP_ROWS = ('  ########  ', ' #rrrrrrrrrr#', '#wggttttttgww', '#wwtTTTTTTtww', '  .wwwwwwwww')   # 湯のみの口。空白と . は、見本のまま
CUP_COLORS = {'#': INK, 'w': WHITE, 'r': RIM, 'g': GRAY, 't': TEA, 'T': TEA_LIGHT}
SPLASHES = ((5, 42), (2, 46))          # 驚きの、離れたお茶の粒


def with_tea(im):
    out = im.copy()
    for y, row in enumerate(CUP_ROWS):
        for x, mark in enumerate(row):
            if mark in CUP_COLORS:
                out.putpixel((CUP_LEFT + x, CUP_TOP + y), CUP_COLORS[mark])
    return out


def tidy(name, im):
    out = im.copy()
    out.paste((0, 0, 0, 0), (0, GAP_ROWS[0], out.width, GAP_ROWS[1]))
    if name != 'shock':
        return with_tea(out)
    for spot in SPLASHES:
        out.putpixel(spot, (0, 0, 0, 0))
    return out


def cells():
    """見本の6つの表情。"""
    sheet = Image.open(SOURCE).convert('RGB')
    scale = sheet.width / summer_cap.BASE_WIDTH

    def cell(name):
        left, top = base.FACES[name]
        box = [round(v * scale) for v in (left, top, left + base.CELL_W, top + base.CELL_H)]
        return tidy(name, base.to_dots(sheet.crop(box).resize((base.CELL_W, base.CELL_H), Image.NEAREST)))
    return base.unify_colors({name: cell(name) for name in base.FACES})


def figures():
    """表情ごとの全身。"""
    whole = cells()
    return {name: whole[name] for name in summer_cap.FACES}


def calm_figures():
    """笑うのをやめた真顔。"""
    calm = cells()['rival']
    return {name: calm for name in summer_cap.FACES}
