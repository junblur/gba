#!/usr/bin/env python3
"""一服の画面の絵（img/smoke/）を描く。煙草の箱9種・煙草・手・真鍮のライター・炎・火花・煙。1ドットを2pxで見せる。

使い方: python3 tools/art/smoke_parts.py   （描き直したら、python3 tools/stamp_images.py も実行する）
- 箱の図柄は、道具袋の絵（item_icons.py）と同じ架空の9種を、大きく描いたもの
- ライターは、薬莢で作った形。紋章・文字・部隊の印は入れない
- 手は、主人公の絵に合わせた、丸くて浮いた手
"""
import math
import os
import random

from PIL import Image, ImageDraw

import summer_cap
import tobacco_marks as marks
from front_brush import BAYER
from item_icons import GOLD, GOLD_LIGHT, PAPER, RED, WHITE

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'smoke')
INK = summer_cap.INK
SKIN = ((196, 120, 84), (236, 168, 122), (255, 202, 154), (255, 226, 188))      # 影 → 光
BRASS = ((84, 52, 26), (142, 98, 40), (200, 154, 66), (238, 204, 112), (255, 244, 196))
NIGHT = (38, 38, 54)


def sheet(size, *shapes):
    """形を順に重ねる。1つごとに、外側へ1ドットの輪郭線を付ける。"""
    out = Image.new('RGBA', size)
    for shape in shapes:
        layer = Image.new('RGBA', size)
        shape(ImageDraw.Draw(layer))
        solid = layer.load()
        line = Image.new('RGBA', size)
        for y in range(size[1]):
            for x in range(size[0]):
                near = ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1))
                if not solid[x, y][3] and any(0 <= i < size[0] and 0 <= j < size[1] and solid[i, j][3] for i, j in near):
                    line.putpixel((x, y), INK + (255,))
        out.alpha_composite(line)
        out.alpha_composite(layer)
    return out


# ===== 煙草の箱（46×66）。奥・煙草・手前の3枚に分け、煙草がせり上がるようにする =====
PACK_SIZE = (46, 66)
LEFT, RIGHT, TOP, BOTTOM, SIDE = 3, 42, 14, 63, 7                               # SIDE は右の側面の幅


def bat_mark(d):
    d.ellipse([9, 24, 29, 44], fill=GOLD_LIGHT)
    d.arc([9, 24, 29, 44], 20, 110, fill=GOLD)
    d.polygon([(7, 33), (13, 29), (16, 32), (17, 29), (19, 31), (21, 29), (22, 32), (25, 29), (31, 33),
               (27, 34), (25, 38), (22, 36), (19, 41), (16, 36), (13, 38), (11, 34)], fill=NIGHT)
    d.point([(18, 32), (20, 32)], fill=GOLD_LIGHT)


def laurel_mark(d):
    leaf, dark = (96, 122, 58), (66, 90, 44)
    d.line([(19, 25), (19, 45)], fill=(110, 82, 40))
    for y in (25, 30, 35, 40):
        d.polygon([(18, y + 4), (11, y + 1), (10, y - 2), (15, y - 1)], fill=leaf)
        d.polygon([(20, y + 4), (27, y + 1), (28, y - 2), (23, y - 1)], fill=dark)
        d.point([(13, y), (14, y + 1)], fill=(150, 176, 96))
    d.polygon([(14, 45), (24, 45), (26, 49), (19, 47), (12, 49)], fill=RED)


def glint_mark(d):
    d.polygon([(19, 21), (21, 32), (32, 35), (21, 38), (19, 49), (17, 38), (6, 35), (17, 32)], fill=GOLD_LIGHT)
    for x, y in ((11, 27), (27, 27), (11, 43), (27, 43)):
        d.line([(x, y), (19 + (x - 19) // 2, 35 + (y - 35) // 2)], fill=GOLD)
    d.ellipse([16, 32, 22, 38], fill=WHITE)


PACKS = {
    'bat': ((58, 104, 84), (36, 70, 62), (112, 158, 126), bat_mark),
    'homare': (PAPER, (196, 174, 130), WHITE, laurel_mark),
    'hikari': ((198, 74, 52), (146, 46, 42), (236, 130, 92), glint_mark),
    'star': (*marks.STAR, marks.star_big),
    'vane': (*marks.VANE, marks.vane_big),
    'sakura': (*marks.SAKURA, marks.sakura_big),
    'dune': (*marks.DUNE, marks.dune_big),
    'vanilla': (*marks.VANILLA, marks.vanilla_big),
    'patch': (*marks.PATCH, marks.patch_big),
}


def pack_back():
    """箱の口と、奥に並ぶ煙草。"""
    def mouth(d):
        d.rectangle([LEFT, TOP - 4, RIGHT, TOP + 6], fill=(74, 58, 50))

    def rest(d):
        for x in (LEFT + 2, LEFT + 20, LEFT + 28):
            d.rectangle([x, TOP - 2, x + 6, TOP + 6], fill=WHITE)
            d.rectangle([x + 5, TOP - 2, x + 6, TOP + 6], fill=(206, 196, 180))
            d.rectangle([x, TOP - 3, x + 6, TOP - 2], fill=(170, 118, 64))
            d.point([(x + 2, TOP - 3), (x + 4, TOP - 2)], fill=(214, 164, 100))
    return sheet(PACK_SIZE, mouth, rest)


def pack_front(face, shade, light, mark):
    def box(d):
        d.rectangle([LEFT, TOP, RIGHT, BOTTOM], fill=face)
        d.rectangle([RIGHT - SIDE + 1, TOP, RIGHT, BOTTOM], fill=shade)
        d.polygon([(LEFT + 9, TOP), (LEFT + 18, TOP), (LEFT + 16, TOP + 3), (LEFT + 13, TOP + 2), (LEFT + 11, TOP + 4)], fill=(74, 58, 50))  # やぶった口
        d.line([(LEFT, TOP), (LEFT + 8, TOP)], fill=light)
        d.line([(LEFT + 19, TOP), (RIGHT - SIDE, TOP)], fill=light)
        d.line([(LEFT, TOP), (LEFT, BOTTOM)], fill=light)
        d.rectangle([LEFT + 3, BOTTOM - 7, RIGHT - SIDE - 2, BOTTOM - 6], fill=light)
        d.rectangle([LEFT + 3, BOTTOM - 4, RIGHT - SIDE - 2, BOTTOM - 4], fill=light)
        mark(d)
    return sheet(PACK_SIZE, box)


def cigarette(is_lit=False):
    """両切りの煙草。縦に持った姿で、上が火を付ける先。"""
    def body(d):
        d.rectangle([1, 1, 7, 40], fill=WHITE)
        d.rectangle([6, 1, 7, 40], fill=(206, 196, 180))
        d.line([(2, 4), (2, 38)], fill=(255, 255, 255))
        d.rectangle([1, 1, 7, 3], fill=(255, 122, 44) if is_lit else (170, 118, 64))
        d.point([(2, 1), (4, 2), (6, 1)], fill=(255, 226, 130) if is_lit else (214, 164, 100))
        if is_lit:
            d.line([(1, 4), (7, 4)], fill=(110, 98, 92))
    return sheet((9, 42), body)


# ===== 手（38×36）。丸い手のまま、指だけを足す =====
def ball_of_skin(d, box):
    x0, y0, x1, y1 = box
    d.ellipse(box, fill=SKIN[1])
    d.ellipse([x0, y0, x1 - 3, y1 - 4], fill=SKIN[2])
    d.ellipse([x0 + 4, y0 + 3, x0 + (x1 - x0) // 2, y0 + (y1 - y0) // 3], fill=SKIN[3])


def fingers(count, x, y, length, step=7):
    """手前に回した指。上から順に重ねる。"""
    def one(i):
        top, inset = y + i * step, abs(i - 1)
        def shape(d):
            d.rounded_rectangle([x + inset, top, x + length - inset, top + step], 3, fill=SKIN[2])
            d.line([(x + inset + 2, top + step), (x + length - inset - 2, top + step)], fill=SKIN[1])
            d.line([(x + inset + 2, top + 1), (x + length // 2, top + 1)], fill=SKIN[3])
        return shape
    return [one(i) for i in range(count)]


def palm():
    """物の後ろに置く、手のひら。"""
    return sheet((40, 38), lambda d: ball_of_skin(d, [1, 1, 38, 36]))


def grip():
    """物の手前に回した3本の指。"""
    return sheet((20, 26), *fingers(3, 1, 1, 17))


def fist():
    """箱をたたく手。人差し指だけを伸ばす。"""
    def point(d):
        d.rounded_rectangle([1, 12, 20, 20], 4, fill=SKIN[2])
        d.line([(4, 20), (18, 20)], fill=SKIN[1])
        d.line([(4, 13), (13, 13)], fill=SKIN[3])
    return sheet((48, 38), lambda d: ball_of_skin(d, [12, 1, 46, 35]), point, *fingers(2, 13, 20, 14, 7))


def thumb():
    """やすりを回す親指。"""
    def shape(d):
        d.polygon([(2, 9), (4, 3), (9, 1), (13, 4), (15, 12), (15, 19), (5, 19)], fill=SKIN[2])
        d.polygon([(12, 4), (15, 12), (15, 19), (11, 19)], fill=SKIN[1])
        d.polygon([(4, 4), (8, 2), (9, 5), (5, 7)], fill=SKIN[3])
    return sheet((17, 21), shape)


# ===== ライター（30×64） =====
def brass_tube(d, x0, x1, y0, y1):
    """左から光の当たる、真鍮の筒。"""
    tones = [2, 3, 4, 3, 3, 2, 2, 2, 1, 1, 1, 0]
    for x in range(x0, x1 + 1):
        d.line([(x, y0), (x, y1)], fill=BRASS[tones[(x - x0) * len(tones) // (x1 - x0 + 1)]])


def lighter(is_open):
    def tube(d):
        brass_tube(d, 5, 20, 26, 58)
        for y in (30, 51):
            d.line([(5, y), (20, y)], fill=BRASS[1])
        d.line([(16, 36), (16, 46)], fill=BRASS[1])                                # 使いこんだ傷
        d.line([(8, 40), (10, 47)], fill=BRASS[2])

    def rim(d):
        brass_tube(d, 4, 21, 60, 62)                                              # 薬莢の底のふち

    def top(d):
        d.rectangle([6, 17, 12, 24], fill=(150, 150, 152))                        # 芯を囲む筒
        d.rectangle([6, 17, 7, 24], fill=(212, 214, 212))
        d.point([(7, 19), (10, 19), (7, 22), (10, 22)], fill=NIGHT)
        d.rectangle([8, 14, 10, 16], fill=(232, 224, 200))                        # 芯

    def wheel(d):
        d.ellipse([13, 15, 21, 23], fill=(120, 122, 130))
        for i in range(8):
            a = i * math.pi / 4
            d.point((17 + round(3.6 * math.cos(a)), 19 + round(3.6 * math.sin(a))), fill=(198, 202, 206))
        d.rectangle([16, 18, 18, 20], fill=(70, 70, 82))

    def lid(d):
        if is_open:                                                               # ちょうつがいで、右へ倒れたふた
            d.polygon([(22, 25), (28, 22), (29, 9), (25, 6), (22, 9)], fill=BRASS[2])
            d.line([(23, 10), (23, 23)], fill=BRASS[4])
            d.polygon([(27, 9), (29, 10), (28, 22), (26, 22)], fill=BRASS[1])
        else:
            brass_tube(d, 5, 20, 12, 25)
            d.rectangle([7, 10, 18, 11], fill=BRASS[3])
    parts = (tube, rim, lid, top, wheel) if is_open else (tube, rim, lid)
    return sheet((31, 64), *parts)


# ===== 炎・火花・煙 =====
FLAMES = (  # ゆらぎの3コマ。外・中・芯
    ((8, 1), (13, 11), (14, 17), (11, 23), (5, 23), (2, 17), (4, 10)),
    ((10, 2), (13, 10), (14, 18), (11, 23), (5, 23), (2, 18), (5, 11)),
    ((6, 2), (12, 11), (14, 17), (11, 23), (5, 23), (2, 17), (3, 10)),
)


def flame(points):
    im = Image.new('RGBA', (17, 26))
    d = ImageDraw.Draw(im)
    tip = points[0][0]
    shrink = lambda k, cx=8, cy=22: [(round(cx + (x - cx) * k), round(cy + (y - cy) * k)) for x, y in points]
    d.polygon(points, fill=(236, 92, 32))
    d.polygon(shrink(.76), fill=(255, 168, 48))
    d.polygon(shrink(.52), fill=(255, 238, 150))
    d.ellipse([5, 20, 11, 24], fill=(96, 140, 226))
    d.ellipse([7, 18, 9, 22], fill=(255, 252, 226))
    d.point((tip, 0), fill=(236, 92, 32))
    return im


def sparks():
    im = Image.new('RGBA', (26, 22))
    d = ImageDraw.Draw(im)
    for x, y, color in ((14, 14, 2), (11, 11, 2), (8, 9, 1), (4, 6, 0), (15, 9, 2), (16, 4, 1), (10, 5, 1), (7, 14, 1), (2, 12, 0), (20, 8, 1), (22, 3, 0), (12, 1, 0)):
        tone = ((236, 112, 40), (255, 190, 70), (255, 246, 190))[color]
        d.rectangle([x, y, x + (color > 0), y + (color > 1)], fill=tone)
    return im


def puff(size, seed):
    """ドットの煙。もくもくした丸ごとに左上を明るくし、ふちほど網目で透かす。"""
    r = random.Random(seed)
    im = Image.new('RGBA', (size, size))
    middle = size / 2 - .5
    lobes = [(middle, middle, size * .26)]
    for i in range(9):
        a = i * math.tau / 9 + r.uniform(-.25, .25)
        lobes.append((middle + math.cos(a) * size * .28, middle + math.sin(a) * size * .2, size * r.uniform(.12, .21)))
    for y in range(size):
        for x in range(size):
            inside = [(k - math.hypot(x - cx, y - cy), cx, cy, k) for cx, cy, k in lobes if math.hypot(x - cx, y - cy) < k]
            if not inside:
                continue
            depth, cx, cy, k = max(inside)
            threshold = (BAYER[y % 4][x % 4] + .5) / 16
            if depth / (size * .13) + .12 < threshold:                             # ふち
                continue
            light = ((cy - y) * .8 + (cx - x) * .6) / k + (threshold - .5) * .5
            tone = 0 if light > .3 else 1 if light > -.35 else 2
            im.putpixel((x, y), ((240, 240, 232), (216, 219, 216), (184, 190, 194))[tone] + ((225, 205, 185)[tone],))
    return im


def glow(radius, strength):
    """火の明かり。中心ほど濃く、段の境は網目でぼかす。"""
    im = Image.new('RGBA', (radius * 2, radius * 2))
    for y in range(radius * 2):
        for x in range(radius * 2):
            near = 1 - math.hypot(x - radius + .5, y - radius + .5) / radius
            step = int(max(0, near) * 5 + (BAYER[y % 4][x % 4] + .5) / 16) / 5
            im.putpixel((x, y), (255, 150, 60, round(step * strength)))
    return im


def strip(images):
    """同じ大きさの絵を、横に並べる。"""
    w, h = images[0].size
    out = Image.new('RGBA', (w * len(images), h))
    for i, im in enumerate(images):
        out.paste(im, (i * w, 0))
    return out


def centered(image, size):
    out = Image.new('RGBA', (size, size))
    out.paste(image, ((size - image.width) // 2, (size - image.height) // 2))
    return out


def small_stick():
    """主人公がくわえる煙草。会話の画面の太さに合わせる。"""
    im = Image.new('RGBA', (22, 4), INK + (255,))
    d = ImageDraw.Draw(im)
    d.rectangle([1, 1, 20, 2], fill=WHITE)
    d.rectangle([1, 1, 3, 2], fill=(255, 122, 44))
    return im


def parts():
    return {
        **{f'pack_{name}': pack_front(*colors) for name, colors in PACKS.items()},
        'pack_back': pack_back(), 'stick': cigarette(), 'stick_side': strip([cigarette(is_lit).rotate(90, expand=True) for is_lit in (False, True)]), 'stick_small': small_stick(),
        'palm': palm(), 'grip': grip(), 'fist': fist(), 'thumb': thumb(),
        'lighter': strip([lighter(False), lighter(True)]), 'flame': strip([flame(points) for points in FLAMES]), 'sparks': sparks(),
        'puff': strip([centered(puff(size, seed), 38) for size, seed in ((10, 3), (18, 4), (28, 5), (38, 8))]), 'glow': glow(74, 130), 'ember': glow(9, 210),
    }


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for file, image in parts().items():
        image.save(os.path.join(OUT, f'{file}.png'), optimize=True)
        print(file, image.size)
