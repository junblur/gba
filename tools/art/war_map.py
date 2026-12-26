#!/usr/bin/env python3
"""戦線を選ぶ画面の、古い地図を描き、img/map/war_map.png に書く。

使い方: python3 tools/art/war_map.py [--sheet 確認用.png]
実在の地図ではなく、架空の地形。1ドットは背景と同じ大きさ（1.25px）で見せる。
地図の中心は画面の中心に合わせる。戦線の印の位置（js/ui_map.js の PINS）に、陸地を置く。
"""
import math
import os
import random
import sys

from PIL import Image

OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'map'))
W, H, DOT = 320, 148, 1.25
SEA, SEA_DARK, SEA_LIGHT = (190, 152, 84), (178, 140, 74), (201, 165, 97)
LAND, LAND_LIGHT, LAND_DARK = (226, 200, 134), (236, 214, 154), (208, 178, 110)
COAST, SHORE, GRID, INK = (108, 74, 34), (160, 121, 60), (168, 130, 66), (134, 98, 50)

# 陸地のもとになる丸。画面の中心からのpxと、上からのpx、横と縦の半径
BLOBS = [
    (34, 26, 62, 34), (92, 10, 60, 22), (-10, 8, 40, 16),                       # 北方：北の大地
    (-110, 66, 62, 44), (-78, 88, 42, 30), (-150, 110, 46, 50), (-160, 30, 50, 30),  # 西方：大陸
    (26, 138, 30, 17), (58, 158, 28, 13), (-4, 164, 20, 11), (76, 128, 13, 9),  # 南方：島々
    (4, 90, 31, 19),                                                            # 真ん中：司令本部の島
    (94, 82, 19, 13), (112, 95, 9, 6),                                          # 離れ小島
    (168, 130, 40, 44), (176, 60, 24, 40),                                      # 右のはしの陸
]


def make_noise(seed, step):
    """なめらかな乱れ。-1〜1"""
    q = random.Random(seed)
    cols, rows = W // step + 3, H // step + 3
    grid = [[q.uniform(-1, 1) for _ in range(cols)] for _ in range(rows)]
    ease = lambda t: t * t * (3 - 2 * t)

    def at(x, y):
        gx, gy = x / step, y / step
        i, j = int(gx), int(gy)
        u, v = ease(gx - i), ease(gy - j)
        top = grid[j][i] * (1 - u) + grid[j][i + 1] * u
        low = grid[j + 1][i] * (1 - u) + grid[j + 1][i + 1] * u
        return top * (1 - v) + low * v
    return at


def heights():
    big, mid, small = make_noise(4, 17), make_noise(8, 8), make_noise(15, 4)

    def height(x, y):
        px, py = (x - W / 2) * DOT, y * DOT
        base = max(1 - math.hypot((px - bx) / rx, (py - by) / ry) for bx, by, rx, ry in BLOBS)
        return base + big(x, y) * .2 + mid(x, y) * .15 + small(x, y) * .08
    return [[height(x, y) for x in range(W)] for y in range(H)]


def draw():
    h = heights()
    is_land = lambda x, y: h[min(max(y, 0), H - 1)][min(max(x, 0), W - 1)] > 0
    near = lambda x, y, r: any(is_land(x + a, y + b) for a in range(-r, r + 1) for b in range(-r, r + 1) if abs(a) + abs(b) <= r)
    stain, q = make_noise(23, 30), random.Random(5)
    im = Image.new('RGB', (W, H))
    for y in range(H):
        for x in range(W):
            dot = (x + y) % 2 == 0
            if is_land(x, y):
                edge = not all(is_land(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))
                tone = LAND_LIGHT if h[y][x] > .42 or (h[y][x] > .34 and dot) else LAND
                color = COAST if edge else LAND_DARK if h[y][x] < .07 and dot else tone
            elif near(x, y, 3) and (y % 2 == 0):                                 # 岸に沿った細い線
                color = SHORE
            else:
                s = stain(x, y)
                color = SEA_DARK if s > .35 or (s > .15 and dot) else SEA_LIGHT if s < -.4 or (s < -.22 and dot) else SEA
            if (x % 32 == 16 or y % 32 == 10) and color not in (COAST, SHORE):   # 経線と緯線
                color = GRID if not is_land(x, y) or dot else color
            im.putpixel((x, y), color)
    draw_mountains(im, h, q)
    draw_words(im, is_land, q)
    draw_folds(im)
    return im


def draw_mountains(im, h, q):
    """陸の高い所に、小さな山の印を並べる"""
    placed = []
    for _ in range(900):
        x, y = q.randrange(5, W - 5), q.randrange(5, H - 4)
        if h[y][x] < .3 or any(abs(x - a) < 14 and abs(y - b) < 9 for a, b in placed):
            continue
        placed.append((x, y))
        for i in range(4):
            im.putpixel((x - i, y - 3 + i), INK)
            im.putpixel((x + i, y - 3 + i), COAST)
            if i:
                im.putpixel((x + i - 1, y - 3 + i), LAND_DARK)


def draw_words(im, is_land, q):
    """読めない地名。短い横線の並び"""
    for px, y in ((-26, 42), (120, 30), (-60, 60), (62, 84), (-96, 12), (128, 118), (4, 72)):
        x = int(W / 2 + px)
        for i in range(q.randrange(5, 9)):
            for y2 in range(q.choice((2, 3))):
                if not is_land(x + i * 2, y + y2):
                    im.putpixel((x + i * 2, y + y2), INK)


def draw_folds(im):
    """折り目"""
    for fold in (W // 2 - 52, W // 2 + 52):
        for y in range(H):
            for x, k in ((fold, .9), (fold + 1, 1.06)):
                im.putpixel((x, y), tuple(min(255, int(c * k)) for c in im.getpixel((x, y))))


def draw_isle(size=(36, 28)):
    """軍医の孤島。いつもはなく、現れたときだけ地図の海に重ねる。まわりは透明"""
    w, h = size
    noise = make_noise(12, 5)
    level = lambda x, y: 1 - math.hypot((x - w / 2 + .5) / 11, (y - h / 2 + .5) / 8) + noise(x, y) * .3
    im = Image.new('RGBA', size, (0, 0, 0, 0))
    around = ((1, 0), (-1, 0), (0, 1), (0, -1))
    for y in range(h):
        for x in range(w):
            if level(x, y) > 0:
                edge = any(level(x + a, y + b) <= 0 for a, b in around)
                im.putpixel((x, y), (*(COAST if edge else LAND_LIGHT if level(x, y) > .42 else LAND), 255))
            elif y % 2 == 0 and any(level(x + a * 2, y + b * 2) > 0 for a, b in around):
                im.putpixel((x, y), (*SHORE, 255))
    return im


def main():
    os.makedirs(OUT, exist_ok=True)
    im = draw()
    im.quantize(32).save(os.path.join(OUT, 'war_map.png'), optimize=True)
    draw_isle().save(os.path.join(OUT, 'isle.png'), optimize=True)
    if '--sheet' in sys.argv:
        im.resize((W * 3, H * 3), 0).save(sys.argv[sys.argv.index('--sheet') + 1])


if __name__ == '__main__':
    main()
