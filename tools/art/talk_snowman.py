#!/usr/bin/env python3
"""北方の話「雪だるまの見張り」の小物（img/talk/ の snowman.png・snowman_yuki.png・snowball.png）を描く。1ドットを1pxで見せる。

使い方: python3 tools/art/talk_snowman.py   （描き直したら、python3 tools/stamp_images.py も実行する）
- snowman: 略帽をかぶせ、枝の腕を付けた雪だるま。帽子に印は付けない
- snowman_yuki: 雪をかぶって動かない雪村。よく見ると帽子だけが防寒帽で、「驚き」の列では、雪の下の目が開く
どちらも立ち絵と同じ、5つの表情の横並び。途中で雪村の絵と入れ替えても、大きさが合うようにする。
"""
import os

from PIL import Image, ImageDraw

import summer_cap
import yukimura_parts

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'talk')
W, H = 64, 82
OPEN_EYES = 'shock'                    # 目が開く列
INK = summer_cap.INK
SNOW, SNOW_LIGHT, SNOW_SHADE, SNOW_DARK = (232, 240, 250), (255, 255, 255), (186, 204, 228), (142, 164, 200)
CLOTH, CLOTH_DARK, CLOTH_LIGHT = summer_cap.CLOTH[:3]
COAL, CARROT, CARROT_DARK = (52, 44, 52), (232, 128, 52), (182, 84, 34)
TWIG, SCARF, SCARF_DARK = (108, 70, 42), (190, 70, 56), (138, 44, 40)
HAT_ROWS = 27                          # 雪村の絵で、防寒帽だけがある行


def ball(d, box):
    """雪の玉。左上に光、右下に影。"""
    left, top, right, bottom = box
    d.ellipse(box, fill=SNOW_DARK, outline=INK)
    d.ellipse([left + 1, top + 1, right - 2, bottom - 3], fill=SNOW_SHADE)
    d.ellipse([left + 1, top + 1, right - 5, bottom - 7], fill=SNOW)
    d.ellipse([left + 6, top + 5, left + 14, top + 10], fill=SNOW_LIGHT)
    d.ellipse(box, outline=INK)


def twigs(d):
    for side in (-1, 1):
        points = [(32 + side * x, y) for x, y in ((18, 57), (25, 52), (30, 45))]
        d.line(points, fill=INK, width=3)
        d.line([(32 + side * 25, 52), (32 + side * 31, 53)], fill=INK, width=2)
        d.line(points, fill=TWIG)


def body(d):
    twigs(d)
    ball(d, [9, 42, 54, 81])
    for y in (60, 67, 74):
        d.rectangle([31, y, 33, y + 2], fill=COAL)


def face(d):
    for x in (21, 39):
        d.ellipse([x, 30, x + 4, 35], fill=COAL)
        d.point((x + 1, 31), fill=SNOW_LIGHT)
    d.polygon([(30, 36), (34, 36), (24, 40)], fill=CARROT, outline=CARROT_DARK)
    for x, y in ((25, 43), (28, 45), (32, 46), (36, 45), (39, 43)):
        d.rectangle([x, y, x + 1, y + 1], fill=COAL)


def scarf(d):
    d.rectangle([17, 48, 46, 52], fill=SCARF, outline=INK)
    d.line([(18, 51), (45, 51)], fill=SCARF_DARK)
    d.rectangle([37, 52, 42, 61], fill=SCARF, outline=INK)
    d.line([(41, 53), (41, 60)], fill=SCARF_DARK)


def cap(d):
    d.pieslice([13, 6, 50, 42], 180, 360, fill=CLOTH, outline=INK)
    d.arc([15, 8, 48, 40], 195, 250, fill=CLOTH_LIGHT, width=2)
    d.arc([15, 8, 48, 40], 300, 355, fill=CLOTH_DARK, width=2)
    d.rectangle([12, 22, 51, 25], fill=CLOTH_DARK, outline=INK)
    d.polygon([(14, 25), (42, 25), (36, 29), (17, 29)], fill=CLOTH, outline=INK)
    d.ellipse([20, 3, 42, 11], fill=SNOW, outline=INK)                     # 帽子に積もった雪
    d.rectangle([22, 5, 32, 6], fill=SNOW_LIGHT)
    d.line([(24, 10), (40, 10)], fill=SNOW_SHADE)


def snowman():
    im = Image.new('RGBA', (W, H))
    d = ImageDraw.Draw(im)
    body(d)
    ball(d, [13, 14, 50, 50])
    for part in (face, scarf, cap):
        part(d)
    return im


def hidden_yukimura(model, has_open_eyes):
    """雪だるまの体に、雪村の防寒帽をのせる。"""
    im = Image.new('RGBA', (W, H))
    d = ImageDraw.Draw(im)
    body(d)
    ball(d, [9, 14, 54, 51])
    if has_open_eyes:
        for x in (17, 36):
            d.rectangle([x, 32, x + 10, 38], fill=SNOW_LIGHT, outline=INK)
            d.rectangle([x + 4, 33, x + 7, 37], fill=INK)
            d.point((x + 5, 34), fill=SNOW_LIGHT)
    else:
        for x in (18, 37):
            d.line([(x, 35), (x + 8, 35)], fill=SNOW_DARK)
    d.line([(29, 44), (35, 44)], fill=SNOW_DARK)
    hat = model.crop((0, 0, W, HAT_ROWS))
    im.alpha_composite(hat)
    d.line([(6, HAT_ROWS), (57, HAT_ROWS)], fill=INK)
    d.ellipse([16, 1, 47, 9], fill=SNOW, outline=INK)
    d.rectangle([20, 3, 34, 4], fill=SNOW_LIGHT)
    d.line([(20, 8), (43, 8)], fill=SNOW_SHADE)
    return im


def save(name, im):
    path = os.path.join(OUT, f'{name}.png')
    im.save(path, optimize=True)
    print(name, im.size, os.path.getsize(path))


def sheet(images):
    out = Image.new('RGBA', (W * len(images), H))
    for i, im in enumerate(images):
        out.paste(im, (i * W, 0))
    return out


def snowball():
    im = Image.new('RGBA', (16, 16))
    d = ImageDraw.Draw(im)
    d.ellipse([1, 1, 14, 14], fill=SNOW_SHADE, outline=INK)
    d.ellipse([2, 2, 11, 11], fill=SNOW)
    d.rectangle([4, 4, 6, 6], fill=SNOW_LIGHT)
    return im


def main():
    model = yukimura_parts.figures()['base']
    save('snowman', sheet([snowman()] * len(summer_cap.FACES)))
    save('snowman_yuki', sheet([hidden_yukimura(model, name == OPEN_EYES) for name in summer_cap.FACES]))
    save('snowball', snowball())


if __name__ == '__main__':
    main()
