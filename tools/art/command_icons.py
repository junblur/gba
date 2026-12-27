#!/usr/bin/env python3
"""試合の「伝令・固有・交代」の絵（img/commands.png）を描く。1ドットを1pxで見せる。

使い方: python3 tools/art/command_icons.py   （描き直したら、python3 tools/stamp_images.py も実行する）
- 左から、伝令（封をした命令書）・固有（軍刀）・交代（出る人と入る人の、上下の矢印）。並びは js/ui_command.js と同じ
- 紋章や文字は描かない。大きさは1つ20×18ドット
"""
import os
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'commands.png')
SIZE = (20, 18)
COLORS = {
    '#': (43, 27, 20),
    'w': (255, 252, 240), 's': (214, 200, 164), 'l': (122, 104, 72),
    'r': (204, 56, 46), 'R': (240, 122, 98),
    'b': (226, 234, 238), 'B': (142, 156, 168),
    'g': (240, 184, 56), 'G': (180, 118, 34), 'y': (255, 232, 146),
    'n': (140, 92, 52), 'N': (96, 60, 36),
    'u': (60, 120, 168), 'U': (140, 196, 224), 'v': (38, 76, 124),
    'a': (232, 112, 44), 'A': (255, 176, 110), 'd': (176, 70, 26),
}
ORDER = {
    'denrei': [
        '....................',
        '....................',
        '.....##############.',
        '.....#wwwwwwwwwwww#.',
        '.lll.##wwwwwwwwww##.',
        '.....#s#wwwwwwww#s#.',
        '.....#ww##wwww##ww#.',
        'llll.#wwws#rr#swww#.',
        '.....#wwww#Rrr#www#.',
        '.....#wwww#rrr#www#.',
        '.lll.#www#w###w#ww#.',
        '.....#ww#wwwwwww#w#.',
        '.....#s#wwwwwwwww##.',
        '.....#ssssssssssss#.',
        '.....##############.',
        '....................',
        '....................',
        '....................',
    ],
    'unique': [
        '................###.',
        '...............#bb#.',
        '....y.........#bbB#.',
        '....y........#bbB#..',
        '..yywyy.....#bbB#...',
        '....y......#bbB#....',
        '....y.....#bbB#.....',
        '.........#bbB#......',
        '....##..#bbB#.......',
        '...#gg##bbB#........',
        '....#ggybB#.........',
        '.....#gyg#..........',
        '....#nN#gg#.........',
        '...#nNn##gg#........',
        '..#nNn#..##.........',
        '.#gGn#..............',
        '.#gg#...............',
        '..##................',
    ],
    'change': [
        '....##..............',
        '...#Uu#.............',
        '..#Uuuu#............',
        '.#Uuuuuu#...........',
        '#Uuuuuuuv#..........',
        '###Uuuv###..######..',
        '..#Uuuv#....#addd#..',
        '..#Uuuv#....#Aaad#..',
        '..#Uuuv#....#Aaad#..',
        '..#Uuuv#....#Aaad#..',
        '..#Uuuv#....#Aaad#..',
        '..#uvvv#....#Aaad#..',
        '..######..###Aaad###',
        '..........#Aaaaaaad#',
        '...........#Aaaaaa#.',
        '............#Aaaa#..',
        '.............#Aa#...',
        '..............##....',
    ],
}


def main():
    width, height = SIZE
    im = Image.new('RGBA', (width * len(ORDER), height))
    for index, (name, rows) in enumerate(ORDER.items()):
        assert len(rows) == height and all(len(row) == width for row in rows), (name, [len(row) for row in rows])
        for y, row in enumerate(rows):
            for x, dot in enumerate(row):
                if dot != '.':
                    im.putpixel((index * width + x, y), COLORS[dot] + (255,))
    im.save(OUT, optimize=True)
    print(im.size)


if __name__ == '__main__':
    main()
