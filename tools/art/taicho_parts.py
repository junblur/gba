#!/usr/bin/env python3
"""犬の「タイチョー」の立ち絵を、作者の絵（tools/art/source/taicho.webp）から作り、img/talk/ の taicho.png と taicho_calm.png に書く。

使い方: python3 tools/art/taicho_parts.py   （作り直したら、python3 tools/stamp_images.py も実行する）
- 使うのは、作者の絵にある6つの表情だけ。別の姿や、物をくわえた絵は描き足さない（作者の指定）
- 隊員と同じ縮め方だと人と同じ背丈になるので、高さ約57ドットまで縮める（作者の指定で、はじめの44から大きくした）
- 「呆れ」は taicho_calm。表情は5つまでなので、会話では looks で差し替える
"""
import os

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SOURCE = os.path.join(HERE, 'source', 'taicho.webp')
OUT = os.path.join(HERE, '..', '..', 'img', 'talk')
DOT = 7.7                          # 見本の約8画素を1ドットにする
W, H = 46, 58
FACES = {'base': (179, 55), 'smirk': (847, 55), 'kiai': (1514, 55), 'shock': (179, 618), 'cry': (847, 618)}  # 左上
CALM = (1514, 618)                 # 「呆れ」
FINE = 4                           # 1ドットを、縦横にこの数へ分けて色を見る

INK, BROWN = (54, 28, 20), (104, 66, 50)
FUR, FUR_SHADE, FUR_DARK = (254, 247, 234), (232, 214, 194), (200, 172, 150)
EAR, EAR_DARK = (238, 178, 156), (204, 138, 118)
RED, RED_DARK, TONGUE = (206, 52, 46), (140, 32, 30), (226, 110, 100)
TAG, TAG_LIGHT = (160, 164, 172), (206, 210, 216)
WHITE, TEAR, TEAR_DARK = (255, 255, 255), (184, 224, 244), (110, 170, 214)
BODY = [INK, BROWN, FUR, FUR_SHADE, FUR_DARK]
EAR_ROWS, COLLAR_ROWS = 14, (35, 43)
MOUTH_BOX, EYE_BOX = (13, 25, 27, 35), (5, 18, 36, 32)
SWEAT_LEFT = 39                    # 「驚き」で、体の外に汗が飛んでいる列
INK_SHARE = 0.42                   # 1ドットの中で、輪郭線がこれだけあれば線にする
# 縮めるとつぶれる所。{表情: {色: [(列, 行)]}}
def area(xs, ys):
    return [(x, y) for x in range(*xs) for y in range(*ys)]


def ring(left):
    """「驚き」の丸い目の輪。left は左の端の列。"""
    return [*((left + i, y) for i in (2, 3, 4, 5) for y in (19, 26)), *((left + i, y) for i in (1, 6) for y in (20, 25)),
            *((left + i, y) for i in (0, 7) for y in range(21, 25))]


EYES = (8, 23)                     # 「驚き」の目の、左の端の列
FIXES = {
    'base': {FUR: area((13, 19), (29, 32)) + area((20, 27), (29, 32)),
             BROWN: [(14, 29), (15, 30), (16, 31), (17, 31), (18, 31), (19, 30), (20, 31), (21, 31), (22, 31), (23, 30), (24, 29)]},
    'smirk': {TONGUE: [(20, 32), (21, 32)]},
    'kiai': {INK: [(20, 29)], TONGUE: [(20, 32), (21, 32)], WHITE: [(17, 31), (22, 31)]},
    'shock': {FUR: area((7, 17), (18, 28)) + area((22, 33), (18, 28)),
              WHITE: [spot for x in EYES for spot in area((x + 1, x + 7), (21, 25)) + area((x + 2, x + 6), (20, 26))],
              INK: [spot for x in EYES for spot in [*ring(x), (x + 4, 23)]], TEAR_DARK: [(41, 14), (42, 14)]},
    'cry': {FUR: area((15, 24), (31, 34)), BROWN: [(19, 31), (18, 32), (19, 32), (20, 32), (17, 33), (21, 33)]},
    'calm': {FUR: area((15, 25), (31, 33)), BROWN: [*((x, 31) for x in range(17, 23)), (16, 32), (23, 32)]},
}
BODY_TOP = 36                      # 首輪から下は、どの表情でも「基本」と同じにする


def is_green(color):
    r, g, b = color
    return g > r + 6 and g > b + 12


def is_in(box, x, y):
    return box[0] <= x < box[2] and box[1] <= y < box[3]


def distance(a, b):
    return sum((p - q) ** 2 for p, q in zip(a, b))


def colors_at(name, x, y):
    """その場所にある色だけから選ぶ。似た色が、ほかの場所の色に化けるのを防ぐ。"""
    if COLLAR_ROWS[0] <= y < COLLAR_ROWS[1] and 7 <= x < 33:
        return [*BODY, RED, RED_DARK, *([TAG, TAG_LIGHT] if 17 <= x < 23 and y >= 36 else [])]
    if name == 'shock' and x >= 32 and y < COLLAR_ROWS[0]:
        return [*BODY, TEAR, TEAR_DARK]
    if y < EAR_ROWS and name != 'cry':
        return [*BODY, EAR, EAR_DARK]
    if is_in(MOUTH_BOX, x, y):
        return [*BODY, *([TONGUE, RED_DARK] if name in ('smirk', 'kiai', 'shock') else [])]
    if is_in(EYE_BOX, x, y):
        return [*BODY, *([WHITE] if name == 'shock' else []), *([TEAR, TEAR_DARK] if name == 'cry' else [])]
    return BODY


def close_outline(im):
    """背景に接するドットを輪郭線にする。縮めたときにかすれた線をつなぐ。飛んでいる汗（右の端）はそのまま。"""
    out = im.copy()
    for y in range(H):
        for x in range(SWEAT_LEFT):
            around = [(x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)]
            is_edge = any(not (0 <= i < W and 0 <= j < H) or im.getpixel((i, j))[3] == 0 for i, j in around)
            if im.getpixel((x, y))[3] and is_edge:
                out.putpixel((x, y), INK + (255,))
    return out


def to_dots(source, name, corner):
    left, top = corner
    size = (W * FINE, H * FINE)
    area = source.crop((left, top, left + round(W * DOT), top + round(H * DOT))).resize(size, Image.BOX)
    out = Image.new('RGBA', (W, H))
    for y in range(H):
        for x in range(W):
            block = [area.getpixel((x * FINE + i, y * FINE + j)) for i in range(FINE) for j in range(FINE)]
            solid = [c for c in block if not is_green(c)]
            if len(solid) * 2 < len(block):
                continue
            colors = colors_at(name, x, y)
            dark = sum(sum(c) < 230 for c in solid)
            mean = tuple(sum(c[k] for c in solid) / len(solid) for k in range(3))
            color = INK if dark >= INK_SHARE * len(block) else min(colors, key=lambda c: distance(c, mean))
            out.putpixel((x, y), color + (255,))
    out = close_outline(out)
    for x in range(W):                      # 耳の先に1ドットだけ飛び出た分は、線に戻す
        if out.getpixel((x, 0))[3]:
            out.putpixel((x, 0), (0, 0, 0, 0))
            out.putpixel((x, 1), INK + (255,))
    paint(out, FIXES[name])
    return out


def paint(im, fixes):
    for color, dots in fixes.items():
        for spot in dots:
            im.putpixel(spot, color + (255,))


def main():
    source = Image.open(SOURCE).convert('RGB')
    figures = [to_dots(source, name, corner) for name, corner in FACES.items()]
    body = figures[0].crop((0, BODY_TOP, W, H))
    for figure in figures:
        figure.paste(body, (0, BODY_TOP))
    sheet = Image.new('RGBA', (W * len(figures), H))
    for index, figure in enumerate(figures):
        sheet.paste(figure, (index * W, 0))
    sheet.save(os.path.join(OUT, 'taicho.png'))
    calm = to_dots(source, 'calm', CALM)
    calm.paste(body, (0, BODY_TOP))
    calm_sheet = Image.new('RGBA', sheet.size)      # 表情を変えても同じ顔になるよう、5つとも同じ絵にする
    for index in range(len(FACES)):
        calm_sheet.paste(calm, (index * W, 0))
    calm_sheet.save(os.path.join(OUT, 'taicho_calm.png'))


if __name__ == '__main__':
    main()
