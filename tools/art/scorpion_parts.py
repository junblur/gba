"""黒サソリ（テイムの宿敵）専用の立ち絵を、作者の絵（tools/art/source/ の scorpion*.webp）から作る。

会話の画面だけに使う（talk_parts.py が img/talk/ の scorpion*.png に書く）。試合には出ないので、試合の部品は作らない。
見本は3枚とも同じ並びの6表情: scorpion.webp（正面）・scorpion_shadow.webp（影）・scorpion_back.webp（後ろ姿）。
バットは持たせない（作者の指定）。後ろ姿は「呆れ」（手を上げて去る姿）だけを使う。
"""
import os

from PIL import Image

import soldier_parts as base
import summer_cap

W, H = 76, 82
PIXELS = 6                            # 見本の6画素を1ドットにすると、テイムと背丈がそろう
CELLS = {'base': (104, 6), 'smirk': (772, 6), 'kiai': (1440, 6), 'shock': (104, 568), 'cry': (772, 568), 'calm': (1440, 568)}  # 左上
HAT_BOX = (30, 10, 47, 26)            # 金のサソリがある所（左, 上, 右, 下）
GOLDS = ((330, (142, 92, 44)), (430, (226, 172, 88)), (766, (252, 220, 150)))   # 明るさの合計がここより下なら、この色
WARMTH, DARKEST = 24, 190             # 赤と青の差と、明るさの合計がこれより大きければ、サソリの色
SHADOW_INK = (14, 14, 18, 255)


def read(name):
    sheet = Image.open(os.path.join(base.HERE, 'source', f'{name}.webp')).convert('RGB')

    def cell(left, top):
        box = (left, top, left + W * PIXELS, top + H * PIXELS)
        return base.to_dots(sheet.crop(box).resize((W * base.DOT, H * base.DOT), Image.NEAREST))
    return base.unify_colors({face: cell(*spot) for face, spot in CELLS.items()})


def gilded(im):
    """帽子のサソリは、縮めると茶色くにごるので、形はそのままで金色に整える。"""
    out = im.copy()
    left, top, right, bottom = HAT_BOX
    for y in range(top, bottom):
        for x in range(left, right):
            color = im.getpixel((x, y))[:3]
            if color[0] - color[2] > WARMTH and sum(color) > DARKEST:
                out.putpixel((x, y), next(gold for limit, gold in GOLDS if sum(color) < limit) + (255,))
    return out


def blackened(im):
    """影の外周は、ほかの人と同じこげ茶ではなく、黒にする。"""
    out = im.copy()
    out.putdata([SHADOW_INK if p[3] and p[0] > p[2] + 8 else p for p in im.get_flattened_data()])
    return out


def looks():
    """img/talk/ に書く絵の名前と、表情ごとの全身。"""
    faces = summer_cap.FACES
    front, shadow, back = read('scorpion'), read('scorpion_shadow'), read('scorpion_back')
    return {
        'scorpion': {name: gilded(front[name]) for name in faces},
        'scorpion_calm': {name: gilded(front['calm']) for name in faces},     # 呆れ。どの表情でも同じ
        'scorpion_shadow': {name: blackened(shadow[name]) for name in faces},
        'scorpion_back': {name: back['calm'] for name in faces},
    }
