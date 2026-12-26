#!/usr/bin/env python3
"""結末の画面（js/ui_homeward.js）で歩く、自軍の全身の後ろ姿を作り、img/back/ に人ごとの1枚で書く。

使い方: python3 tools/art/back_parts.py  （そのあと python3 tools/stamp_images.py）
1枚に2コマ。左の足を上げた絵と、右の足を上げた絵が横に並ぶ。
後ろ姿の見本（*_back.webp）がない人は、投手の見本（*_pitcher.webp）の「基本」を使う。グラブを持ったまま帰る。
"""
import os

from PIL import Image

import soldier_parts as base
import summer_cap

OUT = os.path.normpath(os.path.join(base.HERE, '..', '..', 'img', 'back'))
BACKS = ('recruit', 'hirata', 'kuroda', 'saeki', 'washio', 'hayase', 'unique_pitcher')
PITCHERS = {'own': 'soldier', 'gaspar': 'gaspar', 'teim': 'teim', 'unique_shortstop': 'unique_shortstop'}     # 絵の名前（player_looks.js）と、見本の名前
CELL_PIXELS = (base.CELL_W, base.CELL_H)
PITCH = 10                             # 投手の見本の、1ドットの画素数
QUARTER = (0, 0, 750, 885)             # 投手の見本の「基本」の範囲
FRAME = (76, 84)                       # 1コマの大きさ。帽子のつばが広い人も入る
LIFT = 3                               # 上げた足の高さ
SHOE_ROWS = 11                         # 下から数えた、靴の行数


def from_back(look):
    sheet = Image.open(os.path.join(base.HERE, 'source', f'{look}_back.webp')).convert('RGB')
    scale = sheet.width / summer_cap.BASE_WIDTH
    left, top = base.FACES['base']
    box = [round(v * scale) for v in (left, top, left + base.CELL_W, top + base.CELL_H)]
    return base.to_dots(sheet.crop(box).resize(CELL_PIXELS, Image.NEAREST))


def solid_box(sheet):
    """背景でない画素の範囲。1ドットより細い、にじみの列や行は数えない。"""
    is_solid = lambda x, y: not base.is_background(sheet.getpixel((x, y)))
    columns = [x for x in range(0, sheet.width, 2) if sum(is_solid(x, y) for y in range(0, sheet.height, 5)) > 3]
    rows = [y for y in range(0, sheet.height, 2) if sum(is_solid(x, y) for x in range(0, sheet.width, 5)) > 3]
    return columns[0], rows[0], columns[-1], rows[-1]


def from_pitcher(name):
    sheet = Image.open(os.path.join(base.HERE, 'source', f'{name}_pitcher.webp')).convert('RGB').crop(QUARTER)
    left, top, right, bottom = solid_box(sheet)
    out = Image.new('RGBA', (round((right - left) / PITCH) + 1, round((bottom - top) / PITCH) + 1))
    for y in range(out.height):
        for x in range(out.width):
            block = [sheet.getpixel((min(sheet.width - 1, left + x * PITCH + i), min(sheet.height - 1, top + y * PITCH + j))) for i in (3, 5, 7) for j in (3, 5, 7)]
            solid = [c for c in block if not base.is_background(c)]
            if len(solid) > 4:
                out.putpixel((x, y), base.median(solid) + (255,))
    return base.clean_edge(out)


def framed(im):
    """足を下の端に、体を中央にそろえる。"""
    figure = im.crop(im.getbbox())
    out = Image.new('RGBA', FRAME)
    out.paste(figure, ((FRAME[0] - figure.width) // 2, FRAME[1] - figure.height))
    return out


def step(im, is_left):
    """片方の靴だけを上げた絵。"""
    top, middle = im.height - SHOE_ROWS, im.width // 2
    box = (0, top, middle, im.height) if is_left else (middle, top, im.width, im.height)
    shoe = im.crop(box)
    out = im.copy()
    out.paste((0, 0, 0, 0), box)
    lifted = Image.new('RGBA', im.size)
    lifted.paste(shoe, (box[0], top - LIFT))
    lifted.alpha_composite(base.take(im, lambda x, y: y < top))     # 上げた靴は、体の後ろに隠れる
    out.alpha_composite(lifted)
    return out


def build():
    people = {**{look: from_back(look) for look in BACKS}, **{look: from_pitcher(name) for look, name in PITCHERS.items()}}
    return {look: framed(im) for look, im in people.items()}


def main():
    os.makedirs(OUT, exist_ok=True)
    for look, im in build().items():
        even = base.unify_colors({look: im})[look]
        sheet = Image.new('RGBA', (FRAME[0] * 2, FRAME[1]))
        sheet.paste(step(even, True), (0, 0))
        sheet.paste(step(even, False), (FRAME[0], 0))
        path = os.path.join(OUT, f'{look}.png')
        sheet.save(path, optimize=True)
        print(look, sheet.size, im.getbbox(), os.path.getsize(path))


if __name__ == '__main__':
    main()
