#!/usr/bin/env python3
"""会話画面の奥に置く、墜落した戦闘機を描き、img/talk/wreck.png に書く。

使い方: python3 tools/art/talk_wreck.py
作者の元の絵がない間の、仮の絵。頭から地面に突っ込み、尾翼が上がっている。
"""
import os

from PIL import Image, ImageDraw

OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'talk', 'wreck.png'))
SIZE = (120, 84)
LINE = '#3a2822'
SHADE, BODY, LIGHT, SHINE = '#3f5540', '#566f4e', '#70895d', '#90a673'
DIRT, DIRT_LIGHT = '#a58d57', '#c4ab70'


def draw():
    im = Image.new('RGBA', SIZE)
    d = ImageDraw.Draw(im)
    part = lambda points, fill: d.polygon(points, fill=fill, outline=LINE)
    # 地面のくぼみ
    d.ellipse([2, 66, 112, 82], fill='#8d7a49')
    d.ellipse([8, 65, 104, 78], fill='#6f5d3c')
    # 奥の翼と、胴
    part([(62, 44), (112, 58), (115, 64), (108, 66), (56, 56)], SHADE)
    part([(18, 66), (24, 54), (74, 14), (84, 10), (88, 18), (80, 28), (44, 64), (30, 72)], BODY)
    d.polygon([(25, 56), (74, 16), (83, 12), (84, 15), (32, 58)], fill=SHINE)
    d.polygon([(32, 58), (84, 15), (85, 18), (36, 61)], fill=LIGHT)
    d.polygon([(30, 70), (42, 64), (79, 28), (76, 28), (40, 60), (24, 67)], fill=SHADE)
    # 尾翼
    part([(72, 18), (70, 2), (76, 0), (92, 12), (86, 18)], LIGHT)
    d.polygon([(73, 15), (72, 3), (75, 2), (80, 8)], fill=SHINE)
    part([(78, 20), (98, 20), (102, 25), (84, 28)], BODY)
    # 風防
    part([(40, 40), (47, 33), (56, 31), (56, 37), (46, 45)], '#7fb3c4')
    d.line([(47, 34), (49, 42)], fill=LINE)
    d.line([(43, 39), (47, 35)], fill='#dff2f4')
    # 手前の翼（折れて曲がる）と、機首
    part([(38, 54), (4, 40), (0, 45), (4, 50), (34, 66)], LIGHT)
    d.line([(5, 42), (36, 55)], fill=SHINE)
    part([(12, 68), (18, 56), (27, 60), (28, 74), (18, 76)], '#4a4644')
    d.line([(17, 60), (15, 68)], fill='#8a8580', width=2)
    for start, end in (((14, 74), (4, 82)), ((22, 76), (28, 83))):
        d.line([start, end], fill=LINE, width=3)
    # 盛り上がった土と、弾のあと
    for x, y, r in ((8, 76, 5), (20, 79, 6), (34, 76, 7), (50, 78, 5), (64, 75, 6), (80, 77, 4)):
        d.ellipse([x - r, y - r * .6, x + r, y + r * .6], fill=DIRT)
        d.ellipse([x - r, y - r * .6, x + r - 2, y], fill=DIRT_LIGHT)
    for x, y in ((58, 34), (64, 30), (52, 50), (66, 22), (38, 58)):
        d.rectangle([x, y, x + 2, y + 1], fill=LINE)
    return im


if __name__ == '__main__':
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    draw().save(OUT, optimize=True)
