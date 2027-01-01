#!/usr/bin/env python3
"""勝ち抜き戦にたまに出る「前線飛行場」の、打席の画面の遠景を描き、js/airfield_park_art.js に書く。

使い方: python3 tools/art/airfield_park.py
柵がないので、地平線（いちばん下の行）まで草原が続く。sky は動かない空・山・格納庫・見張り台・飛行機、trees は風で揺れる吹き流しと草。
飛行機には、実在のものと分かる印を付けない。
"""
import json
import math
import os

from front_brush import Brush, ramp, rgb
from snow_park import H, KEY, W, encode

OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'js', 'airfield_park_art.js'))
ROOF = ramp('#4f5a52', '#6b786c', '#8b988a', '#b4bea8')
DARK = rgb('#2c302d')
WOOD = ramp('#4c3826', '#775737', '#a47c4c', '#cfa869')
PLANE = ramp('#3d4b3a', '#5a6e50', '#7c9268', '#a5b88a')
GREY = ramp('#6f7a80', '#929da0', '#b9c2bf', '#dde2d8')
GLASS = rgb('#a9d3dc')
FAR = ramp('#7fa383', '#8fb28c', '#a5c298', '#bdd2a8')
SOCK = ((214, 74, 52), (244, 238, 220))
GRASS = ramp('#6f9440', '#88ad4e', '#a3c463', '#bfd97c')


def hangar(b, cx, half, top):
    """かまぼこ形の格納庫。大きな入り口が、暗く開いている。"""
    for x in range(cx - half, cx + half + 1):
        q = (x - cx) / half
        y0 = H - (H - top) * math.sqrt(max(0, 1 - q * q * .94))
        for y in range(int(y0), H):
            tone = 3 if y < y0 + 1.5 else 2 if q < -.25 else 1
            b.put(x, y, ROOF[tone] if (x - cx) % 9 or tone == 3 else ROOF[0])
    wide, high = int(half * .62), int((H - top) * .68)
    b.draw.rectangle([cx - wide, H - high, cx + wide, H], fill=DARK)
    b.draw.rectangle([cx - wide - 1, H - high - 2, cx + wide + 1, H - high - 1], fill=ROOF[3])
    b.draw.rectangle([cx - wide, H - high, cx - wide + 5, H], fill=ROOF[2])
    b.draw.rectangle([cx + wide - 5, H - high, cx + wide, H], fill=ROOF[0])


def plane(b, cx, side=1, tones=PLANE, size=1.0):
    """草の上にとまった、プロペラの飛行機。side は鼻の向き（1 は右）。"""
    s = lambda v: int(round(v * size))
    y = H - s(8)
    body = [(-19, -1), (-15, -3), (2, -4), (12, -3), (15, 0), (12, 3), (0, 3), (-16, 1)]
    b.draw.polygon([(cx + side * s(px), y + s(py)) for px, py in body], fill=tones[1])
    b.draw.line([(cx + side * s(px), y + s(py)) for px, py in body[1:5]], fill=tones[3])
    b.draw.polygon([(cx + side * s(px), y + s(py)) for px, py in ((-20, -8), (-15, -8), (-12, -2), (-19, -1))], fill=tones[2])   # 尾翼
    b.draw.polygon([(cx + side * s(px), y + s(py)) for px, py in ((-3, 1), (8, 1), (6, 4), (-9, 5))], fill=tones[0])            # 主翼
    b.draw.rectangle(sorted_box(cx + side * s(-2), y - s(7), cx + side * s(5), y - s(4)), fill=GLASS)
    b.draw.line([(cx + side * s(16), y - s(6)), (cx + side * s(16), y + s(6))], fill=WOOD[2])                                   # プロペラ
    b.draw.line([(cx + side * s(7), y + s(3)), (cx + side * s(8), H - 1)], fill=DARK)
    b.draw.rectangle(sorted_box(cx + side * s(6), H - s(3), cx + side * s(9), H - 1), fill=DARK)


def sorted_box(x0, y0, x1, y1):
    return [min(x0, x1), min(y0, y1), max(x0, x1), max(y0, y1)]


def tower(b, cx):
    """木を組んだ、見張り台。"""
    for dx in (-7, 7):
        b.draw.line([(cx + dx * 1.4, H), (cx + dx, 33)], fill=WOOD[1], width=2)
    for y in (40, 49, 58):
        b.draw.line([(cx - 8, y), (cx + 8, y + 7)], fill=WOOD[0])
        b.draw.line([(cx + 8, y), (cx - 8, y + 7)], fill=WOOD[2])
    b.draw.rectangle([cx - 11, 31, cx + 11, 33], fill=WOOD[3])
    b.draw.rectangle([cx - 9, 23, cx + 9, 30], fill=WOOD[2])
    b.draw.rectangle([cx - 7, 24, cx + 7, 28], fill=GLASS)
    b.draw.polygon([(cx - 12, 23), (cx, 16), (cx + 12, 23)], fill=WOOD[1])


def sky():
    b = Brush(91)
    b.gradient(0, H, ramp('#5aa7d6', '#7cbde0', '#a3d3e6', '#cbe6e4', '#eef0d8'))
    for cloud in ((52, 17, 1.0), (168, 10, .8), (276, 20, 1.1)):
        b.cloud(*cloud, tones=('#c3dbe2', '#e8f2ee', '#ffffff'))
    b.ridge(57, 9, *ramp('#8fb7b8', '#a6c8c0'), 33)
    for x in range(-8, W + 16, 11):
        b.bush(x, 66 + b.random.randint(-1, 1), 10, 5, FAR, 40, 3)
    hangar(b, 34, 30, 37)
    hangar(b, 92, 23, 43)
    plane(b, 146, 1)
    plane(b, 196, 1, GREY, .9)
    tower(b, 236)
    plane(b, 284, -1)
    return b.image.crop((0, 0, W, H))


def sock(b, x, top):
    """吹き流し。赤と白のしま。"""
    b.draw.line([(x, top), (x, H)], fill=WOOD[1], width=2)
    for i in range(22):
        half = 4.2 - i * .11
        droop = i * .16
        for y in range(int(top + 4 + droop - half), int(top + 4 + droop + half) + 1):
            b.put(x + 2 + i, y, SOCK[(i // 5) % 2])


def trees():
    b = Brush(92)
    b.image.paste(KEY, (0, 0, *b.image.size))
    sock(b, 118, 34)
    for i, x in enumerate(range(2, W, 9)):                        # 地平線の、背の高い草
        b.fern(x, 67, 3 + (i * 7) % 3, GRASS, i + 3)
    return b.image.crop((0, 0, W, H))


def main():
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write('// 自動生成（tools/art/airfield_park.py）。手で直さない。\nexport const AIRFIELD_PARK_ART = {\n')
        for name, im in (('sky', sky()), ('trees', trees())):
            f.write(f'  {name}: {json.dumps(encode(im), separators=(",", ":"))},\n')
            if os.environ.get('SEE'):
                im.resize((W * 4, H * 4), 0).save(f'/tmp/air_{name}.png')
        f.write('};\n')
    print(OUT)


if __name__ == '__main__':
    main()
