#!/usr/bin/env python3
"""休養の差し込み（js/bath.js）の絵を作り、img/bath/ に書く。

使い方: python3 tools/art/bath_parts.py   （作り直したら、python3 tools/stamp_images.py も実行する）
- hero.png・hirata.png: 湯につかる頭と、縁にかけた手。作者の絵の部品をドットのまま置き直す
  主人公は（正面・平田を見る・ほっこりにやり）、平田は（のんびり・熱い・飛び上がる・つかり泣き）
- drum_back.png・drum.png: ドラム缶の奥の縁と湯・手前の胴（火にかけた石と薪つき）
- fire.png: 上の段が弱い火、下の段が強い火。steam.png・splash.png・spill.png は湯気・しぶき・縁からこぼれる湯
"""
import math
import os
import random

from PIL import Image, ImageDraw

import hirata_parts
import march_parts as march
import talk_parts
from front_brush import BAYER, ramp, rgb


OUT = os.path.normpath(os.path.join(march.base.HERE, '..', '..', 'img', 'bath'))
CELL_W, CELL_H, LEFT, TOP = 96, 100, 16, 16
DRUM_W, DRUM_H = 76, 64
RIM_Y, BODY_BOTTOM = 8, 50             # 縁の真ん中の高さと、胴の下端
INK = rgb('#1c1712')
STEEL = ramp('#2c3430', '#46534b', '#647468', '#8b9b8a', '#b9c4ae')
RUST = rgb('#8a5230')
WATER = ramp('#3f7f8c', '#6cb0b4', '#b9e2dc')
WOOD = ramp('#3a2416', '#6b4829', '#946a3f')
STONE = ramp('#3a3634', '#5e5854', '#8a837a')
FIRE_W, FIRE_H = 64, 34
SKIN_HOT = (232, 84, 60)
HOT, WARM = .38, .17                  # 顔の赤み。のぼせたときと、ほんのり


def is_hand(x, y):
    """手の丸の中。垂れ布の切れ端を取りこまない。"""
    return math.hypot(x - 6.5, y - 7) < 7.6 and not (y < 3 and x > 8)


def hands_on(put, body, places):
    for left, (x, y) in zip((march.LEFT_HAND_X, march.RIGHT_HAND_X), places):
        hand = march.masked(body, lambda px, py: is_hand(px - left, py - march.HAND_TOP))
        put(hand.crop((left, march.HAND_TOP, left + march.HAND_W, march.SHOE_TOP - 1)), x, y)


def flushed(im, amount=HOT):
    """のぼせて赤くなった顔。肌の明るい所だけを赤く寄せる。"""
    out = im.copy()
    left, top, right, bottom = march.FACE_BOX
    for y in range(top, bottom):
        for x in range(left, right):
            r, g, b, a = im.getpixel((x, y))
            if a and r > 120 and r > b + 25:
                out.putpixel((x, y), tuple(int(c * (1 - amount) + h * amount) for c, h in zip((r, g, b), SKIN_HOT)) + (a,))
    return out


def soaking(images, face, flush=0):
    out = Image.new('RGBA', (CELL_W, CELL_H))
    put = lambda im, x, y: out.alpha_composite(im, (LEFT + x, TOP + y))
    head = march.head_of(images, face)
    put(flushed(head, flush) if flush else head, 0, 0)
    hands_on(put, images['base'], ((1, 46), (49, 46)))
    return out


def leaping(images, face):
    """飛び上がった全身。胴と靴は作者の絵の軍服のまま（作者の指定。体は描き足さない）。"""
    out = Image.new('RGBA', (CELL_W, CELL_H))
    put = lambda im, x, y: out.alpha_composite(im, (LEFT + x, TOP + y))
    body = images['base']
    put(march.masked(body, lambda x, y: y >= march.SHOE_TOP), 0, 0)
    put(march.masked(body, lambda x, y: march.HEAD_BOTTOM - 1 <= y < march.SHOE_TOP and 14 < x < 48 and not march.in_hand(x, y)), 0, 0)
    put(flushed(march.head_of(images, face)), 0, 0)
    hands_on(put, images['base'], ((-13, 14), (63, 14)))
    return out


def sheet_of(frames):
    sheet = Image.new('RGBA', (CELL_W * len(frames), CELL_H))
    for i, im in enumerate(frames):
        sheet.paste(im, (CELL_W * i, 0))
    return sheet


def drum_back():
    im = Image.new('RGBA', (DRUM_W, DRUM_H))
    d = ImageDraw.Draw(im)
    d.ellipse([3, 0, 72, 16], fill=INK)
    d.ellipse([5, 1, 70, 15], fill=STEEL[3])
    d.ellipse([7, 3, 68, 14], fill=STEEL[0])
    d.ellipse([8, 5, 67, 14], fill=WATER[0])
    for x0, x1, y in ((12, 24, 9), (48, 62, 8), (52, 60, 11), (14, 20, 11)):
        d.line([(x0, y), (x1, y)], fill=WATER[2] if y < 10 else WATER[1])
    return im


def edge(x):
    """手前の縁の高さ。"""
    return RIM_Y + 7 * math.sqrt(max(0, 1 - ((x - 37.5) / 34.5) ** 2))


def drum():
    im = Image.new('RGBA', (DRUM_W, DRUM_H))
    d = ImageDraw.Draw(im)
    q = random.Random(9)
    for x, top in ((4, 48), (56, 48)):                      # 台の石
        d.rounded_rectangle([x, top, x + 16, 62], 4, fill=INK)
        d.rounded_rectangle([x + 1, top + 1, x + 15, 61], 3, fill=STONE[1])
        d.line([(x + 3, top + 2), (x + 12, top + 2)], fill=STONE[2])
        d.line([(x + 3, 60), (x + 13, 60)], fill=STONE[0])
    for x in range(3, 73):
        top, bottom = edge(x), edge(x) - RIM_Y + BODY_BOTTOM - 4
        off = (x - 37.5) / 34.5
        for y in range(int(top), int(bottom) + 1):
            tone = max(0, min(3, int(2.4 - abs(off + .35) * 2.4 + BAYER[y % 4][x % 4] / 16)))
            d.point((x, y), fill=INK if x in (3, 72) else STEEL[tone])
        d.point((x, bottom), fill=INK)
        d.point((x, bottom - 1), fill=STEEL[0])
        for ring in (13, 27):                               # 胴の輪
            d.point((x, top + ring), fill=STEEL[4] if abs(off) < .8 else STEEL[2])
            d.point((x, top + ring + 1), fill=STEEL[3] if off < .5 else STEEL[1])
            d.point((x, top + ring + 2), fill=STEEL[0])
        d.point((x, top), fill=STEEL[4])
        d.point((x, top + 1), fill=STEEL[3])
        d.point((x, top + 2), fill=INK)
        if q.random() < .35:                                # 下のすすと、さび
            d.line([(x, bottom - q.randint(3, 9)), (x, bottom - 2)], fill=STEEL[0])
    for x, y, size in ((14, 24, 4), (52, 33, 6), (44, 20, 3), (24, 38, 5)):
        for _ in range(size * 3):
            d.point((x + q.randint(0, size), y + q.randint(0, size)), fill=RUST)
    return im


def flame(d, x, base, width, height, sway):
    for scale, color in ((1, (206, 62, 26)), (.72, (244, 132, 34)), (.42, (255, 222, 104))):
        w, h = width * scale / 2, height * scale
        d.polygon([(x - w, base), (x - w * .8, base - h * .4), (x + sway * scale, base - h),
                   (x + w * .8, base - h * .45), (x + w, base)], fill=color)


def fire():
    sheet = Image.new('RGBA', (FIRE_W * 3, FIRE_H * 2))
    for row, (size, spread) in enumerate(((13, 11), (29, 17))):
        for step in range(3):
            q = random.Random(row * 10 + step)
            cell = Image.new('RGBA', (FIRE_W, FIRE_H))
            d = ImageDraw.Draw(cell)
            for x in range(14, 54, 9):
                flame(d, x + q.randint(-2, 2), 31, spread, size * q.uniform(.7, 1.05), q.randint(-4, 4))
            for x0, y0, x1, y1 in ((8, 32, 46, 29), (18, 29, 56, 32)):   # 薪
                d.line([(x0, y0), (x1, y1)], fill=INK, width=5)
                d.line([(x0, y0), (x1, y1)], fill=WOOD[1], width=3)
                d.line([(x0, y0 - 1), (x1, y1 - 1)], fill=WOOD[2])
            sheet.paste(cell, (FIRE_W * step, FIRE_H * row))
    return sheet


def steam():
    im = Image.new('RGBA', (28, 20))
    d = ImageDraw.Draw(im)
    for box, alpha in (([2, 8, 16, 18], 120), ([9, 3, 23, 16], 150), ([14, 8, 26, 17], 110), ([7, 6, 18, 14], 185)):
        d.ellipse(box, fill=(244, 248, 244, alpha))
    return im


def splash():
    sheet = Image.new('RGBA', (100 * 3, 60))
    for step in range(3):
        q = random.Random(3)
        d = ImageDraw.Draw(sheet)
        for _ in range(26):
            side, speed = q.uniform(-1, 1), q.uniform(.55, 1.15)
            t = (step + 1) / 3
            x = 50 + side * 46 * t * speed + 14 * side
            y = 56 - 62 * t * speed + 40 * t * t
            r = q.choice((1, 1, 2)) if step < 2 else 1
            d.ellipse([step * 100 + x - r - 1, y - r - 1, step * 100 + x + r + 1, y + r + 1], fill=WATER[0])
            d.ellipse([step * 100 + x - r, y - r, step * 100 + x + r, y + r], fill=WATER[2])
    return sheet


def spill():
    """縁からこぼれて、胴を伝う湯。3コマで下へ伸びる。"""
    sheet = Image.new('RGBA', (DRUM_W * 3, DRUM_H))
    d = ImageDraw.Draw(sheet)
    for step in range(3):
        for x, size, width in ((13, 24, 2), (18, 13, 1), (55, 17, 1), (61, 30, 2)):
            left, top = DRUM_W * step + x, edge(x)
            bottom = top + size * (step + 1) / 3
            d.rectangle([left, top - 1, left + width, bottom], fill=WATER[1])
            d.line([(left, top - 1), (left, bottom)], fill=WATER[2])
            d.rectangle([left - 1, bottom, left + width, bottom + 2], fill=WATER[2])
    return sheet


def main():
    os.makedirs(OUT, exist_ok=True)
    hero, hirata = talk_parts.hero(), talk_parts.capped(hirata_parts.HIRATA)
    toward = {key: talk_parts.turned(im, True).transpose(Image.FLIP_LEFT_RIGHT) for key, im in hero.items()}
    pictures = {
        'hero': sheet_of([soaking(hero, 'base'), soaking(toward, 'smirk'), soaking(hero, 'smirk', WARM)]),
        'hirata': sheet_of([soaking(hirata, 'smirk'), soaking(hirata, 'shock', HOT), leaping(hirata, 'cry'), soaking(hirata, 'cry', WARM)]),
        'drum_back': drum_back(), 'drum': drum(), 'fire': fire(), 'steam': steam(), 'splash': splash(), 'spill': spill(),
    }
    for name, im in pictures.items():
        im.save(os.path.join(OUT, f'{name}.png'), optimize=True)
        print(name, im.size)


if __name__ == '__main__':
    main()
