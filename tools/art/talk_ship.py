#!/usr/bin/env python3
"""会話画面の奥に置く、海王団の帆船を描き、img/talk/ に書く。

使い方: python3 tools/art/talk_ship.py   （描き直したら、python3 tools/stamp_images.py も実行する）
- ship.png（帆をたたんだ姿）と ship_sail.png（帆を張った姿）: 桟橋に付いた大きな船。画面の2倍以上の長さで、全体は見えない
- ship_far.png: 沖に小さく見える船。黒い旗は、ここで見せる
どれも右向きで、左が船尾。旗は無地の黒。旗に印・文字は付けない。船底の白い粒は、話に出てくるフジツボ。
甲板の球場を作るときは、この船と色をそろえる。
"""
import os
import random

from PIL import Image, ImageDraw

from pirate_pier import DECK

OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'talk'))
SIZE, FAR_SIZE = (640, 240), (76, 54)
RAIL, STERN = 112, 84                  # 船べりと、船尾の高い所の高さ
LINE = '#15121c'
HULL, HULL_LIGHT, HULL_EDGE, HULL_DARK = '#4c5672', '#626d8c', '#8a96b4', '#343b52'
TRIM, TRIM_LIGHT = '#19a7b8', '#6fe6ee'
GOLD, GOLD_LIGHT, GLASS = '#a5742c', '#e0b25a', '#0f3f4c'
WOOD, WOOD_LIGHT = '#6b4829', '#946a3f'
SAIL, SAIL_SHADE, ROPE = '#e6ddc6', '#b9ad90', '#4a3a2c'
FLAG, FLAG_LIGHT = '#1d1a22', '#5a5464'
SHELL, SHELL_SHADE = '#eef0ea', '#a9b0b0'
MASTS = (185, 350, 500)
OUTLINE = [(8, STERN), (96, STERN), (102, RAIL), (560, RAIL), (632, 94), (606, DECK + 6), (30, DECK + 6)]
BARNACLES = ((58, 9), (64, 14), (69, 8), (127, 12), (133, 7), (138, 14), (210, 10), (217, 14), (300, 9), (308, 13), (400, 10), (470, 13), (560, 9))   # 船尾からの長さと、水面からの高さ


def rigging(d, x):
    """帆柱と、支える綱（静索）。"""
    d.rectangle([x - 5, 0, x + 5, RAIL], fill=LINE)
    d.rectangle([x - 4, 0, x + 4, RAIL], fill=WOOD)
    d.rectangle([x - 3, 0, x - 1, RAIL], fill=WOOD_LIGHT)
    for k in (-3, -2, -1, 1, 2, 3):
        d.line([(x + k * 4, 0), (x + k * 15, RAIL)], fill=ROPE, width=2)
    for y in range(8, RAIL, 9):                            # 綱の段
        down = y / RAIL
        for side in (-1, 1):
            d.line([(x + side * (4 + 11 * down), y), (x + side * (12 + 33 * down), y)], fill=ROPE)


def spread(d, x):
    """風をはらんだ帆。"""
    d.polygon([(x - 52, 0), (x + 56, 0), (x + 62, 44), (x + 54, 88), (x, 80), (x - 54, 88), (x - 46, 44)], fill=SAIL, outline=LINE)
    d.line([(x + 48, 2), (x + 54, 44), (x + 46, 82)], fill=SAIL_SHADE, width=5)
    for seam in (-22, 18):
        d.line([(x + seam, 0), (x + seam, 80)], fill=SAIL_SHADE)


def furled(d, x):
    """帆桁に巻いた帆。"""
    d.rounded_rectangle([x - 58, 4, x + 58, 16], 5, fill=SAIL, outline=LINE)
    for at in range(x - 50, x + 54, 13):
        d.line([(at, 5), (at, 15)], fill=ROPE)


def planks():
    """船体の板・青緑の線・窓・フジツボ。輪郭で切り抜く前の絵。"""
    im = Image.new('RGBA', SIZE, HULL)
    d = ImageDraw.Draw(im)
    q = random.Random(3)
    d.rectangle([0, 0, SIZE[0], RAIL + 10], fill=HULL_LIGHT)
    for y in range(RAIL + 19, DECK, 9):
        d.line([(0, y), (SIZE[0], y)], fill=HULL_DARK)
        for x in range(q.randint(0, 50), SIZE[0], 64):
            d.line([(x, y), (x, y + 9)], fill=HULL_DARK)
    d.rectangle([0, RAIL + 11, SIZE[0], RAIL + 15], fill=TRIM)
    d.line([(0, RAIL + 11), (SIZE[0], RAIL + 11)], fill=TRIM_LIGHT)
    d.rectangle([0, DECK - 16, SIZE[0], DECK], fill=HULL_DARK)
    for x, up in BARNACLES:
        d.rectangle([x, DECK - up, x + 3, DECK - up + 2], fill=SHELL)
        d.rectangle([x + 2, DECK - up + 1, x + 3, DECK - up + 2], fill=SHELL_SHADE)
    for x in range(128, 600, 48):                          # 船べりの窓
        d.rectangle([x, RAIL + 24, x + 19, RAIL + 41], fill=LINE)
        d.rectangle([x + 2, RAIL + 26, x + 17, RAIL + 39], fill=GOLD)
        d.rectangle([x + 4, RAIL + 28, x + 15, RAIL + 37], fill=GLASS)
        d.rectangle([x + 4, RAIL + 28, x + 9, RAIL + 32], fill=TRIM_LIGHT)
    for x in (24, 46, 68):                                 # 船長室の明かり
        d.rectangle([x, 92, x + 15, 107], fill=LINE)
        d.rectangle([x + 1, 93, x + 14, 106], fill=GOLD)
        d.rectangle([x + 3, 95, x + 12, 104], fill=GOLD_LIGHT)
    return im


def railing(d):
    d.rectangle([98, RAIL - 13, 556, RAIL - 10], fill=LINE)
    d.line([(98, RAIL - 12), (556, RAIL - 12)], fill=HULL_EDGE)
    for x in range(102, 556, 12):
        d.rectangle([x, RAIL - 10, x + 3, RAIL], fill=LINE)
        d.line([(x + 1, RAIL - 10), (x + 1, RAIL)], fill=HULL_EDGE)
    d.rectangle([4, STERN - 4, 100, STERN + 1], fill=LINE)
    d.rectangle([5, STERN - 3, 99, STERN - 1], fill=GOLD)
    d.line([(5, STERN - 3), (99, STERN - 3)], fill=GOLD_LIGHT)


def ship(is_sailing):
    im = Image.new('RGBA', SIZE, (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for x in MASTS:
        rigging(d, x)
        (spread if is_sailing else furled)(d, x)
    shape = Image.new('L', SIZE, 0)
    ImageDraw.Draw(shape).polygon(OUTLINE, fill=255)
    im.paste(planks(), (0, 0), shape)
    d.line(OUTLINE + [OUTLINE[0]], fill=LINE, width=2)
    railing(d)
    for x in range(30, 606, 11):                           # 水ぎわの泡
        d.line([(x, DECK - 1 - x % 2), (x + 6, DECK - 1 - x % 2)], fill='#a9d6de')
    im.paste((0, 0, 0, 0), (0, DECK, *SIZE))               # 桟橋の板から手前は、見せない
    return im


def far():
    """沖の船。"""
    im = Image.new('RGBA', FAR_SIZE, (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.line([(44, 6), (71, 27)], fill=ROPE)
    for x, top in ((23, 11), (43, 1)):
        d.rectangle([x - 1, top, x + 1, 36], fill=LINE)
    d.polygon([(42, 1), (36, 3), (30, 1), (24, 3), (24, 11), (30, 9), (36, 11), (42, 9)], fill=FLAG, outline=LINE)
    d.line([(26, 5), (30, 3), (36, 5), (41, 3)], fill=FLAG_LIGHT)
    for x, y, half, tall in ((23, 16, 8, 15), (44, 13, 11, 18)):
        d.polygon([(x - half, y), (x + half, y), (x + half + 2, y + tall // 2), (x + half, y + tall), (x, y + tall - 2), (x - half, y + tall), (x - half + 2, y + tall // 2)], fill=SAIL, outline=LINE)
        d.line([(x + half - 2, y + 2), (x + half, y + tall // 2), (x + half - 2, y + tall - 2)], fill=SAIL_SHADE)
    d.polygon([(2, 27), (14, 27), (17, 35), (60, 35), (73, 28), (64, 49), (12, 49)], fill=HULL, outline=LINE)
    d.line([(4, 29), (13, 29), (16, 37), (60, 37), (69, 32)], fill=HULL_LIGHT)
    d.line([(9, 41), (66, 41)], fill=TRIM, width=2)
    d.rectangle([13, 46, 63, 48], fill=HULL_DARK)
    for x in range(22, 58, 8):
        d.rectangle([x, 43, x + 1, 44], fill=TRIM_LIGHT)
    for x in range(8, 70, 9):
        d.line([(x, 50 + x % 2), (x + 5, 50 + x % 2)], fill='#a9d6de')
    return im


def main():
    for name, im in (('ship', ship(False)), ('ship_sail', ship(True)), ('ship_far', far())):
        im.save(os.path.join(OUT, f'{name}.png'), optimize=True)


if __name__ == '__main__':
    main()
