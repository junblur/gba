"""自軍の捕手の胴体と、捕手のミット。作者の絵（tools/art/source/soldier_catcher.webp）から作る。

見本は「気合」だけが正面の胴を見せているので、その左半分を左右に写して胴にする。手が浮いている作りに合わせ、袖は描かない。
ミットは「基本」から切り出し、動くので別の部品にする。頭・手・靴は、いまの部品を使うので読まない。
"""
import os
from collections import Counter

from PIL import Image

import soldier_parts as base
import soldier_pitcher as pitcher

SOURCE = os.path.join(base.HERE, 'source', 'soldier_catcher.webp')
PITCH = 7.8125                  # 見本の1ドットの画素数
CELLS = {'base': 0, 'kiai': 1000}       # 使う絵の、左端の画素（どちらも上の段）
SAMPLES = (2, 4, 5)
CELL_WIDTH, MIDDLE = 64, 31.5   # 左右の中心は、31列目と32列目の間
TOP, BOTTOM = 69, 89            # 胴の最初と最後の行
NECK = (32, TOP)
INK, CAP, CAP_SHADE = pitcher.INK, pitcher.CAP, pitcher.CAP_SHADE
CLOTH_COLORS = [INK, CAP, CAP_SHADE, pitcher.GOLD, pitcher.RED]
BELT_ROWS = range(79, 82)
LEATHER = [INK, (168, 80, 28), (130, 54, 20), (200, 110, 55)]
# ミットの、行ごとの左端と右端の列
MITT_TOP = 70
MITT = [(33, 44), (31, 45), (30, 46), (30, 47), (29, 47), (29, 47), (28, 48), (28, 48), (28, 48), (28, 48), (28, 48),
        (29, 47), (29, 47), (29, 46), (30, 46), (31, 45), (32, 44), (34, 42)]
MITT_CENTER = (38, 78)


def dot(sheet, name, x, y, colors):
    left, top = CELLS[name] + round(x * PITCH), round(y * PITCH)
    block = [sheet.getpixel((left + i, top + j)) for i in SAMPLES for j in SAMPLES]
    nearest = Counter(min(colors, key=lambda c: base.distance(c, pixel)) for pixel in block)
    return nearest.most_common(1)[0][0] + (255,)


def is_empty(sheet, name, x, y):
    return base.is_background(sheet.getpixel((CELLS[name] + round((x + 0.5) * PITCH), round((y + 0.5) * PITCH))))


def coat(sheet):
    out = Image.new('RGBA', (CELL_WIDTH, BOTTOM + 1))
    for y in range(TOP, BOTTOM + 1):
        colors = CLOTH_COLORS + [pitcher.BELT] if y in BELT_ROWS else CLOTH_COLORS
        row = {x: dot(sheet, 'kiai', x, y, colors) for x in range(20, 32) if not is_empty(sheet, 'kiai', x, y)}
        # 袖との境の線から内側だけを、胴として写す
        edge = min((x for x, color in row.items() if color[:3] == INK), default=20)
        for x, color in row.items():
            if x >= edge:
                out.putpixel((x, y), color)
                out.putpixel((round(2 * MIDDLE) - x, y), color)
    return out


def mitt(sheet):
    out = Image.new('RGBA', (CELL_WIDTH, BOTTOM + 1))
    for y, (left, right) in enumerate(MITT, MITT_TOP):
        for x in range(left, right + 1):
            is_edge = x in (left, right) or y in (MITT_TOP, MITT_TOP + len(MITT) - 1)
            out.putpixel((x, y), INK + (255,) if is_edge else dot(sheet, 'base', x, y, LEATHER))
    return out


def parts():
    sheet = Image.open(SOURCE).convert('RGB')
    return {'core_catch_own': base.encode(coat(sheet), NECK), 'mitt': base.encode(mitt(sheet), MITT_CENTER)}
