#!/usr/bin/env python3
"""画面の上の、体力・ツキ・食糧・士気の絵（img/hud/）を描く。1ドットを1pxで見せる。

使い方: python3 tools/art/hud_icons.py   （描き直したら、python3 tools/stamp_images.py も実行する）
- heart は左から「満・半分・空」、star は「満・空」を横に並べた1枚
- 士気は進軍喇叭。旗は、実在の国旗に見えるので使わない
"""
import os
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'hud')
COLORS = {
    '#': (58, 24, 18), 'e': (230, 216, 180), 'w': (255, 253, 244), 's': (214, 204, 186),
    'r': (226, 52, 46), 'R': (255, 150, 134), 'd': (176, 32, 34),
    'y': (244, 180, 42), 'Y': (255, 232, 146), 'o': (206, 130, 28),
    'n': (44, 58, 42), 'N': (74, 94, 66),
}
HEART = [
    '.##...##.',
    '#rr#.#rr#',
    '#rRr#rrr#',
    '#rrrrrrd#',
    '.#rrrrd#.',
    '..#rrd#..',
    '...#d#...',
    '....#....',
]
STAR = [
    '....#....',
    '...#Y#...',
    '...#y#...',
    '####y####',
    '#yYyyyyo#',
    '.#yyyyo#.',
    '..#yyo#..',
    '.#yo#yo#.',
    '.###.###.',
]
FOOD = [
    '......####......',
    '.....#wwww#.....',
    '....#wwwwww#....',
    '....#wwwwww#....',
    '...#wwwwwwws#...',
    '...#wwwwwwws#...',
    '..#wwwwwwwwws#..',
    '..#wwwwwwwwws#..',
    '.#wwwwnnnnwwws#.',
    '.#wwwnNnnnnwws#.',
    '#wwwwnNnnnnwwss#',
    '#wwwwnnnnnnwsss#',
    '#swwwnnnnnnssss#',
    '.##############.',
]
MORALE = [
    '.............##.',
    '............#Y#.',
    '..........##Yy#.',
    '.##.....##YYyy#.',
    '#YY#####YYyyyy#.',
    '#yyYYYYYyyyyyo#.',
    '.##yyyyyyyyyyo#.',
    '..#y###y#oyyyo#.',
    '..#y#..#y##ooo#.',
    '..#yy##yy#.#oo#.',
    '...#yyoo#...##..',
    '...r####r.......',
    '...rr..rr.......',
    '...d....d.......',
]
FULL = 'rRdyYo'
HALF_COLUMN = 4  # 半分のハートは、まん中の列まで色を付ける


def emptied(rows, start=0):
    return [''.join('e' if x > start and dot in FULL else dot for x, dot in enumerate(row)) for row in rows]


def save(name, *frames):
    rows = [''.join(parts) for parts in zip(*frames)]
    im = Image.new('RGBA', (len(rows[0]), len(rows)))
    im.putdata([COLORS[dot] + (255,) if dot != '.' else (0, 0, 0, 0) for row in rows for dot in row])
    im.save(os.path.join(OUT, f'{name}.png'), optimize=True)
    print(name, im.size)


def main():
    os.makedirs(OUT, exist_ok=True)
    save('heart', HEART, emptied(HEART, HALF_COLUMN), emptied(HEART, -1))
    save('star', STAR, emptied(STAR, -1))
    save('food', FOOD)
    save('morale', MORALE)


if __name__ == '__main__':
    main()
