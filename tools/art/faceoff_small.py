#!/usr/bin/env python3
"""オーダーと試合の画面に出す、小さい部隊章（24ドットと16ドット）を作り、img/faceoff/ に書く。

使い方: python3 tools/art/faceoff_small.py   （作り直したら、python3 tools/stamp_images.py も実行する）
大きい部隊章（faceoff_parts.py）を縮めるとつぶれるので、印だけを12ドット四方で描き直し、地をチームの色で塗る。
小さいと顔や動物に見えやすいので、槌とバットは1本だけにし、第一補給隊は米俵だけにする。並びは大きい部隊章と同じ
"""
import math
import os

from PIL import Image, ImageDraw

FINE = 8
MARK = 12
OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'faceoff'))
INK = (36, 26, 22)
CREAM, GOLD, SNOW = (250, 242, 218), (240, 188, 66), (250, 250, 246)
COLORS = {
    'k': INK, 'w': SNOW, 'W': (190, 206, 220), 'y': (255, 236, 156), 'g': GOLD, 'G': (174, 112, 36), 'b': (214, 156, 96), 'B': (130, 82, 46),
    'u': (92, 164, 236), 'U': (48, 104, 184), 'c': (250, 250, 246), 't': (25, 167, 184), 'o': (240, 104, 36), 'l': (122, 206, 84), 'L': (62, 142, 58),
    's': (226, 230, 236), 'S': (140, 148, 162), 'r': (200, 58, 44), 'm': (120, 156, 188), 'M': (64, 94, 128), 'n': (226, 176, 120), 'N': (168, 112, 66),
}


def around(count, radius, turn=0.0):
    return [(.5 + math.cos(math.tau * i / count + turn) * radius, .5 + math.sin(math.tau * i / count + turn) * radius) for i in range(count)]


CIRCLE = around(48, .5)
# 名前: 24ドット版の外側の形（0〜1）・縁の色・地の色（js/team_colors.js の main にそろえる）・印（形ごと描く gear と shield は None）
BADGES = {
    'supply': (CIRCLE, CREAM, (148, 128, 63), '''
............
.yyByyyBy...
yyyByyyByyy.
yyyByyyByBBy
gggBgggByyyB
yyyByyyByBBB
gggBgggByBBB
yyyByyyByyyB
gggBgggBgBBg
GGGBGGGBGGG.
.GGBGGGBG...
............'''),
    'raider': (CIRCLE, SNOW, (47, 111, 214), '''
......yyyy..
.....yyyg...
....yyyg....
...yyyg.....
..yyyyyyyy..
.yyyyyyyg...
.....yyg....
....yyg.....
....yg......
...yg.......
...g........
............'''),
    'peaks': (around(6, .52, math.pi / 6), SNOW, (62, 146, 178), '''
.....ww.....
....wwww....
....wwwW....
...wwwwWW...
...wwwwWW...
..mwmwwMWM..
..mmmwMMMM..
.mmmmmMMMMM.
.mmmmmMMMMM.
mmmmmmMMMMMM
mmmmmmMMMMMM
............'''),
    'gear': (around(8, .53, math.pi / 8), (232, 234, 238), (213, 52, 47), None),
    'shield': ([(.02, .06), (.98, .06), (.98, .5), (.82, .78), (.5, 1), (.18, .78), (.02, .5)], GOLD, (125, 69, 184), None),
    'hammers': (around(8, .53, math.pi / 8), (62, 64, 74), (242, 122, 31), '''
.....ss.....
....ssss....
...ssssSS...
..ssssSSS...
.ssssSSS....
ssssSSSbb...
sssSSS.bbb..
.sSSS...bbb.
..SS.....bbb
..........bB
............
............'''),
    'crown': ([(.5, -.04), (1.04, .5), (.5, 1.04), (-.04, .5)], GOLD, (194, 24, 91), '''
.....ww.....
w....yg....w
y...yggG...g
yg..yggG..gG
ygg.yggG.ggG
ygggyggGgggG
yggggggggggG
yggggggggggG
ygrggwwggrgG
yggggggggggG
GGGGGGGGGGGG
............'''),
    'planet': (CIRCLE, (111, 230, 238), (37, 48, 78), '''
............
...uuuu.....
..uuuuuu..ww
.uuuuuuuuww.
.uuuuuuwwU..
.uuuwwwuUU..
.wwwuuuUUU..
ww.uuUUUU...
....UUUU....
............
.cc..cc..cc.
cttcccttcctt'''),
    'embers': (CIRCLE, (216, 208, 194), (164, 83, 42), '''
.....o......
.....oo.....
...o.ooo....
c..ooyoo...c
cc.oyyyo..cc
ccoyyyyyoccc
.ccoywwyocc.
cccowwwwoccc
.ccowwwwocc.
..ccowwocc..
....oooo....
............'''),
    'jungle': (CIRCLE, (214, 128, 40), (30, 84, 58), '''
.....ll.....
....llll....
....lLll....
....lLlL....
.....LL.....
....LwwL....
.lllwwwwlll.
llLLLwwLLlll
lllL.LL.LLll
.LL......LL.
............
............'''),
    'guest': ([(0, .04), (1, .04), (1, .62), (.5, 1), (0, .62)], CREAM, (47, 111, 214), '''
.........bbb
........bbbb
.......bbbbB
......bbbbB.
.....bbbbB..
....bbbB....
...bbB..www.
..bbB..wwwrw
.bbB...wwrww
bbB....wwrwW
bB......wWW.
............'''),
}


def cells(points, size, inset=0):
    """0〜1の形を size 四方に置き、inset だけ内側へ縮めた範囲。"""
    k = (size - inset * 2) / size
    im = Image.new('L', (size * FINE, size * FINE))
    ImageDraw.Draw(im).polygon([((.5 + (x - .5) * k) * size * FINE, (.5 + (y - .5) * k) * size * FINE) for x, y in points], fill=255)
    small = im.resize((size, size), Image.BOX)
    return {(x, y) for y in range(size) for x in range(size) if small.getpixel((x, y)) > 127}


def paint(im, area, color):
    for x, y in area:
        if 0 <= x < im.width and 0 <= y < im.height:
            im.putpixel((x, y), color + (255,))


def stamp(im, mark, ox, oy):
    rows = mark.strip('\n').split('\n')
    assert len(rows) == MARK and all(len(row) == MARK for row in rows), rows
    dots = {(ox + x, oy + y): COLORS[c] for y, row in enumerate(rows) for x, c in enumerate(row) if c != '.'}
    paint(im, {(x + dx, y + dy) for x, y in dots for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))} - set(dots), INK)
    for (x, y), color in dots.items():
        im.putpixel((x, y), color + (255,))


def square(size, inset, cut):
    lo, hi = inset, size - 1 - inset
    return {(x, y) for x in range(lo, hi + 1) for y in range(lo, hi + 1) if min(x - lo, hi - x) + min(y - lo, hi - y) >= cut}


def ball(im, cx, cy, r):
    """白い球。縫い目を2本描くと目に見えるので、片側だけに描く。"""
    dots = {(x, y) for x in range(im.width) for y in range(im.height) if math.hypot(x + .5 - cx, y + .5 - cy) <= r}
    paint(im, {(x + dx, y + dy) for x, y in dots for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))}, INK)
    paint(im, dots, SNOW)
    paint(im, {(x, y) for x, y in dots if abs(math.hypot(x + .5 - (cx + r * 1.5), y + .5 - cy) - r * 1.25) < .5}, COLORS['r'])


def gear(size):
    """鉄甲連隊。大きい部隊章と同じく、外側が歯車、中が赤い輪と球。"""
    im = Image.new('RGBA', (size, size))
    c = size / 2
    half, reach = size * .1, size * .5
    def wheel(grow):
        def inside(x, y):
            dx, dy = x + .5 - c, y + .5 - c
            teeth = any(abs(dx * k - dy * j) <= half + grow and abs(dx * j + dy * k) <= reach - 1 + grow for j, k in ((1, 0), (0, 1), (.707, .707), (.707, -.707)))
            return teeth or math.hypot(dx, dy) <= reach - 2.5 + grow
        return {(x, y) for x in range(size) for y in range(size) if inside(x, y)}
    paint(im, wheel(1), INK)
    body = wheel(0)
    paint(im, body, COLORS['s'])
    paint(im, {(x, y) for x, y in body if x + y > size * 1.12}, COLORS['S'])
    paint(im, {(x, y) for x, y in body if math.hypot(x + .5 - c, y + .5 - c) <= size * .31}, BADGES['gear'][2])
    ball(im, c, c, size * .16)
    return im


def shield(size):
    """近衛独立隊。金の縁の盾と、斜めの帯と球。"""
    shape, rim, ground, _ = BADGES['shield']
    im = Image.new('RGBA', (size, size))
    paint(im, cells(shape, size, 0), INK)
    paint(im, cells(shape, size, 1), rim)
    inner = cells(shape, size, 2 if size < 20 else 3)
    paint(im, inner, ground)
    paint(im, {(x, y) for x, y in inner if abs(x + y - size * .92) <= size * .09}, CREAM)
    ball(im, size / 2, size * .46, size * .17)
    return im


WHOLE = {'gear': gear, 'shield': shield}


def small(name):
    """16ドット。地をチームの色で塗った、角の丸い四角。"""
    if name in WHOLE:
        return WHOLE[name](16)
    _, _, ground, mark = BADGES[name]
    im = Image.new('RGBA', (16, 16))
    paint(im, square(16, 0, 2), INK)
    paint(im, square(16, 1, 1), ground)
    stamp(im, mark, 2, 2)
    return im


def medium(name):
    """24ドット。大きい部隊章と同じ形の縁を付ける。"""
    if name in WHOLE:
        return WHOLE[name](24)
    shape, rim, ground, mark = BADGES[name]
    im = Image.new('RGBA', (24, 24))
    for inset, color in ((0, INK), (1, rim), (3, ground)):
        paint(im, cells(shape, 24, inset), color)
    stamp(im, mark, 6, 5 if name == 'guest' else 6)
    return im


def main():
    for size, draw in ((16, small), (24, medium)):
        sheet = Image.new('RGBA', (size * len(BADGES), size))
        for i, name in enumerate(BADGES):
            sheet.paste(draw(name), (i * size, 0))
        sheet.save(os.path.join(OUT, f'badges_{size}.png'), optimize=True)


if __name__ == '__main__':
    main()
