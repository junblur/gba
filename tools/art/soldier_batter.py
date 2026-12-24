"""夏帽の隊員の、打者の胴体（捕手も同じ）。作者の絵（tools/art/source/soldier_batter.webp）から作る。

見本は「構え」の1枚なので、正面は見本の右半分を左右に写し、振り終わりは見本を左右に返して作る。
頭・手・靴は soldier.webp のものと同じなので、ここでは胴体だけを読む。
"""
import os
from collections import Counter

from PIL import Image

import soldier_parts as base
import summer_cap

SOURCE = os.path.join(base.HERE, 'source', 'soldier_batter.webp')
PITCH = (20, 20.64)             # 見本の1ドットの画素数（横, 縦）
ORIGIN = (65, 3)                # 左上の画素
TOP = 61                        # 胴体の最初の行
# 行ごとの左端と右端の列（輪郭線を含む）
SPANS = [(22, 38), (21, 39), (21, 39), (21, 39), (20, 40), (20, 40), (20, 40), (20, 41), (19, 41), (19, 41), (19, 41),
         (19, 41), (19, 41), (20, 40), (21, 39), (22, 37), (24, 35)]
CENTER, WIDTH = 30, 61          # 胴体の中心の列。左右に返しても動かないように、幅を決める
SIDE_SHIFT = 3                  # 構えの胴体を、頭の真下へ寄せるドット数（見本に合わせる）
SHADE_COLUMNS = 3
INK, GOLD = summer_cap.INK, summer_cap.GOLD
CAP, CAP_SHADE = summer_cap.CLOTH[:2]
PALETTE = [INK, CAP, CAP_SHADE, (91, 53, 20), GOLD, (212, 175, 70), (208, 52, 48)]     # 最後の3つは、金具・その影・襟章
SAMPLES = (6, 10, 14)


def stance():
    sheet = Image.open(SOURCE).convert('RGB')
    out = Image.new('RGBA', (WIDTH, TOP + len(SPANS)))
    for y, (left, right) in enumerate(SPANS, TOP):
        for x in range(left, right + 1):
            block = [sheet.getpixel((round(ORIGIN[0] + x * PITCH[0]) + i, round(ORIGIN[1] + y * PITCH[1]) + j)) for i in SAMPLES for j in SAMPLES]
            nearest = Counter(min(PALETTE, key=lambda c: base.distance(c, pixel)) for pixel in block)
            is_edge = x in (left, right)
            out.putpixel((x, y), (INK if is_edge else nearest.most_common(1)[0][0]) + (255,))
    return out


def facing(im):
    """正面。ボタンを中心へ回し、ポケットが全部見える右半分を、左にも写す。"""
    out = im.copy()
    degrees = -17               # ボタンの列が中心へ来る角度
    for y, (left, right) in enumerate(SPANS, TOP):
        base.turn(im, out, [y], left + 1, right - 1, degrees)
        for x in range(CENTER + 1, right + 1):
            if 2 * CENTER - x > left:
                out.putpixel((2 * CENTER - x, y), out.getpixel((x, y)))
        out.putpixel((left, y), INK + (255,))
    return out


def lit_from_left(im):
    """左右に返したあと、影を右側に付け直す（光は左上から）。"""
    out = im.copy()
    for y in range(im.height):
        columns = [x for x in range(im.width) if im.getpixel((x, y))[3]]
        for side, old, new in ((columns[:SHADE_COLUMNS + 1], CAP_SHADE, CAP), (columns[-SHADE_COLUMNS - 1:], CAP, CAP_SHADE)) if columns else ():
            for x in side:
                if im.getpixel((x, y))[:3] == old:
                    out.putpixel((x, y), new + (255,))
    return out


def parts():
    side = stance()
    views = {'side': (side, CENTER + SIDE_SHIFT), 'front': (lit_from_left(facing(side)), CENTER), 'open': (lit_from_left(side.transpose(Image.FLIP_LEFT_RIGHT)), CENTER)}
    return {f'core_{view}_own': base.encode(im, (x, TOP)) for view, (im, x) in views.items()}
