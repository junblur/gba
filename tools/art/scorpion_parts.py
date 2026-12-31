#!/usr/bin/env python3
"""黒サソリ（テイムの宿敵。番外試合では海王団の客分）専用の絵を、作者の絵（tools/art/source/ の scorpion*.webp）から作る。

使い方: python3 tools/art/scorpion_parts.py  （試合の部品を js/scorpion_art.js に書く）
- 会話の画面: 見本のままの全身（talk_parts.py が looks を使い、img/talk/ の scorpion*.png に書く）。左手は鉤のまま、バットは持たせない（作者の指定）
- 試合: 頭と手。黒い帽子のまま。試合中だけ鉤を外すので（作者の指定）、左手は、右手の革手袋を左右に返して使う。
  胴と靴は、対戦相手の共通の絵（rival_parts.py）を海王団の色に染めて使う。投げないので、後ろ姿の部品は作らない
見本は3枚とも同じ並びの6表情: scorpion.webp（正面）・scorpion_shadow.webp（影）・scorpion_back.webp（後ろ姿）。
後ろ姿は「呆れ」（手を上げて去る姿）だけを使う。
"""
import json
import os

from PIL import Image

import rival_parts as rival
import soldier_parts as base
import summer_cap
import tanker_parts as shared

W, H = 76, 82
PIXELS = 6                            # 見本の6画素を1ドットにすると、テイムと背丈がそろう
CELLS = {'base': (104, 6), 'smirk': (772, 6), 'kiai': (1440, 6), 'shock': (104, 568), 'cry': (772, 568), 'calm': (1440, 568)}  # 左上
HAT_BOX = (30, 10, 47, 26)            # 金のサソリがある所（左, 上, 右, 下）
GOLDS = ((330, (142, 92, 44)), (430, (226, 172, 88)), (766, (252, 220, 150)))   # 明るさの合計がここより下なら、この色
WARMTH, DARKEST = 24, 190             # 赤と青の差と、明るさの合計がこれより大きければ、サソリの色
SHADOW_INK = (14, 14, 18, 255)
OUT_JS = os.path.normpath(os.path.join(base.HERE, '..', '..', 'js', 'scorpion_art.js'))
LOOK = 'scorpion'
HEAD_ROWS = 52                        # 頭の行数。この下は胴
CHIN_COLUMNS = range(35, 41)          # あごひげの先だけは、1行下まで残す
NECK = (38, rival.NECK[1] + HEAD_ROWS - 1 - rival.CHIN)     # あごの高さを、ほかの相手とそろえる
FACE_BOX = (22, 30, 54, HEAD_ROWS)    # 表情ごとに差し替える範囲（左, 上, 右, 下）
GLOVE, GLOVE_R = (20, 63), 6.7        # 右手の革手袋の、中心と半径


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


def heads(front):
    """手が重なっていない「にやり」の頭に、それぞれの表情の顔をはめる。"""
    bare = base.take(front['smirk'], lambda x, y: y < HEAD_ROWS or y == HEAD_ROWS and x in CHIN_COLUMNS)

    def head(im):
        out = bare.copy()
        out.paste(im.crop(FACE_BOX), FACE_BOX[:2])
        return shared.with_few_colors(gilded(out))
    return {name: head(front[name]) for name in summer_cap.FACES}


def hands(front):
    cx, cy = GLOVE
    glove = base.take(front['smirk'], lambda x, y: (x - cx) ** 2 + (y - cy) ** 2 <= GLOVE_R ** 2)
    return {'left': base.encode(glove, GLOVE), 'right': base.encode(glove.transpose(Image.FLIP_LEFT_RIGHT), (W - 1 - cx, cy))}


def build():
    front = read('scorpion')
    faces = heads(front)
    return {
        **{f'head_{LOOK}_{name}_rival': base.encode(im, NECK) for name, im in faces.items()},
        **{f'head_side_{LOOK}_{name}_rival': base.encode(faces[name], NECK) for name in shared.SIDE_FACES},
        **{f'hand_{side}_{LOOK}_rival': part for side, part in hands(front).items()},
    }


def main():
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write('// 自動生成（tools/art/scorpion_parts.py）。手で直さない。海王団の黒サソリだけに使う。\nexport const SCORPION_ART = {\n')
        for name, part in build().items():
            f.write(f'  {name}: {json.dumps(part, separators=(",", ":"))},\n')
            print(name, part['w'], part['h'], len(part['pal']))
        f.write('};\n')


if __name__ == '__main__':
    main()
