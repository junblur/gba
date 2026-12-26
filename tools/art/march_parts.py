#!/usr/bin/env python3
"""任務へ出るときの差し込み（js/sortie.js）の絵を作り、img/march/ に書く。

使い方: python3 tools/art/march_parts.py   （作り直したら、python3 tools/stamp_images.py も実行する）
- hero.png・hirata.png: 右へ歩く全身。横に4コマ（着く・すれ違う・着く・すれ違う）、縦に表情（FACES の順）
  作者の絵の頭・胴・手・靴を、ドットのまま置き直す。新しく描くのは背嚢だけ
- north.png などの景色: 戦線の絵の地面のあたりを切り、左右に返した絵をつないで、切れ目なく流せるようにする
"""
import os

from PIL import Image, ImageDraw

import hirata_parts
import soldier_parts as base
import summer_cap
import talk_parts
from item_icons import outlined

OUT = os.path.normpath(os.path.join(base.HERE, '..', '..', 'img', 'march'))
FRONT_DIR = os.path.normpath(os.path.join(base.HERE, '..', '..', 'img', 'fronts'))
FACES = ('base', 'kiai', 'shock')
CELL_W, CELL_H = 80, 88
LEFT, TOP = 12, 4                      # 立ち絵を置く場所。左は背嚢、上は体が浮く分の余白
HEAD_BOTTOM, HAND_TOP, SHOE_TOP = 50, 54, 70
HAND_W = 14
FACE_BOX = (14, 28, 50, 48)            # 表情を替える範囲
LEFT_HAND_X, RIGHT_HAND_X = 7, 43
SHOE_BOX = (34, SHOE_TOP, 58, 82)      # 右を向いた靴
SHOE_HOME = 20                         # 靴を体の真下に置くときの左端
FAR_SHADE = 0.72                       # 奥の靴は暗くする
STRIDE = 12                            # 1コマで、付いた足が後ろへ動く幅。js/sortie.js の STRIDE と同じ
# 体の上下、手前の靴（横, 上げる高さ）、奥の靴、左右の手（横, 上下）
FRAMES = (
    (0, (STRIDE, 0), (-STRIDE, 2), (-2, 1), (3, -2)),
    (-2, (0, 0), (2, 5), (0, 0), (0, 0)),
    (0, (-STRIDE, 2), (STRIDE, 0), (3, -2), (-2, 1)),
    (-2, (2, 5), (0, 0), (0, 0), (0, 0)),
)
STRIP_H = 100
STRIP_TOP = {'north': 118, 'west': 118, 'south': 118, 'curse': 118}  # 戦線の絵の、どの高さから切るか


def masked(im, keep):
    out = Image.new('RGBA', im.size)
    for y in range(im.height):
        for x in range(im.width):
            if keep(x, y):
                out.putpixel((x, y), im.getpixel((x, y)))
    return out


def in_hand(x, y):
    return y >= HAND_TOP and (x < LEFT_HAND_X + HAND_W - 1 or x > RIGHT_HAND_X)


def head_of(images, face):
    """頭と垂れ布。表情は、顔の中だけを替える（気合と驚きの絵は、手が顔の横にあるため）。"""
    head = masked(images['base'], lambda x, y: y < HEAD_BOTTOM or (y < HAND_TOP and (x < 15 or x > 48)))
    head.paste(images[face].crop(FACE_BOX), FACE_BOX[:2])
    return head


def darker(im):
    out = im.copy()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = im.getpixel((x, y))
            out.putpixel((x, y), (int(r * FAR_SHADE), int(g * FAR_SHADE), int(b * FAR_SHADE), a))
    return out


def pack():
    """背嚢。上に巻いた毛布を乗せる。"""
    def shape(d):
        d.rectangle([4, 9, 19, 26], fill=(148, 104, 58))
        d.rectangle([4, 9, 7, 26], fill=(178, 132, 78))
        d.rectangle([4, 23, 19, 26], fill=(112, 74, 40))
        d.rectangle([4, 15, 19, 16], fill=(92, 58, 32))          # ふたの縁
        d.rectangle([9, 14, 11, 19], fill=(92, 58, 32))          # 締め革
        d.rectangle([9, 17, 11, 18], fill=(222, 176, 70))
        d.rounded_rectangle([2, 2, 19, 8], 3, fill=(148, 142, 112))
        d.line([(4, 3), (17, 3)], fill=(184, 178, 146))
        d.line([(4, 7), (17, 7)], fill=(112, 106, 84))
        d.rectangle([7, 2, 8, 8], fill=(92, 58, 32))
    return outlined(shape)


def frame(images, face, pose):
    rise, near, far, left_hand, right_hand = pose
    body = images['base']
    shoe = body.crop(SHOE_BOX)
    out = Image.new('RGBA', (CELL_W, CELL_H))
    put = lambda im, x, y: out.alpha_composite(im, (LEFT + x, TOP + y))
    put(darker(shoe), SHOE_HOME + far[0], SHOE_TOP - far[1])
    put(pack(), -9, 42 + rise)
    put(masked(body, lambda x, y: HEAD_BOTTOM - 1 <= y < SHOE_TOP and 14 < x < 48 and not in_hand(x, y)), 0, rise)
    put(shoe, SHOE_HOME + near[0], SHOE_TOP - near[1])
    put(head_of(images, face), 0, rise)
    for left, (dx, dy) in ((LEFT_HAND_X, left_hand), (RIGHT_HAND_X, right_hand)):
        put(body.crop((left, HAND_TOP, left + HAND_W, SHOE_TOP - 1)), left + dx, HAND_TOP + dy + rise)
    return out


def write_walker(name, images):
    faced = {key: talk_parts.turned(im, True).transpose(Image.FLIP_LEFT_RIGHT) for key, im in images.items()}
    sheet = Image.new('RGBA', (CELL_W * len(FRAMES), CELL_H * len(FACES)))
    for row, face in enumerate(FACES):
        for column, pose in enumerate(FRAMES):
            sheet.paste(frame(faced, face, pose), (column * CELL_W, row * CELL_H))
    sheet.save(os.path.join(OUT, f'{name}.png'), optimize=True)


def write_strip(front, top):
    view = Image.open(os.path.join(FRONT_DIR, f'{front}.png')).convert('RGB').crop((0, top, 320, top + STRIP_H))
    strip = Image.new('RGB', (view.width * 2, STRIP_H))
    strip.paste(view, (0, 0))
    strip.paste(view.transpose(Image.FLIP_LEFT_RIGHT), (view.width, 0))
    strip.quantize(128, dither=Image.Dither.NONE).save(os.path.join(OUT, f'{front}.png'), optimize=True)


def main():
    os.makedirs(OUT, exist_ok=True)
    write_walker('hero', talk_parts.hero())
    write_walker('hirata', talk_parts.capped(hirata_parts.HIRATA))
    for front, top in STRIP_TOP.items():
        write_strip(front, top)


if __name__ == '__main__':
    main()
