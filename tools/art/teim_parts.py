#!/usr/bin/env python3
"""テイム専用の部品を、作者の絵（tools/art/source/teim.webp）から作り、js/teim_art.js に書く。

使い方: python3 tools/art/teim_parts.py
自軍のテイムだけに使う。カウボーイハット・ベスト・拳銃は、会話でも試合でもそのまま。
「呆れ」は、会話の画面に入れる場所がないので読まない。投手の後ろ姿は teim_pitcher.py で作る。
"""
import json
import os
from collections import Counter

from PIL import Image

import soldier_parts as base
import teim_pitcher

SOURCE = os.path.join(base.HERE, 'source', 'teim.webp')
OUT_JS = os.path.normpath(os.path.join(base.HERE, '..', '..', 'js', 'teim_art.js'))
DOT = 6                      # 見本の6画素を1ドットにすると、ほかの隊員と背丈がそろう
W, H = 76, 83
FACES = {'base': (104, 6), 'smirk': (772, 6), 'kiai': (1440, 6), 'shock': (104, 568), 'cry': (772, 568)}  # 左上
CENTER, NECK, FOOT = 38, 52, 81   # 体の中心の列、頭と胴の境目、足の裏
FOOT_TOP = 72
INK = teim_pitcher.INK
VEST, VEST_SHADE, SHIRT, SHIRT_SHADE = teim_pitcher.VEST, teim_pitcher.VEST_SHADE, teim_pitcher.SHIRT, teim_pitcher.SHIRT_SHADE
PALETTE = [
    *teim_pitcher.PALETTE,
    (255, 255, 255), (36, 72, 108), (106, 184, 226), (173, 198, 222),    # 白目・瞳・瞳の光と涙・涙の影
    (250, 106, 107), (193, 82, 81), (190, 128, 104),                     # 口の中・唇・閉じた口
]
LIP = (190, 128, 104)
MOUTH_BOX = (33, 44, 45, 50)  # 口が細くて、縮めると途切れる表情は、見本の形で引き直す（左, 上, 右, 下）
MOUTHS = {
    'base': [(34, 47), *((x, 48) for x in range(35, 42)), (42, 47)],
    'smirk': [*((x, 48) for x in range(35, 39)), *((x, 47) for x in range(39, 42)), (42, 46), (43, 45)],
}
CHEEK_LEFT = 46              # 右の頬が始まる列
HAIR_LEFT = 54               # 右の横の髪が始まる列
HAT_ROWS = 27                # ここまでは帽子だけ
INK_SUM, INK_DOTS = 150, 11  # これより暗い画素が、1ドットの中にこれだけあれば輪郭線
FACE_BOX = (22, 30, 55, 51)  # 表情ごとに差し替える範囲（左, 上, 右, 下）
HAT_BOTTOM = 30              # 顔の上の、つばの下の端
HAND = {'left': (19, 63), 'right': (56, 63)}
HAND_R = 6.6
CORE_BOTTOM = {68: 11, 69: 10, 70: 7}        # すその、中心から端までの幅（行ごと）
CORE_HALF = {53: 9, 54: 10, 55: 10, 56: 10}
CORE_WIDTH = 11
GUN_BOX = (25, 64, 30, 71)   # 腰の拳銃（左, 上, 右, 下）
GUN_SHIFT = {'front': 0, 'open': 4}          # 体の向きに合わせて拳銃をずらす。本塁を向くと体の奥に隠れる


def to_dots(source, name):
    """6x6ごとに、いちばん多い色へまとめる。細い線は優先して残す。"""
    left, top = FACES[name]
    out = Image.new('RGBA', (W, H))
    for y in range(H):
        colors = teim_pitcher.HAT_COLORS if y < HAT_ROWS else PALETTE
        for x in range(W):
            block = [source.getpixel((left + x * DOT + i, top + y * DOT + j)) for i in range(DOT) for j in range(DOT)]
            solid = [c for c in block if not teim_pitcher.is_green(c)]
            if len(solid) * 2 < len(block):
                continue
            is_ink = sum(sum(c) < INK_SUM for c in solid) >= INK_DOTS
            color = INK if is_ink else Counter(teim_pitcher.nearest(c, colors) for c in solid).most_common(1)[0][0]
            out.putpixel((x, y), color + (255,))
    if name in MOUTHS:
        out.paste(teim_pitcher.SKIN + (255,), MOUTH_BOX)
        for spot in MOUTHS[name]:
            out.putpixel(spot, LIP + (255,))
    return out


def figures():
    """会話の画面で使う、表情ごとの全身（talk_parts.py が img/talk/ に書く）。"""
    source = Image.open(SOURCE).convert('RGB')
    return {name: to_dots(source, name) for name in FACES}


def heads(dots):
    """手が重なっていない「にやり」の頭に、それぞれの表情の顔をはめる。"""
    bare = base.take(dots['smirk'], lambda x, y: y <= NECK)
    result = {}
    for name, im in dots.items():
        head = bare.copy()
        head.paste(im.crop(FACE_BOX), FACE_BOX[:2])
        result[name] = head
    return result


def side_head(head):
    """本塁のほうへ少し向けた頭。帽子はそのままで、顔の中だけを左へ回す。"""
    out = head.copy()
    base.turn(head, out, range(HAT_BOTTOM, NECK - 2), 21, 55, 9)
    for y in range(HAT_BOTTOM, NECK - 2):     # 右の髪は動かさず、頬にもはみ出させない
        for x in range(CHEEK_LEFT, 56):
            if x >= HAIR_LEFT or out.getpixel((x, y))[:3] in teim_pitcher.HAIRS:
                out.putpixel((x, y), head.getpixel((x, y)))
    return out


def core_half(y):
    return CORE_BOTTOM.get(y, CORE_HALF.get(y, CORE_WIDTH))


def core(im):
    """腕と拳銃を除いた胴。切り口に輪郭線を引く。"""
    out = Image.new('RGBA', im.size)
    for y in range(NECK + 1, max(CORE_BOTTOM) + 1):
        half = core_half(y)
        for x in range(CENTER - half, CENTER + half + 1):
            is_rim = abs(x - CENTER) == half or y == max(CORE_BOTTOM) or half > core_half(y + 1) > 0 and abs(x - CENTER) > core_half(y + 1)
            color = im.getpixel((x, y))
            mirror = im.getpixel((2 * CENTER - x, y))
            is_gun = x < GUN_BOX[2] and y >= GUN_BOX[1]
            out.putpixel((x, y), INK + (255,) if is_rim else mirror if is_gun else color)
    return out


def turned_core(front, gun, view, degrees):
    out = front.copy()
    for y in range(NECK + 1, max(CORE_BOTTOM)):
        half = core_half(y)
        base.turn(front, out, [y], CENTER - half + 1, CENTER + half - 1, degrees, 1)
    if view in GUN_SHIFT:
        out.paste(gun, (GUN_BOX[0] + GUN_SHIFT[view], GUN_BOX[1]), gun)
    return out


def in_hand(side):
    cx, cy = HAND[side]
    return lambda x, y: (x - cx) ** 2 + (y - cy) ** 2 <= HAND_R ** 2


def build():
    dots = figures()
    neck = (CENTER, NECK)
    faces = heads(dots)
    parts = {f'head_{name}': base.encode(im, neck) for name, im in faces.items()}
    parts.update({f'head_side_{name}': base.encode(side_head(faces[name]), neck) for name in ('base', 'kiai')})

    front = core(dots['kiai'])
    gun = dots['kiai'].crop(GUN_BOX)
    for view, degrees in (('side', 30), ('front', 0), ('open', -24)):
        parts[f'core_{view}'] = base.encode(turned_core(front, gun, view, degrees), neck)

    for side in HAND:
        parts[f'hand_{side}'] = base.encode(teim_pitcher.in_circle(dots['smirk'], in_hand(side)), HAND[side])
    for side, keep, anchor in (('left', lambda x, y: y >= FOOT_TOP and x < CENTER, (25, FOOT)), ('right', lambda x, y: y >= FOOT_TOP and x >= CENTER, (51, FOOT))):
        parts[f'foot_{side}'] = base.encode(base.take(dots['smirk'], keep), anchor)
    parts.update(teim_pitcher.parts())
    return {f'{name}_teim': part for name, part in parts.items()}


def main():
    parts = build()
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write('// 自動生成（tools/art/teim_parts.py）。手で直さない。自軍のテイムだけに使う。\nexport const TEIM_ART = {\n')
        for name, part in parts.items():
            f.write(f'  {name}: {json.dumps(part, separators=(",", ":"))},\n')
        f.write('};\n')
    print({name: (part['w'], part['h'], part['ox'], part['oy'], len(part['pal'])) for name, part in parts.items()})


if __name__ == '__main__':
    main()
