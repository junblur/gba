#!/usr/bin/env python3
"""試合が終わったときの差し込み（js/finish.js）の絵を作り、img/finish/ に書く。

使い方: python3 tools/art/finish_parts.py   （作り直したら、python3 tools/stamp_images.py も実行する）
- hero.png・hirata.png: 横に POSES の順。コマの番号は style.css の fi* の動きで使う
  行軍の絵（march_parts.py）と同じく、作者の絵の部品をドットのまま置き直す。軍帽の下の頭も、作者の絵（hirata_bare.py）
- cap.png: 平田が投げ上げる軍帽
"""
import os

from PIL import Image

import hirata_bare
import hirata_parts
import march_parts as march
import talk_parts
from alarm_parts import CAP_BOTTOM, FLAP_X

OUT = os.path.normpath(os.path.join(march.base.HERE, '..', '..', 'img', 'finish'))
CELL_W, CELL_H = 80, 88
LEFT, TOP = 8, 4
RUN_LEGS = ((0, (14, 0), (-14, 7)), (-3, (2, 3), (0, 8)), (0, (-14, 7), (14, 0)), (-3, (0, 8), (2, 3)))
RUN_HANDS = (((-6, -18), (7, -4)), ((-5, -11), (6, -12)), ((-6, -4), (7, -18)), ((-5, -11), (6, -12)))
WALK_LEGS = ((0, (9, 0), (-9, 2)), (-1, (1, 0), (1, 3)), (0, (-9, 2), (9, 0)), (-1, (1, 3), (1, 0)))
SAD_HANDS = (((1, 5), (1, 3)), ((1, 5), (0, 5)), ((2, 3), (0, 5)), ((1, 5), (0, 5)))
HANG = ((0, 0), (0, 0))


def pose(face, hands=HANG, legs=None, rise=0, nod=0, is_bare=False):
    """legs がなければ、両足をそろえて立つ。nod は頭を下げる高さ。"""
    return {'face': face, 'hands': hands, 'legs': legs, 'rise': rise, 'nod': nod, 'is_bare': is_bare}


def runs(face):
    return tuple(pose(face, hands, legs[1:], legs[0]) for legs, hands in zip(RUN_LEGS, RUN_HANDS))


def walks(face, hands, nod):
    return tuple(pose(face, swing, legs[1:], legs[0], nod) for legs, swing in zip(WALK_LEGS, hands))


CLAP = ((-4, -20), (12, -34))
PANT = (pose('base', ((3, 3), (-3, 3)), rise=1, nod=1), pose('base', ((3, 5), (-3, 5)), rise=4, nod=2))
# 0〜3 走る、4 手を打ち合わせる、5 立つ、6・7 肩で息をする、8〜11 歩く、12 背中をたたく（たたかれる）、13 前を向く
HERO = (*runs('smirk'), pose('kiai', CLAP), pose('smirk'), *PANT, *walks('cry', SAD_HANDS, 5),
        pose('shock', ((-3, -8), (4, -8)), rise=-1), pose('base'))
# 平田は、最後の14に、軍帽を投げ上げた姿が付く
HIRATA = (*runs('smirk'), pose('kiai', CLAP), pose('smirk'), *PANT, *walks('base', RUN_HANDS, 0),
          pose('kiai', ((-3, -4), (15, -8))), pose('smirk'), pose('kiai', ((-12, -34), (12, -34)), is_bare=True))
FACING_RIGHT = range(8, 14)            # 平田は、負けたときだけ主人公のうしろから来るので、右を向く


def frame(images, look):
    body, rise = images['base'], look['rise']
    out = Image.new('RGBA', (CELL_W, CELL_H))
    put = lambda im, x, y: out.alpha_composite(im, (LEFT + x, TOP + y))
    shoe = body.crop(march.SHOE_BOX)
    if look['legs']:
        near, far = look['legs']
        put(march.darker(shoe), march.SHOE_HOME + far[0], march.SHOE_TOP - far[1])
    else:
        put(body.crop((0, march.SHOE_TOP, body.width, body.height)), 0, march.SHOE_TOP)
    put(march.masked(body, lambda x, y: march.HEAD_BOTTOM - 1 <= y < march.SHOE_TOP and 14 < x < 48 and not march.in_hand(x, y)), 0, rise)
    if look['legs']:
        put(shoe, march.SHOE_HOME + near[0], march.SHOE_TOP - near[1])
    head = hirata_bare.head(look['face']).transpose(Image.FLIP_LEFT_RIGHT) if look['is_bare'] else march.head_of(images, look['face'])
    put(head, 0, rise + look['nod'])
    for left, (dx, dy) in zip((march.LEFT_HAND_X, march.RIGHT_HAND_X), look['hands']):
        put(body.crop((left, march.HAND_TOP, left + march.HAND_W, march.SHOE_TOP - 1)), left + dx, march.HAND_TOP + dy + rise)
    return out


def write_person(name, images, poses, turns_left):
    faced = {key: talk_parts.turned(im, True).transpose(Image.FLIP_LEFT_RIGHT) for key, im in images.items()}
    sheet = Image.new('RGBA', (CELL_W * len(poses), CELL_H))
    for i, look in enumerate(poses):
        im = frame(faced, look)
        sheet.paste(im.transpose(Image.FLIP_LEFT_RIGHT) if turns_left(i) else im, (i * CELL_W, 0))
    sheet.save(os.path.join(OUT, f'{name}.png'), optimize=True)
    return faced


def main():
    os.makedirs(OUT, exist_ok=True)
    write_person('hero', talk_parts.hero(), HERO, lambda i: False)
    hirata = write_person('hirata', talk_parts.capped(hirata_parts.HIRATA), HIRATA, lambda i: i not in FACING_RIGHT)
    only_cap = lambda x, y: y < CAP_BOTTOM or x < FLAP_X[0] - 3 or x > FLAP_X[1] + 3  # 垂れ布に付いた顔のふちを除く
    cap = march.masked(march.head_of(hirata, 'base'), only_cap).transpose(Image.FLIP_LEFT_RIGHT)
    cap.crop(cap.getbbox()).save(os.path.join(OUT, 'cap.png'), optimize=True)
    print('cap', cap.getbbox())


if __name__ == '__main__':
    main()
