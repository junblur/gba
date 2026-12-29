#!/usr/bin/env python3
"""賭場へ入るときの差し込み（js/descent.js）の絵を作り、img/well/ に書く。

使い方: python3 tools/art/well_parts.py   （作り直したら、python3 tools/stamp_images.py も実行する）
- shaft.png: 夜の竹やぶから井戸の底までの、縦に長い断面
- hero.png・hirata.png: 桶の縄にぶら下がる全身。横に2コマ（足が揺れる）。作者の絵の部品をドットのまま置き直す
- lantern.png・bucket.png・fox.png（目が暗い面と、赤く光る面）
- curtain.png: 最後に開く紅い幕の右半分。横に9コマ（well_curtain.py）
"""
import math
import os
import random
from types import SimpleNamespace

from PIL import Image, ImageDraw

import hirata_parts
import march_parts as march
import talk_parts
from front_brush import BAYER, mix, ramp, rgb
from item_icons import outlined
from well_curtain import curtain
from well_den import fox_mask

OUT = os.path.normpath(os.path.join(march.base.HERE, '..', '..', 'img', 'well'))
W, H = 420, 640
GROUND = 188
MID = W // 2
HALF = 92                       # 井戸の内側の、半分の幅
LINING = 20                     # 石積みの厚さ
NIGHT = ramp('#070b18', '#0d1626', '#152436', '#1f3543')
FAR = ramp('#13242c', '#1b323a')
NEAR = ramp('#1c3a30', '#2b5340', '#467655', '#6f9f6c')
STONE = ramp('#0d0b13', '#1b1722', '#2d2733', '#453c45', '#665a58', '#8a7a6c')
EARTH = ramp('#0d080a', '#1a1110', '#2a1c17', '#3d2a20')
WOOD = ramp('#24170f', '#432b1a', '#6b4829', '#946a3f')
CELL_W, CELL_H, LEFT, TOP = 96, 100, 16, 16


def stalk(d, q, x, width, tones):
    """竹を1本。節ごとに区切り、左から月の光が当たる。"""
    y = GROUND + q.randint(-4, 2)
    while y > -20:
        size = q.randint(26, 40)
        d.rectangle([x, y - size, x + width, y], fill=tones[1])
        d.line([(x, y - size), (x, y)], fill=tones[-1])
        d.line([(x + width, y - size), (x + width, y)], fill=tones[0])
        d.line([(x - 1, y), (x + width + 1, y)], fill=tones[0])
        d.line([(x, y - 1), (x + width, y - 1)], fill=tones[-1])
        y -= size


def leaves(d, q, x, y, tones):
    for _ in range(5):
        angle, size = q.uniform(.15, 1.1) * q.choice((-1, 1)), q.randint(12, 22)
        tip = (x + math.sin(angle) * size * 1.2, y + math.cos(angle) * size)
        side = (x + math.sin(angle) * size * .5 + 2, y + math.cos(angle) * size * .5 - 2)
        d.polygon([(x, y), side, tip], fill=q.choice(tones))


def surface(im, d, q):
    px = im.load()
    for y in range(GROUND):
        for x in range(W):
            level = y / GROUND * 3 + BAYER[y % 4][x % 4] / 16
            px[x, y] = NIGHT[min(3, int(level))]
    d.ellipse([146, 14, 172, 40], fill=rgb('#c9c4a0'))
    d.ellipse([153, 10, 179, 36], fill=NIGHT[0])
    for x in range(-6, W, 13):
        stalk(d, q, x + q.randint(-3, 3), 3, [FAR[0], FAR[1], FAR[1]])
    for y in range(GROUND - 60, GROUND):           # 足元の霧
        for x in range(W):
            if (y - GROUND + 60) / 60 * .5 > BAYER[y % 4][x % 4] / 16 + .12 * math.sin(x / 23):
                px[x, y] = mix(px[x, y], rgb('#5d7f86'), .3)
    for x in (4, 28, 47, 74, 96, 318, 336, 362, 384, 408):
        stalk(d, q, x, q.choice((6, 7, 8)), [NEAR[0], NEAR[1], NEAR[2]])
    for _ in range(46):
        x = q.choice((q.randint(0, 120), q.randint(300, W)))
        leaves(d, q, x, q.randint(-6, 110), NEAR[1:3])


def winch(d):
    """縄をかける、横木と滑車。"""
    for x in (MID - HALF - 12, MID + HALF + 4):
        d.rectangle([x, 62, x + 8, GROUND], fill=WOOD[1])
        d.line([(x, 62), (x, GROUND)], fill=WOOD[3])
        d.line([(x + 8, 62), (x + 8, GROUND)], fill=WOOD[0])
    d.rectangle([MID - HALF - 20, 54, MID + HALF + 20, 63], fill=WOOD[2])
    d.line([(MID - HALF - 20, 54), (MID + HALF + 20, 54)], fill=WOOD[3])
    d.line([(MID - HALF - 20, 63), (MID + HALF + 20, 63)], fill=WOOD[0])
    d.ellipse([MID - 9, 60, MID + 9, 78], fill=WOOD[0])
    d.ellipse([MID - 7, 62, MID + 7, 76], fill=WOOD[2])
    d.ellipse([MID - 2, 67, MID + 2, 71], fill=WOOD[0])


def underground(im, d, q):
    px = im.load()
    for y in range(GROUND, H):
        deep = (y - GROUND) / (H - GROUND)
        sag = lambda x: 9 * (1 - ((x - MID) / HALF) ** 2)
        for x in range(W):
            dither = BAYER[y % 4][x % 4] / 16
            off = abs(x - MID)
            if off > HALF + LINING:                # まわりの土
                px[x, y] = EARTH[max(0, min(3, int(2.6 - deep * 2.6 + dither)))]
            elif off > HALF:                       # 切り口の石積み
                row = (y - GROUND) // 14
                joint = (y - GROUND) % 14 < 2 or (off - HALF + row % 2 * 9) % 18 < 2
                px[x, y] = STONE[max(0, min(5, int((1 if joint else 4.4 - row * 3 % 5 * .2) - deep * 2.6 + dither)))]
            else:                                  # 奥の丸い壁
                v = y - sag(x)
                row = int(v // 15)
                # 端ほど細かく見えるようにして、筒の丸みを出す
                u = math.asin(max(-1, min(1, (x - MID) / HALF))) * 60 + row % 2 * 13
                joint = v % 15 < 1.5 or u % 26 < 1.8
                level = 3.1 - (off / HALF) ** 2 * 1.5 - deep * 2.4 + (row * 5 + int(u // 26) * 3) % 4 * .2
                px[x, y] = STONE[max(0, min(5, int(level - (1.2 if joint else 0) + dither)))]
    for _ in range(26):                            # 土の中の石
        x, y = q.choice((q.randint(0, MID - HALF - 34), q.randint(MID + HALF + 26, W))), q.randint(GROUND + 16, H - 120)
        d.ellipse([x, y, x + q.randint(5, 11), y + q.randint(4, 7)], fill=EARTH[2] if y > 380 else STONE[2])
    for side in (-1, 1):                           # 石のすき間から出た根
        for y0 in (230, 290, 372, 436):
            x, y = MID + side * HALF, y0 + side * 9
            for _ in range(q.randint(12, 24)):
                x, y = x - side * q.choice((0, 1, 1)), y + q.choice((0, 1, 1))
                d.point((x, y), fill=WOOD[1] if y0 < 330 else WOOD[0])
    for x in range(W):                             # 草の生えた地面
        if abs(x - MID) > HALF + LINING - 4:
            top = GROUND - q.randint(0, 5)
            d.line([(x, top), (x, GROUND + 3)], fill=q.choice(NEAR[:2]))
    for side in (-1, 1):                           # 井戸の縁
        a, b = sorted((MID + side * (HALF - 2), MID + side * (HALF + LINING + 5)))
        for i in range(2):
            d.rounded_rectangle([a, GROUND - 26 + i * 14, b, GROUND - 13 + i * 14], 3, fill=STONE[4], outline=STONE[0])
            d.line([(a + 3, GROUND - 25 + i * 14), (b - 3, GROUND - 25 + i * 14)], fill=STONE[5])


def shaft():
    q = random.Random(47)
    im = Image.new('RGB', (W, H))
    d = ImageDraw.Draw(im)
    surface(im, d, q)
    underground(im, d, q)
    winch(d)
    return im


def is_hand(x, y):
    """手の丸の中。垂れ布の切れ端を取りこまない。"""
    return math.hypot(x - 6.5, y - 7) < 7.6


def hanging(images, face, hands):
    """縄にぶら下がる全身。手だけを動かし、足を少しずつ揺らす。"""
    body = images['base']
    sheet = Image.new('RGBA', (CELL_W * 2, CELL_H))
    for step in range(2):
        out = Image.new('RGBA', (CELL_W, CELL_H))
        put = lambda im, x, y: out.alpha_composite(im, (LEFT + x, TOP + y))
        put(march.masked(body, lambda x, y: y >= march.SHOE_TOP and x < 32), 0, -4 * step)
        put(march.masked(body, lambda x, y: y >= march.SHOE_TOP and x >= 32), 0, -4 * (1 - step))
        put(march.masked(body, lambda x, y: march.HEAD_BOTTOM - 1 <= y < march.SHOE_TOP and 14 < x < 48 and not march.in_hand(x, y)), 0, 0)
        put(march.head_of(images, face), 0, 0)
        for left, (x, y) in zip((march.LEFT_HAND_X, march.RIGHT_HAND_X), hands):
            hand = march.masked(body, lambda px, py: is_hand(px - left, py - march.HAND_TOP))
            put(hand.crop((left, march.HAND_TOP, left + march.HAND_W, march.SHOE_TOP - 1)), x, y)
        sheet.paste(out, (CELL_W * step, 0))
    return sheet


def lantern():
    def shape(d):
        d.line([(12, 0), (12, 5)], fill=WOOD[3])
        d.rectangle([7, 5, 17, 7], fill=WOOD[1])
        d.ellipse([2, 6, 22, 30], fill=(238, 150, 62))
        d.ellipse([6, 9, 18, 28], fill=(255, 208, 116))
        d.ellipse([9, 14, 15, 25], fill=(255, 244, 200))
        for y in (12, 18, 24):
            d.line([(3, y), (21, y)], fill=(196, 104, 44))
        d.rectangle([7, 29, 17, 31], fill=WOOD[1])
    return outlined(shape)


def bucket():
    def shape(d):
        d.line([(12, 0), (3, 11)], fill=WOOD[3])
        d.line([(12, 0), (21, 11)], fill=WOOD[3])
        d.polygon([(1, 10), (23, 10), (20, 29), (4, 29)], fill=WOOD[2])
        for x in (6, 11, 16):
            d.line([(x, 11), (x + (1 if x < 12 else -1), 29)], fill=WOOD[1])
        d.line([(2, 11), (22, 11)], fill=WOOD[3])
        for y in (15, 25):
            d.line([(3, y), (21, y)], fill=STONE[4])
    return outlined(shape)


def fox():
    sheet = Image.new('RGBA', (52, 28))
    d = ImageDraw.Draw(sheet)
    for left in (0, 26):
        fox_mask(SimpleNamespace(draw=d), left + 13, 13)
        for x in (left + 5, left + 16):
            d.rectangle([x, 12, x + 5, 14], fill=(255, 42, 28, 255) if left else (22, 15, 22, 255))
            if left:
                d.line([x + 1, 13, x + 4, 13], fill=(255, 190, 150, 255))
    return sheet


def main():
    os.makedirs(OUT, exist_ok=True)
    hirata = talk_parts.capped(hirata_parts.HIRATA)
    pictures = {
        'shaft': shaft(), 'lantern': lantern(), 'bucket': bucket(), 'fox': fox(), 'curtain': curtain(),
        'hero': hanging(talk_parts.hero(), 'smirk', ((-6, 50), (56, 14))),
        'hirata': hanging(hirata, 'cry', ((-7, 12), (-5, 32))),
    }
    for name, im in pictures.items():
        im.save(os.path.join(OUT, f'{name}.png'), optimize=True)
        print(name, im.size)


if __name__ == '__main__':
    main()
