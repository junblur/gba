#!/usr/bin/env python3
"""軍医の孤島の手術の差し込み（js/surgery.js）の絵を作り、img/surgery/ に書く。

使い方: python3 tools/art/surgery_parts.py   （作り直したら、python3 tools/stamp_images.py も実行する）
- hero.png: 手術台に寝た主人公。横に FACES の順。立ち絵の頭・手・靴を、ドットのまま90度回して置き直す
- hirata.png: 廊下で待つ平田。横に HIRATA の順（試合が終わったときの差し込みと同じ作り方）
- hall.png・room.png: 廊下と手術室の壁と床。door.png・table.png・wrench.png・gear.png: 戸・手術台・博士のスパナ・歯車。thumb.png: 承諾書の拇印
血・注射器・赤い十字の印は描かない
"""
import math
import os

from PIL import Image, ImageDraw

import finish_parts as finish
import hirata_parts
import march_parts as march
import talk_parts
from ability_brush import (BROWN, BROWN_DARK, BROWN_LIGHT, CREAM, GOLD, GOLD_DARK, GOLD_LIGHT, INK, STEEL,
                           STEEL_DARK, STEEL_LIGHT, WHITE)

OUT = os.path.normpath(os.path.join(march.base.HERE, '..', '..', 'img', 'surgery'))
SCENE_W, SCENE_H, FLOOR = 240, 124, 98
FACES = ('base', 'blink', 'shock', 'kiai')
BED_W, BED_H = 86, 64
SHEET, SHEET_SHADE, SHEET_LIGHT = (222, 222, 206), (178, 184, 176), (246, 246, 234)
HOLD = ((3, -32), (-3, -32))            # 頭を抱える手
WRING = ((9, -1), (-9, -1))             # もみ手

HIRATA = (
    *(finish.pose('base', WRING, legs[1:], legs[0]) for legs in finish.WALK_LEGS),
    *(finish.pose('shock', hands, legs[1:], legs[0]) for legs, hands in zip(finish.RUN_LEGS, finish.RUN_HANDS)),
    finish.pose('shock', HOLD, rise=-2), finish.pose('cry', HOLD, rise=1, nod=2),
    finish.pose('shock', WRING),
)


def new(width, height):
    im = Image.new('RGBA', (width, height))
    return im, ImageDraw.Draw(im)


def save(im, name):
    im.save(os.path.join(OUT, f'{name}.png'), optimize=True)


def blink(head):
    """目を閉じた顔。目の行を肌で埋め、下にまぶたの線を引く。"""
    out = head.copy()
    d = ImageDraw.Draw(out)
    skin = head.getpixel((32, 38))
    for left in (18, 38):
        d.rectangle([left, 33, left + 9, 42], fill=skin)
        d.line([(left + 1, 39), (left + 8, 39)], fill=INK, width=2)
    return out


def lying(images, face):
    """頭を左にして寝る。体には掛け布をかけ、両手で布のふちをつかみ、靴だけが出る。"""
    body = images['base']
    head = blink(march.head_of(images, 'base')) if face == 'blink' else march.head_of(images, face)
    out, d = new(BED_W, BED_H)
    turned = lambda im: im.transpose(Image.ROTATE_90)
    shoes = turned(body.crop((0, march.SHOE_TOP, body.width, body.height)))
    out.alpha_composite(shoes, (BED_W - shoes.width, 2))
    d.polygon([(42, 63), (42, 21), (47, 16), (58, 14), (70, 17), (76, 24), (77, 63)], fill=INK)
    d.polygon([(43, 63), (43, 22), (48, 18), (58, 16), (69, 19), (74, 25), (75, 63)], fill=SHEET)
    d.polygon([(44, 24), (48, 19), (58, 17), (68, 20), (72, 25), (58, 22)], fill=SHEET_LIGHT)
    for x, top in ((53, 34), (62, 28), (69, 40)):
        d.line([(x, top), (x - 2, 60)], fill=SHEET_SHADE, width=2)
    d.rectangle([43, 58, 75, 63], fill=SHEET_SHADE)
    out.alpha_composite(turned(head), (0, 0))
    for x, y in ((43, 13), (44, 41)):
        out.alpha_composite(body.crop((march.LEFT_HAND_X, march.HAND_TOP, march.LEFT_HAND_X + march.HAND_W - 1, march.SHOE_TOP - 1)), (x, y))
    return out


def hall():
    """廊下。板壁と腰板と、板の床。"""
    im, d = new(SCENE_W, SCENE_H)
    d.rectangle([0, 0, SCENE_W, FLOOR], fill=(176, 146, 100))
    for x in range(0, SCENE_W, 20):
        d.line([(x, 0), (x, 60)], fill=(150, 120, 78))
        d.line([(x + 1, 0), (x + 1, 60)], fill=(196, 168, 120))
    d.rectangle([0, 60, SCENE_W, FLOOR], fill=(118, 82, 50))
    d.rectangle([0, 60, SCENE_W, 63], fill=(150, 108, 66))
    d.line([(0, 64), (SCENE_W, 64)], fill=(86, 56, 36))
    for x in range(6, SCENE_W, 28):
        d.rectangle([x, 70, x + 20, 92], outline=(92, 62, 40))
        d.line([(x + 1, 93), (x + 21, 93)], fill=(144, 104, 66))
    floor(d, (134, 98, 62), (104, 72, 46), (158, 120, 78))
    return im


def floor(d, base, dark, light):
    d.rectangle([0, FLOOR, SCENE_W, SCENE_H], fill=base)
    d.line([(0, FLOOR), (SCENE_W, FLOOR)], fill=dark, width=2)
    for y, shift in ((FLOOR + 8, 10), (FLOOR + 17, 34)):
        d.line([(0, y), (SCENE_W, y)], fill=dark)
        d.line([(0, y + 1), (SCENE_W, y + 1)], fill=light)
        for x in range(shift, SCENE_W, 52):
            d.line([(x, y - 7), (x, y)], fill=dark)


def room():
    """手術室。うす暗い鉄板の壁に、管と棚。棚には工具と歯車だけを置く。"""
    im, d = new(SCENE_W, SCENE_H)
    d.rectangle([0, 0, SCENE_W, FLOOR], fill=(56, 78, 84))
    for x in range(0, SCENE_W, 48):
        d.line([(x, 0), (x, FLOOR)], fill=(40, 56, 64))
        d.line([(x + 1, 0), (x + 1, FLOOR)], fill=(80, 106, 110))
        for y in range(6, FLOOR, 18):
            d.rectangle([x + 4, y, x + 5, y + 1], fill=(104, 130, 130))
    d.rectangle([0, 3, SCENE_W, 8], fill=(150, 104, 56))
    d.line([(0, 4), (SCENE_W, 4)], fill=(212, 164, 92))
    d.line([(0, 8), (SCENE_W, 8)], fill=(92, 60, 40))
    for x in range(22, SCENE_W, 60):
        d.rectangle([x, 1, x + 5, 10], fill=(118, 78, 46))
    floor(d, (70, 88, 90), (44, 58, 64), (96, 116, 114))
    return im


def door():
    """手術室の戸。格子の窓と取っ手だけで（丸窓は、前に立つ平田の耳に見えるので使わない）、文字は入れない。"""
    im, d = new(56, 80)
    d.rectangle([0, 0, 55, 79], fill=INK)
    d.rectangle([2, 2, 53, 79], fill=(92, 122, 112))
    d.rectangle([2, 2, 53, 4], fill=(136, 166, 150))
    d.rectangle([26, 2, 28, 79], fill=(54, 76, 74))
    for x in (6, 32):
        d.rectangle([x, 8, x + 16, 34], fill=INK)
        d.rectangle([x + 2, 10, x + 14, 32], fill=(252, 224, 140))
        d.line([(x + 8, 10), (x + 8, 32)], fill=INK)
        d.line([(x + 2, 20), (x + 14, 20)], fill=INK)
        d.rectangle([x, 60, x + 16, 76], fill=(76, 104, 98))
    d.rectangle([22, 40, 24, 50], fill=GOLD)
    d.rectangle([30, 40, 32, 50], fill=GOLD)
    return im


def table():
    """手術台。まくらと、鉄の枠と、車輪。"""
    im, d = new(112, 40)
    d.rounded_rectangle([3, 0, 34, 12], 4, fill=CREAM, outline=INK)
    d.rectangle([7, 8, 31, 10], fill=(206, 194, 164))
    d.rectangle([0, 9, 111, 18], fill=INK)
    d.rectangle([2, 11, 109, 16], fill=STEEL)
    d.line([(2, 11), (109, 11)], fill=STEEL_LIGHT)
    d.line([(2, 16), (109, 16)], fill=STEEL_DARK)
    for x in (12, 92):
        d.rectangle([x, 19, x + 6, 32], fill=INK)
        d.rectangle([x + 2, 19, x + 4, 31], fill=STEEL)
        d.ellipse([x - 1, 30, x + 8, 39], fill=INK)
        d.ellipse([x + 1, 32, x + 6, 37], fill=BROWN_LIGHT)
    d.rectangle([19, 24, 92, 27], fill=INK)
    d.line([(19, 25), (92, 25)], fill=STEEL_DARK)
    return im


def wrench():
    """博士の手袋と、振り上げたスパナ。"""
    im, d = new(24, 42)
    d.rectangle([8, 10, 15, 34], fill=INK)
    d.rectangle([10, 10, 13, 32], fill=STEEL)
    d.line([(10, 12), (10, 32)], fill=STEEL_LIGHT)
    d.polygon([(3, 0), (8, 0), (8, 6), (15, 6), (15, 0), (20, 0), (22, 6), (18, 14), (5, 14), (1, 6)], fill=INK)
    d.polygon([(4, 2), (6, 2), (6, 8), (17, 8), (17, 2), (19, 2), (20, 6), (17, 12), (6, 12), (3, 6)], fill=STEEL_LIGHT)
    d.ellipse([4, 26, 19, 41], fill=INK)
    d.ellipse([6, 28, 17, 39], fill=(118, 78, 60))
    d.line([(8, 30), (12, 29)], fill=(156, 108, 82), width=2)
    return im


GEAR, GEAR_STEPS, TEETH = 44, 4, 10


def gear(step):
    """歯車。4コマで歯1つ分まわる。"""
    im, d = new(GEAR, GEAR)
    middle = GEAR / 2 - 0.5
    turn = step / GEAR_STEPS * 2 * math.pi / TEETH
    for y in range(GEAR):
        for x in range(GEAR):
            r, a = math.hypot(x - middle, y - middle), math.atan2(y - middle, x - middle) - turn
            rim = 21 if math.cos(a * TEETH) > 0 else 17
            spoke = min(abs(math.sin(a)), abs(math.cos(a))) * r < 2.4
            if r > rim or (6 < r < 11 and not spoke):
                continue
            edge = r > rim - 1.5 or r < 2.5
            lit = (x + y) < GEAR * 0.8
            d.point((x, y), fill=INK if edge else GOLD_LIGHT if lit and r > 14 else GOLD if lit else GOLD_DARK)
    return im


def thumb():
    """承諾書に押す拇印。朱肉の色の、とぎれた指紋の線"""
    width, height = 30, 38
    im, d = new(width, height)
    for y in range(height):
        for x in range(width):
            u, v = (x - 14.5) / 14, (y - 18.5) / 18
            if u * u + v * v > 1:
                continue
            ring = math.hypot((x - 14.5) * 1.25, (y - 22) * 0.95) + math.sin(y * 0.35) * 0.8
            is_gap = (x * 7 + y * 13) % 23 == 0 or (x + y * 3) % 41 < 2
            if ring % 3.6 < 2.1 and not is_gap:
                d.point((x, y), fill=(196, 52, 36) if (x + y) % 5 else (216, 84, 62))
    return im


def strip(frames):
    width, height = frames[0].size
    sheet = Image.new('RGBA', (width * len(frames), height))
    for i, im in enumerate(frames):
        sheet.paste(im, (i * width, 0))
    return sheet


def main():
    os.makedirs(OUT, exist_ok=True)
    images = talk_parts.hero()
    save(strip([lying(images, face) for face in FACES]), 'hero')
    faced = {key: talk_parts.turned(im, True).transpose(Image.FLIP_LEFT_RIGHT) for key, im in talk_parts.capped(hirata_parts.HIRATA).items()}
    save(strip([finish.frame(faced, look) for look in HIRATA]), 'hirata')
    save(strip([gear(step) for step in range(GEAR_STEPS)]), 'gear')
    for name, draw in (('hall', hall), ('room', room), ('door', door), ('table', table), ('wrench', wrench), ('thumb', thumb)):
        save(draw(), name)


if __name__ == '__main__':
    main()
