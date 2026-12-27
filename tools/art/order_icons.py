#!/usr/bin/env python3
"""拠点の上の札（戦線・試合・経験）の絵（img/hud/orders.png）を描く。1つ16×14ドットで、横に1列。1ドットを1pxで見せる。

使い方: python3 tools/art/order_icons.py   （描き直したら、python3 tools/stamp_images.py も実行する）
- 並びは ICONS の順で、js/ui_orders.js の ORDER_ICONS と同じにする（tests/orders.test.js が確かめる）
- 人や動物は描かず、景色と道具で表す
"""
import os
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'hud', 'orders.png')
SIZE = (16, 14)
COLORS = {
    '#': (58, 24, 18), 'w': (255, 253, 244), 's': (196, 214, 226), 'g': (62, 122, 66),
    'G': (112, 176, 84), 'd': (36, 82, 52), 'b': (140, 88, 48), 'B': (190, 130, 74),
    'r': (206, 52, 44), 'y': (244, 180, 42), 'Y': (255, 232, 146), 'k': (28, 22, 30),
    't': (128, 120, 128), 'T': (172, 164, 168), 'n': (63, 116, 196), 'N': (130, 176, 232),
    'o': (222, 150, 70),
}
ICONS = {
    'north': [
        '.......##.......',
        '......#ww#......',
        '.....#wwww#.....',
        '.....#wsgg#.....',
        '....#gwggdd#....',
        '....##wwwgd#....',
        '...#wwwwwsgd#...',
        '...#wsgwggdd#...',
        '..##gggwwggd##..',
        '..#wwwwwwwsgd#..',
        '.#wwsggwwggddd#.',
        '.##############.',
        '......#bb#......',
        '...####bb####...',
    ],
    'west': [
        '...###....###...',
        '..#Gg#...#Gg#...',
        '..#Gg#.###Gg#...',
        '..####.#G####...',
        '..#Gg###g#Gg#...',
        '..#Gg#Gg##Gg#...',
        '..#Gg###.#Gg#...',
        '..####...####...',
        '###Gg#...#Gg###.',
        '#G#Gg#...#Gg#g#.',
        '.##Gg#...#Gg##..',
        '..####...####...',
        '..#Gg#...#Gg#...',
        '..####...####...',
    ],
    'south': [
        '...####..####...',
        '..#GGgg##gGGg#..',
        '.#Ggg##gg##ggg#.',
        '.#g##GggggG##g#.',
        '.##.#Gg##gGg###.',
        '...#Gg#BB#gg#...',
        '...#g##Bb##g#...',
        '...##.#Bb#.##...',
        '......#Bb#......',
        '.....#Bb#.......',
        '.....#Bb#.......',
        '....#Bb#........',
        '..####b####.....',
        '.#YYyyyyyyy####.',
    ],
    'curse': [
        '.....######.....',
        '...##TTTttt##...',
        '..#TTTTttttt#...',
        '.#TTT####tttt##.',
        '.#TT##kk##ttttt#',
        '#TT##kkkk##tttt#',
        '#TT#kkkkkk#tttt#',
        '#Tt#kkkkkk##ttt#',
        '#t##kkkkkk##ttt#',
        '#t#kkkkkkkk#ttt#',
        '#t#kkkkkkkk#ttt#',
        '#t#kkkkkkkk#ttt#',
        '#t#kkkkkkkk#ttt#',
        '################',
    ],
    'match': [
        '............###.',
        '...........#BB##',
        '..........#BBBb#',
        '.........#BBBb#.',
        '........#BBBb#..',
        '.####..#BBBb#...',
        '#wwrw##BBBb#....',
        '#wrwww#BBb#.....',
        '#wrwww#Bb#......',
        '#wwrws#b#.......',
        '.####b#b#.......',
        '...#b##.........',
        '..#bb#..........',
        '..####..........',
    ],
    'exp': [
        '............###.',
        '.########..#rr#.',
        '.#nNNNNNN##orr#.',
        '.#nwwwwww#yoo#..',
        '.#nwttttw#yy#...',
        '.#nwwwww#yy#....',
        '.#nwtttw#yy#....',
        '.#nwwww#yy#.....',
        '.#nwttw#Y#......',
        '.#nwwww##.#.....',
        '.#nwwwwwww#.....',
        '.#nnnnnnnn#.....',
        '.##########.....',
        '................',
    ],
}


def draw(rows, colors=COLORS):
    if len(rows) != SIZE[1] or any(len(row) != SIZE[0] for row in rows):
        raise ValueError('絵は、横16・縦14ドットで描いてください')
    im = Image.new('RGBA', SIZE)
    im.putdata([colors[dot] + (255,) if dot != '.' else (0, 0, 0, 0) for row in rows for dot in row])
    return im


def main():
    sheet = Image.new('RGBA', (SIZE[0] * len(ICONS), SIZE[1]))
    for index, rows in enumerate(ICONS.values()):
        sheet.paste(draw(rows), (index * SIZE[0], 0))
    sheet.save(OUT, optimize=True)
    print('orders', sheet.size)


if __name__ == '__main__':
    main()
