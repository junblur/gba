#!/usr/bin/env python3
"""「見」の画面の切り替えボタン（隊員・道具袋・対戦）の絵（img/hud/tabs.png）を描く。1つ16×14ドットで、横に1列。1ドットを1pxで見せる。

使い方: python3 tools/art/tab_icons.py   （描き直したら、python3 tools/stamp_images.py も実行する）
- 並びは ICONS の順で、js/ui_roster_tabs.js の TAB_ICONS と同じにする（tests/roster-tabs.test.js が確かめる）
- 人や動物は描かず、道具で表す。認識票には、文字や番号を入れない
"""
import os
from PIL import Image
from order_icons import SIZE, draw

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'hud', 'tabs.png')
COLORS = {
    '#': (58, 24, 18), 'k': (28, 22, 30), 'b': (140, 88, 48), 'B': (190, 130, 74),
    'Y': (255, 232, 146), 'y': (244, 180, 42), 'o': (196, 128, 36),
    'C': (228, 216, 164), 'c': (184, 168, 112), 'e': (142, 124, 78),
}
ICONS = {
    'team': [
        '.....######.....',
        '....#bbbbbb#....',
        '....#b####b#....',
        '....#b#..#b#....',
        '.....#b##b#.....',
        '...###bkkb###...',
        '..#YYYykkyyyo#..',
        '.#YYyyyyyyyyyo#.',
        '.#Yyooooooooyo#.',
        '.#Yyyyyyyyyyyo#.',
        '.#Yyyooooooyyo#.',
        '..#yyyyyyyyoo#..',
        '...##oooooo##...',
        '.....######.....',
    ],
    'items': [
        '....##.##.##....',
        '...#CC#CC#cc#...',
        '....#CCcCcc#....',
        '.....#Cccc#.....',
        '....#yyyyyo#....',
        '...##CCccce##...',
        '..#CCCCccccce#..',
        '.#CCCCCccccccc#.',
        '.#CCCCccccccce#.',
        '#CCCCccccccccce#',
        '#CCCcccccccccee#',
        '#CCccccccccceee#',
        '.#cccccccceeee#.',
        '..############..',
    ],
    'versus': [
        '.##..........##.',
        '#BB#........#BB#',
        '#BBB#......#BBb#',
        '.#BBB#....#BBb#.',
        '..#BBB#..#BBb#..',
        '...#BBB##BBb#...',
        '....#BBBBBb#....',
        '.....#BBBb#.....',
        '.....#BBbb#.....',
        '....#Bb##bb#....',
        '...#Bb#..#bb#...',
        '..#Bb#....#bb#..',
        '.#bb#......#bb#.',
        '.###........###.',
    ],
}


def main():
    sheet = Image.new('RGBA', (SIZE[0] * len(ICONS), SIZE[1]))
    for index, rows in enumerate(ICONS.values()):
        sheet.paste(draw(rows, COLORS), (index * SIZE[0], 0))
    sheet.save(OUT, optimize=True)
    print('tabs', sheet.size)


if __name__ == '__main__':
    main()
