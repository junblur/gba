#!/usr/bin/env python3
"""試合の前に見せる、部隊章10個と筆文字「対陣」「決戦」の絵を作り、img/faceoff/ に書く。

使い方: python3 tools/art/faceoff_parts.py   （作り直したら、python3 tools/stamp_images.py も実行する）
部隊章は48ドット四方。8倍で形を取ってから縮め、左上の縁を明るく、右下の縁を暗くして、刺繍の厚みを出す。
人・動物・旗・実在の部隊章や紋章に見える形は使わない。字は書体を使わず、縦横10の枠の中の点で1画ずつ書く
"""
import math
import os

from PIL import Image, ImageDraw

SIZE, FINE = 48, 8
OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'faceoff'))
INK = (36, 26, 22)
CREAM = ((250, 242, 218), (206, 190, 156), (255, 255, 246))
WHITE = ((250, 250, 246), (196, 204, 214), (255, 255, 255))
GOLD = ((240, 188, 66), (174, 112, 36), (255, 236, 156))
WOOD = ((190, 132, 76), (124, 80, 48), (232, 188, 124))
STRAW = ((226, 188, 104), (166, 122, 58), (250, 224, 152))
STEEL = ((186, 192, 200), (112, 120, 134), (240, 244, 248))
RED = ((200, 58, 44), (136, 32, 30), (236, 112, 88))


# ---- 形（8倍の大きさの1色の絵） ----
def mask(draw):
    im = Image.new('L', (SIZE * FINE, SIZE * FINE))
    draw(ImageDraw.Draw(im))
    return im


def poly(*points):
    return mask(lambda d: d.polygon([(x * FINE, y * FINE) for x, y in points], fill=255))


def oval(x, y, rx, ry=None):
    ry = ry or rx
    return mask(lambda d: d.ellipse([(x - rx) * FINE, (y - ry) * FINE, (x + rx) * FINE - 1, (y + ry) * FINE - 1], fill=255))


def box(x0, y0, x1, y1):
    return poly((x0, y0), (x1, y0), (x1, y1), (x0, y1))


def bar(a, b, wide_a, wide_b):
    """太さの変わる棒。"""
    angle = math.atan2(b[1] - a[1], b[0] - a[0]) + math.pi / 2
    s, c = math.sin(angle), math.cos(angle)
    return poly((a[0] + c * wide_a, a[1] + s * wide_a), (b[0] + c * wide_b, b[1] + s * wide_b),
                (b[0] - c * wide_b, b[1] - s * wide_b), (a[0] - c * wide_a, a[1] - s * wide_a))


def around(count, radius, turn=0.0, cx=24, cy=24):
    return [(cx + math.cos(math.tau * i / count + turn) * radius, cy + math.sin(math.tau * i / count + turn) * radius) for i in range(count)]


def cells(shape):
    small = shape.resize((SIZE, SIZE), Image.BOX)
    return {(x, y) for y in range(SIZE) for x in range(SIZE) if small.getpixel((x, y)) > 127}


def grow(area):
    return area | {(x + dx, y + dy) for x, y in area for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))}


# ---- 塗り ----
def lay(im, *shapes, tone, edge=True, relief=True):
    """形を重ねて塗る。edge は黒い輪郭、relief は縁の明暗。"""
    area = set().union(*(cells(shape) for shape in shapes))
    face, dark, light = tone
    for x, y in (grow(area) - area if edge else ()):
        if 0 <= x < SIZE and 0 <= y < SIZE:
            im.putpixel((x, y), INK + (255,))
    for x, y in area:
        color = face
        if relief and (x + 1, y + 1) not in area:
            color = dark
        elif relief and (x - 1, y - 1) not in area:
            color = light
        im.putpixel((x, y), color + (255,))
    return area


def ball(im, x, y, r, stitch=RED[0]):
    area = lay(im, oval(x, y, r), tone=WHITE)
    for px, py in area:
        for side in (-1, 1):
            away = math.hypot(px + .5 - (x + side * r * 1.25), py + .5 - y)
            if abs(away - r * .86) < .55:
                im.putpixel((px, py), stitch + (255,))


def bat(im, tip, grip, tone=WOOD):
    mx, my = tip[0] + (grip[0] - tip[0]) * .5, tip[1] + (grip[1] - tip[1]) * .5
    lay(im, oval(*tip, 2.9), bar(tip, (mx, my), 2.9, 2.2), bar((mx, my), grip, 2.2, 1.1), oval(*grip, 1.9), tone=tone)


# ---- 部隊章 ----
def supply(im):
    """第一補給隊。米俵と、交差した2本のバット。"""
    lay(im, oval(24, 24, 22), tone=RED)
    lay(im, oval(24, 24, 18), tone=((132, 124, 66), (94, 88, 46), (168, 160, 96)))
    bat(im, (9.5, 9), (37, 40.5))
    bat(im, (38.5, 9), (11, 40.5))
    for y in (20.5, 24.5, 28.5):                              # はみ出したわらの先
        lay(im, poly((13, y - 1.6), (7.5, y + .4), (13, y + 2)), tone=STRAW)
    lay(im, box(13, 19, 32, 33), oval(13, 26, 3, 7), tone=STRAW)
    for x in range(12, 28):                                   # わらの筋
        for y in (22, 25, 28, 31):
            if (x * 3 + y) % 7 > 2:
                im.putpixel((x, y), STRAW[1] + (255,))
    for x in (14, 20, 26):                                    # 俵をしばる3本の縄
        for y in range(19, 33):
            im.putpixel((x, y), (WOOD[1] if y % 3 else WOOD[2]) + (255,))
    lay(im, oval(33, 26, 5, 7.6), tone=STRAW)                 # 丸いふた。渦に編んである
    ends = [cells(oval(33, 26, 5 * k, 7.6 * k)) for k in (.74, .5, .22)]
    for x, y in (ends[0] - ends[1]) | ends[2]:
        im.putpixel((x, y), WOOD[1] + (255,))


def raider(im):
    """第二遊撃隊。稲妻。"""
    lay(im, oval(24, 24, 22), tone=WHITE)
    lay(im, oval(24, 24, 18), tone=((47, 111, 214), (30, 72, 150), (104, 158, 240)))
    lay(im, poly((29, 6), (12, 26), (22, 26), (17, 42), (37, 20), (26, 20), (33, 6)), tone=GOLD)


def peaks(im):
    """北嶺守備隊。雪をかぶった峰。"""
    lay(im, poly(*around(6, 23, math.pi / 6)), tone=WHITE)
    lay(im, poly(*around(6, 18.8, math.pi / 6)), tone=((68, 142, 176), (42, 98, 132), (112, 184, 210)))
    lay(im, poly((9, 34), (15, 17), (26, 34)), poly((22, 34), (33, 20), (39, 34)), tone=((134, 190, 212), (92, 148, 176), (174, 218, 232)))
    lay(im, poly((11, 35), (24, 11), (37, 35)), tone=((96, 126, 156), (62, 88, 118), (136, 166, 190)))
    lay(im, poly((24, 11), (30.5, 23), (27, 21.5), (24, 25.5), (21, 21.5), (17.5, 23)), tone=WHITE, edge=False)


def gear(im):
    """鉄甲連隊。歯車と球。"""
    teeth = [bar((24, 24), p, 3.6, 3) for p in around(8, 22.5, math.pi / 8)]
    lay(im, oval(24, 24, 18), *teeth, tone=STEEL)
    lay(im, oval(24, 24, 14), tone=((213, 52, 47), (150, 30, 28), (240, 112, 98)))
    for x, y in around(8, 11.6):                              # 鋲
        im.putpixel((int(x), int(y)), GOLD[2] + (255,))
    ball(im, 24, 24, 8)


def shield(im):
    """近衛独立隊。盾と、斜めの帯。"""
    def plate(k):
        points = [(24, 1), (31, 4.5), (43, 6), (43, 22), (39, 34), (24, 47), (9, 34), (5, 22), (5, 6), (17, 4.5)]
        return poly(*[(24 + (x - 24) * k, 23 + (y - 23) * k) for x, y in points])
    lay(im, plate(1), tone=GOLD)
    inner = plate(.8)
    area = lay(im, inner, tone=((125, 69, 184), (84, 42, 132), (170, 118, 222)))
    for x, y in cells(poly((5, 30), (36, 3), (45, 9), (12, 39))) & area:
        im.putpixel((x, y), CREAM[0] + (255,))
    ball(im, 24, 22, 8)


def hammers(im):
    """黒鉄大隊。交差した2本の槌。"""
    lay(im, poly(*around(8, 23.5, math.pi / 8)), tone=((242, 122, 31), (176, 78, 14), (255, 176, 96)))
    lay(im, poly(*around(8, 19.2, math.pi / 8)), tone=((62, 64, 74), (38, 40, 48), (96, 98, 112)))
    for side in (-1, 1):
        def at(x, y):
            return 24 + side * x, y
        lay(im, bar(at(-10, 36), at(8, 15), 1.7, 1.7), tone=WOOD)
        lay(im, bar(at(2.5, 9.5), at(14, 19.5), 4.2, 4.2), tone=STEEL)


def crown(im):
    """帝国選抜隊。冠と球。菊・桐・日の丸に見える形は使わない。"""
    lay(im, poly((24, .5), (47, 24), (24, 47.5), (1, 24)), tone=GOLD)
    lay(im, poly((24, 6), (41.5, 24), (24, 42), (6.5, 24)), tone=((186, 28, 84), (126, 14, 56), (228, 84, 130)))
    lay(im, poly((12, 14), (18.5, 19.5), (24, 9.5), (29.5, 19.5), (36, 14), (34, 27), (14, 27)), tone=GOLD)
    for x, y in ((12.5, 14), (24, 9.5), (35.5, 14)):
        lay(im, oval(x, y, 1.8), tone=WHITE)
    ball(im, 24, 31.5, 6.2)


def planet(im):
    """海王団。輪のある海王星と、下の波。"""
    sea = ((15, 143, 163), (9, 96, 114), (111, 230, 238))
    lay(im, oval(24, 24, 22), tone=sea)
    ground = lay(im, oval(24, 24, 18.5), tone=((37, 48, 78), (22, 29, 52), (67, 82, 124)))
    for x, y in ((13, 15), (33, 11), (37, 27), (18, 10)):     # 星
        im.putpixel((x, y), WHITE[0] + (255,))
    ring = lambda k: poly(*[(24 + math.cos(t) * 16 * k * .94 + math.sin(t) * 4.6 * k * .34, 21 - math.cos(t) * 16 * k * .34 + math.sin(t) * 4.6 * k * .94) for t in (math.tau * i / 60 for i in range(60))])
    band = cells(ring(1)) - cells(ring(.74))
    lay(im, oval(24, 21, 9), tone=((58, 132, 214), (34, 84, 158), (128, 190, 244)))
    behind = {(x, y) for x, y in band if math.hypot(x + .5 - 24, y + .5 - 21) < 9 and (y + .5 - 21) + (x + .5 - 24) * .36 < 0}     # 星の後ろに隠れる分
    for x, y in grow(band - behind) - band:
        im.putpixel((x, y), INK + (255,))
    for x, y in band - behind:
        im.putpixel((x, y), CREAM[0] + (255,))
    wave = cells(poly((4, 48), (4, 33), (9, 36), (14, 33), (19, 36), (24, 33), (29, 36), (34, 33), (39, 36), (44, 33), (44, 48))) & ground
    for x, y in wave:
        im.putpixel((x, y), (sea[0] if (x, y - 1) in wave else WHITE[0]) + (255,))


def embers(im):
    """灰燼特攻飛行隊。灰の中から立つ炎と、左右へ広げた翼。真ん中に球。"""
    lay(im, oval(24, 24, 21.5), tone=((214, 206, 192), (158, 148, 138), (244, 238, 226)))
    lay(im, oval(24, 24, 18.6), tone=((92, 52, 36), (60, 32, 26), (126, 76, 50)))
    for side in (1, -1):
        at = lambda x, y: (24 + side * x, y)
        for reach, top, bottom in ((15, 33, 36.5), (18.5, 28.5, 33), (22.5, 23, 28.5)):     # 羽は、上ほど長い
            lay(im, poly(at(3, bottom - 5), at(reach, top - 4), at(reach - 2.5, top + 1), at(4, bottom + 1)), tone=CREAM)
    lay(im, poly((24, 2), (29, 10), (31, 8.5), (35, 19), (33, 30), (24, 36), (15, 30), (13, 19), (17, 11), (20, 14)), tone=((226, 88, 30), (164, 48, 20), (255, 142, 60)))
    lay(im, poly((25, 11), (29, 20), (29, 28), (24, 32), (19, 28), (19, 20), (22, 20)), tone=((255, 200, 84), (240, 150, 50), (255, 236, 156)), edge=False)
    ball(im, 24, 27, 6)


def jungle(im):
    """密林義勇団。3枚の大きな葉を、風車のように広げて、真ん中に球。"""
    lay(im, *(oval(x, y, 12.6) for x, y in around(6, 10.4, math.pi / 6)), tone=((214, 128, 40), (142, 78, 26), (248, 186, 96)))
    lay(im, *(oval(x, y, 10.4) for x, y in around(6, 10.2, math.pi / 6)), tone=((26, 74, 52), (14, 46, 34), (52, 110, 78)))
    for i in range(3):
        turn = math.tau * i / 3 - math.pi / 2
        at = lambda far, off: (24 + math.cos(turn) * far - math.sin(turn) * off, 24 + math.sin(turn) * far + math.cos(turn) * off)
        lay(im, poly(at(3, 0), at(7, -5), at(13, -6.6), at(18, -3.6), at(20.4, .8), at(15, 4.4), at(9, 4.6)), tone=((104, 190, 74), (52, 126, 52), (178, 232, 120)))
        for far in range(6, 18):     # 葉のすじ
            x, y = at(far, 0)
            im.putpixel((int(x), int(y)), (42, 104, 46, 255))
    ball(im, 24, 24, 5.6)


def guest(im):
    """他部隊との対戦の相手（だれの部隊でも同じ）。交差したバットと球。"""
    lay(im, poly((4, 3), (44, 3), (44, 28), (24, 46), (4, 28)), tone=CREAM)
    lay(im, poly((8, 7), (40, 7), (40, 26.5), (24, 41), (8, 26.5)), tone=((44, 84, 96), (26, 56, 66), (84, 128, 138)))
    bat(im, (11, 11), (32, 35))
    bat(im, (37, 11), (16, 35))
    ball(im, 24, 22, 6.5)


BADGES = [supply, raider, peaks, gear, shield, hammers, crown, planet, embers, jungle, guest]

# ---- 筆文字 ----
WORD_SIZE, PAD = 34, 4
GLYPHS = {
    '対': [[(2.6, .3), (2.9, 1.3)], [(.3, 2.7), (4.7, 2.3)], [(4, 2.7), (3.4, 5.8), (.4, 9.3)], [(1.3, 3.9), (3.2, 5.9), (5.3, 8.6)],
          [(6, 3.4), (9.9, 3.1)], [(8.4, .3), (8.4, 9.4), (7, 8.5)], [(6.2, 5.2), (6.6, 6)]],
    '陣': [[(.6, 1), (2.8, .8), (1.7, 3.3)], [(1.7, 3.3), (2.9, 4.6), (2.5, 6), (1.6, 5.7)], [(.6, .9), (.6, 9.8)], [(4.6, 1.5), (9.7, 1.2)],
          [(4.9, 2.9), (4.9, 6.4)], [(4.9, 2.9), (9, 2.7), (8.9, 6.4)], [(4.9, 4.6), (8.9, 4.5)], [(4.9, 6.3), (8.9, 6.2)],
          [(4, 8), (9.9, 7.7)], [(6.9, .1), (6.9, 9.9)]],
    '決': [[(.9, .8), (2.2, 1.9)], [(.3, 3.6), (1.7, 4.6)], [(.4, 9.5), (1.6, 6.9)], [(4.3, 2.6), (8.7, 2.3), (8.6, 5.1)],
          [(3.7, 5.4), (9.9, 5.1)], [(6, .2), (5.9, 5.2), (2.8, 9.7)], [(6.1, 5.4), (7.4, 7.9), (9.9, 9.6)]],
    '戦': [[(.7, .5), (1.2, 1.6)], [(2.4, .2), (2.8, 1.4)], [(4.6, .2), (3.7, 1.7)], [(.6, 2.4), (.6, 5.5)], [(.6, 2.4), (4.1, 2.2), (4.1, 5.5)],
          [(.6, 3.9), (4.1, 3.8)], [(.6, 5.4), (4.1, 5.3)], [(.1, 7.2), (4.7, 6.9)], [(2.4, 2.2), (2.4, 9.9)], [(5.7, 3.4), (9.7, 2.8)],
          [(6.6, .2), (7.2, 5.4), (9.6, 9.6), (9.9, 7.7)], [(9.3, 4.4), (7.9, 7.4), (5.6, 9.7)], [(8.3, .5), (9.5, 1.6)]],
}


def brush(d, points, thick):
    """入りが太く、抜けが細い1画。"""
    steps = [(a, b, i / 24) for a, b in zip(points, points[1:]) for i in range(24)]
    for n, ((x0, y0), (x1, y1), t) in enumerate(steps):
        r = thick * (1.15 - .6 * n / len(steps)) * FINE / 2
        x, y = (x0 + (x1 - x0) * t) * FINE, (y0 + (y1 - y0) * t) * FINE
        d.ellipse([x - r, y - r * .86, x + r, y + r * .86], fill=255)


def word(text):
    """縦に2字。黒い太い縁と、下ほど濃い金色。"""
    w, h = WORD_SIZE + PAD * 2, WORD_SIZE * 2 + PAD * 3
    ink = Image.new('L', (w * FINE, h * FINE))
    d = ImageDraw.Draw(ink)
    for i, char in enumerate(text):
        top = PAD + i * (WORD_SIZE + PAD)
        for line in GLYPHS[char]:
            brush(d, [(PAD + x * WORD_SIZE / 10, top + y * WORD_SIZE / 10) for x, y in line], 3.5 if len(GLYPHS[char]) > 8 else 4.6)
    small = ink.resize((w, h), Image.BOX)
    area = {(x, y) for y in range(h) for x in range(w) if small.getpixel((x, y)) > 120}
    im = Image.new('RGBA', (w, h))
    edge = grow(grow(area))
    for x, y in edge:
        if 0 <= x < w and 0 <= y < h:
            im.putpixel((x, y), INK + (255,))
    for x, y in area:
        low = ((y - PAD) % (WORD_SIZE + PAD)) / WORD_SIZE
        im.putpixel((x, y), ((255, 250, 226) if low < .4 else (255, 226, 128) if low < .75 else (246, 182, 60)) + (255,))
    return im


def main():
    os.makedirs(OUT, exist_ok=True)
    sheet = Image.new('RGBA', (SIZE * len(BADGES), SIZE))
    for i, draw in enumerate(BADGES):
        im = Image.new('RGBA', (SIZE, SIZE))
        draw(im)
        sheet.paste(im, (i * SIZE, 0))
    sheet.save(os.path.join(OUT, 'badges.png'), optimize=True)
    word('対陣').save(os.path.join(OUT, 'word.png'), optimize=True)
    word('決戦').save(os.path.join(OUT, 'word_final.png'), optimize=True)


if __name__ == '__main__':
    main()
