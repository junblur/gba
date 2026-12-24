#!/usr/bin/env python3
"""ガスパル専用の部品を、作者の絵（tools/art/source/gaspar.webp）から作り、js/gaspar_art.js に書く。

使い方: python3 tools/art/gaspar_parts.py
自軍のガスパルだけに使う。見本の6番目（他部隊の兵）は読まない。
部品の形式と基準点は soldier_parts.py と同じ。後ろ姿は見本にないので、帽子と上着の形から起こす。
"""
import json
import os
from collections import Counter

from PIL import Image

import soldier_parts as base

SOURCE = os.path.join(base.HERE, 'source', 'gaspar.webp')
OUT_JS = os.path.normpath(os.path.join(base.HERE, '..', '..', 'js', 'gaspar_art.js'))
DOT = 6                      # 見本の6画素を1ドットにすると、ほかの隊員と背丈がそろう
W, H = 76, 83
FACES = {'base': (100, 6), 'smirk': (767, 6), 'kiai': (1436, 6), 'shock': (100, 569), 'cry': (767, 569)}  # 左上
CENTER, NECK, FOOT = 38, 52, 81   # 体の中心の列、頭と胴の境目、足の裏
FOOT_TOP = 72
BELT_TOP = 61
HEM = 70                     # 上着のすその輪郭線の行
INK = base.OUTLINE
HAT_COLORS = {(124, 112, 57), (96, 80, 49), (162, 145, 88), (158, 152, 58)}
INK_SUM, INK_DOTS = 150, 11  # これより暗い画素が、1ドットの中にこれだけあれば輪郭線
HAT, HAT_DARK, HAIR, SKIN, SKIN_SHADE = (124, 112, 57), (96, 80, 49), (70, 48, 44), (181, 114, 80), (155, 83, 62)
COAT, COAT_DARK = (121, 108, 60), (100, 88, 50)
PALETTE = [                  # 見本から拾った色
    INK, HAT, HAT_DARK, HAIR, SKIN, SKIN_SHADE, COAT_DARK,
    (162, 145, 88), (158, 152, 58), (98, 75, 64),                        # 帽子の光・帯・髪の光
    (255, 255, 255), (192, 183, 201), (173, 49, 48), (237, 196, 49),     # 白目・その影・襟章・金具
    (71, 38, 22), (122, 68, 34), (93, 44, 22),                           # ベルト・靴・靴の影
    (100, 185, 236), (182, 233, 252), (236, 100, 98),                    # 涙・口の中
]
FACE_BOX = (23, 26, 55, 51)  # 表情ごとに差し替える範囲（左, 上, 右, 下）
HAND = {'left': (18, 56), 'right': (59, 56)}
HAND_R = 6.8


def nearest(color):
    return min(PALETTE, key=lambda c: base.distance(c, color))


def to_dots(source, name):
    """6x6ごとに、いちばん多い色へまとめる。細い線は優先して残す。"""
    left, top = FACES[name]
    out = Image.new('RGBA', (W, H))
    for y in range(H):
        for x in range(W):
            block = [source.getpixel((left + x * DOT + i, top + y * DOT + j)) for i in range(DOT) for j in range(DOT)]
            solid = [c for c in block if not base.is_background(c)]
            if len(solid) * 2 < len(block):
                continue
            is_ink = sum(sum(c) < INK_SUM for c in solid) >= INK_DOTS
            color = INK if is_ink else Counter(map(nearest, solid)).most_common(1)[0][0]
            out.putpixel((x, y), color + (255,))
    return base.clean_edge(out)


def heads(dots):
    """手が重なっていない「にやり」の頭に、それぞれの表情の顔をはめる。"""
    bare = base.take(dots['smirk'], lambda x, y: y <= NECK and not (y >= 50 and abs(x - CENTER) > 15))
    result = {}
    for name, im in dots.items():
        head = bare.copy()
        face = im.crop(FACE_BOX)
        head.paste(face, FACE_BOX[:2])
        result[name] = head
    return result


def side_head(head):
    """本塁のほうへ少し向けた頭。帽子はそのままで、顔の中だけを左へ回す。"""
    turned = head.copy()
    base.turn(head, turned, range(30, NECK - 2), 21, 56, 9)
    out = head.copy()
    for x in range(22, 55):
        for y in range(brim_bottom(head, x) + 2, NECK - 2):
            if turned.getpixel((x, y))[:3] not in HAT_COLORS:
                out.putpixel((x, y), turned.getpixel((x, y)))
    return out


def coat_half(y):
    """上着の、中心から端までの幅。すそへ向かって広がる。"""
    return min(9 + (y - NECK) // 2, 11 + max(0, y - 58) // 4)


def coat(im):
    """腕を除いた上着。切り口に輪郭線を引く。"""
    out = Image.new('RGBA', im.size)
    for y in range(NECK + 1, HEM + 1):
        half = coat_half(y) - (y == HEM)
        for x in range(CENTER - half, CENTER + half + 1):
            is_rim = abs(x - CENTER) == half or y == HEM
            out.putpixel((x, y), INK + (255,) if is_rim else im.getpixel((x, y)))
    return out


def coat_back(front):
    """後ろ姿の上着。すその中央に切れ目を入れる。"""
    out = front.copy()
    for y in range(NECK + 1, HEM):
        for x in range(CENTER - coat_half(y) + 1, CENTER + coat_half(y)):
            is_vent = x == CENTER and y > 62
            is_shade = x > CENTER + coat_half(y) - 4 or y > HEM - 2 or x == CENTER
            out.putpixel((x, y), (INK if is_vent else COAT_DARK if is_shade else COAT) + (255,))
    return out


def turned_coat(core, degrees):
    out = core.copy()
    for y in range(NECK + 1, HEM):
        half = coat_half(y)
        base.turn(core, out, [y], CENTER - half + 1, CENTER + half - 1, degrees, 1)
        if y < BELT_TOP:
            thin_ink(out, y, half)
    return out


def thin_ink(im, y, half):
    """回したときに太く伸びた線を、1ドットに戻す。"""
    run = 0
    for x in range(CENTER - half + 1, CENTER + half):
        run = run + 1 if im.getpixel((x, y))[:3] == INK else 0
        if run > 1:
            im.putpixel((x, y), COAT_DARK + (255,))


def brim_bottom(head, x):
    """その列で、つばがどの行まであるか"""
    return max((y for y in range(20, 38) if head.getpixel((x, y))[:3] in HAT_COLORS), default=0)


def back_head(head):
    """ななめ後ろから見た頭。前から見た帽子を左右に返し、顔のところを髪とうなじにする。"""
    front = head.transpose(Image.FLIP_LEFT_RIGHT)
    center = W - 1 - CENTER
    out = front.copy()
    for y in range(26, NECK):
        skin = [x for x in range(center - 18, center + 19) if front.getpixel((x, y))[:3] in (SKIN, SKIN_SHADE)]
        for x in range(min(skin), max(skin) + 1) if skin else []:
            top = next(j for j in range(26, NECK) if front.getpixel((x, j))[:3] in (SKIN, SKIN_SHADE, INK) and j > brim_bottom(front, x))
            if y < top:
                continue
            hairline = 44 - (abs(x - center) // 4) ** 2 // 6
            color = HAIR if y < hairline else SKIN_SHADE if y == hairline or x > center + 11 else SKIN
            out.putpixel((x, y), color + (255,))
    return out, center


def in_hand(side):
    cx, cy = HAND[side]
    return lambda x, y: (x - cx) ** 2 + (y - cy) ** 2 <= HAND_R ** 2


def build():
    source = Image.open(SOURCE).convert('RGB')
    dots = {name: to_dots(source, name) for name in FACES}
    near = lambda im, anchor: base.encode(base.enlarge(im, base.NEAR_SCALE), [v * base.NEAR_SCALE for v in anchor])
    neck = (CENTER, NECK)
    faces = heads(dots)
    parts = {f'head_{name}': base.encode(im, neck) for name, im in faces.items()}
    parts.update({f'head_side_{name}': base.encode(side_head(faces[name]), neck) for name in ('base', 'kiai')})
    back, back_center = back_head(faces['smirk'])
    parts['near_head_back'] = near(back, (back_center, NECK))

    front = coat(dots['kiai'])
    for view, degrees in (('side', 30), ('front', 0), ('open', -24)):
        parts[f'core_{view}'] = base.encode(turned_coat(front, degrees), neck)
    behind = coat_back(front)
    for view, degrees in (('side', 30), ('square', 0), ('open', -24)):
        parts[f'near_core_back_{view}'] = near(turned_coat(behind, degrees), neck)

    for side in HAND:
        parts[f'hand_{side}'] = base.encode(base.take(dots['kiai'], in_hand(side)), HAND[side])
    parts['near_hand_right'] = near(base.take(dots['kiai'], in_hand('right')), HAND['right'])
    for side, keep, anchor in (('left', lambda x, y: y >= FOOT_TOP and x < CENTER, (26, FOOT)), ('right', lambda x, y: y >= FOOT_TOP and x >= CENTER, (51, FOOT))):
        foot = base.take(dots['smirk'], keep)
        parts[f'foot_{side}'] = base.encode(foot, anchor)
        if side == 'right':
            parts['near_foot_right'] = near(foot, anchor)
    return {f'{name}_gaspar': part for name, part in parts.items()}


def main():
    parts = build()
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write('// 自動生成（tools/art/gaspar_parts.py）。手で直さない。自軍のガスパルだけに使う。\nexport const GASPAR_ART = {\n')
        for name, part in parts.items():
            f.write(f'  {name}: {json.dumps(part, separators=(",", ":"))},\n')
        f.write('};\n')
    print({name: (part['w'], part['h'], part['ox'], part['oy'], len(part['pal'])) for name, part in parts.items()})


if __name__ == '__main__':
    main()
