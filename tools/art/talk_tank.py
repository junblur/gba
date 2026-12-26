#!/usr/bin/env python3
"""会話画面の奥に置く、轟の戦車を描き、img/talk/ に書く（無事な tank.png・壊れた tank_wreck.png・板の翼を付けた tank_wing.png）。

使い方: python3 tools/art/talk_tank.py
この絵で確定（作者の指定）。左を向いた、架空の小さな戦車。国や部隊の印は付けない。
"""
import os

from PIL import Image, ImageDraw

OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'talk'))
SIZE = (124, 84)
LINE = '#3a1812'
DARK, SHADE, BODY, LIGHT, SHINE = '#4c4a24', '#6b6a34', '#8a8746', '#a9a45c', '#c8c17c'
STEEL_DARK, STEEL, STEEL_LIGHT = '#3b3634', '#5d5753', '#8d857c'
MUD, MUD_LIGHT = '#8d7a49', '#b39a5e'
SOOT, SMOKE, SMOKE_LIGHT = '#2c2624', '#6e6864', '#98918b'
WHEELS = (24, 40, 56, 72, 88)
RIVETS = ((30, 40), (44, 40), (78, 40), (92, 40), (106, 42))


def tracks(d):
    d.rounded_rectangle([8, 48, 114, 76], 13, fill=STEEL_DARK, outline=LINE)
    d.rounded_rectangle([12, 52, 110, 72], 10, fill=SOOT)
    for x in range(16, 108, 6):
        d.line([(x, 49), (x + 2, 49)], fill=STEEL_LIGHT)
        d.line([(x, 75), (x + 2, 75)], fill=STEEL)
    for x, y, r in ((14, 60, 6), (106, 60, 6), *((x, 65, 7) for x in WHEELS)):
        d.ellipse([x - r, y - r, x + r, y + r], fill=STEEL, outline=LINE)
        d.arc([x - r + 1, y - r + 1, x + r - 1, y + r - 1], 170, 290, fill=STEEL_LIGHT)
        d.ellipse([x - 2, y - 2, x + 2, y + 2], fill=DARK, outline=LINE)


def hull(d):
    d.polygon([(6, 50), (16, 36), (108, 36), (118, 48), (116, 53), (8, 53)], fill=BODY, outline=LINE)
    d.polygon([(17, 37), (107, 37), (109, 39), (15, 39)], fill=SHINE)
    d.polygon([(8, 50), (15, 41), (22, 41), (15, 50)], fill=LIGHT)
    d.rectangle([9, 50, 115, 52], fill=SHADE)
    d.rectangle([84, 42, 104, 47], fill=SHADE, outline=DARK)          # 後ろの通気口
    for x in (88, 92, 96, 100):
        d.line([(x, 43), (x, 46)], fill=DARK)
    for x, y in RIVETS:
        d.point((x, y), fill=DARK)


def turret(d, droop=0):
    d.polygon([(38, 24 + droop), (4, 25 + droop * 3), (4, 29 + droop * 3), (38, 30 + droop)], fill=STEEL, outline=LINE)
    d.line([(6, 26 + droop * 3), (37, 26 + droop)], fill=STEEL_LIGHT)
    d.rectangle([1, 23 + droop * 3, 6, 31 + droop * 3], fill=STEEL_DARK, outline=LINE)
    d.polygon([(36, 36), (38, 20), (46, 14), (76, 14), (86, 22), (88, 36)], fill=BODY, outline=LINE)
    d.polygon([(40, 21), (47, 15), (75, 15), (78, 17), (48, 18)], fill=SHINE)
    d.polygon([(38, 34), (40, 22), (46, 19), (44, 34)], fill=LIGHT)
    d.polygon([(80, 20), (85, 23), (87, 35), (79, 35)], fill=SHADE)
    d.rectangle([54, 22, 64, 25], fill=SOOT, outline=DARK)            # のぞき窓


def hatch(d, is_open):
    d.rectangle([56, 9, 74, 14], fill=LIGHT, outline=LINE)
    d.line([(58, 10), (72, 10)], fill=SHINE)
    if is_open:
        d.polygon([(74, 10), (80, 0), (83, 2), (78, 13)], fill=SHADE, outline=LINE)
        d.rectangle([58, 9, 72, 10], fill=SOOT)


def intact():
    im = Image.new('RGBA', SIZE)
    d = ImageDraw.Draw(im)
    d.ellipse([4, 71, 120, 82], fill=(58, 48, 30, 110))
    tracks(d)
    hull(d)
    turret(d)
    hatch(d, is_open=True)
    return im


def winged():
    """「空飛ぶ戦車」の、板をしばり付けて翼にした姿。"""
    wood, wood_dark, wood_light = '#b98a52', '#8a6138', '#dcb47c'
    im = Image.new('RGBA', SIZE)
    d = ImageDraw.Draw(im)
    d.polygon([(66, 24), (92, 2), (110, 2), (86, 26)], fill=wood_dark, outline=LINE)      # 奥の翼
    d.line([(76, 24), (101, 3)], fill=LINE)
    d.polygon([(104, 36), (110, 16), (120, 16), (118, 38)], fill=wood, outline=LINE)      # 尾の板
    d.line([(108, 34), (113, 17)], fill=wood_light)
    im.alpha_composite(intact())
    d.polygon([(48, 38), (78, 38), (56, 66), (18, 66)], fill=wood, outline=LINE)          # 手前の翼
    d.line([(49, 39), (20, 65)], fill=wood_light)
    for top, foot in ((58, 31), (68, 44)):
        d.line([(top, 39), (foot, 65)], fill=wood_dark)
    for x, y in ((56, 41), (66, 41), (74, 41), (26, 63), (39, 63), (51, 63)):
        d.point((x, y), fill=LINE)
    d.line([(50, 45), (72, 45)], fill='#efe2bd')                                          # しばった縄
    d.line([(33, 58), (62, 58)], fill='#efe2bd')
    return im


def smoke(d):
    for x, y, r in ((98, 32, 6), (104, 24, 7), (100, 14, 8), (108, 6, 7)):
        d.ellipse([x - r, y - r, x + r, y + r], fill=SMOKE)
        d.ellipse([x - r + 1, y - r + 1, x + r - 4, y + r - 4], fill=SMOKE_LIGHT)


def wrecked():
    im = Image.new('RGBA', SIZE)
    d = ImageDraw.Draw(im)
    smoke(d)
    tracks(d)
    hull(d)
    turret(d, droop=4)
    hatch(d, is_open=True)
    for box in ([48, 26, 58, 33], [92, 38, 106, 46], [20, 42, 30, 47]):      # すすと、へこみ
        d.ellipse(box, fill=SOOT)
    for start, end in (((66, 28), (72, 34)), ((70, 26), (67, 32)), ((34, 42), (40, 46))):
        d.line([start, end], fill=DARK)
    for x, r in ((8, 7), (24, 8), (42, 7), (60, 8), (78, 7), (96, 8), (114, 7)):
        d.ellipse([x - r, 78 - r * .7, x + r, 82], fill=MUD, outline=None)
        d.ellipse([x - r, 78 - r * .7, x + r - 3, 78], fill=MUD_LIGHT)
    return im


def main():
    os.makedirs(OUT, exist_ok=True)
    for name, im in (('tank', intact()), ('tank_wreck', wrecked()), ('tank_wing', winged())):
        im.save(os.path.join(OUT, f'{name}.png'), optimize=True)


if __name__ == '__main__':
    main()
