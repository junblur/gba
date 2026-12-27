#!/usr/bin/env python3
"""手術承諾書の「危険」の欄に、博士が書きなぐった字の絵を作り、img/surgery/scrawl.png に書く。

使い方: python3 tools/art/surgery_scrawl.py   （作り直したら、python3 tools/stamp_images.py も実行する）
刷ってあった注意書きをインクで塗りつぶし、その下に「細カイコトハ気ニスルナ！」と書く。書体は使わず、字は1画ずつ線で描く。
字の形は、縦横10の枠の中の点で書く
"""
import math
import os
import random

from PIL import Image, ImageDraw

OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'surgery'))
WIDTH, HEIGHT = 224, 84
FINE = 4                                # この倍の大きさで描いてから縮める
PEN, PEN_EDGE, PRINT = (30, 26, 44), (86, 74, 92), (150, 134, 104)

GLYPHS = {
    '細': [[(2.2, .5), (.8, 2.6), (2.6, 3.2)], [(3.6, 1.6), (.9, 5.2), (4, 4.8)], [(2.4, 5.2), (2.4, 9.6)], [(1.2, 6.8), (.5, 8.6)],
          [(3.5, 6.6), (4.2, 8.2)], [(5.4, 1.8), (5.4, 9)], [(5.4, 1.8), (9.6, 1.5), (9.4, 9)], [(5.4, 5.2), (9.4, 5)],
          [(7.5, 1.8), (7.4, 8.6)], [(5.4, 8.7), (9.4, 8.5)]],
    'カ': [[(1, 3.2), (8.5, 2.7), (7.8, 9), (6.2, 8.2)], [(4.6, .6), (4.2, 5), (1, 9.4)]],
    'イ': [[(8, .8), (5, 4), (1, 6.2)], [(5.2, 3.8), (5.2, 9.8)]],
    'コ': [[(1.6, 2), (8.4, 1.7), (8.2, 8.6)], [(1.2, 8.7), (9, 8.3)]],
    'ト': [[(3.6, .4), (3.6, 9.8)], [(3.6, 4), (8, 6.2)]],
    'ハ': [[(3.8, 2.4), (.8, 8.8)], [(6, 1.8), (9.4, 8.8)]],
    '気': [[(2.8, .2), (.8, 3.6)], [(2.4, 1.7), (8.8, 1.4)], [(2.6, 3.4), (7.8, 3.1)], [(1.4, 5), (7.6, 4.7), (7.8, 8.4), (9.4, 9.6), (9.8, 7.6)],
          [(5.8, 5.9), (1.4, 9.8)], [(2, 6.3), (5.8, 9.4)]],
    'ニ': [[(2.2, 2.8), (7.6, 2.5)], [(.8, 8), (9.4, 7.6)]],
    'ス': [[(1.6, 1.6), (8, 1.3), (5.4, 5.6), (.8, 9.5)], [(5.2, 5.6), (9.4, 9.4)]],
    'ル': [[(3.2, 1.4), (3, 6), (.8, 9.5)], [(5.8, .8), (5.7, 8.9), (9.6, 5.6)]],
    'ナ': [[(.6, 3.7), (9.4, 3.2)], [(5.2, .4), (5, 5), (1.8, 9.8)]],
    'ラ': [[(2.2, 1.2), (7.6, 1)], [(1.2, 3.8), (8.4, 3.5), (7, 7), (3, 9.7)]],
    'ク': [[(3.8, .5), (.9, 5)], [(3.2, 2.4), (8.4, 2.1), (6.8, 6.6), (2, 9.7)]],
    'リ': [[(2.2, 1.2), (2.2, 6)], [(7.6, .8), (7.4, 6), (4, 9.7)]],
    '！': [[(5.6, .2), (4.6, 6.6)], [(4.2, 9.1), (4.3, 9.4)]],
}


def stroke(d, points, thick):
    """入りが太く、抜けが細い1画"""
    steps = [(a, b, i) for a, b in zip(points, points[1:]) for i in range(24)]
    for n, ((x0, y0), (x1, y1), i) in enumerate(steps):
        t = i / 24
        r = thick * (1.08 - 0.5 * n / len(steps)) * FINE / 2
        x, y = (x0 + (x1 - x0) * t) * FINE, (y0 + (y1 - y0) * t) * FINE
        d.ellipse([x - r, y - r, x + r, y + r], fill=255)


def write(d, rng, text, x, y, size, thick, step):
    """字ごとに、傾き・大きさ・高さを少しずつ崩して書く"""
    for char in text:
        tilt, scale, lift = rng.uniform(-0.12, 0.08), size * rng.uniform(0.94, 1.1) / 10, rng.uniform(-1.6, 1.6)
        for line in GLYPHS[char]:
            stroke(d, [(x + ((px - 5) * math.cos(tilt) - (py - 5) * math.sin(tilt) + 5) * scale,
                        y + lift + ((px - 5) * math.sin(tilt) + (py - 5) * math.cos(tilt) + 5) * scale) for px, py in line], thick * (0.68 if len(GLYPHS[char]) > 8 else 1))
        x += step


def printed(d):
    """塗りつぶされる前の、刷ってあった注意書き。読めない細かい字の並び"""
    rng = random.Random(3)
    for y, right in ((3, 214), (12, 196)):
        for x in range(84, right, 6):
            for _ in range(5):
                a, b = rng.randrange(5), rng.randrange(6)
                d.line([(x + a, y + b), (x + rng.randrange(5), y + b)], fill=PRINT)


def scribble(d, rng):
    """注意書きの上を、何度も往復して塗りつぶしたインク"""
    for y, right in ((6, 216), (15, 199)):
        points = [(80 + (right - 80) * i / 46, y + (3.6 if i % 2 else -3.6) + rng.uniform(-1, 1)) for i in range(47)]
        stroke(d, points, 2.3)


def blot(d, rng, x, y, r):
    d.ellipse([(x - r) * FINE, (y - r) * FINE, (x + r) * FINE, (y + r) * FINE], fill=255)
    for _ in range(5):
        a, far = rng.uniform(0, math.tau), r * rng.uniform(1.5, 2.8)
        s = rng.uniform(0.5, 1.1)
        cx, cy = x + math.cos(a) * far, y + math.sin(a) * far
        d.ellipse([(cx - s) * FINE, (cy - s) * FINE, (cx + s) * FINE, (cy + s) * FINE], fill=255)


def main():
    rng = random.Random(11)
    im = Image.new('RGBA', (WIDTH, HEIGHT))
    printed(ImageDraw.Draw(im))
    ink = Image.new('L', (WIDTH * FINE, HEIGHT * FINE))
    d = ImageDraw.Draw(ink)
    scribble(d, rng)
    write(d, rng, '細カイコトハ', 10, 27, 23, 3.1, 27)
    write(d, rng, '気ニスルナ！', 34, 55, 23, 3.3, 27)
    write(d, rng, 'カラクリ', 186, 70, 8, 1.2, 9)
    stroke(d, [(186, 81), (222, 79)], 1.4)
    blot(d, rng, 199, 40, 3.6)
    stroke(d, [(199, 40), (199.4, 54)], 1.8)      # 垂れたインク
    blot(d, rng, 17, 66, 2.6)
    small = ink.resize((WIDTH, HEIGHT), Image.BOX)
    for y in range(HEIGHT):
        for x in range(WIDTH):
            v = small.getpixel((x, y))
            if v > 150:
                im.putpixel((x, y), (*PEN, 255))
            elif v > 70:
                im.putpixel((x, y), (*PEN_EDGE, 255))
    im.save(os.path.join(OUT, 'scrawl.png'), optimize=True)


if __name__ == '__main__':
    main()
