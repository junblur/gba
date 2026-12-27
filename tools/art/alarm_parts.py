#!/usr/bin/env python3
"""爆撃が来たときの差し込み（js/alarm.js）の絵を作り、img/alarm/ に書く。

使い方: python3 tools/art/alarm_parts.py   （作り直したら、python3 tools/stamp_images.py も実行する）
- hero.png・hirata.png: 左へ逃げる全身。横に4コマ、縦は 走る・軍帽が飛ぶ・軍帽を押さえる（主人公は 走る だけ）
  行軍の絵（march_parts.py）と同じく、作者の絵の部品をドットのまま置き直す。新しく描くのは、軍帽の下の髪だけ
- siren.png: 手回しのサイレン。横に4コマ
"""
import os

from PIL import Image, ImageDraw

import hirata_parts
import march_parts as march
import talk_parts
from ability_brush import INK, OLIVE, OLIVE_DARK, OLIVE_LIGHT, RED, STEEL, STEEL_DARK, STEEL_LIGHT, WHITE

OUT = os.path.normpath(os.path.join(march.base.HERE, '..', '..', 'img', 'alarm'))
CELL_W, CELL_H = 80, 98
LEFT, TOP = 12, 14             # 上は、軍帽が飛ぶ分の余白
CAP_BOTTOM = 28                # 軍帽のつばの下
FLAP_X = (15, 48)              # これより外は垂れ布
HAIR, HAIR_LIGHT = (58, 44, 46), (86, 66, 66)
# 体の上下、手前の靴（横, 上げる高さ）、奥の靴
LEGS = (
    (0, (14, 0), (-14, 7)),
    (-4, (2, 3), (0, 9)),
    (0, (-14, 7), (14, 0)),
    (-4, (0, 9), (2, 3)),
)
# 左右の手（横, 上下）を4コマ分。cap は軍帽を浮かせる高さ
RUN = {'hands': (((-7, -20), (8, -6)), ((-6, -12), (7, -14)), ((-7, -4), (8, -20)), ((-6, -12), (7, -14))), 'cap': (0, 0, 0, 0)}
FLY = {'hands': (((-3, -34), (4, -30)), ((-3, -36), (4, -36)), ((-3, -30), (4, -34)), ((-3, -36), (4, -36))), 'cap': (6, 10, 8, 10)}
HOLD = {'hands': (((6, -49), (8, -6)), ((6, -49), (7, -14)), ((6, -49), (8, -20)), ((6, -49), (7, -14))), 'cap': (0, 0, 0, 0)}


def split_cap(head):
    """頭を、軍帽（垂れ布も）と、髪を足した顔に分ける。"""
    in_cap = lambda x, y: y < CAP_BOTTOM or x < FLAP_X[0] or x > FLAP_X[1]
    face = Image.new('RGBA', head.size)
    d = ImageDraw.Draw(face)
    d.ellipse([12, 9, 51, 46], fill=INK)
    d.ellipse([13, 10, 50, 45], fill=HAIR)
    for x in (18, 25, 32, 39, 45):  # 毛の流れ
        d.line([(x, 18), (x - 2, 27)], fill=HAIR_LIGHT)
    face.alpha_composite(march.masked(head, lambda x, y: not in_cap(x, y)))
    return march.masked(head, in_cap), face


def frame(images, legs, hands, cap_lift):
    rise, near, far = legs
    body = images['base']
    shoe = body.crop(march.SHOE_BOX)
    cap, face = split_cap(march.head_of(images, 'shock'))
    out = Image.new('RGBA', (CELL_W, CELL_H))
    put = lambda im, x, y: out.alpha_composite(im, (LEFT + x, TOP + y))
    put(march.darker(shoe), march.SHOE_HOME + far[0], march.SHOE_TOP - far[1])
    put(march.masked(body, lambda x, y: march.HEAD_BOTTOM - 1 <= y < march.SHOE_TOP and 14 < x < 48 and not march.in_hand(x, y)), 0, rise)
    put(shoe, march.SHOE_HOME + near[0], march.SHOE_TOP - near[1])
    if cap_lift:
        put(face, 0, rise)
        put(cap, 0, rise - cap_lift)
    else:
        put(march.head_of(images, 'shock'), 0, rise)
    for left, (dx, dy) in zip((march.LEFT_HAND_X, march.RIGHT_HAND_X), hands):
        put(body.crop((left, march.HAND_TOP, left + march.HAND_W, march.SHOE_TOP - 1)), left + dx, march.HAND_TOP + dy + rise)
    return out.transpose(Image.FLIP_LEFT_RIGHT)


def write_runner(name, images, rows):
    faced = {key: talk_parts.turned(im, True).transpose(Image.FLIP_LEFT_RIGHT) for key, im in images.items()}
    sheet = Image.new('RGBA', (CELL_W * len(LEGS), CELL_H * len(rows)))
    for row, pose in enumerate(rows):
        for column, legs in enumerate(LEGS):
            sheet.paste(frame(faced, legs, pose['hands'][column], pose['cap'][column]), (column * CELL_W, row * CELL_H))
    sheet.save(os.path.join(OUT, f'{name}.png'), optimize=True)


SIREN = 52


def siren(step):
    """三脚に乗せた手回しのサイレン。取っ手が回り、鳴る口から音の筋が出る。"""
    im = Image.new('RGBA', (SIREN, SIREN))
    d = ImageDraw.Draw(im)
    for x in (9, 20, 31):
        d.line([(20, 30), (x, 49)], fill=STEEL_DARK, width=2)
    d.rectangle([10, 13, 28, 31], fill=OLIVE)
    d.rectangle([10, 13, 28, 15], fill=OLIVE_LIGHT)
    d.rectangle([10, 28, 28, 31], fill=OLIVE_DARK)
    for x in (13, 17, 21, 25):
        d.rectangle([x, 18, x + 1, 26], fill=INK)
    d.polygon([(28, 17), (38, 9), (38, 35), (28, 27)], fill=RED)
    d.line([(29, 17), (38, 10)], fill=(240, 122, 98), width=2)
    d.ellipse([35, 9, 41, 35], fill=STEEL_LIGHT)
    d.ellipse([37, 12, 40, 32], fill=INK)
    x, y = ((3, 12), (1, 22), (4, 31), (9, 22))[step]
    d.line([(9, 22), (x, y)], fill=STEEL_LIGHT, width=2)
    d.rectangle([x - 1, y - 2, x + 1, y + 2], fill=STEEL)
    out = im.copy()
    for py in range(SIREN):
        for px in range(SIREN):
            near = ((px + 1, py), (px - 1, py), (px, py + 1), (px, py - 1))
            if not im.getpixel((px, py))[3] and any(0 <= a < SIREN and 0 <= b < SIREN and im.getpixel((a, b))[3] for a, b in near):
                out.putpixel((px, py), INK + (255,))
    rays = ((44, 14, 48, 10), (45, 22, 50, 22), (44, 30, 48, 34)) if step % 2 else ((43, 18, 48, 16), (43, 26, 48, 28))
    for ray in rays:
        ImageDraw.Draw(out).line(ray, fill=WHITE, width=2)
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    write_runner('hero', talk_parts.hero(), (RUN,))
    write_runner('hirata', talk_parts.capped(hirata_parts.HIRATA), (RUN, FLY, HOLD))
    sheet = Image.new('RGBA', (SIREN * 4, SIREN))
    for step in range(4):
        sheet.paste(siren(step), (step * SIREN, 0))
    sheet.save(os.path.join(OUT, 'siren.png'), optimize=True)


if __name__ == '__main__':
    main()
