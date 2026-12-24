"""対戦相手の、打者の胴体（捕手も同じ）。自軍の胴体（soldier_batter.py）と同じ形と陰影で、野球のユニフォームを描く。

首元の切れ込み・前の合わせ・細くしぼった腰・足の分かれたズボンの形を、自軍にそろえる。
向きは、前の合わせの列（front）だけで変える。色は役割の色で塗り、js/team_colors.js がチームの色にする。
"""
from PIL import Image

import ballplayer
import soldier_parts as base

INK, ROLE = ballplayer.INK, ballplayer.ROLE
WIDTH, CENTER = 23, 11
TOP = -2                        # 相手の頭は自軍より2ドット短いので、その分だけ上から描く
INSETS = [3, 2, 2, 2, 2, 1, 1, 1, 1, 1, 2, 2, 1, 1, 1, 1, 2, 3, 5]      # 行ごとの、左右の端までのすき間
COLLAR = {0: 3, 1: 2, 2: 2, 3: 1, 4: 0}     # 襟の行と、切れ込みの幅の半分
BUTTONS, BELT, CROTCH = (5, 8), (10, 11, 12), 15
LETTERS = {6: (2, 3, 5), 7: (2, 4, 5)}      # 胸のチーム文字。行と、合わせからの距離
VIEWS = {'side': (8, CENTER + 3), 'front': (CENTER, CENTER), 'open': (14, CENTER)}   # 前の合わせの列と、基準の列（構えは頭の真下へ寄せる）


def role_at(x, y, front):
    gap = abs(x - front)
    if y in COLLAR and gap <= COLLAR[y]:
        return 'accent' if gap == COLLAR[y] else 'brimShade'
    if y in BELT:
        return 'sock' if gap <= 1 and y < BELT[-1] else 'shoeShade' if y == BELT[-1] else 'shoe'
    if y < BELT[0] and gap == 0:
        return 'brim' if y in BUTTONS else 'accent'
    if gap in LETTERS.get(y, ()):
        return 'accent'
    right = WIDTH - 1 - INSETS[y]
    is_shade = x >= right - (3 if y > 2 else 2) or y == BELT[-1] + 1 or y == len(INSETS) - 2 or y == BELT[0] - 1 and gap > 5
    return 'clothShade' if is_shade else 'cloth'


def torso(front):
    out = Image.new('RGBA', (WIDTH, len(INSETS)))
    for y, inset in enumerate(INSETS):
        for x in range(inset, WIDTH - inset):
            is_edge = x in (inset, WIDTH - 1 - inset) or y == len(INSETS) - 1 or x == front and y >= CROTCH
            out.putpixel((x, y), INK if is_edge else ROLE[role_at(x, y, front)])
    return out


def parts():
    return {f'core_{view}_rival': base.encode(torso(front), (anchor, -TOP)) for view, (front, anchor) in VIEWS.items()}
