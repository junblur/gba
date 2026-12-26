"""島崎（南方の曹長）専用の立ち絵を、作者の絵（tools/art/source/shimazaki.webp）から作る。

会話の画面だけに使う（talk_parts.py が figures を使い、img/talk/shimazaki.png に書く）。試合には出ないので、試合の部品は作らない。
見本の「呆れ」は、まだ使っていない。頬の×の傷は、縮めると肌にとけるので、同じ場所に引き直す。
"""
import os

from PIL import Image

import soldier_parts as base
import summer_cap

SOURCE = os.path.join(base.HERE, 'source', 'shimazaki.webp')
GAP_ROWS = (70, 71)                    # 服と靴のあいだ。見本に残る線のにじみを消す

SCAR_CENTER = {'base': (46, 39), 'smirk': (46, 39), 'kiai': (46, 40), 'shock': (46, 40), 'cry': (48, 39)}   # 「男泣き」は、涙の外側
SCAR_ARMS = ((0, 0), (-1, -1), (1, 1), (1, -1), (-1, 1))
SCAR, CHEEK = (134, 66, 48, 255), (222, 148, 112, 255)


def tidy(name, im):
    out = im.copy()
    out.paste((0, 0, 0, 0), (0, GAP_ROWS[0], out.width, GAP_ROWS[1]))
    x, y = SCAR_CENTER[name]
    out.paste(CHEEK, (x - 1, y - 1, x + 2, y + 2))
    for dx, dy in SCAR_ARMS:
        out.putpixel((x + dx, y + dy), SCAR)
    return out


def figures():
    """表情ごとの全身。"""
    sheet = Image.open(SOURCE).convert('RGB')
    scale = sheet.width / summer_cap.BASE_WIDTH

    def cell(name):
        left, top = base.FACES[name]
        box = [round(v * scale) for v in (left, top, left + base.CELL_W, top + base.CELL_H)]
        return tidy(name, base.to_dots(sheet.crop(box).resize((base.CELL_W, base.CELL_H), Image.NEAREST)))
    return base.unify_colors({name: cell(name) for name in summer_cap.FACES})
