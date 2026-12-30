"""司令本部の交換所（夜の倉庫。img/store/）を描く。1ドットを1.5pxで見せる。文字・紋・旗は描かない。

使い方: python3 tools/art/store_parts.py   （描き直したら、python3 tools/stamp_images.py も実行する）
store 奥の壁と棚 268×164 / counter 布をかけた台 268×60 / book 秘伝書 26×32 を2つ（封あり・封が切れた） / lamp つりランプ 20×30 / door 引き戸の片側 134×164"""
import os
import random
from PIL import Image, ImageDraw
from front_brush import BAYER, mix, ramp

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'store')
INK = (58, 24, 18)
W, H = 268, 164
WALL = ramp('#3a261f', '#4c3226', '#61422e', '#785638', '#927048')
WOOD = ramp('#5a3722', '#7c5030', '#9e6c40', '#c08e58', '#dcb47c')
CLOTH = ramp('#24383a', '#30504c', '#40685c', '#58836e', '#7ba288')
STRAW = ramp('#8a6a3a', '#ab8a50', '#cbab6c', '#e2c98e')
LAMP_AT = (92, 34)
q = random.Random(7)


def tone(x, y, level, tones):
    level = max(0, min(len(tones) - 1.01, level))
    return tones[int(level + BAYER[y % 4][x % 4] / 16)]


def glow(x, y):
    return max(0, 1 - (((x - LAMP_AT[0]) / 150) ** 2 + ((y - LAMP_AT[1] - 26) / 104) ** 2) ** .5)


def wall(im):
    grain = [q.uniform(-.18, .18) for _ in range(20)]
    for y in range(H):
        for x in range(W):
            plank = x // 17
            level = .55 + glow(x, y) * 3.0 + grain[plank]
            if x % 17 == 0:
                level -= 1.1
            elif x % 17 == 1:
                level += .3
            im.putpixel((x, y), tone(x, y, level, WALL))
    d = ImageDraw.Draw(im)
    for y in (0, 1, 2, 3, 4, 5, 6):                                   # 梁
        for x in range(W):
            im.putpixel((x, y), tone(x, y, .3 + glow(x, y) * 2.2 - (y > 4), WOOD))
    d.line([(0, 7), (W, 7)], fill=INK)


def shelf(im, x0, x1, y):
    d = ImageDraw.Draw(im)
    d.rectangle([x0, y, x1, y + 5], fill=INK)
    for yy in range(y + 1, y + 5):
        for x in range(x0 + 1, x1):
            im.putpixel((x, yy), tone(x, yy, 1.1 + glow(x, yy) * 2.6 - (yy - y) * .35, WOOD))
    for x in range(x0 + 1, x1):                                       # 棚の下の影
        for k in range(1, 6):
            if (x + k) % 2 == 0 and y + 5 + k < H:
                im.putpixel((x, y + 5 + k), mix(im.getpixel((x, y + 5 + k)), INK, .45))


def crate(im, x, y, w, h):
    d = ImageDraw.Draw(im)
    d.rectangle([x, y, x + w, y + h], fill=INK)
    for yy in range(y + 1, y + h):
        for xx in range(x + 1, x + w):
            edge = xx - x < 4 or x + w - xx < 4 or yy - y < 4 or y + h - yy < 4
            im.putpixel((xx, yy), tone(xx, yy, (1.5 if edge else .7) + glow(xx, yy) * 1.8, WOOD))
    d.rectangle([x + 4, y + 4, x + w - 4, y + h - 4], outline=WOOD[0])
    d.line([(x + 5, y + h - 5), (x + w - 5, y + 5)], fill=WOOD[1], width=3)


def sack(im, x, y, w, h):
    mask = Image.new('1', (W, H))
    m = ImageDraw.Draw(mask)
    m.rounded_rectangle([x, y + 5, x + w, y + h], radius=6, fill=1)
    m.polygon([(x + w // 2 - 6, y), (x + w // 2 + 6, y), (x + w // 2 + 3, y + 6), (x + w // 2 - 3, y + 6)], fill=1)
    for yy in range(max(0, y - 1), min(H, y + h + 2)):
        for xx in range(max(0, x - 1), min(W, x + w + 2)):
            if mask.getpixel((xx, yy)):
                im.putpixel((xx, yy), tone(xx, yy, 1 + glow(xx, yy) * 1.7 - (xx - x) / w * 1.1 - (yy - y) / h * .5, STRAW))
            elif any(0 <= a < W and 0 <= b < H and mask.getpixel((a, b)) for a, b in ((xx + 1, yy), (xx - 1, yy), (xx, yy + 1), (xx, yy - 1))):
                im.putpixel((xx, yy), INK)
    ImageDraw.Draw(im).line([(x + w // 2 - 4, y + 5), (x + w // 2 + 4, y + 5)], fill=(150, 60, 44))


def store():
    im = Image.new('RGB', (W, H))
    wall(im)
    sack(im, 6, 62, 26, 30)
    sack(im, 26, 68, 24, 24)
    crate(im, 222, 74, 40, 34)
    shelf(im, 0, 62, 92)
    shelf(im, 116, W - 1, 62)
    for x in (118, W - 8):                                            # 棚の支え
        ImageDraw.Draw(im).polygon([(x, 68), (x + 5, 68), (x, 76)], fill=INK)
    return im


def counter():
    im = Image.new('RGB', (W, 60))
    for y in range(60):
        for x in range(W):
            if y < 12:
                fold = 0
                level = 3.0 - abs(x - 120) / 130 - (y < 1)
            else:
                fold = ((x * 2 + (x // 23) * 5) % 46) / 46
                level = 2.0 - abs(x - 120) / 170 - (.8 if fold < .22 else -.25 if fold > .8 else 0) - (y - 12) / 60
            im.putpixel((x, y), tone(x, y, level, CLOTH))
    d = ImageDraw.Draw(im)
    d.line([(0, 0), (W, 0)], fill=INK)
    d.line([(0, 12), (W, 12)], fill=CLOTH[0])
    d.line([(0, 13), (W, 13)], fill=CLOTH[1])
    for x in range(0, W, 6):                                          # 布のふち
        d.line([(x, 52), (x + 2, 52)], fill=STRAW[2])
    return im


def book(is_open):
    im = Image.new('RGBA', (26, 32))
    d = ImageDraw.Draw(im)
    d.rectangle([1, 0, 24, 31], fill=INK)
    d.rectangle([22, 2, 23, 30], fill=(238, 226, 196))
    d.rectangle([2, 1, 21, 30], fill=(44, 64, 98))
    d.line([(2, 1), (21, 1)], fill=(92, 120, 158))
    d.line([(2, 1), (2, 30)], fill=(92, 120, 158))
    d.line([(5, 2), (5, 30)], fill=(30, 42, 70))
    for y in (5, 11, 20, 26):                                         # とじ糸
        d.line([(2, y), (5, y)], fill=(238, 226, 196))
    if is_open:
        d.line([(2, 25), (7, 29)], fill=(204, 56, 46), width=2)
        d.line([(21, 25), (17, 30)], fill=(204, 56, 46), width=2)
    else:
        d.rectangle([2, 25, 23, 27], fill=(204, 56, 46))
        d.line([(2, 25), (23, 25)], fill=(240, 122, 98))
        d.rectangle([11, 23, 16, 29], fill=(150, 34, 38))
        d.rectangle([12, 24, 15, 27], fill=(204, 56, 46))
    return im


def lamp():
    im = Image.new('RGBA', (20, 34))
    d = ImageDraw.Draw(im)
    d.line([(10, 0), (10, 9)], fill=INK)
    d.polygon([(7, 9), (13, 9), (19, 17), (1, 17)], fill=INK)
    d.polygon([(8, 10), (12, 10), (16, 16), (4, 16)], fill=(98, 120, 92))
    d.line([(8, 10), (5, 15)], fill=(160, 180, 140))
    d.rectangle([5, 18, 15, 27], fill=INK)
    d.rectangle([6, 18, 14, 26], fill=(255, 233, 168))
    d.ellipse([8, 19, 12, 26], fill=(255, 179, 71))
    d.rectangle([9, 21, 11, 25], fill=(255, 251, 230))
    d.rectangle([7, 28, 13, 29], fill=INK)
    return im


def door():
    im = Image.new('RGB', (134, H))
    for y in range(H):
        for x in range(134):
            level = 1.7 - (1.0 if x % 19 == 0 else 0) + (.4 if x % 19 == 1 else 0) - y / 260
            im.putpixel((x, y), tone(x, y, level, WOOD))
    d = ImageDraw.Draw(im)
    for y in (16, 78, 140):
        d.rectangle([0, y, 133, y + 10], fill=INK)
        d.rectangle([0, y + 1, 133, y + 9], fill=WOOD[2])
        d.line([(0, y + 1), (133, y + 1)], fill=WOOD[3])
        for x in range(9, 134, 19):
            d.rectangle([x, y + 4, x + 1, y + 5], fill=INK)
    d.rectangle([118, 64, 124, 104], fill=INK)
    d.rectangle([119, 65, 122, 103], fill=(120, 122, 128))
    d.rectangle([131, 0, 133, H], fill=INK)
    return im


def main():
    os.makedirs(OUT, exist_ok=True)
    books = Image.new('RGBA', (52, 32))
    books.paste(book(False), (0, 0))
    books.paste(book(True), (26, 0))
    for name, im in (('store', store()), ('counter', counter()), ('book', books), ('lamp', lamp()), ('door', door())):
        im.save(f'{OUT}/{name}.png')


if __name__ == '__main__':
    main()
