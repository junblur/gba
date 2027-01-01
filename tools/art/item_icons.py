#!/usr/bin/env python3
"""道具袋に並べる、道具の絵（img/items.png）を描く。1つ32ドット四方で、横に1列。1ドットを1pxで見せる。

使い方: python3 tools/art/item_icons.py   （描き直したら、python3 tools/stamp_images.py も実行する）
- 並びは ICONS の順で、js/items.js の ITEM_DEFS と、js/item_icon.js の FOUND_THINGS を続けた順と同じにする（tests/item-icon.test.js が確かめる）
- 影と光は左上から。輪郭線は、描いた形の外側に自動で付ける
- 煙草の箱は架空の図柄。実在の銘柄・紋章・旗に見える絵は描かない
"""
import os

from PIL import Image, ImageDraw

import summer_cap
import tobacco_marks as marks
from item_shapes_gear import GEAR_SHAPES
from item_shapes_new import SHAPES
from kaii_parts import TAGS
from medal_shapes import MEDALS, draw_icon

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'items.png')
SIZE = 32
INK = summer_cap.INK
WHITE, PAPER, GRAY = (255, 252, 240), (238, 226, 196), (200, 190, 176)
RED, RED_DARK, RED_LIGHT = (204, 56, 46), (150, 34, 38), (240, 122, 98)
GOLD, GOLD_DARK, GOLD_LIGHT = (240, 184, 56), (180, 118, 34), (255, 232, 146)


def outlined(draw_shape):
    """形を描き、まわりに1ドットの輪郭線を付ける。"""
    im = Image.new('RGBA', (SIZE, SIZE))
    draw_shape(ImageDraw.Draw(im))
    out = im.copy()
    for y in range(SIZE):
        for x in range(SIZE):
            around = [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
            if not im.getpixel((x, y))[3] and any(0 <= i < SIZE and 0 <= j < SIZE and im.getpixel((i, j))[3] for i, j in around):
                out.putpixel((x, y), INK + (255,))
    return out


def dots(d, points, color):
    d.point(points, fill=color)


# ===== 煙草 =====
def pack(face, shade, light, mark):
    def shape(d):
        for x, top in ((13, 3), (18, 5)):                       # 箱から出た煙草
            d.rectangle([x, top, x + 3, 12], fill=WHITE)
            d.line([(x + 3, top), (x + 3, 12)], fill=GRAY)
            d.rectangle([x, top, x + 3, top + 1], fill=(214, 160, 92))
        d.rectangle([7, 10, 24, 29], fill=face)
        d.rectangle([22, 10, 24, 29], fill=shade)
        d.line([(7, 10), (21, 10)], fill=light)
        d.line([(7, 11), (7, 29)], fill=light)
        d.line([(8, 26), (21, 26)], fill=light)
        mark(d)
    return shape


def bat_mark(d):
    d.ellipse([10, 13, 19, 22], fill=GOLD_LIGHT)                # 月
    d.polygon([(9, 17), (12, 15), (14, 17), (15, 16), (17, 15), (20, 17), (17, 18), (15, 21), (12, 18)], fill=(34, 36, 52))
    dots(d, [(13, 15), (16, 14)], (34, 36, 52))


def laurel_mark(d):
    d.line([(14, 23), (14, 14)], fill=(110, 82, 40))
    for y in (14, 17, 20):
        d.polygon([(13, y + 2), (10, y), (10, y + 1)], fill=(96, 122, 58))
        d.polygon([(15, y + 2), (18, y), (18, y + 1)], fill=(96, 122, 58))
    d.rectangle([12, 22, 16, 23], fill=RED)


def glint_mark(d):
    d.polygon([(14, 12), (15, 17), (20, 18), (15, 19), (14, 24), (13, 19), (9, 18), (13, 17)], fill=GOLD_LIGHT)
    d.rectangle([13, 17, 15, 19], fill=WHITE)


# ===== 食べ物 =====
def onigiri(d):
    d.polygon([(14, 5), (18, 5), (22, 10), (27, 20), (28, 25), (25, 28), (6, 28), (3, 25), (4, 20), (10, 9)], fill=WHITE)
    d.polygon([(22, 12), (27, 20), (28, 25), (25, 28), (17, 28), (23, 24), (24, 19)], fill=(220, 212, 194))
    d.rectangle([11, 18, 20, 28], fill=(40, 54, 42))
    d.line([(12, 19), (12, 27)], fill=(78, 98, 70))
    dots(d, [(14, 8), (12, 12), (15, 13), (8, 19), (7, 23), (18, 10), (23, 20)], (220, 212, 194))


def ration(d):
    d.rectangle([6, 11, 25, 27], fill=(150, 156, 130))
    d.ellipse([6, 23, 25, 30], fill=(150, 156, 130))
    d.rectangle([21, 12, 25, 27], fill=(104, 110, 92))
    d.rectangle([8, 12, 10, 28], fill=(196, 202, 176))
    d.rectangle([6, 16, 25, 23], fill=PAPER)
    d.rectangle([21, 16, 25, 23], fill=(204, 186, 146))
    d.line([(10, 19), (18, 19)], fill=(146, 104, 62))
    d.line([(10, 21), (15, 21)], fill=(146, 104, 62))
    d.ellipse([6, 7, 25, 14], fill=(206, 210, 192))
    d.ellipse([8, 8, 23, 13], fill=(150, 84, 48))               # 中身
    dots(d, [(12, 10), (13, 10), (17, 11), (18, 11)], (206, 134, 80))
    d.polygon([(21, 8), (24, 9), (28, 3), (24, 2)], fill=(226, 230, 214))   # 開けたふた
    d.line([(24, 8), (27, 4)], fill=(170, 176, 156))


def fruit(d):
    d.line([(17, 8), (18, 4)], fill=(120, 80, 44), width=2)
    d.polygon([(18, 6), (22, 2), (28, 3), (25, 7), (20, 8)], fill=(92, 150, 62))
    d.line([(20, 7), (26, 4)], fill=(156, 200, 100))
    d.ellipse([5, 8, 27, 29], fill=(240, 160, 48))
    d.pieslice([5, 8, 27, 29], -40, 100, fill=(214, 96, 50))
    d.ellipse([5, 8, 22, 26], fill=(240, 160, 48))
    d.ellipse([9, 11, 14, 16], fill=(255, 214, 118))


def crop(d):
    skin, dark, light = (172, 72, 98), (122, 44, 74), (214, 122, 138)
    for shift, tip in ((0, 0), (9, 5)):
        d.polygon([(3 + shift, 14 + tip), (8 + shift, 9 + tip), (15 + shift, 10 + tip), (20 + shift, 15 + tip), (22 + shift, 22 + tip), (16 + shift, 20 + tip), (8 + shift, 19 + tip)], fill=skin)
        d.line([(9 + shift, 19 + tip), (20 + shift, 21 + tip)], fill=dark)
        d.line([(16 + shift, 20 + tip), (8 + shift, 18 + tip), (4 + shift, 15 + tip)], fill=dark)
        d.line([(8 + shift, 11 + tip), (14 + shift, 12 + tip)], fill=light)
        dots(d, [(11 + shift, 15 + tip), (12 + shift, 15 + tip), (16 + shift, 17 + tip)], dark)
        if not shift:
            d.line([(12, 21), (17, 21)], fill=INK)
    d.line([(7, 9), (6, 5), (9, 3)], fill=(92, 150, 62))
    d.polygon([(9, 2), (14, 3), (11, 6)], fill=(92, 150, 62))


def lizard(d):
    body, dark, light = (110, 154, 74), (66, 104, 54), (172, 204, 112)
    d.line([(14, 19), (19, 24), (25, 25), (29, 21), (28, 17)], fill=body, width=2)      # しっぽ
    for leg in ([(16, 10), (21, 8), (23, 5)], [(10, 11), (5, 12), (3, 9)], [(17, 18), (22, 17), (24, 14)], [(11, 19), (7, 22), (4, 20)]):
        d.line(leg, fill=dark, width=2)
    d.polygon([(11, 8), (16, 8), (18, 13), (18, 19), (15, 22), (11, 19), (10, 13)], fill=body)
    d.ellipse([9, 1, 17, 9], fill=body)
    d.line([(13, 9), (14, 19)], fill=dark)
    d.line([(11, 11), (12, 17)], fill=light)
    dots(d, [(10, 4), (16, 4)], INK)
    dots(d, [(12, 3), (13, 3)], light)


def rat(d):
    fur, dark, light, pink = (140, 128, 124), (98, 86, 88), (182, 170, 162), (232, 160, 150)
    d.line([(22, 27), (28, 27), (30, 24), (30, 13), (28, 10), (25, 10)], fill=pink)      # しっぽは、背中から離して立てる
    d.ellipse([10, 11, 26, 28], fill=fur)
    d.polygon([(2, 21), (9, 13), (16, 14), (16, 26), (7, 26)], fill=fur)
    d.chord([10, 11, 26, 28], 10, 110, fill=dark)
    d.arc([13, 13, 25, 25], 190, 280, fill=light)
    d.ellipse([10, 8, 17, 15], fill=dark)
    d.ellipse([12, 10, 16, 14], fill=pink)
    dots(d, [(7, 19), (8, 19), (7, 20), (8, 20)], INK)
    dots(d, [(7, 19)], WHITE)
    dots(d, [(2, 21), (2, 22), (3, 22)], pink)
    for x in (8, 19):
        d.rectangle([x, 27, x + 4, 28], fill=pink)


def slug(d):
    body, dark, light = (190, 166, 118), (142, 114, 80), (226, 210, 164)
    d.polygon([(2, 26), (8, 21), (15, 15), (19, 14), (22, 9), (27, 9), (29, 13), (27, 20), (25, 26), (20, 28), (4, 28)], fill=body)
    d.line([(4, 28), (24, 27)], fill=dark)
    d.line([(9, 21), (16, 16), (21, 15)], fill=light)
    d.line([(8, 24), (15, 20)], fill=dark)
    d.line([(13, 25), (19, 21)], fill=dark)
    for x, tip in ((23, 21), (27, 28)):                          # 目の柄
        d.line([(x, 9), (tip, 4)], fill=body)
        d.rectangle([tip - 1, 3, tip, 4], fill=dark)
    dots(d, [(24, 12), (25, 12)], dark)


# ===== 鬼哭島の道具（良い物と悪い物の2つずつ） =====
def ball(face, shade, light, seam):
    def shape(d):
        d.ellipse([4, 4, 27, 27], fill=shade)
        d.ellipse([4, 4, 24, 24], fill=face)
        d.ellipse([8, 7, 12, 11], fill=light)
        d.arc([-6, 4, 12, 27], -52, 52, fill=seam)
        d.arc([19, 4, 37, 27], 128, 232, fill=seam)
        for y in (9, 13, 17, 21):
            dots(d, [(13 - abs(y - 15) // 4, y), (18 + abs(y - 15) // 4, y)], seam)
    return shape


def glove(face, shade, light, spots=()):
    def shape(d):
        for box in ([5, 5, 10, 18], [10, 2, 15, 17], [15, 2, 20, 17], [20, 5, 25, 18]):     # 指
            d.rounded_rectangle(box, 2, fill=face)
        d.polygon([(5, 14), (25, 14), (26, 21), (22, 28), (10, 28), (5, 22)], fill=face)
        d.polygon([(24, 15), (29, 13), (30, 18), (27, 24), (22, 26)], fill=face)              # 親指
        d.polygon([(26, 21), (22, 28), (12, 28), (20, 25)], fill=shade)
        for x in (10, 15, 20):
            d.line([(x, 5), (x, 15)], fill=shade)
        d.ellipse([10, 16, 20, 25], fill=shade)
        d.arc([10, 16, 20, 25], 180, 300, fill=INK)
        d.line([(6, 8), (6, 15)], fill=light)
        d.line([(12, 4), (12, 12)], fill=light)
        d.rectangle([11, 27, 21, 29], fill=light)
        for x, y in spots:
            d.rectangle([x, y, x + 1, y + 1], fill=(122, 158, 104))
            dots(d, [(x + 2, y), (x, y + 2)], (164, 192, 136))
    return shape


def boots(face, shade, light, is_broken):
    def shape(d):
        d.polygon([(10, 2), (21, 2), (21, 15), (28, 19), (29, 24), (8, 24), (9, 14)], fill=face)
        d.polygon([(18, 3), (21, 3), (21, 15), (28, 19), (29, 24), (20, 24), (24, 21), (18, 17)], fill=shade)
        d.line([(11, 4), (11, 14)], fill=light)
        d.rectangle([10, 2, 21, 4], fill=light)
        for y in (8, 11, 14):
            d.line([(16, y), (20, y)], fill=PAPER)
        if is_broken:
            d.polygon([(8, 25), (15, 25), (29, 29), (28, 30), (8, 29)], fill=(196, 160, 112))      # はがれた底
            dots(d, [(19, 24), (22, 24), (25, 24)], PAPER)
            d.polygon([(23, 21), (26, 20), (27, 23), (24, 23)], fill=(232, 176, 140))              # 穴から見える指
        else:
            d.rectangle([8, 25, 29, 27], fill=(120, 80, 48))
            d.rectangle([8, 27, 14, 29], fill=(120, 80, 48))
            d.line([(3, 11), (7, 11)], fill=WHITE)                                                  # 軽さの線
            d.line([(1, 16), (6, 16)], fill=WHITE)
            d.line([(3, 21), (6, 21)], fill=WHITE)
    return shape


def band(face, shade, light):
    def shape(d):
        d.polygon([(20, 15), (30, 18), (28, 21), (30, 24), (20, 19)], fill=shade)                 # 結んだ先
        d.polygon([(19, 17), (26, 26), (22, 26), (21, 30), (16, 19)], fill=face)
        d.ellipse([2, 5, 23, 21], fill=face)
        d.ellipse([5, 8, 20, 15], fill=shade)
        d.ellipse([6, 9, 19, 14], fill=(0, 0, 0, 0))
        d.line([(4, 14), (8, 18), (13, 19)], fill=light)
        d.line([(20, 21), (23, 25)], fill=shade)
        d.rectangle([18, 14, 22, 19], fill=light)
        d.rectangle([20, 16, 22, 19], fill=shade)
    return shape


def club(face, shade, light, is_cracked):
    def shape(d):
        d.line([(5, 26), (15, 16)], fill=face, width=3)
        d.polygon([(12, 16), (21, 4), (25, 2), (29, 6), (27, 10), (15, 19)], fill=face)
        d.polygon([(29, 6), (27, 10), (15, 19), (14, 18), (25, 9)], fill=shade)
        d.line([(15, 14), (22, 5)], fill=light)
        d.line([(7, 25), (11, 21)], fill=shade)
        d.ellipse([2, 25, 7, 30], fill=shade)
        dots(d, [(3, 26), (4, 26)], light)
        if is_cracked:
            d.line([(19, 5), (21, 8), (20, 11), (23, 13)], fill=INK, width=2)      # 芯まで割れたひび
            d.line([(15, 13), (17, 15), (16, 17)], fill=INK)
        else:
            d.line([(9, 21), (12, 24)], fill=RED)                 # 握りの巻き
            d.line([(7, 23), (10, 26)], fill=RED)
    return shape


# ===== 拾い物（道具袋には入らない物） =====
def mask(face, shade, light, pad, bent):
    """捕手の面。金網と、あごと額の当て革。かぶる人は描かない"""
    def shape(d):
        d.rounded_rectangle([5, 3, 26, 28], 8, fill=pad)
        d.rounded_rectangle([8, 7, 23, 24], 5, fill=(38, 34, 40))
        d.line([(7, 6), (6, 14)], fill=light)
        d.rectangle([12, 3, 19, 5], fill=light)
        for y in (10, 14, 18, 22):
            if bent and y in (14, 18):
                d.line([(7, y), (13, y), (17, y + 3), (20, y - 1), (24, y)], fill=face)
            else:
                d.line([(7, y), (24, y)], fill=face)
                d.line([(7, y + 1), (24, y + 1)], fill=shade)
        for x in (12, 19):
            d.line([(x, 7), (x + (2 if bent else 0), 24)], fill=face)
        d.line([(3, 12), (5, 12)], fill=pad, width=2); d.line([(26, 12), (29, 12)], fill=pad, width=2)
        if bent:
            d.polygon([(22, 21), (27, 24), (24, 28), (20, 26)], fill=(0, 0, 0, 0))
    return shape

def cap(face, shade, light, holes):
    """印のない布の帽子。後ろに日よけの布"""
    def shape(d):
        d.polygon([(19, 14), (28, 14), (29, 27), (25, 25), (22, 28), (19, 25)], fill=shade)
        d.line([(24, 15), (25, 24)], fill=face)
        d.pieslice([5, 4, 27, 28], 180, 360, fill=face)
        d.rectangle([5, 15, 27, 18], fill=shade)
        d.line([(8, 11), (12, 7), (16, 6)], fill=light)
        d.line([(17, 5), (18, 14)], fill=shade)
        d.polygon([(2, 21), (6, 18), (17, 18), (15, 22), (6, 23)], fill=shade)
        d.line([(4, 20), (14, 19)], fill=light)
        if holes:
            for x, y in ((10, 11), (20, 9), (23, 19), (26, 22)):
                d.ellipse([x, y, x + 2, y + 2], fill=(44, 38, 40))
    return shape

def canteen(face, shade, light, leaks):
    """布張りの水筒と、肩ひも"""
    def shape(d):
        d.arc([3, 1, 28, 24], 175, 365, fill=(122, 84, 50), width=2)
        d.rectangle([13, 4, 18, 9], fill=(196, 160, 108)); d.rectangle([17, 4, 18, 9], fill=(140, 104, 64))
        d.rounded_rectangle([5, 9, 26, 28], 7, fill=face)
        d.polygon([(22, 11), (26, 14), (26, 24), (20, 28), (12, 28), (20, 24)], fill=shade)
        d.line([(8, 14), (8, 22)], fill=light, width=2)
        d.rectangle([5, 17, 26, 19], fill=(122, 84, 50)); d.rectangle([14, 16, 17, 20], fill=(214, 184, 110))
        if leaks:
            d.line([(12, 22), (14, 24), (13, 27)], fill=INK)
            d.ellipse([9, 28, 12, 31], fill=(112, 180, 214)); d.point([(15, 30), (6, 30)], fill=(112, 180, 214))
        else:
            d.line([(29, 6), (29, 9)], fill=(255, 252, 240)); d.line([(28, 7), (30, 7)], fill=(255, 252, 240))
    return shape


def candy(d):
    """両端をねじった、紙包みの飴。"""
    d.polygon([(9, 16), (3, 10), (2, 14), (4, 16), (2, 19), (4, 22)], fill=PAPER)       # 左のねじり
    d.polygon([(22, 16), (28, 10), (29, 14), (27, 16), (29, 19), (27, 22)], fill=GRAY)  # 右のねじり
    d.line([(8, 16), (4, 13)], fill=GRAY)
    d.line([(8, 17), (5, 19)], fill=GRAY)
    d.ellipse([8, 9, 23, 24], fill=RED_DARK)
    d.ellipse([8, 9, 22, 22], fill=RED)
    d.line([(12, 21), (20, 11)], fill=PAPER, width=3)                                   # 包み紙の筋
    d.line([(11, 13), (13, 11)], fill=RED_LIGHT, width=2)
    dots(d, [(11, 12), (12, 11)], WHITE)


def yokan(d):
    """皿にのせた、二切れのようかん。"""
    d.ellipse([2, 19, 29, 28], fill=WHITE)
    d.ellipse([5, 20, 26, 26], fill=GRAY)
    for x, y in ((5, 11), (15, 13)):
        d.polygon([(x, y + 3), (x + 4, y), (x + 12, y), (x + 8, y + 3)], fill=(132, 62, 58))        # 上の面
        d.rectangle([x, y + 3, x + 8, y + 11], fill=(92, 34, 40))                                   # 手前の面
        d.polygon([(x + 9, y + 3), (x + 12, y), (x + 12, y + 8), (x + 9, y + 11)], fill=(66, 24, 34))
        d.line([(x + 1, y + 4), (x + 1, y + 8)], fill=(176, 100, 90))                               # つや


def ledger(d):
    """ひもでとじた帳簿。"""
    d.polygon([(6, 5), (24, 3), (27, 26), (9, 29)], fill=PAPER)
    d.polygon([(5, 4), (22, 2), (25, 25), (8, 28)], fill=(62, 84, 120))
    d.polygon([(5, 4), (8, 4), (11, 28), (8, 28)], fill=(42, 58, 90))
    d.polygon([(12, 7), (19, 6), (21, 17), (14, 18)], fill=PAPER)
    for y in (9, 12, 15):
        d.line([(14, y), (18, y - 1)], fill=GOLD_DARK)
    for y in (8, 15, 22):
        d.line([(6 + y // 8, y), (9 + y // 8, y)], fill=WHITE)                                      # とじひも


def crab(d):
    """ヤシガニ。丸い体に、大きさのちがうハサミ。"""
    shell, dark, light = (92, 106, 160), (60, 68, 118), (152, 168, 212)
    for side in (-1, 1):
        for x, y in ((9, 29), (12, 26), (13, 22)):
            d.line([(16 + side * 6, 20), (16 + side * x, y - 4), (16 + side * (x + 1), y)], fill=dark, width=2)
    d.line([(9, 16), (6, 11)], fill=dark, width=3)
    d.line([(23, 16), (26, 13)], fill=dark, width=3)
    d.ellipse([1, 2, 11, 12], fill=shell)
    d.ellipse([22, 6, 30, 14], fill=shell)
    d.polygon([(5, 1), (8, 1), (7, 7)], fill=(0, 0, 0, 0))
    d.polygon([(26, 5), (28, 5), (27, 9)], fill=(0, 0, 0, 0))
    d.line([(3, 5), (3, 8)], fill=light)
    d.line([(24, 9), (24, 11)], fill=light)
    d.ellipse([7, 13, 25, 28], fill=shell)
    d.chord([7, 13, 25, 28], 10, 170, fill=dark)
    d.line([(10, 17), (14, 15), (18, 15)], fill=light)
    for x in (13, 18):
        d.rectangle([x, 11, x + 1, 15], fill=WHITE)
        d.point((x + 1, 12), fill=INK)
    d.line([(14, 20), (18, 20)], fill=INK)


def monkey(d):
    """握り飯を抱えたサル。"""
    fur, dark, skin = (150, 98, 58), (110, 68, 44), (244, 196, 150)
    d.arc([20, 12, 31, 28], -90, 110, fill=dark, width=2)
    d.ellipse([7, 15, 24, 30], fill=fur)
    d.ellipse([3, 6, 9, 12], fill=skin)
    d.ellipse([22, 6, 28, 12], fill=skin)
    d.ellipse([6, 1, 25, 18], fill=fur)
    d.ellipse([8, 6, 16, 14], fill=skin)
    d.ellipse([15, 6, 23, 14], fill=skin)
    d.ellipse([10, 10, 21, 17], fill=skin)
    for x in (12, 18):
        d.rectangle([x, 8, x + 1, 10], fill=INK)
    d.line([(12, 14), (15, 15), (19, 14)], fill=(150, 70, 60))
    d.polygon([(16, 18), (22, 27), (10, 27)], fill=WHITE)
    d.rectangle([14, 24, 18, 27], fill=(52, 60, 52))
    d.ellipse([6, 21, 11, 26], fill=dark)
    d.ellipse([21, 21, 26, 26], fill=dark)


def sting(d):
    """荷車の板に描かれた、黒いサソリの落書き。"""
    wood, dark, light = (186, 134, 80), (140, 94, 56), (222, 174, 114)
    d.rectangle([2, 3, 29, 28], fill=wood)
    for y in (11, 20):
        d.line([(2, y), (29, y)], fill=dark)
        d.line([(2, y + 1), (29, y + 1)], fill=light)
    for x in (4, 27):
        d.point([(x, 7), (x, 16), (x, 25)], fill=dark)
    paint = (40, 32, 40)
    d.ellipse([12, 13, 19, 22], fill=paint)
    d.line([(15, 13), (15, 9), (18, 6), (22, 7), (23, 11)], fill=paint, width=2)
    d.polygon([(21, 11), (25, 11), (22, 15)], fill=paint)
    for side in (-1, 1):
        for y in (15, 18, 21):
            d.line([(15.5 + side * 3, y), (15.5 + side * 7, y + 2)], fill=paint)
        d.line([(15.5 + side * 2, 22), (15.5 + side * 5, 25)], fill=paint, width=2)
        d.point([(15.5 + side * 7, 24), (15.5 + side * 7, 25), (15.5 + side * 5, 27)], fill=paint)


def jerky(d):
    """ひもで束ねた干し肉。"""
    meat, dark, light = (158, 66, 50), (112, 42, 40), (204, 112, 84)
    for x, y in ((3, 7), (11, 4), (19, 7)):
        d.polygon([(x, y), (x + 6, y - 1), (x + 9, y + 9), (x + 7, y + 20), (x + 1, y + 21), (x + 2, y + 11)], fill=meat)
        d.line([(x + 8, y + 9), (x + 6, y + 19), (x + 2, y + 20)], fill=dark)
        d.line([(x + 2, y + 2), (x + 4, y + 10), (x + 3, y + 17)], fill=light)
    d.rectangle([3, 13, 28, 15], fill=(226, 196, 132))
    d.line([(3, 15), (28, 15)], fill=(176, 142, 86))
    d.line([(16, 15), (13, 20)], fill=(226, 196, 132))
    d.line([(17, 15), (20, 20)], fill=(226, 196, 132))


def leaflet(d):
    d.polygon([(5, 5), (24, 2), (27, 26), (8, 29)], fill=PAPER)
    d.polygon([(22, 27), (27, 21), (27, 26)], fill=(196, 174, 130))          # めくれた角
    d.line([(9, 8), (21, 6)], fill=RED, width=2)                              # 見出し
    d.pieslice([10, 10, 22, 20], 0, 180, fill=(96, 122, 150))                 # 温かい飯の絵
    d.rectangle([11, 13, 21, 14], fill=WHITE)
    dots(d, [(14, 11), (18, 11), (15, 10), (19, 10)], GRAY)
    for y in (22, 25):
        d.line([(11, y + 1), (20, y)], fill=(146, 104, 62))


def grenade(d):
    body, dark, light = (92, 108, 70), (62, 74, 52), (142, 158, 106)
    d.ellipse([6, 10, 25, 29], fill=dark)
    d.ellipse([6, 10, 23, 27], fill=body)
    d.ellipse([9, 13, 12, 16], fill=light)
    d.arc([1, 8, 16, 31], -60, 60, fill=dark)                                 # 溝
    d.line([(7, 20), (24, 20)], fill=dark)
    d.rectangle([13, 5, 18, 10], fill=(150, 156, 160))
    d.rectangle([17, 5, 18, 10], fill=(104, 110, 118))
    d.line([(18, 5), (23, 7), (25, 12)], fill=(150, 156, 160), width=2)       # レバー
    d.ellipse([5, 2, 11, 8], outline=GOLD)                                    # 安全の輪
    d.line([(11, 6), (13, 6)], fill=GOLD)


LEATHER = ((184, 112, 58), (134, 74, 42), (226, 160, 96))
ICONS = {
    'tobacco_bat': pack((58, 104, 84), (36, 70, 62), (112, 158, 126), bat_mark),
    'tobacco_homare': pack(PAPER, (196, 174, 130), WHITE, laurel_mark),
    'tobacco_hikari': pack((198, 74, 52), (146, 46, 42), (236, 130, 92), glint_mark),
    'tobacco_star': pack(*marks.STAR, marks.star_small),
    'tobacco_vane': pack(*marks.VANE, marks.vane_small),
    'tobacco_sakura': pack(*marks.SAKURA, marks.sakura_small),
    'tobacco_dune': pack(*marks.DUNE, marks.dune_small),
    'tobacco_vanilla': pack(*marks.VANILLA, marks.vanilla_small),
    'tobacco_patch': pack(*marks.PATCH, marks.patch_small),
    'onigiri': onigiri,
    'enemy_ration': ration,
    'fruit': fruit,
    'field_crop': crop,
    'lizard': lizard,
    'rat': rat,
    'slug': slug,
    'medal_silver': MEDALS['medal_silver'],
    'medal_gold': MEDALS['medal_gold'],
    'medal_curve': MEDALS['medal_curve'],
    'medal_flower': MEDALS['medal_flower'],
    'medal_cannon': MEDALS['medal_cannon'],
    'medal_march': MEDALS['medal_march'],
    'medal_bandage': MEDALS['medal_bandage'],
    'medal_unit': MEDALS['medal_unit'],
    'kikoku_ball_good': ball(WHITE, (216, 206, 188), (255, 255, 255), RED),
    'kikoku_glove_good': glove(*LEATHER),
    'kikoku_boots_good': boots((130, 88, 54), (92, 56, 40), (180, 130, 82), False),
    'kikoku_band_good': band(RED, RED_DARK, RED_LIGHT),
    'kikoku_bat_good': club((222, 170, 102), (170, 114, 62), (250, 214, 150), False),
    'kikoku_mask_good': mask((206, 210, 204), (132, 138, 140), (214, 146, 84), (150, 88, 48), False),
    'kikoku_cap_good': cap((146, 142, 86), (100, 98, 58), (190, 186, 124), False),
    'kikoku_canteen_good': canteen((104, 128, 92), (70, 92, 68), (156, 180, 136), False),
    'kikoku_ball_bad': ball((66, 60, 72), (42, 36, 48), (112, 104, 118), (146, 62, 62)),
    'kikoku_glove_bad': glove((124, 100, 74), (86, 68, 54), (156, 134, 102), ((7, 10), (17, 6), (22, 17), (13, 25), (7, 19))),
    'kikoku_boots_bad': boots((108, 98, 88), (76, 66, 62), (148, 138, 122), True),
    'kikoku_band_bad': band((150, 146, 142), (104, 98, 100), (192, 188, 182)),
    'kikoku_bat_bad': club((158, 138, 116), (112, 94, 82), (194, 176, 150), True),
    'kikoku_mask_bad': mask((160, 128, 104), (104, 78, 70), (140, 128, 116), (98, 86, 78), True),
    'kikoku_cap_bad': cap((128, 124, 112), (90, 86, 80), (160, 156, 142), True),
    'kikoku_canteen_bad': canteen((122, 116, 104), (84, 78, 74), (156, 150, 136), True),
    'frozen_potato': SHAPES['frozen_potato'],
    'dried_cod': SHAPES['dried_cod'],
    'millet_dango': SHAPES['millet_dango'],
    'dried_apricot': SHAPES['dried_apricot'],
    'coconut': SHAPES['coconut'],
    'green_banana': SHAPES['green_banana'],
    'dried_fish': SHAPES['dried_fish'],
    'glowing_mushroom': SHAPES['glowing_mushroom'],
    'brown_sugar': SHAPES['brown_sugar'],
    'tonic': SHAPES['tonic'],
    'hardtack': SHAPES['hardtack'],
    'sake': SHAPES['sake'],
    'home_letter': SHAPES['home_letter'],
    'bitter_pills': SHAPES['bitter_pills'],
    'bandage': SHAPES['bandage'],
    'paradise_herb': SHAPES['paradise_herb'],
    'sergeant_yokan': GEAR_SHAPES['sergeant_yokan'],
    'nameless_can': GEAR_SHAPES['nameless_can'],
    'bent_bugle': GEAR_SHAPES['bent_bugle'],
    'comedy_script': GEAR_SHAPES['comedy_script'],
    'prototype': GEAR_SHAPES['prototype'],
    'comfort_bag': GEAR_SHAPES['comfort_bag'],
    'secret_book': GEAR_SHAPES['secret_book'],
    'kujo_tea': GEAR_SHAPES['kujo_tea'],
    'old_map': GEAR_SHAPES['old_map'],
    'oil_coat': GEAR_SHAPES['oil_coat'],
    'thousand_stitches': GEAR_SHAPES['thousand_stitches'],
    'headband': GEAR_SHAPES['headband'],
    'rosin_bag': GEAR_SHAPES['rosin_bag'],
    'plum_jar': GEAR_SHAPES['plum_jar'],
    'spirit_charm': GEAR_SHAPES['spirit_charm'],
    'smelly_sock': GEAR_SHAPES['smelly_sock'],
    'fried_tofu': GEAR_SHAPES['fried_tofu'],
    'tag_307': TAGS['tag_307'],
    'leaflet': leaflet,
    'grenade': grenade,
    'candy': candy,
    'yokan': yokan,
    'ledger': ledger,
    'crab': crab,
    'monkey': monkey,
    'sting': sting,
    'jerky': jerky,
    'tag_polished': TAGS['tag_polished'],
    'tag_clean': TAGS['tag_clean'],
    'tag_soil': TAGS['tag_soil'],
}


def main():
    sheet = Image.new('RGBA', (SIZE * len(ICONS), SIZE))
    for i, (name, shape) in enumerate(ICONS.items()):
        sheet.paste(draw_icon(shape) if name in MEDALS else outlined(shape), (i * SIZE, 0))
    sheet.save(OUT, optimize=True)
    print('items', sheet.size, os.path.getsize(OUT))


if __name__ == '__main__':
    main()
