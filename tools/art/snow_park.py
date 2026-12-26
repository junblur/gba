#!/usr/bin/env python3
"""北の球場（雪かきした球場）の、打席の画面の遠景を描き、js/snow_park_art.js に書く。

使い方: python3 tools/art/snow_park.py
筆と色は、北方の景色（fronts.py の north）と同じ。sky は動かない空と山、trees は風で揺れる木。
柵の上の線（js/duel_view.js の FENCE_Y）から下は、柵に隠れる。
"""
import json
import os

from PIL import Image

from front_brush import Brush, ramp, rgb
from fronts import birch

OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'js', 'snow_park_art.js'))
W, H = 320, 67
KEY = (255, 0, 255)                    # 木の層の、何もない所
CODE = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
COLORS = 40


def sky():
    b = Brush(31)
    b.gradient(0, H, ramp('#8fb4d2', '#a4c4dc', '#bad3e4', '#d0e0ea', '#e4e9ea'))
    for cloud in ((30, 12, .8), (150, 9, .9), (262, 14, .8)):
        b.cloud(*cloud, tones=('#b9cddd', '#e0eaf0', '#f4f8f9'))
    b.ridge(58, 34, *ramp('#9db8cb', '#b1c8d6'), 14, snow=ramp('#cfdeea', '#f8fbfc'))
    b.ridge(62, 12, *ramp('#a9c2ce', '#c0d4db'), 8)
    b.draw.rectangle([0, 60, W, H], fill=rgb('#d3e0ea'))
    return b.image.crop((0, 0, W, H))


def trees():
    b = Brush(32)
    b.image.paste(KEY, (0, 0, *b.image.size))
    q = b.random
    far, mid = ramp('#86a4b1', '#94b2bb', '#a5c0c5'), ramp('#48706f', '#5a8680', '#6f9b8e')
    for i, x in enumerate(range(-2, W + 8, 10)):
        b.conifer(x + q.randint(-2, 2), 68, 24 + q.randint(0, 9), far, ramp('#c4d6df', '#dbe7eb'), i)
    bark = ramp('#4c4a56', '#a9b2bd', '#d5dde2', '#f4f7f6')
    for i, (x, h, lean) in enumerate(((64, 58, 4), (196, 60, -4), (290, 56, 3))):
        birch(b, x, 74, h, lean, 1.6, bark, 60 + i)
    for i, (x, h) in enumerate(((8, 44), (28, 34), (92, 40), (112, 48), (134, 34), (164, 42), (226, 46), (246, 36), (268, 42), (314, 46))):
        b.conifer(x, 75, h, mid, ramp('#b8cfd9', '#edf5f6'), i + 40)
    return b.image.crop((0, 0, W, H))


def encode(im):
    """透ける所を残して、色を減らし、js の絵の形にする。"""
    solid = [p for p in im.getdata() if p != KEY]
    strip = Image.new('RGB', (len(solid), 1))
    strip.putdata(solid)
    small = iter(strip.quantize(COLORS, dither=Image.Dither.NONE).convert('RGB').getdata())
    pal, rows = [], []
    for y in range(im.height):
        row = ''
        for x in range(im.width):
            if im.getpixel((x, y)) == KEY:
                row += '.'
                continue
            color = '#%02x%02x%02x' % next(small)
            if color not in pal:
                pal.append(color)
            row += CODE[pal.index(color)]
        rows.append(row)
    return {'w': im.width, 'h': im.height, 'ox': 0, 'oy': 0, 'pal': pal, 'rows': rows}


def main():
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write('// 自動生成（tools/art/snow_park.py）。手で直さない。\nexport const SNOW_PARK_ART = {\n')
        for name, im in (('sky', sky()), ('trees', trees())):
            f.write(f'  {name}: {json.dumps(encode(im), separators=(",", ":"))},\n')
        f.write('};\n')


if __name__ == '__main__':
    main()
