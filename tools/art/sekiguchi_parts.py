#!/usr/bin/env python3
"""堰口専用の部品を、作者の絵（tools/art/source/sekiguchi.webp）から作り、js/sekiguchi_art.js に書く。

使い方: python3 tools/art/sekiguchi_parts.py
自軍の堰口だけに使う。見本の6番目（他部隊の兵）は読まない。
見本の並びは soldier.webp と同じなので、同じ大きさのドットにして、同じ切り出し方をする。
"""
import json
import os
from collections import Counter

from PIL import Image

import soldier_parts as base

SOURCE = os.path.join(base.HERE, 'source', 'sekiguchi.webp')
OUT_JS = os.path.normpath(os.path.join(base.HERE, '..', '..', 'js', 'sekiguchi_art.js'))
SCALE = 2000 / 1024          # 見本は soldier.webp の約2倍の大きさ
LOOK = 'sekiguchi'
FACES = [name for name in base.FACES if name != 'rival']
NECK = (32, base.HEAD_BOTTOM)
INK, FRAME, GOLD = base.OUTLINE, (45, 48, 46), (245, 205, 29)
INK_SHARE, FRAME_SHARE, MOUTH_SHARE = 0.4, 0.4, 0.25   # 細い線は、1ドットの中にこれだけあれば残す
FACE_BOX = (14, 28, 50, 51)
MOUTH_BOX = (24, 44, 40, 50) # 口のあたり（左, 上, 右, 下）。線が細いので、少しでも残す
TEMPLE_ROW, TEMPLE = 36, range(43, 54)   # ななめ後ろから見える、眼鏡のつる
PALETTE = [                  # 見本から拾った色
    INK, FRAME,
    (148, 127, 59), (119, 99, 37), (191, 165, 99), (160, 129, 72),       # 帽子と服・影・垂れ布・布の影
    (240, 161, 113), (218, 125, 81), (232, 129, 105),                    # 肌・影・頬
    (255, 255, 255), (205, 196, 222), (112, 66, 58),                     # 白目・その影・瞳
    GOLD, (211, 59, 53), (91, 53, 20), (121, 72, 36),          # 星と金具・襟章・ベルト・靴
    (100, 185, 236), (182, 233, 252), (250, 98, 97),                     # 汗と涙・その光・口の中
]


def nearest(color):
    return min(PALETTE, key=lambda c: base.distance(c, color))


def dot_color(block, ink_share):
    """1ドット分の画素を1色にする。背景なら None。"""
    solid = [c for c in block if not base.is_background(c)]
    if len(solid) * 2 < len(block):
        return None
    count = Counter(map(nearest, solid))
    for color, share in ((INK, ink_share), (FRAME, FRAME_SHARE)):
        if count[color] >= len(block) * share:
            return color
    return count.most_common(1)[0][0]


def cell(sheet, name):
    left, top = base.FACES[name]
    pitch = base.DOT * SCALE
    edge = lambda start, i: round(start * SCALE + i * pitch)
    out = Image.new('RGBA', (base.CELL_W // base.DOT, base.CELL_H // base.DOT))
    for y in range(out.height):
        for x in range(out.width):
            block = [sheet.getpixel((i, j)) for j in range(edge(top, y), edge(top, y + 1)) for i in range(edge(left, x), edge(left, x + 1))]
            is_mouth = MOUTH_BOX[0] <= x < MOUTH_BOX[2] and MOUTH_BOX[1] <= y < MOUTH_BOX[3]
            color = dot_color(block, MOUTH_SHARE if is_mouth else INK_SHARE)
            if color:
                out.putpixel((x, y), color + (255,))
    return without_specks(base.clean_edge(out))


def without_specks(im):
    """帽子と垂れ布に1ドットだけ残った、にじみの色を周りの色にする。顔の中と、帽子の金具は触らない。"""
    out = im.copy()
    for y in range(1, base.HEAD_BOTTOM - 1):
        for x in range(1, im.width - 1):
            if FACE_BOX[0] <= x < FACE_BOX[2] and y >= FACE_BOX[1] or im.getpixel((x, y))[:3] == GOLD or not im.getpixel((x, y))[3]:
                continue
            around = [im.getpixel((x + i, y + j)) for i in (-1, 0, 1) for j in (-1, 0, 1) if i or j]
            if im.getpixel((x, y)) not in around:
                out.putpixel((x, y), Counter(around).most_common(1)[0][0])
    return out



def with_buttons(im, model):
    """帽子の横の金具を、基本の絵にそろえる。表情が変わったときに、ちらつかせない。"""
    out = im.copy()
    for y in range(20, 28):
        for x in [*range(0, 12), *range(52, im.width)]:
            out.putpixel((x, y), model.getpixel((x, y)))
    return out


def without_cloth(im):
    """手と靴に混ざった服の色を取り除く。手のふちは輪郭線、靴の上は背景にする。"""
    cloth, out = set(PALETTE[2:6]), im.copy()
    hands = [base.in_hand(side) for side in base.HANDS]
    for y in range(im.height):
        for x in range(im.width):
            if im.getpixel((x, y))[:3] not in cloth:
                continue
            if y >= base.FOOT_TOP:
                out.putpixel((x, y), (0, 0, 0, 0))
            elif any(is_in(x, y) for is_in in hands):
                out.putpixel((x, y), INK + (255,))
    return out


def with_temple(head):
    out = head.copy()
    skin = {(240, 161, 113), (218, 125, 81)}
    for x in TEMPLE:
        if head.getpixel((x, TEMPLE_ROW))[:3] in skin:
            out.putpixel((x, TEMPLE_ROW), FRAME + (255,))
    return out


def build():
    sheet = Image.open(SOURCE).convert('RGB')
    dots = {name: cell(sheet, name) for name in FACES}
    dots = {name: with_buttons(im, dots['base']) for name, im in dots.items()}
    dots.update({name: base.without_fists(dots[name], dots['base']) for name in ('kiai', 'shock')})
    heads = {name: base.take(im, base.in_head) for name, im in dots.items()}
    near = lambda im, anchor: base.encode(base.enlarge(im, base.NEAR_SCALE), [v * base.NEAR_SCALE for v in anchor])

    parts = {f'head_{name}_{LOOK}': base.encode(im, NECK) for name, im in heads.items()}
    parts.update({f'head_side_{name}_{LOOK}': base.encode(base.side_head(heads[name]), NECK) for name in ('base', 'kiai')})
    parts[f'near_head_back_{LOOK}'] = near(with_temple(base.glance_head(heads['base'], base.back_head(heads['base']))), NECK)
    return {**parts, **base.team_parts(LOOK, without_cloth(dots['base']), near)}


def main():
    parts = build()
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write('// 自動生成（tools/art/sekiguchi_parts.py）。手で直さない。自軍の堰口だけに使う。\nexport const SEKIGUCHI_ART = {\n')
        for name, part in parts.items():
            f.write(f'  {name}: {json.dumps(part, separators=(",", ":"))},\n')
        f.write('};\n')
    print({name: (part['w'], part['h'], part['ox'], part['oy'], len(part['pal'])) for name, part in parts.items()})


if __name__ == '__main__':
    main()
