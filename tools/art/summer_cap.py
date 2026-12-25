"""夏帽をかぶった固有の隊員（堰口・泉水・平田・黒田・佐伯）と補充兵の部品を作る、共通の手順。

見本の並びは soldier.webp と同じなので、同じ大きさのドットにして、同じ切り出し方をする。
見本の6番目（他部隊の兵）は読まない。人ごとの違いは Person に書く。
"""
import json
import os
from collections import Counter
from dataclasses import dataclass
from typing import Callable

from PIL import Image

import soldier_parts as base

BASE_WIDTH = 1024            # soldier.webp の横幅。見本の大きさは、これとの比で合わせる
FACES = [name for name in base.FACES if name != 'rival']
NECK = (32, base.HEAD_BOTTOM)
SHARED = ('core_', 'near_core_back_', 'near_foot_')     # 胴と投手の靴は、同じ軍服の共通の絵（soldier_batter.py・soldier_pitcher.py）を使う
INK, GOLD = base.OUTLINE, (245, 205, 29)
CLOTH = [(148, 127, 59), (119, 99, 37), (191, 165, 99), (160, 129, 72)]  # 帽子と服・影・垂れ布・布の影
INK_SHARE, FRAME_SHARE, MOUTH_SHARE = 0.4, 0.4, 0.25     # 細い線は、1ドットの中にこれだけあれば残す
FACE_BOX = (14, 28, 50, 51)
MOUTH_BOX = (24, 44, 40, 50)           # 口のあたり（左, 上, 右, 下）。線が細いので、少しでも残す


@dataclass(frozen=True)
class Person:
    look: str                # 部品の名前の最後と、見本・出力のファイル名に使う
    label: str
    script: str
    palette: list            # 見本から拾った色
    frame: tuple             # 眼鏡のふちの色
    back_parts: Callable     # 後ろ姿の見本から、投手の頭（と手）を作る
    finish_face: Callable = lambda im: im  # 表情ごとの絵に、縮めて消えた線を引き直す

    @property
    def source(self):
        return os.path.join(base.HERE, 'source', f'{self.look}.webp')

    @property
    def out_js(self):
        return os.path.normpath(os.path.join(base.HERE, '..', '..', 'js', f'{self.look}_art.js'))


def is_in(box, x, y):
    return box[0] <= x < box[2] and box[1] <= y < box[3]


def dot_color(person, block, x, y):
    """1ドット分の画素を1色にする。背景なら None。"""
    solid = [c for c in block if not base.is_background(c)]
    if len(solid) * 2 < len(block):
        return None
    count = Counter(min(person.palette, key=lambda c: base.distance(c, pixel)) for pixel in solid)
    ink_share = MOUTH_SHARE if is_in(MOUTH_BOX, x, y) else INK_SHARE
    for color, share in ((INK, ink_share), (person.frame, FRAME_SHARE)):
        if count[color] >= len(block) * share:
            return color
    return count.most_common(1)[0][0]


def cell(person, sheet, name):
    left, top = base.FACES[name]
    scale = sheet.width / BASE_WIDTH
    edge = lambda start, i: round((start + i * base.DOT) * scale)
    out = Image.new('RGBA', (base.CELL_W // base.DOT, base.CELL_H // base.DOT))
    for y in range(out.height):
        for x in range(out.width):
            block = [sheet.getpixel((i, j)) for j in range(edge(top, y), edge(top, y + 1)) for i in range(edge(left, x), edge(left, x + 1))]
            color = dot_color(person, block, x, y)
            if color:
                out.putpixel((x, y), color + (255,))
    return without_specks(base.clean_edge(out))


def without_specks(im):
    """帽子と垂れ布に1ドットだけ残った、にじみの色を周りの色にする。顔の中と、帽子の金具は触らない。"""
    out = im.copy()
    for y in range(1, base.HEAD_BOTTOM - 1):
        for x in range(1, im.width - 1):
            color = im.getpixel((x, y))
            if is_in(FACE_BOX, x, y) or color[:3] == GOLD or not color[3]:
                continue
            around = [im.getpixel((x + i, y + j)) for i in (-1, 0, 1) for j in (-1, 0, 1) if i or j]
            if color not in around:
                out.putpixel((x, y), Counter(around).most_common(1)[0][0])
    return out


def with_buttons(im, model):
    """帽子の横の金具を、基本の絵にそろえる。表情が変わったときに、ちらつかせない。"""
    out = im.copy()
    for y in range(20, 28):
        for x in [*range(0, 12), *range(52, im.width)]:
            out.putpixel((x, y), model.getpixel((x, y)))
    return out


def without_cloth(im):
    """手と靴に混ざった服の色を取り除く。手のふちは輪郭線、靴の上は背景にする。"""
    out = im.copy()
    hands = [base.in_hand(side) for side in base.HANDS]
    for y in range(im.height):
        for x in range(im.width):
            if im.getpixel((x, y))[:3] not in CLOTH:
                continue
            if y >= base.FOOT_TOP:
                out.putpixel((x, y), (0, 0, 0, 0))
            elif any(in_hand(x, y) for in_hand in hands):
                out.putpixel((x, y), INK + (255,))
    return out


def build(person):
    sheet = Image.open(person.source).convert('RGB')
    return build_from(person, {name: person.finish_face(cell(person, sheet, name)) for name in FACES})


def build_from(person, cells):
    """表情ごとの全身（夏帽をかぶった絵）から、部品を切り出す。"""
    dots = {name: with_buttons(im, cells['base']) for name, im in cells.items()}
    dots.update({name: base.without_fists(dots[name], dots['base']) for name in ('kiai', 'shock')})
    heads = {name: base.take(im, base.in_head) for name, im in dots.items()}
    near = lambda im, anchor: base.encode(base.enlarge(im, base.NEAR_SCALE), [v * base.NEAR_SCALE for v in anchor])

    look = person.look
    parts = {f'head_{name}_{look}': base.encode(im, NECK) for name, im in heads.items()}
    parts.update({f'head_side_{name}_{look}': base.encode(base.side_head(heads[name]), NECK) for name in ('base', 'kiai')})
    body = base.team_parts(look, without_cloth(dots['base']), near)
    own_body = {name: part for name, part in body.items() if not name.startswith(SHARED)}
    return {**parts, **own_body, **person.back_parts(person, near)}


def write(person):
    parts = build(person)
    with open(person.out_js, 'w', encoding='utf-8') as f:
        f.write(f'// 自動生成（tools/art/{person.script}）。手で直さない。自軍の{person.label}だけに使う。\n')
        f.write(f'export const {person.look.upper()}_ART = {{\n')
        for name, part in parts.items():
            f.write(f'  {name}: {json.dumps(part, separators=(",", ":"))},\n')
        f.write('};\n')
    print({name: (part['w'], part['h'], part['ox'], part['oy'], len(part['pal'])) for name, part in parts.items()})
