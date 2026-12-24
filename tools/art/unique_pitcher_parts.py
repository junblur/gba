#!/usr/bin/env python3
"""泉水専用の部品を、作者の絵（tools/art/source/unique_pitcher.webp）から作り、js/unique_pitcher_art.js に書く。

使い方: python3 tools/art/unique_pitcher_parts.py
投手の後ろ姿は source/unique_pitcher_back.webp から作る（unique_pitcher_back.py）。
自軍の泉水だけに使う。作り方は summer_cap.py にある。
金縁の眼鏡は、縮めると途切れるので、見本で測った位置に引き直す。
"""
from collections import Counter

import unique_pitcher_back
import summer_cap

INK = summer_cap.INK
FRAME = (176, 126, 42)
HAIR, HAIR_LIGHT = (66, 46, 42), (108, 86, 82)
SKIN, SKIN_SHADE, EYE_BAG = (253, 203, 151), (235, 156, 112), (198, 140, 116)
MOUTH, WHITE = (164, 100, 74), (255, 255, 255)
COAT_SHADE, CAP_SHADE = summer_cap.CLOTH[1], summer_cap.CLOTH[3]
BUCKLE = [(x, y) for x in range(30, 34) for y in range(60, 63)]

LENSES, LENS_TOP = (15, 35), 32          # レンズの左端の列と、上端の行
LENS = [                                 # レンズのふち（1行ごとの、左端からの列）
    range(5, 10), (3, 4, 10, 11), (2, 12), (1, 13), (0, 14), (0, 14), (0, 14), (0, 14), (0, 14),
    (1, 13), (2, 12), (3, 4, 10, 11), range(5, 10),
]
BRIDGE = [(x, 37) for x in range(30, 35)]
TEMPLES = [(14, 37), (13, 36), (50, 37), (51, 36)]
RIM = [(left + x, LENS_TOP + y) for left in LENSES for y, row in enumerate(LENS) for x in row] + BRIDGE + TEMPLES


def without_blur(im):
    """見本のにじみを直す。帽子の輪郭線の外の粒、服に混ざった口の色、バックルの欠け。"""
    out = im.copy()
    for y in range(im.height):
        for x in range(1, im.width):
            color = im.getpixel((x, y))[:3]
            is_outside = not im.getpixel((x - 1, y))[3] and im.getpixel((x, y))[3]
            if y < 28 and is_outside and color != INK:
                out.putpixel((x, y), (0, 0, 0, 0))
            elif y >= 53 and color == MOUTH:
                out.putpixel((x, y), COAT_SHADE + (255,))
    for spot in BUCKLE:
        out.putpixel(spot, summer_cap.GOLD + (255,))
    return out


def with_glasses(im):
    """途切れた金縁を消してから、同じ形で引き直す。前髪とまつげは眼鏡より手前に残す。"""
    out = im.copy()
    left, top, right, bottom = summer_cap.FACE_BOX
    for y in range(top, bottom):
        for x in range(left, right):
            if im.getpixel((x, y))[:3] in (FRAME, CAP_SHADE):
                around = [im.getpixel((x + i, y + j)) for i in (-1, 0, 1) for j in (-1, 0, 1)]
                plain = [c for c in around if c[:3] in (SKIN, SKIN_SHADE, WHITE, EYE_BAG)]
                if plain:
                    out.putpixel((x, y), Counter(plain).most_common(1)[0][0])
    for spot in RIM:
        if out.getpixel(spot)[:3] not in (INK, HAIR, HAIR_LIGHT):
            out.putpixel(spot, FRAME + (255,))
    return out


UNIQUE_PITCHER = summer_cap.Person(
    look='unique_pitcher',
    label='泉水',
    script='unique_pitcher_parts.py',
    frame=FRAME,
    finish_face=lambda im: with_glasses(without_blur(im)),
    back_parts=unique_pitcher_back.parts,
    palette=[
        INK, *summer_cap.CLOTH,
        HAIR, HAIR_LIGHT,
        SKIN, SKIN_SHADE, EYE_BAG, MOUTH,                       # 肌・影・目の下のくま・口
        WHITE, (205, 199, 223),                                  # 白目・その影
        summer_cap.GOLD, (211, 59, 53), (91, 53, 20), (121, 72, 36),   # 星と金具・襟章・ベルト・靴
        (100, 185, 220), (182, 233, 252), (244, 99, 96),         # 涙・その光・口の中
    ],
)

if __name__ == '__main__':
    summer_cap.write(UNIQUE_PITCHER)
