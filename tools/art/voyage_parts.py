#!/usr/bin/env python3
"""船で移動する差し込みと、迎えの船が来ない差し込み（js/voyage.js）の絵を作り、img/voyage/ に書く。

使い方: python3 tools/art/voyage_parts.py   （作り直したら、python3 tools/stamp_images.py も実行する）
- sea.png・wave.png: 流れる海と、船の手前の波（どちらも左右がつながる）
- ship_back.png・ship_hull.png: 貨物船の、2人より奥（船橋・煙突・帆柱）と手前（船体）。右向き。旗や国の印は付けない
- hero.png・hirata.png: 手すりから出す頭と手。wait_hero.png・wait_hirata.png: 桟橋で待つ全身
  どちらも作者の絵の部品を、ドットのまま置き直す（体は描き足さない）
- pier.png・far_ship.png: 夕暮れの桟橋と、沖を通り過ぎる船。smoke.png: 煙
"""
import math
import os
import random

from PIL import Image, ImageDraw

import bath_parts as bath
import finish_parts as finish
import hirata_parts
import march_parts as march
import talk_parts
from front_brush import BAYER, mix, ramp, rgb

OUT = os.path.normpath(os.path.join(march.base.HERE, '..', '..', 'img', 'voyage'))
INK = rgb('#1c1712')
SEA_W, BAND_H, HORIZON = 640, 156, 66
DAY_SKY = ramp('#5fa6cf', '#7fbcdc', '#a3d2e6', '#cbe6ec')
DAY_SEA = ramp('#1f5478', '#2a6a90', '#3b82a6', '#5a9fbb')
FOAM = ramp('#a9d6de', '#e6f6f4')
HULL = ramp('#1f252b', '#2f3840', '#434f58', '#64727a')
KEEL = ramp('#6a2a22', '#8f3b2c')
CABIN = ramp('#8e8672', '#c4baa0', '#e6dec6', '#fbf6e6')
WOOD = ramp('#3a2416', '#6b4829', '#946a3f', '#bd8f58')
SHIP_W, SHIP_H, RAIL, WATER = 300, 150, 88, 134
DUSK_SKY = ramp('#3f3f6e', '#6a4d80', '#a85f80', '#dc7f68', '#f6b066')
DUSK_SEA = ramp('#2c2f58', '#4a3f6c', '#7a5272')
PIER_W, DUSK_HORIZON = 480, 54


def dithered(im, top, bottom, colors):
    px = im.load()
    for y in range(top, bottom):
        t = (y - top) / (bottom - top) * (len(colors) - 1)
        for x in range(im.width):
            px[x, y] = colors[min(len(colors) - 1, int(t + BAYER[y % 4][x % 4] / 16))]


def sea():
    im = Image.new('RGB', (SEA_W, BAND_H))
    dithered(im, 0, HORIZON, DAY_SKY)
    dithered(im, HORIZON, BAND_H, DAY_SEA[::-1])
    d = ImageDraw.Draw(im)
    q = random.Random(4)
    for cx, cy, size in ((70, 34, 1.1), (250, 22, .8), (420, 38, 1.25), (570, 20, .7)):
        for color, drop, k in ((rgb('#bcdce8'), 3, 1), (rgb('#f4fbfb'), 0, .94)):
            for ox, oy, r in ((-22, 3, 9), (-9, -4, 12), (6, -7, 14), (20, 0, 10)):
                d.ellipse([cx + (ox - r * k) * size, cy + (oy - r * .6 * k) * size + drop,
                           cx + (ox + r * k) * size, cy + (oy + r * .6 * k) * size + drop], fill=color)
    d.line([(0, HORIZON), (SEA_W, HORIZON)], fill=rgb('#8fc4d4'))
    for _ in range(190):
        y = HORIZON + 3 + int((BAND_H - HORIZON - 4) * q.random() ** 1.3)
        length = 3 + (y - HORIZON) // 7 + q.randint(0, 4)
        x = q.randint(0, SEA_W - length - 1)
        d.line([(x, y), (x + length, y)], fill=FOAM[0] if q.random() < .5 else DAY_SEA[3])
    return im


def wave():
    im = Image.new('RGBA', (SEA_W, 34))
    for x in range(SEA_W):
        top = 9 + 4 * math.sin(x * math.tau / 64) + 2 * math.sin(x * math.tau / 32 + 1)
        for y in range(int(top), 34):
            depth = y - int(top)
            color = FOAM[1] if depth < 2 else FOAM[0] if depth < 3 else DAY_SEA[1 if (depth + BAYER[y % 4][x % 4] / 3) < 15 else 0]
            im.putpixel((x, y), color + (255,))
    d = ImageDraw.Draw(im)
    for x in range(6, SEA_W, 40):
        d.line([(x, 21 + x // 40 % 3 * 3), (x + 12, 21 + x // 40 % 3 * 3)], fill=DAY_SEA[3])
    return im


def framed(d, box, fill):
    d.rectangle(box, fill=INK)
    d.rectangle([box[0] + 1, box[1] + 1, box[2] - 1, box[3] - 1], fill=fill)


def ship_back():
    im = Image.new('RGBA', (SHIP_W, SHIP_H))
    d = ImageDraw.Draw(im)
    # 煙突
    framed(d, [46, 10, 67, 50], HULL[2])
    d.rectangle([47, 18, 66, 25], fill=rgb('#b8862e'))
    d.rectangle([47, 11, 51, 49], fill=HULL[3])
    d.rectangle([47, 18, 51, 25], fill=rgb('#e2b04a'))
    d.rectangle([44, 9, 69, 12], fill=INK)
    # 船橋。2階建て
    framed(d, [22, 60, 104, RAIL + 4], CABIN[2])
    framed(d, [34, 38, 94, 62], CABIN[3])
    d.rectangle([35, 57, 93, 61], fill=CABIN[1])
    framed(d, [28, 34, 100, 40], CABIN[1])
    d.line([(29, 35), (99, 35)], fill=CABIN[3])
    for x in range(40, 90, 13):
        framed(d, [x, 44, x + 9, 54], rgb('#4a86a4'))
        d.line([(x + 2, 46), (x + 4, 46)], fill=rgb('#cfeaf0'))
    for x in (30, 46, 80):
        d.ellipse([x, 68, x + 9, 77], fill=INK)
        d.ellipse([x + 2, 70, x + 7, 75], fill=rgb('#4a86a4'))
    framed(d, [61, 66, 73, RAIL + 4], WOOD[1])
    d.rectangle([23, 61, 26, RAIL + 3], fill=CABIN[3])
    # 帆柱と、荷を上げ下ろしする腕
    d.line([(222, 14), (222, RAIL)], fill=INK, width=6)
    d.line([(222, 15), (222, RAIL)], fill=WOOD[2], width=3)
    d.line([(224, 74), (262, 34)], fill=INK, width=5)
    d.line([(224, 74), (262, 34)], fill=WOOD[1], width=2)
    for x0, y0, x1, y1 in ((222, 16, 262, 34), (222, 16, 100, 38), (222, 16, 286, 72)):
        d.line([(x0, y0), (x1, y1)], fill=HULL[1])
    # 甲板の荷
    for x, y, w, h in ((228, 66, 24, 24), (204, 72, 16, 18)):
        framed(d, [x, y, x + w, y + h], WOOD[2])
        d.line([(x + 1, y + 1), (x + w - 1, y + 1)], fill=WOOD[3])
        d.line([(x + 1, y + h // 2), (x + w - 1, y + h // 2)], fill=WOOD[0])
        d.line([(x + w // 2, y + 1), (x + w // 2, y + h - 1)], fill=WOOD[1])
    return im


def deck(x):
    """船べりの高さ。船首は高く、船尾も少し高い。"""
    if x > 236:
        return RAIL - 12 - (x - 236) * .06
    return RAIL - 4 if x < 20 else RAIL


def ship_hull():
    im = Image.new('RGBA', (SHIP_W, SHIP_H))
    d = ImageDraw.Draw(im)
    for x in range(6, 294):
        top = round(deck(x))
        bottom = SHIP_H
        if x > 262:                    # 船首は、下へ行くほど細い
            bottom = top + round((294 - x) / 32 * 62)
        if x < 18:                     # 船尾の丸み
            bottom = top + 22 + (x - 6) * 5
        bottom = min(SHIP_H, bottom)
        for y in range(top, bottom):
            depth = y - top
            if depth < 1 or y >= bottom - 1 and bottom < SHIP_H or x in (6, 293):
                color = INK
            elif depth < 4:
                color = HULL[3] if depth < 2 else HULL[2]
            elif y >= WATER - 10:
                color = KEEL[1] if y == WATER - 10 or (x + y) % 5 == 0 else KEEL[0]
            elif y == WATER - 12:
                color = CABIN[2]
            else:
                color = HULL[2 if (depth + BAYER[y % 4][x % 4] / 4) < 11 else 1]
            d.point((x, y), fill=color)
    for x in range(30, 236, 34):       # 鋼板の継ぎ目と、びょう
        d.line([(x, RAIL + 5), (x, WATER - 14)], fill=HULL[0])
        for y in range(RAIL + 8, WATER - 14, 7):
            d.point((x + 2, y), fill=HULL[3])
    for x in (44, 78, 112, 146, 180, 214):
        d.ellipse([x, 102, x + 9, 111], fill=INK)
        d.ellipse([x + 2, 104, x + 7, 109], fill=rgb('#e8bd5a'))
        d.point((x + 3, 105), fill=rgb('#fff0b4'))
    d.line([(258, 84), (258, 99)], fill=HULL[3], width=2)   # いかり
    d.line([(254, 87), (262, 87)], fill=HULL[3], width=2)
    d.arc([250, 86, 266, 100], 15, 165, fill=HULL[3], width=2)
    return im


def smoke():
    im = Image.new('RGBA', (30, 22))
    d = ImageDraw.Draw(im)
    for box, color in (([1, 8, 17, 20], '#6a6a70'), ([10, 2, 25, 17], '#6a6a70'), ([15, 8, 29, 20], '#6a6a70'),
                       ([3, 7, 15, 16], '#8d8c90'), ([12, 2, 23, 13], '#a3a2a4')):
        d.ellipse(box, fill=rgb(color))
    return im


def far_ship():
    im = Image.new('RGBA', (64, 34))
    d = ImageDraw.Draw(im)
    dark, side = rgb('#33284e'), rgb('#4e3a5e')
    d.polygon([(1, 22), (62, 22), (59, 33), (9, 33)], fill=dark)
    d.line([(2, 23), (60, 23)], fill=side)
    d.rectangle([36, 13, 54, 22], fill=dark)
    d.rectangle([43, 4, 49, 14], fill=dark)
    d.line([(18, 6), (18, 22)], fill=dark, width=2)
    d.line([(18, 8), (8, 17)], fill=dark)
    for x in (39, 44, 49):
        d.rectangle([x, 16, x + 1, 17], fill=rgb('#ffd98a'))
    return im


def pier():
    im = Image.new('RGB', (PIER_W, BAND_H))
    dithered(im, 0, DUSK_HORIZON, DUSK_SKY)
    dithered(im, DUSK_HORIZON, BAND_H, DUSK_SEA[::-1])
    d = ImageDraw.Draw(im)
    q = random.Random(8)
    for cx, cy, length in ((90, 14, 50), (130, 20, 34), (330, 18, 60), (290, 27, 30), (440, 12, 34)):
        for i in range(-length, length):
            tall = 3 * (1 - (i / length) ** 2)
            d.line([(cx + i, cy - tall), (cx + i, cy + tall)], fill=rgb('#c8708a'))
            d.point((cx + i, cy + tall), fill=rgb('#ffc884'))
    d.pieslice([196, DUSK_HORIZON - 15, 226, DUSK_HORIZON + 15], 180, 360, fill=rgb('#ffe9a6'))   # 沈む日
    for y in range(DUSK_HORIZON, 118, 3):                  # 海に伸びる光
        half = 13 - (y - DUSK_HORIZON) // 9 + q.randint(-3, 3)
        d.line([(211 - half, y), (211 + half, y)], fill=rgb('#f6b066'))
    for _ in range(90):
        y = q.randint(DUSK_HORIZON + 4, 126)
        x = q.randint(0, PIER_W - 14)
        d.line([(x, y), (x + 4 + (y - DUSK_HORIZON) // 9, y)], fill=rgb('#9a6480') if q.random() < .6 else rgb('#c87c78'))
    for x in range(14, PIER_W, 78):                        # 杭
        d.rectangle([x, 116, x + 11, BAND_H], fill=INK)
        d.rectangle([x + 1, 117, x + 10, BAND_H], fill=WOOD[0])
        d.line([(x + 2, 118), (x + 2, BAND_H)], fill=WOOD[1])
        d.rectangle([x - 1, 114, x + 12, 118], fill=INK)
        d.rectangle([x, 115, x + 11, 117], fill=WOOD[2])
    d.rectangle([0, 128, PIER_W, 146], fill=INK)           # 板
    d.rectangle([0, 129, PIER_W, 141], fill=mix(WOOD[2], DUSK_SKY[2], .22))
    d.rectangle([0, 142, PIER_W, 145], fill=WOOD[0])
    d.line([(0, 129), (PIER_W, 129)], fill=WOOD[3])
    for x in range(0, PIER_W, 23):
        d.line([(x, 130), (x - 4, 141)], fill=WOOD[1])
        d.point((x + 5, 132), fill=WOOD[0])
    return im


def sheet_of(frames, width, height):
    sheet = Image.new('RGBA', (width * len(frames), height))
    for i, im in enumerate(frames):
        sheet.paste(im, (width * i, 0))
    return sheet


def at_rail(images, faces):
    """手すりから出した頭と手。右を向く。"""
    faced = {key: talk_parts.turned(im, True).transpose(Image.FLIP_LEFT_RIGHT) for key, im in images.items()}
    return sheet_of([bath.soaking(faced, face) for face in faces], bath.CELL_W, bath.CELL_H)


def waiting(images, poses):
    faced = {key: talk_parts.turned(im, True).transpose(Image.FLIP_LEFT_RIGHT) for key, im in images.items()}
    return sheet_of([finish.frame(faced, look) for look in poses], finish.CELL_W, finish.CELL_H)


UP, WAVE = ((-10, -34), (10, -34)), ((-13, -28), (13, -28))
# 主人公: 待つ・ため息。平田: 待つ・手を振る2コマ・驚く・泣いてうなだれる
WAIT_HERO = (finish.pose('base'), finish.pose('base', ((1, 4), (-1, 4)), rise=2, nod=2))
WAIT_HIRATA = (finish.pose('base'), finish.pose('kiai', UP), finish.pose('kiai', WAVE), finish.pose('shock', ((-3, -8), (4, -8))),
               finish.pose('cry', ((2, 5), (-1, 5)), rise=2, nod=4))


def main():
    os.makedirs(OUT, exist_ok=True)
    hero, hirata = talk_parts.hero(), talk_parts.capped(hirata_parts.HIRATA)
    parts = {
        'sea': sea().quantize(64, dither=Image.Dither.NONE), 'wave': wave(), 'ship_back': ship_back(), 'ship_hull': ship_hull(),
        'smoke': smoke(), 'pier': pier().quantize(64, dither=Image.Dither.NONE), 'far_ship': far_ship(),
        'hero': at_rail(hero, ('base', 'smirk')), 'hirata': at_rail(hirata, ('base', 'smirk')),
        'wait_hero': waiting(hero, WAIT_HERO), 'wait_hirata': waiting(hirata, WAIT_HIRATA),
    }
    for name, im in parts.items():
        im.save(os.path.join(OUT, f'{name}.png'), optimize=True)
        print(name, im.size)


if __name__ == '__main__':
    main()
