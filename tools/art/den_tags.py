#!/usr/bin/env python3
"""賭場の出目の木札（丁・半・下・上・七・揃）を描き、img/den/tags.png に書く。1ドットを1pxで見せる（js/ui_den.js）。

文字は書体を使わず、筆の線を自分で引く。
使い方: python3 tools/art/den_tags.py   （描き直したら、python3 tools/stamp_images.py も実行する）
"""
import os

from PIL import Image, ImageDraw

from den_parts import INK, OUT

W, H = 44, 56  # 札1枚
WOOD, LIGHT, DARK, GRAIN = (222, 178, 112, 255), (246, 214, 154, 255), (166, 114, 62, 255), (204, 156, 92, 255)
CORD, CORD_DARK = (200, 64, 47, 255), (132, 34, 28, 255)
RED, BLUE, BLACK = (176, 34, 28, 255), (34, 62, 112, 255), (38, 24, 18, 255)

# 筆の線。(x, y, 太さ) の点をつなぐ。札の左上が (0, 0)
WORDS = {
    'chou': (RED, [[(9, 21, 5), (22, 19, 4), (35, 20, 6)], [(23, 21, 5), (23, 34, 5), (22, 45, 5), (15, 42, 2)]]),
    'han': (BLUE, [[(12, 16, 3), (16, 22, 5)], [(32, 15, 5), (28, 22, 2)], [(12, 27, 4), (22, 26, 3), (32, 26, 5)],
                   [(7, 36, 5), (22, 34, 4), (37, 35, 6)], [(22, 15, 5), (22, 34, 5), (22, 49, 3)]]),
    'low': (BLACK, [[(8, 20, 5), (22, 18, 4), (36, 19, 6)], [(21, 20, 5), (21, 34, 5), (21, 48, 4)], [(25, 28, 3), (32, 34, 6)]]),
    'high': (BLACK, [[(21, 15, 4), (21, 30, 5), (21, 45, 5)], [(23, 29, 4), (33, 28, 5)], [(7, 46, 5), (22, 45, 4), (37, 46, 6)]]),
    'house': (RED, [[(7, 31, 5), (20, 28, 4), (37, 24, 6)], [(19, 15, 5), (19, 30, 5), (19, 41, 5), (24, 46, 5), (35, 46, 5), (37, 39, 2)]]),
    'pair': (RED, [[(5, 23, 3), (16, 21, 3)], [(11, 15, 3), (11, 46, 3), (7, 44, 2)], [(5, 37, 3), (16, 31, 2)],
                   [(22, 14, 2), (24, 18, 3)], [(35, 13, 3), (32, 18, 2)], [(18, 21, 3), (39, 20, 3)],
                   [(20, 26, 2), (20, 41, 2), (18, 48, 2)], [(20, 26, 2), (28, 26, 2), (28, 47, 3), (25, 47, 2)], [(20, 33, 2), (28, 33, 2)], [(20, 39, 2), (28, 39, 2)],
                   [(33, 27, 2), (33, 39, 3)], [(38, 25, 2), (38, 48, 3), (34, 46, 2)]]),
}


def brush(d, points, color):
    """点から点へ、太さを変えながら線を引く。"""
    for (x0, y0, w0), (x1, y1, w1) in zip(points, points[1:]):
        steps = max(abs(x1 - x0), abs(y1 - y0)) * 2
        for i in range(steps + 1):
            k = i / steps
            x, y, w = x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, w0 + (w1 - w0) * k
            left, top, size = round(x - w / 2), round(y - w / 2), max(round(w) - 1, 1)
            d.ellipse([left, top, left + size, top + size], fill=color)


def blank():
    """上の角を落とした木札。穴に赤いひもを通す。"""
    im = Image.new('RGBA', (W, H))
    d = ImageDraw.Draw(im)
    shape = lambda inset: [(8 + inset // 2, 4 + inset), (W - 9 - inset // 2, 4 + inset), (W - 2 - inset, 11 + inset // 2), (W - 2 - inset, H - 2 - inset), (1 + inset, H - 2 - inset), (1 + inset, 11 + inset // 2)]
    d.polygon(shape(0), fill=INK)
    d.polygon(shape(2), fill=WOOD)
    for x, top, bottom in ((7, 18, 40), (13, 26, 50), (30, 13, 30), (36, 24, 48)):
        d.line([x, top, x, bottom], fill=GRAIN)
    d.line([10, 6, W - 11, 6], fill=LIGHT)
    d.line([3, 13, 3, H - 6], fill=LIGHT)
    d.line([4, H - 4, W - 4, H - 4], fill=DARK)
    d.line([W - 4, 13, W - 4, H - 4], fill=DARK)
    d.rectangle([19, 7, 24, 11], fill=INK)
    d.line([21, 0, 21, 9], fill=CORD, width=2)
    d.line([22, 0, 22, 9], fill=CORD_DARK)
    return im


def main():
    sheet = Image.new('RGBA', (W * len(WORDS), H))
    for index, (color, strokes) in enumerate(WORDS.values()):
        tag = blank()
        for points in strokes:
            brush(ImageDraw.Draw(tag), points, color)
        sheet.paste(tag, (index * W, 0))
    sheet.save(os.path.join(OUT, 'tags.png'), optimize=True)
    print('tags', sheet.size)


if __name__ == '__main__':
    main()
