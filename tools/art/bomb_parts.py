#!/usr/bin/env python3
"""爆撃の画面の、敵の爆撃機・爆弾・爆発・防空壕を描き、img/bomb/ に書く。

使い方: python3 tools/art/bomb_parts.py [--sheet 確認用.png]
作者の元の絵がない間の、仮の絵。1ドットは背景と同じ大きさ（1.25px）で見せる。国や部隊の印は付けない。
"""
import math
import os
import random
import sys

from PIL import Image, ImageDraw

OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'bomb'))
LINE = '#2b2430'
SHADE, BODY, LIGHT, SHINE = '#3d4250', '#565d6b', '#757e8a', '#a0a9b0'
BLAST = 48                                  # 爆発1コマの幅と高さ


def bomber():
    """左へ飛ぶ双発の爆撃機。少し下から見上げた姿。"""
    im = Image.new('RGBA', (62, 30))
    d = ImageDraw.Draw(im)
    part = lambda points, fill: d.polygon(points, fill=fill, outline=LINE)
    part([(27, 11), (38, 1), (43, 1), (38, 13)], SHADE)                       # 奥の翼
    part([(49, 11), (54, 1), (59, 1), (59, 12)], BODY)                        # 垂直尾翼
    part([(1, 13), (4, 9), (12, 7), (36, 7), (59, 10), (59, 13), (36, 18), (8, 18), (2, 16)], BODY)
    d.line([(5, 9), (12, 8), (36, 8), (57, 11)], fill=SHINE)
    d.line([(6, 10), (36, 10), (52, 11)], fill=LIGHT)
    d.line([(9, 17), (36, 17), (52, 14)], fill=SHADE)
    part([(49, 13), (60, 14), (61, 17), (54, 17)], LIGHT)                     # 水平尾翼
    part([(21, 14), (33, 14), (46, 27), (40, 28), (31, 24)], LIGHT)           # 手前の翼
    d.line([(23, 15), (32, 23), (41, 27)], fill=SHINE)
    part([(17, 17), (20, 15), (31, 17), (31, 21), (20, 22), (17, 20)], SHADE)  # 発動機
    d.line([(20, 16), (29, 18)], fill=LIGHT)
    d.line([(15, 13), (15, 25)], fill='#c9ced2')                              # 回るプロペラ
    for x in (4, 8, 12):                                                      # 操縦席の窓
        d.rectangle([x, 10, x + 2, 12], fill='#a8d3e0', outline=LINE)
    d.line([(33, 18), (43, 16)], fill=LINE)                                   # 開いた爆弾倉
    return im


def bomber_mid():
    """遠くを飛ぶ爆撃機。縮めるとドットがつぶれるので、小さい絵を別に描く。"""
    im = Image.new('RGBA', (32, 15))
    d = ImageDraw.Draw(im)
    d.polygon([(14, 5), (19, 0), (21, 0), (19, 6)], fill=SHADE)
    d.polygon([(25, 5), (28, 0), (30, 0), (30, 6)], fill=BODY)
    d.line([(25, 5), (28, 0), (30, 0)], fill=LINE)
    d.polygon([(0, 7), (2, 5), (6, 4), (18, 4), (30, 5), (30, 7), (18, 9), (4, 9), (1, 8)], fill=BODY)
    d.line([(2, 4), (6, 3), (18, 3), (25, 4)], fill=LINE)
    d.line([(4, 10), (18, 10), (27, 8)], fill=LINE)
    d.line([(5, 5), (24, 5)], fill=LIGHT)
    d.line([(2, 6), (5, 6)], fill='#a8d3e0')
    d.polygon([(11, 7), (17, 7), (23, 13), (20, 14), (15, 11)], fill=SHADE)
    d.line([(12, 7), (17, 11), (21, 13)], fill=LIGHT)
    d.rectangle([9, 9, 14, 10], fill=LINE)
    return im


def bomber_far():
    """いちばん遠くの爆撃機。形だけがわかる影。"""
    im = Image.new('RGBA', (17, 8))
    d = ImageDraw.Draw(im)
    for points, color in (
        ([(8, 2), (10, 0)], SHADE), ([(14, 2), (15, 0), (16, 0)], SHADE), ([(1, 3), (15, 3)], BODY),
        ([(0, 4), (13, 4)], SHADE), ([(7, 5), (11, 7)], SHADE), ([(8, 5), (11, 6)], BODY),
    ):
        d.line(points, fill=color)
    return im


def bomb():
    im = Image.new('RGBA', (9, 17))
    d = ImageDraw.Draw(im)
    d.polygon([(1, 0), (7, 0), (6, 5), (2, 5)], fill=BODY, outline=LINE)
    d.line([(4, 0), (4, 5)], fill=LINE)
    d.ellipse([1, 4, 7, 16], fill=SHADE, outline=LINE)
    d.line([(3, 7), (3, 12)], fill=SHINE)
    d.line([(2, 6), (6, 6)], fill='#c0483a')
    return im


def puff(d, q, cx, cy, spread, size, count, color):
    for _ in range(count):
        a, r = q.uniform(0, 6.283), spread * math.sqrt(q.random())
        x, y, s = cx + math.cos(a) * r, cy + math.sin(a) * r * .8, size * q.uniform(.6, 1.1)
        d.ellipse([x - s, y - s, x + s, y + s], fill=color)


def blast():
    """光る → 火の玉 → 黒煙 → 薄れる煙 の4コマを横に並べる。地面は下の端。"""
    sheet = Image.new('RGBA', (BLAST * 4, BLAST))
    frames = [
        [(38, 6, 6, 10, '#e2622a'), (39, 4, 5, 9, '#ffc23c'), (40, 2, 4, 6, '#fffbe0')],
        [(30, 14, 7, 20, '#5a2a26'), (31, 12, 7, 18, '#c8401f'), (32, 9, 6, 15, '#f28a26'), (34, 5, 5, 10, '#ffd65a'), (36, 2, 4, 5, '#fff6cc')],
        [(22, 14, 8, 24, '#38323a'), (24, 11, 7, 16, '#544c52'), (34, 9, 5, 9, '#a8371f'), (36, 6, 4, 7, '#ee8a2c')],
        [(16, 14, 6, 14, '#4b454c'), (14, 11, 5, 10, '#6e676c'), (30, 7, 4, 6, '#4b454c')],
    ]
    for i, layers in enumerate(frames):
        q = random.Random(i + 3)
        cell = Image.new('RGBA', (BLAST, BLAST))
        d = ImageDraw.Draw(cell)
        for cy, spread, size, count, color in layers:
            puff(d, q, BLAST / 2, cy, spread, size, count, color)
        for _ in range((10, 16, 8, 0)[i]):                                    # 飛び散る土
            a, r = q.uniform(-2.9, -.25), q.uniform(12, 24)
            x, y = BLAST / 2 + math.cos(a) * r, 44 + math.sin(a) * r * 1.4
            d.rectangle([x, y, x + 1, y + 1], fill=q.choice(('#5b4632', '#8a6c48')))
        sheet.paste(cell, (i * BLAST, 0))
    return sheet


def shelter():
    """土を盛った防空壕。 無事 → 中から目がのぞく → 崩れた の3コマを横に並べる。地面は下の端。"""
    w, h = 52, 34
    earth, dark, light, grass = '#8a6a43', '#5f452c', '#b08d5c', '#6f8a3c'
    wood, wood_light, sack, sack_dark = '#6b4a2b', '#9a7044', '#c9b78c', '#94835c'
    sheet = Image.new('RGBA', (w * 3, h))
    for i in range(3):
        q = random.Random(11)
        cell = Image.new('RGBA', (w, h))
        d = ImageDraw.Draw(cell)
        if i < 2:
            mound = [(1, 33), (3, 22), (9, 11), (18, 4), (28, 2), (37, 5), (45, 13), (49, 23), (50, 33)]
            d.polygon(mound, fill=earth, outline=LINE)
            d.line([(10, 11), (18, 5), (28, 3), (36, 6)], fill=light, width=2)
            for _ in range(46):
                x, y = q.randrange(6, 46), q.randrange(8, 32)
                color = q.choice((dark, light, dark))
                if cell.getpixel((x - 2, y))[3] and cell.getpixel((x + 3, y))[3]:       # 山の中だけに置く
                    d.line([(x, y), (x + 1, y)], fill=color)
            for x, y in ((8, 13), (13, 8), (19, 4), (25, 2), (32, 3), (39, 7), (44, 13)):   # 上に生えた草
                d.line([(x, y + 1), (x - 1, y - 1)], fill=grass)
                d.line([(x + 1, y + 1), (x + 2, y - 1)], fill=grass)
            d.rectangle([16, 14, 35, 33], fill=wood, outline=LINE)                        # 丸太の枠
            d.rectangle([14, 12, 37, 16], fill=wood_light, outline=LINE)
            d.rectangle([19, 17, 32, 33], fill='#17131a')
            for x, y in ((3, 28), (9, 28), (36, 28), (42, 28), (6, 24), (39, 24)):         # 土のう
                d.rounded_rectangle([x, y, x + 7, y + 5], 2, fill=sack, outline=LINE)
                d.line([(x + 2, y + 4), (x + 5, y + 4)], fill=sack_dark)
            if i == 1:
                for x in (21, 27):
                    d.rectangle([x, 21, x + 3, 25], fill='#fdfdfd')
                    d.rectangle([x + 1, 22, x + 2, 24], fill='#2a1a18')
        else:
            d.polygon([(0, 33), (5, 26), (13, 22), (19, 25), (26, 20), (34, 24), (42, 22), (48, 28), (51, 33)], fill=dark, outline=LINE)
            d.polygon([(6, 33), (14, 27), (22, 30), (30, 26), (40, 29), (46, 33)], fill='#3c3034')
            for a, b in (((12, 30), (20, 15)), ((24, 31), (39, 19)), ((29, 24), (31, 12))):  # 折れた丸太
                d.line([a, b], fill=LINE, width=5)
                d.line([a, b], fill=wood, width=3)
            for x, y in ((3, 28), (38, 28), (20, 28)):
                d.rounded_rectangle([x, y, x + 7, y + 5], 2, fill=sack_dark, outline=LINE)
            for x, y in ((17, 25), (33, 27), (43, 26)):                                   # 残り火
                d.rectangle([x, y, x + 1, y + 1], fill='#f28a26')
        sheet.paste(cell, (i * w, 0))
    return sheet


def main():
    os.makedirs(OUT, exist_ok=True)
    images = {'bomber': bomber(), 'bomber_mid': bomber_mid(), 'bomber_far': bomber_far(), 'bomb': bomb(), 'blast': blast(), 'shelter': shelter()}
    for name, im in images.items():
        im.save(os.path.join(OUT, f'{name}.png'), optimize=True)
        print(name, im.size)
    if '--sheet' in sys.argv:
        sheet = Image.new('RGB', (192 * 5, 126 * 5), '#a9c4b8')
        for im, x, y in ((images['bomber'], 4, 4), (images['bomb'], 80, 8), (images['bomber_mid'], 100, 8), (images['bomber_far'], 140, 8), (images['blast'], 0, 40), (images['shelter'], 0, 90)):
            big = im.resize((im.width * 5, im.height * 5), 0)
            sheet.paste(big, (x * 5, y * 5), big)
        sheet.save(sys.argv[sys.argv.index('--sheet') + 1])


if __name__ == '__main__':
    main()
