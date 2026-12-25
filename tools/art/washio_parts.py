#!/usr/bin/env python3
"""鷲尾専用の部品を、作者の絵（tools/art/source/washio.webp）と washio_back.webp（後ろ姿）から作り、
js/washio_art.js に書く。

使い方: python3 tools/art/washio_parts.py [--sheet 確認用.png]
自軍の鷲尾だけに使う。見本は帽子をかぶっていないので、2種類の絵を作る。
- 会話の画面: 見本のままの、全身の絵（figures。talk_parts.py が img/talk/ に書く）
- 試合（WASHIO_ART）: 補充兵と同じ夏帽（recruit.webp・recruit_back.webp）をかぶせた頭と、手足
"""
import json
import os
import sys

from PIL import Image

import recruit_parts
import soldier_parts as base
import summer_back
import summer_cap
import summer_clean

BACK_SOURCE = os.path.join(base.HERE, 'source', 'washio_back.webp')
INK, GOLD, CLOTH = summer_cap.INK, summer_cap.GOLD, summer_cap.CLOTH
HAIR, HAIR_DARK, HAIR_LIGHT = (87, 76, 70), (60, 48, 50), (170, 148, 122)
HAIRS = (HAIR, HAIR_DARK, HAIR_LIGHT)
SKIN, SKIN_SHADE, MOUTH = (254, 197, 147), (242, 166, 118), (164, 90, 58)
EYE, BELT, SHOE = (96, 70, 58), (91, 53, 20), (110, 66, 32)
HAIR_BOTTOM = 26                       # これより上は髪だけ
FACE = (12, 26, 52, 50)                # 顔（左, 上, 右, 下）
MOUTH_ROWS = range(43, 50)
SMIRK = [*((x, 46) for x in range(28, 34)), (34, 45), (35, 45), (36, 44)]     # 右の端が上がった口
FLAT_MOUTH = [(x, 46) for x in range(30, 34)]
FROWN = [(x, 44) for x in range(29, 35)] + [(28, 45), (35, 45), (27, 46), (36, 46)]               # 泣いているときの、への字の口
EARS = ((4, 30, 12, 43), (52, 30, 60, 43))
SPECK_ROW = 70                         # 靴の上に、ズボンのすその線が残る
SHOE_NOTCH = (16, 72)                  # 左の靴の輪郭線が、縮めると1ドット欠ける
CAP_BOTTOM = 27                        # 帽子のつばの下の端
RECRUIT_HAIR = (recruit_parts.HAIR, recruit_parts.HAIR_DARK, recruit_parts.HAIR_LIGHT)
RECRUIT_FACE = (recruit_parts.SKIN, recruit_parts.SKIN_SHADE, *RECRUIT_HAIR)
HOLE = range(20, 27)                   # 帽子の後ろの、髪が見える穴の行


def clean(im):
    """髪と顔に混ざった服の色と、靴の上の点を直す。"""
    def fixed(x, y, color):
        if y < HAIR_BOTTOM and color in (*CLOTH, BELT, SHOE, EYE, GOLD):
            return HAIR
        if color in (*CLOTH, BELT, SHOE, GOLD) and summer_cap.is_in(FACE, x, y):
            return MOUTH if y in MOUTH_ROWS else EYE if 34 <= y <= 40 else SKIN_SHADE
        if color not in (INK, SKIN, *HAIRS) and any(summer_cap.is_in(ear, x, y) for ear in EARS):
            return SKIN_SHADE
        return None
    out = summer_back.without_fringe(summer_back.repaint(im, fixed))
    is_line = lambda x: 0 < x < im.width - 1 and all(im.getpixel((i, SPECK_ROW))[:3] == INK for i in (x - 1, x, x + 1))
    for x in range(im.width):
        if not is_line(x):
            out.putpixel((x, SPECK_ROW), (0, 0, 0, 0))
    out.putpixel(SHOE_NOTCH, INK + (255,))
    return out


def with_mouth(im, name):
    """細くて消えかけた口の線を引き直す。口を開けた表情は、そのまま使う。"""
    line = {'base': FLAT_MOUTH, 'smirk': SMIRK, 'cry': FROWN}.get(name)
    if not line:
        return im
    out = summer_back.repaint(im, lambda x, y, color: SKIN if 25 <= x <= 38 and y in range(43, 49) and color != SKIN else None)
    summer_back.paint(out, line, INK)
    return out


def opening(cap, colors):
    """帽子と垂れ布の間に開いた、顔（後ろなら髪）が見える範囲。{行: (左, 右)}"""
    rows = {}
    for y in range(CAP_BOTTOM, base.HEAD_BOTTOM):
        inside = [x for x in range(8, 56) if cap.getpixel((x, y))[:3] in colors]
        if inside:
            rows[y] = (min(inside), max(inside))
    return rows


def wear(cap, person, colors):
    """帽子の絵の、顔が見える範囲だけを、鷲尾の絵に差し替える。"""
    out = cap.copy()
    for y, (left, right) in opening(cap, colors).items():
        for x in range(left, right + 1):
            pixel = person.getpixel((x, y))
            is_side_line = pixel[:3] == INK and (x < 15 or x > 48) and y < 46     # 耳の輪郭線は、もみあげの影にする
            out.putpixel((x, y), HAIR_DARK + (255,) if is_side_line or not pixel[3] else pixel)
    return out


def recruit_cell(source, name='base'):
    sheet = Image.open(source).convert('RGB')
    return summer_cap.cell(recruit_parts.RECRUIT, sheet, name)


def in_uniform(im):
    """見本の体に、夏帽をかぶった頭を載せる。"""
    cap = recruit_parts.finish_face(recruit_cell(recruit_parts.RECRUIT.source))
    head = wear(cap, im, RECRUIT_FACE)
    out = im.copy()
    for y in range(base.HEAD_BOTTOM + 2):
        for x in range(im.width):
            if base.in_head(x, y):
                out.putpixel((x, y), head.getpixel((x, y)))
    return out


def back_parts(person, near):
    own = clean(summer_cap.cell(person, Image.open(BACK_SOURCE).convert('RGB'), 'base'))
    cap = recruit_cell(recruit_parts.BACK_SOURCE)
    worn = wear(cap, own, RECRUIT_FACE)
    in_hole = lambda x, y, color: HAIR_DARK if y in HOLE and color in RECRUIT_HAIR else None
    head = summer_clean.back_head(summer_back.repaint(worn, in_hole), TONES, has_buttons=False)
    return {f'near_head_back_{person.look}': near(head, summer_cap.NECK)}


TONES = summer_clean.Tones(SKIN, SKIN_SHADE, MOUTH, HAIR, HAIR_LIGHT, (EYE, SHOE, BELT))
WASHIO = summer_cap.Person(
    look='washio',
    label='鷲尾',
    script='washio_parts.py',
    frame=INK,                                                   # 眼鏡はかけていない
    back_parts=back_parts,
    palette=[
        INK, *CLOTH, HAIR, HAIR_DARK, HAIR_LIGHT,
        SKIN, SKIN_SHADE,
        (255, 255, 255), (212, 212, 230), EYE,                   # 白目・その影・瞳
        GOLD, (211, 59, 53), BELT, SHOE,                         # 金具・襟章・ベルト・靴
        (94, 202, 250), (182, 233, 252), (232, 92, 92),          # 涙・その光・口の中
    ],
)


def figures():
    """表情ごとの、帽子なしの全身。"""
    sheet = Image.open(WASHIO.source).convert('RGB')
    return {name: with_mouth(clean(summer_cap.cell(WASHIO, sheet, name)), name) for name in summer_cap.FACES}


def main():
    people = figures()
    uniformed = {name: in_uniform(im) for name, im in people.items()}
    parts = summer_cap.build_from(WASHIO, uniformed)
    line = lambda name, part: f'  {name}: {json.dumps(part, separators=(",", ":"))},\n'
    with open(WASHIO.out_js, 'w', encoding='utf-8') as f:
        f.write(f'// 自動生成（tools/art/{WASHIO.script}）。手で直さない。自軍の{WASHIO.label}だけに使う。\n')
        f.write('export const WASHIO_ART = {\n' + ''.join(line(*item) for item in parts.items()) + '};\n')
    if '--sheet' in sys.argv:
        images = [*people.values(), *uniformed.values()]
        sheet = Image.new('RGBA', (5 * 64, 2 * 82 + 70), (100, 146, 68, 255))
        for i, im in enumerate(images):
            sheet.paste(im, (i % 5 * 64, i // 5 * 82), im)
        x = 0
        for name in ('near_head_back_washio', 'head_side_base_washio', 'head_side_kiai_washio'):
            part = parts[name]
            for r, row in enumerate(part['rows']):
                for c, ch in enumerate(row):
                    if ch != '.':
                        sheet.putpixel((x + c, 164 + r), tuple(int(part['pal'][base.CODE.index(ch)][i:i + 2], 16) for i in (1, 3, 5)) + (255,))
            x += part['w'] + 6
        sheet.resize((sheet.width * 5, sheet.height * 5), 0).save(sys.argv[sys.argv.index('--sheet') + 1])
    print({name: (part['w'], part['h']) for name, part in parts.items()})


if __name__ == '__main__':
    main()
