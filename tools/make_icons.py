#!/usr/bin/env python3
"""ブラウザのタブと、スマホのホーム画面のアイコンを作る（配布物には含めない）。
夏帽をかぶった白球。後ろに海と密林を置く。色と線は tools/art/README.md に合わせる。
タブでは細かい絵がつぶれるので、ホーム画面用（64ドット）とタブ用（32ドット）を別々に描く。

使い方: python3 tools/make_icons.py
icons/ の画像を書き出し、index.html の読み込みに、絵の中身から作った番号（?v=…）を付ける。
"""
import re
from dataclasses import dataclass
from math import hypot, pi, sin
from pathlib import Path

from PIL import Image, ImageColor, ImageDraw

from stamp_images import version

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'icons'
INDEX = ROOT / 'index.html'
ICON_LINK = re.compile(r'(icons/icon-\d+\.png)(?:\?v=\w+)?')

rgb = ImageColor.getrgb
INK, GOLD = rgb('#3a1812'), rgb('#f5cd1d')
CLOTH_LIGHT, CLOTH, CLOTH_DARK = rgb('#bfa563'), rgb('#947f3b'), rgb('#776325')
BALL, BALL_SHADE, CAP_SHADOW, SEAM = rgb('#f7f1e0'), rgb('#d9ccb4'), rgb('#b39f8c'), rgb('#b8432f')
SKY, HORIZON = rgb('#a9dcd8'), rgb('#d3ecdc')
SEA, SEA_DEEP, FOAM, SAND = rgb('#2f97a6'), rgb('#237c90'), rgb('#7fcdc9'), rgb('#e3cd98')
LEAF_LIGHT, LEAF, LEAF_DARK = rgb('#4f8f45'), rgb('#2f6b3c'), rgb('#1d4a33')

HOME_STAR = ('....#....', '....#....', '...###...', '#########', '.#######.',
             '..#####..', '..#####..', '.###.###.', '.#.....#.')
TAB_STAR = ('...#...', '...#...', '#######', '.#####.', '..###..', '.##.##.')
DOME = 2.4                   # 帽子の山の丸み。2なら楕円で、大きいほど角ばる


@dataclass(frozen=True)
class Shape:
    """白球と夏帽の寸法（単位はドット）。左右の中心は center。"""
    center: float
    ball_y: float
    ball_r: float
    crown_w: float           # 山の幅の半分
    crown_h: float
    crown_bottom: float
    brim_top: float          # つばの上の線（中央）と、端での下がり
    brim_top_drop: float
    brim_bottom: float       # つばの下の線（中央）と、端での下がり
    brim_bottom_drop: float
    brim_w: float            # つばの幅の半分
    brim_light: float        # つばの明るい面と、暗い面の太さ
    brim_dark: float
    flap_bottom: int         # 垂れ布の下の端・外への開き・幅・下での広がり
    flap_open: float
    flap_w: float
    flap_widen: float
    seam_half: float         # 縫い目の線の太さの半分
    has_stitches: bool       # 縫い目の横の短い線を描くか
    shadow: int              # つばが白球に落とす影の長さ
    star: tuple
    star_x: int
    star_y: int

    def brim_top_at(self, x):
        return self.brim_top + self.brim_top_drop * ((x - self.center) / self.crown_w) ** 2

    def brim_bottom_at(self, x):
        return self.brim_bottom + self.brim_bottom_drop * ((x - self.center) / self.crown_w) ** 2

    def in_dome(self, x, y, dx=0.0, dy=0.0):
        """山の丸みの内側か。dx・dy（山の大きさとの比）だけ、ずらして調べられる。"""
        across = abs((x - self.center) / self.crown_w - dx)
        up = abs((y - self.crown_bottom) / self.crown_h - dy)
        return across ** DOME + up ** DOME <= 1


HOME = Shape(
    center=31.5, ball_y=38.5, ball_r=19.4, crown_w=22, crown_h=20, crown_bottom=27,
    brim_top=21, brim_top_drop=6, brim_bottom=28, brim_bottom_drop=2.5, brim_w=20, brim_light=1.6, brim_dark=1.6,
    flap_bottom=45, flap_open=5, flap_w=5, flap_widen=1.5,
    seam_half=0.55, has_stitches=True, shadow=2, star=HOME_STAR, star_x=27, star_y=10)
TAB = Shape(
    center=15.5, ball_y=18.7, ball_r=10.9, crown_w=12.6, crown_h=12, crown_bottom=13,
    brim_top=9.4, brim_top_drop=3.5, brim_bottom=13.4, brim_bottom_drop=1.5, brim_w=11.6, brim_light=1.2, brim_dark=0,
    flap_bottom=22, flap_open=1.6, flap_w=2.6, flap_widen=0.4,
    seam_half=0.5, has_stitches=False, shadow=1, star=TAB_STAR, star_x=12, star_y=3)


def paint(im, dots, color):
    for x, y in dots:
        if 0 <= x < im.width and 0 <= y < im.height:
            im.putpixel((x, y), color)


def paint_outline(im, dots):
    around = {(x + dx, y + dy) for x, y in dots for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))}
    paint(im, around - dots, INK)


def all_dots(im):
    return {(x, y) for x in range(im.width) for y in range(im.height)}


def seam_dots(ball, s):
    """左右の、内側へふくらむ縫い目。"""
    def is_seam(x, y, side):
        off = hypot(x - s.center - side * s.ball_r * 1.28, y - s.ball_y) - s.ball_r * 0.86
        is_stitch = s.has_stitches and 0 < off <= 3 and (y - int(s.ball_y)) % 4 == 0
        return abs(off) <= s.seam_half or is_stitch
    return {(x, y) for x, y in ball if is_seam(x, y, -1) or is_seam(x, y, 1)}


def draw_ball(im, s):
    r = s.ball_r
    ball = {(x, y) for x, y in all_dots(im) if (x - s.center) ** 2 + (y - s.ball_y) ** 2 <= r * r}
    shade = {(x, y) for x, y in ball if hypot(x - s.center + r * 0.28, y - s.ball_y + r * 0.3) > r * 1.06}
    seam = {(x, y) for x, y in seam_dots(ball, s) if hypot(x - s.center, y - s.ball_y) <= r - 0.3}
    shadow = {(x, y) for x, y in ball - seam if 0 < y - s.brim_bottom_at(x) <= s.shadow}
    paint_outline(im, ball)
    for dots, color in ((ball, BALL), (shade, BALL_SHADE), (seam, SEAM), (shadow, CAP_SHADOW)):
        paint(im, dots, color)


def flap_colors(im, s):
    """垂れ布のドットと色。薄い布なので、縦の折れ目だけで見せる。"""
    colors = {}
    for x, y in all_dots(im):
        if not int(s.crown_bottom) - 1 <= y <= s.flap_bottom:
            continue
        down = (y - s.crown_bottom) / (s.flap_bottom - s.crown_bottom)
        width = s.flap_w + s.flap_widen * down
        inset = s.crown_w + s.flap_open * down - abs(x - s.center)      # 外の端からの距離
        is_corner = y == s.flap_bottom and (inset < 1.2 or inset > width - 1.2)
        if not 0 <= inset < width or is_corner:
            continue
        if x < s.center:
            colors[x, y] = CLOTH_LIGHT if inset < s.flap_w * 0.55 else CLOTH
        else:
            colors[x, y] = CLOTH if inset > s.flap_w * 0.5 else CLOTH_DARK
    return colors


def brim_color(s, x, y):
    if y - s.brim_top_at(x) <= s.brim_light and x < s.center + s.crown_w * 0.4:
        return CLOTH_LIGHT
    return CLOTH_DARK if s.brim_bottom_at(x) - y < s.brim_dark else CLOTH


def draw_cap(im, s):
    flaps = flap_colors(im, s)
    crown = {(x, y) for x, y in all_dots(im) if y <= s.crown_bottom and s.in_dome(x, y)}
    light = {(x, y) for x, y in crown if x < s.center + s.crown_w * 0.35 and not s.in_dome(x, y, 0.12, 0.12)}
    dark = {(x, y) for x, y in crown if x > s.center and not s.in_dome(x, y, -0.2)}
    brim = {(x, y) for x, y in all_dots(im)
            if abs(x - s.center) <= s.brim_w and s.brim_top_at(x) < y <= s.brim_bottom_at(x)}
    star = {(s.star_x + i, s.star_y + j) for j, row in enumerate(s.star) for i, dot in enumerate(row) if dot == '#'}

    paint_outline(im, set(flaps))
    for dot, color in flaps.items():
        paint(im, {dot}, color)
    paint_outline(im, crown)
    for dots, color in ((crown, CLOTH), (light, CLOTH_LIGHT), (dark, CLOTH_DARK)):
        paint(im, dots, color)
    paint_outline(im, brim)
    for x, y in brim:
        paint(im, {(x, y)}, brim_color(s, x, y))
    paint(im, star, GOLD)


def draw_leaf(d, root, tip, width, color, vein=None):
    """付け根から先へ細くなる葉。まん中を少し上へふくらませる。"""
    steps = 60
    (x0, y0), (x1, y1) = root, tip
    length = hypot(x1 - x0, y1 - y0)
    nx, ny = -(y1 - y0) / length, (x1 - x0) / length
    if ny > 0:
        nx, ny = -nx, -ny
    near, far, middle = [], [], []
    for i in range(steps + 1):
        t = i / steps
        bend = sin(pi * t) * length * 0.14
        half = width * sin(pi * min(1, t * 0.9 + 0.1)) ** 0.8 / 2
        x, y = x0 + (x1 - x0) * t + nx * bend, y0 + (y1 - y0) * t + ny * bend
        near.append((x + nx * half, y + ny * half))
        far.append((x - nx * half, y - ny * half))
        middle.append((x, y))
    d.polygon(near + far[::-1], fill=color)
    if vein:
        d.line(middle[4:-8], fill=vein)


def draw_home():
    im = Image.new('RGB', (64, 64), SKY)
    d = ImageDraw.Draw(im)
    d.rectangle((0, 16, 63, 30), fill=HORIZON)
    d.rectangle((0, 31, 63, 63), fill=SEA)
    d.rectangle((0, 43, 63, 63), fill=SEA_DEEP)
    for x, y, w in ((0, 34, 5), (57, 36, 7), (1, 41, 4), (60, 31, 4)):      # 波
        d.line((x, y, x + w, y), fill=FOAM)
    d.ellipse((-14, 55, 77, 90), fill=FOAM)
    d.ellipse((-14, 57, 77, 92), fill=SAND)
    for root, tip, *look in (                                               # 奥の葉から手前の葉へ
            ((-3, -2), (9, 25), 7, LEAF_DARK), ((67, -2), (55, 24), 7, LEAF_DARK),
            ((-3, -2), (18, 11), 7, LEAF, LEAF_LIGHT), ((67, -2), (46, 10), 7, LEAF, LEAF_LIGHT),
            ((0, 66), (1, 42), 8, LEAF_DARK), ((64, 66), (63, 43), 8, LEAF_DARK),
            ((-2, 66), (14, 52), 8, LEAF, LEAF_LIGHT), ((66, 66), (50, 53), 8, LEAF, LEAF_LIGHT),
            ((4, 68), (23, 60), 7, LEAF_LIGHT, LEAF), ((60, 68), (41, 60), 7, LEAF_LIGHT, LEAF)):
        draw_leaf(d, root, tip, *look)
    draw_ball(im, HOME)
    draw_cap(im, HOME)
    return im


def draw_tab():
    im = Image.new('RGB', (32, 32), HORIZON)
    d = ImageDraw.Draw(im)
    d.rectangle((0, 13, 31, 31), fill=SEA)
    for x, inner_x in ((0, 9), (31, 22)):                                   # 四隅の密林
        for y, inner_y in ((0, 9), (31, 22)):
            d.polygon(((x, y), (inner_x, y), (x, inner_y)), fill=LEAF)
    draw_ball(im, TAB)
    draw_cap(im, TAB)
    return im


def main():
    home, tab = draw_home(), draw_tab()
    # 180は64の整数倍にならないので、まわりを2ドットずつ切って60ドットを3倍にする
    icons = {32: tab, 180: home.crop((2, 2, 62, 62)), 192: home, 512: home}
    OUT.mkdir(exist_ok=True)
    for size, im in icons.items():
        path = OUT / f'icon-{size}.png'
        im.resize((size, size), Image.NEAREST).save(path, optimize=True)
        print('作成:', path)
    html = INDEX.read_text(encoding='utf-8')
    INDEX.write_text(ICON_LINK.sub(lambda m: f'{m[1]}?v={version(ROOT / m[1])}', html), encoding='utf-8')


if __name__ == '__main__':
    main()
