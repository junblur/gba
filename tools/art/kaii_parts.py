#!/usr/bin/env python3
"""怪異ルートの絵。三〇七札（道具の絵。item_icons.py が使う）と、白い落下傘・上を向いた軍靴（img/talk/）。1ドットを1pxで見せる。

使い方: ~/miniconda3/bin/python3 -B tools/art/kaii_parts.py （描き直したら、tools/stamp_images.py も実行する。札は item_icons.py を実行する）
落下傘は布とひもだけで、人の体は描かない。軍靴は、作者の絵（img/talk/boot.png）を、つま先が上になるように回しただけ。
"""
import math
import os

from PIL import Image, ImageDraw

import summer_cap

TALK = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'talk'))
INK = summer_cap.INK
# 漢数字。5ドット四方
GLYPHS = {
    '三': ['11111', '00000', '01110', '00000', '11111'],
    '〇': ['01110', '10001', '10001', '10001', '01110'],
    '七': ['01000', '11111', '01000', '01001', '00111'],
}
RUSTY = {'face': (168, 104, 58), 'dark': (116, 64, 42), 'light': (208, 150, 88), 'text': (62, 30, 26), 'cord': (120, 104, 84), 'cord_dark': (82, 68, 58)}
FRESH = {'face': (176, 170, 146), 'dark': (120, 114, 100), 'light': (226, 222, 202), 'text': (74, 46, 28), 'cord': (190, 172, 136), 'cord_dark': (138, 118, 92)}
POLISHED = {'face': (186, 138, 88), 'dark': (128, 86, 58), 'light': (238, 204, 148), 'text': (62, 30, 26), 'cord': (120, 104, 84), 'cord_dark': (82, 68, 58)}
RUST_SPOTS = [((10, 11), (128, 62, 38)), ((11, 12), (128, 62, 38)), ((10, 12), (222, 132, 66)), ((21, 20), (128, 62, 38)), ((21, 21), (222, 132, 66)), ((20, 22), (128, 62, 38)), ((11, 23), (128, 62, 38)), ((12, 24), (222, 132, 66)), ((20, 9), (222, 132, 66)), ((21, 10), (128, 62, 38))]
SOIL_SPOTS = [((9, 21), 3), ((12, 25), 2), ((20, 24), 3), ((19, 27), 2)]



def tag(tone, spots=None):
    """認識票の形。輪郭線は、item_icons.py の outlined が付ける。"""
    def shape(d):
        # 首ひもの輪。上の穴を通る
        d.ellipse([9, 0, 22, 11], outline=tone['cord_dark'], width=2)
        d.arc([9, 0, 22, 11], 180, 300, fill=tone['cord'], width=2)
        d.ellipse([7, 5, 24, 30], fill=tone['dark'])
        d.ellipse([7, 5, 23, 29], fill=tone['face'])
        d.arc([8, 6, 22, 28], 165, 285, fill=tone['light'])
        d.rectangle([15, 7, 16, 8], fill=INK)
        d.line([(15, 4), (15, 6)], fill=tone['cord'])
        d.line([(16, 4), (16, 6)], fill=tone['cord_dark'])
        for n, letter in enumerate('三〇七'):
            for j, row in enumerate(GLYPHS[letter]):
                for i, dot in enumerate(row):
                    if dot == '1':
                        d.point((13 + i, 10 + n * 6 + j), fill=tone['text'])
        if spots == 'rust':
            for at, color in RUST_SPOTS:
                d.point(at, fill=color)
        elif spots == 'soil':
            for (x, y), size in SOIL_SPOTS:
                d.rectangle([x, y, x + size - 1, y + 1], fill=(96, 62, 42))
                d.point((x, y), fill=(136, 92, 58))
    return shape


TAGS = {'tag_307': tag(RUSTY, 'rust'), 'tag_polished': tag(POLISHED), 'tag_clean': tag(FRESH), 'tag_soil': tag(FRESH, 'soil')}


def outlined(im):
    out = im.copy()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            near = [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
            if not im.getpixel((x, y))[3] and any(0 <= i < w and 0 <= j < h and im.getpixel((i, j))[3] for i, j in near):
                out.putpixel((x, y), INK + (255,))
    return out


W, H = 112, 46
CLOTH, SHADE, DEEP, LIGHT = (232, 228, 212), (200, 196, 186), (150, 148, 152), (255, 253, 242)
FLAT_RISE = 0.36   # まだ平らな布の、ふくらみの割合
LEFT, RIGHT = 2, 95   # 布の両端。右へ、つりひもが伸びる


def top_of(x, rise=1.0):
    """布のふくらみの上の端。人の形には見せず、低くうねらせる。"""
    q = (x - LEFT) / (RIGHT - LEFT)
    if not 0 <= q <= 1:
        return H - 3
    edge = min(1, q / 0.12, (1 - q) / 0.12) ** 0.6
    return H - 4 - edge * rise * (24 + 7 * math.sin(q * 5.2 + 0.2) + 2.2 * math.sin(q * 17) + 1.2 * math.sin(q * 31))


def parachute(rise=1.0):
    im = Image.new('RGBA', (W, H))
    d = ImageDraw.Draw(im)
    for x in range(LEFT, RIGHT + 1):
        top, hem = round(top_of(x, rise)), H - 3 - (1 if (x // 6) % 2 else 0)
        for y in range(top, hem + 1):
            depth = (y - top) / max(1, hem - top)
            color = LIGHT if y - top < 3 else SHADE if depth > 0.72 else CLOTH
            im.putpixel((x, y), color + (255,))
    # ひだ。横へ流れる、やわらかいしわ
    for x, base, length, bend in ((8, 29, 26, 6), (20, 20, 22, 5), (34, 29, 27, 6), (50, 22, 20, 5), (60, 35, 26, 3), (14, 37, 22, 3), (72, 28, 17, 5), (42, 38, 16, 2), (28, 14, 14, 2), (66, 24, 14, 3)):
        y = H - 4 - (H - 4 - base) * rise
        for i in range(length):
            q = i / (length - 1)
            at = (x + i, round(y - bend * rise * math.sin(q * math.pi * 0.8)))
            if top_of(at[0], rise) + 2 < at[1] < H - 4:
                d.point(at, fill=DEEP if 0.15 < q < 0.8 else SHADE)
                d.point((at[0], at[1] - 1), fill=LIGHT)
    out = outlined(im)
    d = ImageDraw.Draw(out)
    for points in ([(94, 41), (98, 42), (111, 38)], [(94, 42), (100, 43), (111, 41)], [(93, 43), (101, 44), (111, 44)]):   # 地面に伸びた、つりひも
        d.line(points, fill=INK)
    return out


def main():
    with Image.open(os.path.join(TALK, 'boot.png')) as boot:
        pictures = {'parachute_flat': parachute(FLAT_RISE), 'parachute': parachute(), 'boot_up': boot.convert('RGBA').transpose(Image.ROTATE_270)}
    for name, im in pictures.items():
        im.save(os.path.join(TALK, f'{name}.png'), optimize=True)
        print(name, im.size)


if __name__ == '__main__':
    main()
