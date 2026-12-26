#!/usr/bin/env python3
"""「火の番」の焚き火と、「隊長には内緒で」の猫（img/talk/ の bonfire.png・cat.png）を描く。1ドットを1pxで見せる。

使い方: python3 tools/art/talk_bonfire.py   （描き直したら、python3 tools/stamp_images.py も実行する）
焚き火は5コマ。左から、ふつうの火が2コマ、大きい火が2コマ、おき火。立ち絵の表情と同じ並びなので、
会話では face の base がふつう、kiai が大きい火になる。2コマを交互に見せて、火をゆらす（style.css）。
"""
import os

from PIL import Image, ImageDraw

import summer_cap

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'talk')
INK = summer_cap.INK
RED, FIRE, LIGHT, CORE = (196, 62, 34), (236, 112, 38), (255, 196, 76), (255, 244, 190)
WOOD, WOOD_LIGHT, WOOD_DARK, CUT = (124, 80, 48), (170, 118, 72), (82, 52, 36), (222, 184, 128)
STONE, STONE_LIGHT, STONE_DARK = (132, 134, 148), (186, 190, 204), (90, 92, 110)
FUR, FUR_DARK, FUR_LIGHT, PINK = (232, 150, 72), (186, 104, 44), (255, 240, 220), (240, 150, 140)
FISH, FISH_LIGHT, FISH_DARK = (112, 146, 184), (206, 222, 236), (70, 98, 138)
SIZE = (44, 56)
GROUND = 50                            # 薪の下の端
# 炎の外側の線。(中心からの横のずれ, 薪からの高さ)
SMALL = (((-11, 0), (-12, 8), (-7, 14), (-6, 9), (-2, 24), (3, 14), (6, 18), (11, 8), (10, 0)),
         ((-10, 0), (-11, 7), (-9, 17), (-4, 11), (2, 23), (4, 13), (9, 15), (12, 6), (11, 0)))
BIG = (((-15, 0), (-17, 11), (-11, 22), (-9, 15), (-3, 41), (4, 25), (9, 31), (15, 13), (14, 0)),
       ((-14, 0), (-16, 10), (-13, 27), (-6, 19), (2, 42), (5, 23), (12, 26), (17, 11), (15, 0)))
EMBER = ((-8, 0), (-6, 4), (0, 6), (7, 4), (8, 0))


def flame(d, points):
    for scale, color in ((1, RED), (0.8, FIRE), (0.55, LIGHT), (0.3, CORE)):
        d.polygon([(22 + x * scale, GROUND - 6 - y * scale) for x, y in points], fill=color, outline=INK if scale == 1 else None)


def bonfire(points):
    im = Image.new('RGBA', SIZE)
    d = ImageDraw.Draw(im)
    for x in (4, 31):
        d.ellipse([x, GROUND - 9, x + 9, GROUND - 1], fill=STONE_DARK, outline=INK)
    flame(d, points)
    for start, end in (((6, GROUND - 8), (34, GROUND)), ((37, GROUND - 8), (9, GROUND))):
        d.line([start, end], fill=INK, width=8)
        d.line([start, end], fill=WOOD, width=5)
        d.line([(start[0], start[1] - 1), (end[0], end[1] - 1)], fill=WOOD_LIGHT)
        d.ellipse([end[0] - 3, end[1] - 4, end[0] + 3, end[1] + 3], fill=CUT, outline=INK)
        d.point((end[0], end[1]), fill=WOOD_DARK)
    for x in (0, 11, 23, 34):
        d.ellipse([x, GROUND - 3, x + 9, GROUND + 4], fill=STONE, outline=INK)
        d.line([(x + 3, GROUND - 1), (x + 5, GROUND - 1)], fill=STONE_LIGHT)
    return im


def bonfires():
    frames = [bonfire(points) for points in (*SMALL, *BIG, EMBER)]
    sheet = Image.new('RGBA', (SIZE[0] * len(frames), SIZE[1]))
    for index, frame in enumerate(frames):
        sheet.paste(frame, (index * SIZE[0], 0))
    return sheet


def cat():
    """魚を食べている、茶色いしまの猫。"""
    im = Image.new('RGBA', (42, 32))
    d = ImageDraw.Draw(im)
    d.line([(35, 24), (39, 18), (37, 10), (40, 6)], fill=INK, width=5, joint='curve')      # しっぽ
    d.line([(35, 24), (39, 18), (37, 10), (40, 6)], fill=FUR, width=3, joint='curve')
    d.ellipse([16, 12, 38, 30], fill=FUR, outline=INK)                                      # 体
    for x in (25, 29, 33):
        d.line([(x, 13), (x + 1, 18)], fill=FUR_DARK, width=2)
    for x in (18, 30):
        d.rounded_rectangle([x, 26, x + 7, 31], 2, fill=FUR_LIGHT, outline=INK)
    for points in ([(5, 11), (6, 2), (12, 7)], [(17, 7), (23, 2), (24, 11)]):               # 耳
        d.polygon(points, fill=FUR, outline=INK)
    d.ellipse([3, 6, 26, 25], fill=FUR, outline=INK)                                        # 頭
    d.ellipse([8, 16, 21, 24], fill=FUR_LIGHT)
    for x in (12, 15, 18):
        d.line([(x, 7), (x, 10)], fill=FUR_DARK)
    for x in (7, 18):                                                                       # 満足そうに閉じた目
        d.line([(x, 15), (x + 2, 13), (x + 4, 15)], fill=INK)
    d.rectangle([14, 17, 15, 18], fill=PINK)
    d.ellipse([4, 22, 20, 29], fill=FISH, outline=INK)                                      # 魚
    d.polygon([(19, 25), (25, 21), (25, 30)], fill=FISH, outline=INK)
    d.line([(8, 27), (16, 27)], fill=FISH_LIGHT)
    d.line([(10, 23), (15, 23)], fill=FISH_DARK)
    d.point((7, 25), fill=INK)
    return im


def main():
    for name, im in (('bonfire', bonfires()), ('cat', cat())):
        im.save(os.path.join(OUT, f'{name}.png'), optimize=True)
        print(name, im.size)


if __name__ == '__main__':
    main()
