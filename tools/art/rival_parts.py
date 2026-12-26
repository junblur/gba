#!/usr/bin/env python3
"""対戦相手の部品を、作者の絵（tools/art/source/rival.webp と rival_pitcher.webp）から作り、js/rival_art.js に書く。

使い方: python3 tools/art/rival_parts.py
帽子・布・靴は「役割の色」に置きかえる。役割の色は、js/team_colors.js がチームの色にする。
顔は2種類ある。眠そうな目（sleepy）は rival.webp の5つの表情のまま。丸い目（round）は、前からの
相手の顔（helmet.webp の「他部隊の兵」）の目とまゆを、同じ頭に移す。驚きと男泣きは、2種類で同じ絵を使う。
"""
import json
import os
from types import SimpleNamespace

from PIL import Image

import soldier_parts as base
import soldier_pitcher as own
import summer_back
import summer_cap

FRONT_SOURCE = os.path.join(base.HERE, 'source', 'rival.webp')
PITCHER_SOURCE = os.path.join(base.HERE, 'source', 'rival_pitcher.webp')
ROUND_SOURCE = os.path.join(base.HERE, 'source', 'helmet.webp')
OUT_JS = os.path.normpath(os.path.join(base.HERE, '..', '..', 'js', 'rival_art.js'))

ROLES = ['cap', 'capShade', 'capLight', 'brim', 'brimShade', 'cloth', 'clothShade', 'accent', 'shoe', 'shoeShade', 'sock']
ROLE = {name: (i + 1, 0, 255) for i, name in enumerate(ROLES)}   # 絵には出てこない目印の色

INK = summer_cap.INK
BLUE, BLUE_SHADE, BLUE_LIGHT, BRIM = (47, 111, 214), (34, 86, 171), (91, 149, 238), (31, 74, 150)
CLOTH, CLOTH_SHADE = (244, 244, 240), (205, 211, 223)
NAVY, NAVY_SHADE = (43, 58, 92), (29, 41, 67)
SKIN, SKIN_SHADE = (255, 198, 146), (236, 150, 102)
HAIR, HAIR_SHADE = (84, 66, 64), (62, 42, 42)
WHITE, WHITE_SHADE, EYE = (255, 255, 255), (212, 212, 230), (92, 64, 66)
MOUTH, TONGUE, TEAR, TEAR_LIGHT = (148, 88, 60), (254, 94, 94), (94, 202, 250), (182, 233, 252)
CLOTHES = [BLUE, BLUE_SHADE, BLUE_LIGHT, BRIM, CLOTH, CLOTH_SHADE, NAVY, NAVY_SHADE]
FACE_COLORS = [INK, SKIN, SKIN_SHADE, HAIR, HAIR_SHADE, WHITE, WHITE_SHADE, EYE, MOUTH, TONGUE, TEAR, TEAR_LIGHT]
FRONT = SimpleNamespace(palette=[*CLOTHES, *FACE_COLORS], frame=INK)

CAP_ROLES = {BLUE: 'cap', WHITE: 'cap', CLOTH: 'cap', CLOTH_SHADE: 'cap', WHITE_SHADE: 'cap', BLUE_SHADE: 'capShade', BLUE_LIGHT: 'capLight', BRIM: 'brim', NAVY: 'brimShade', NAVY_SHADE: 'brimShade'}
COAT_ROLES = {CLOTH: 'cloth', WHITE: 'cloth', CLOTH_SHADE: 'clothShade', WHITE_SHADE: 'clothShade', BLUE: 'accent', BLUE_LIGHT: 'accent', BLUE_SHADE: 'brimShade', BRIM: 'brimShade', NAVY: 'shoe', NAVY_SHADE: 'shoe'}
SHOE_ROLES = {NAVY: 'shoe', NAVY_SHADE: 'shoeShade', BLUE: 'sock', BLUE_LIGHT: 'sock', BLUE_SHADE: 'sock', BRIM: 'sock'}

FACE_TOP = 28                       # 帽子の下の端。ここから顔
CHIN, JAW = 49, range(19, 45)       # あごの線の行と、列。この外は袖
NECK = summer_cap.NECK
EYES = (16, 29, 48, 43)             # 目とまゆの範囲（左, 上, 右, 下）
EYE_ROW = 34                        # 目だけの範囲の、最初の行（気合のまゆは残す）
COAT_TOP, COAT_BOTTOM = 51, 69
BELT = range(60, 63)
CENTER, SIDE_SHIFT, TURN = 31, 3, 17        # 胴の中心の列、構えで頭の真下へ寄せるドット数、向きを変える角度
SHOE_TOP = 71                       # この上は、見本に残る線のにじみ
SHADE_COLUMNS = 3


def with_roles(im, roles, keep=lambda x, y: True):
    return summer_back.repaint(im, lambda x, y, color: ROLE[roles[color]] if color in roles and keep(x, y) else None)


# ---- 正面の頭 ----
def head(im):
    """頭を切り出し、帽子だけを役割の色にする。帽子のマークは js/duel_view.js が入れる。"""
    cut = base.take(im, lambda x, y: y < CHIN or y <= CHIN + 1 and x in JAW)
    return with_roles(cut, CAP_ROLES, lambda x, y: y < FACE_TOP)


def with_cap(im, model):
    """帽子を基本の絵にそろえる。表情が変わったときに、ふちをちらつかせない。"""
    out = im.copy()
    out.paste(model.crop((0, 0, im.width, FACE_TOP)), (0, 0))
    return out


def round_eyes():
    left, top = base.FACES['rival']
    sheet = Image.open(ROUND_SOURCE).convert('RGB')
    dots = base.to_dots(sheet.crop((left, top, left + base.CELL_W, top + base.CELL_H)))
    colors = [INK, SKIN, SKIN_SHADE, WHITE, WHITE_SHADE, EYE]
    return summer_back.repaint(dots, lambda x, y, color: min(colors, key=lambda c: base.distance(c, color)))


def with_eyes(im, eyes, top):
    """top 行から下の目を、eyes の目に入れ替える。"""
    left, _, right, bottom = EYES
    out = im.copy()
    for y in range(top, bottom):
        for x in range(left, right):
            color = eyes.getpixel((x, y))
            out.putpixel((x, y), SKIN + (255,) if color[:3] == SKIN_SHADE else color)
    return out


def side_head(im):
    """本塁のほうへ少し向けた頭。顔だけを回す（帽子のマークは、向きに合わせて js がずらす）。"""
    out = im.copy()
    base.turn(im, out, range(FACE_TOP + 1, CHIN), 14, 49, 13)
    return out


def heads(cells):
    eyes = round_eyes()
    faces = {name: head(with_cap(im, cells['base'])) for name, im in cells.items()}
    faces.update({
        'round_base': with_eyes(faces['base'], eyes, EYES[1]),
        'round_smirk': with_eyes(faces['smirk'], eyes, EYES[1]),
        'round_kiai': with_eyes(faces['kiai'], eyes, EYE_ROW),
    })
    sides = {f'side_{name}': side_head(faces[name]) for name in ('base', 'kiai', 'round_base', 'round_kiai')}
    return {f'head_{name}_rival': base.encode(im, NECK) for name, im in {**faces, **sides}.items()}


# ---- 打者と捕手の胴 ----
def coat_span(im, y):
    """中心から左右へ、袖との境の線までの列。"""
    is_ink = lambda x: im.getpixel((x, y))[:3] == INK
    is_end = is_ink if not is_ink(CENTER) else lambda x: not im.getpixel((x + (1 if x > CENTER else -1), y))[3]     # すそは線だけの行
    return next(x for x in range(CENTER - 1, 0, -1) if is_end(x)), next(x for x in range(CENTER + 1, im.width) if is_end(x))


def coat(im):
    spans = {y: coat_span(im, y) for y in range(COAT_TOP, COAT_BOTTOM + 1)}
    out = base.take(im, lambda x, y: y in spans and spans[y][0] <= x <= spans[y][1])
    is_stray = lambda color: color in FACE_COLORS and color not in (INK, WHITE, WHITE_SHADE)
    out = summer_back.repaint(out, lambda x, y, color: BLUE if y in BELT and color in (CLOTH, WHITE) else CLOTH_SHADE if is_stray(color) else None)
    for x in range(spans[COAT_TOP][0], spans[COAT_TOP][1] + 1):     # 首元の線
        out.putpixel((x, COAT_TOP - 1), INK + (255,))
    return with_roles(out, COAT_ROLES), spans


def turned(im, spans, degrees):
    """胴の前の線とバックルだけを回す。影は右側のまま動かさない（光は左上から）。"""
    plain = (ROLE['cloth'], ROLE['clothShade'], INK)
    moved, out = im.copy(), im.copy()
    for y, (left, right) in spans.items():
        if right - left < 8:
            continue
        base.turn(im, moved, [y], left + 1, right - 1, degrees)
        for x in range(left + 1, right):
            was, now = im.getpixel((x, y)), moved.getpixel((x, y))
            is_shade = x > right - 1 - SHADE_COLUMNS
            out.putpixel((x, y), now if now[:3] not in plain else was if was[:3] in plain else ROLE['clothShade' if is_shade else 'cloth'] + (255,))
    return out


def coats(im):
    front, spans = coat(im)
    views = {'front': (front, NECK[0]), 'side': (turned(front, spans, TURN), NECK[0] + SIDE_SHIFT), 'open': (turned(front, spans, -TURN), NECK[0])}
    return {f'core_{view}_rival': base.encode(part, (anchor, NECK[1])) for view, (part, anchor) in views.items()}


# ---- 手と靴 ----
def limbs(im):
    skins = (INK, SKIN, SKIN_SHADE)
    clean = summer_back.repaint(im, lambda x, y, color: INK if y < base.FOOT_TOP and color not in skins else None)
    shoes = with_roles(base.take(im, lambda x, y: y >= SHOE_TOP), SHOE_ROLES)
    shoes = summer_back.repaint(shoes, lambda x, y, color: INK if color in FACE_COLORS else None)
    parts = {f'hand_{side}_rival': base.encode(base.take(clean, base.in_hand(side)), base.HANDS[side]) for side in base.HANDS}
    for side, keep, anchor in (('left', lambda x, y: x < 32, (19, 80)), ('right', lambda x, y: x >= 32, (45, 80))):
        parts[f'foot_{side}_rival'] = base.encode(base.take(shoes, keep), anchor)
    return parts


# ---- 投手の後ろ姿 ----
CAP_ROWS = 26                       # ここまでは帽子。つばだけは BRIM_BOX の下まで続く
BRIM_BOX = (45, 22, 57, 28)
BACK_JAW = {46: 44, 47: 40}         # あごの下の行と、線の右端の列。この右は肩と腕
CAP_COLORS = [INK, BLUE, BLUE_SHADE, BLUE_LIGHT, NAVY, NAVY_SHADE, HAIR, HAIR_SHADE]
NAPE_COLORS = [INK, HAIR, HAIR_SHADE, SKIN, SKIN_SHADE]
COAT_COLORS = [INK, CLOTH, CLOTH_SHADE, BLUE, NAVY]
SHOE_COLORS = [INK, NAVY, NAVY_SHADE, BLUE, BLUE_SHADE]
# つばは紺で描いてあるので、明るいほうをつばの色にする
BACK_CAP_ROLES = {**CAP_ROLES, NAVY: 'brim', NAVY_SHADE: 'brimShade'}


def back_head(sheet):
    out = own.dots(sheet, 'set', (0, CAP_ROWS, 57, own.HEAD_ROWS + 1), NAPE_COLORS)
    for box in ((0, 0, 57, CAP_ROWS), BRIM_BOX):
        cap = own.dots(sheet, 'set', box, CAP_COLORS)
        out.paste(cap, (0, 0), cap)
    return with_roles(own.without_shoulder(out, BACK_JAW), BACK_CAP_ROLES)


def back_coat(sheet, view):
    """胴の輪郭は、自軍の投手と同じ。見本で腕に隠れた所は、布で埋める。"""
    name, _, top, spans = own.COATS[view]
    box = (min(left for left, _ in spans), top, max(right for _, right in spans) + 1, top + len(spans))
    source = own.dots(sheet, name, box, COAT_COLORS)
    out = Image.new('RGBA', own.CELL_SIZE)
    for row, (left, right) in enumerate(spans):
        y = top + row
        above, below = (spans[i] if 0 <= i < len(spans) else (right, left) for i in (row - 1, row + 1))
        for x in range(left, right + 1):
            is_edge = x in (left, right) or not above[0] <= x <= above[1] or not below[0] <= x <= below[1]
            color = source.getpixel((x, y))
            is_hidden = x >= own.HIDDEN[view].get(y, right) or not color[3] or color[:3] == INK
            plain = CLOTH_SHADE if x > right - 4 else CLOTH
            out.putpixel((x, y), INK + (255,) if is_edge else plain + (255,) if is_hidden else color)
    return with_roles(out, COAT_ROLES)


def pitcher_parts():
    sheet = Image.open(PITCHER_SOURCE).convert('RGB')
    foot = own.dots(sheet, 'base', own.FOOT_BOX, SHOE_COLORS)
    sole = own.dots(sheet, 'throw', (42, 63, 60, 77), SHOE_COLORS)
    return {
        'near_head_back_rival': own.near(back_head(sheet), own.NECK),
        **{f'near_core_back_{view}_rival': own.near(back_coat(sheet, view), own.COATS[view][1]) for view in own.COATS},
        'near_foot_right_rival': own.near(with_roles(foot, SHOE_ROLES), own.FOOT),
        'near_foot_sole_rival': own.near(with_roles(sole, SHOE_ROLES), own.SOLE),
        'near_hand_right_rival': own.near(own.hand(sheet, (SKIN, SKIN_SHADE)), own.HAND),
        'near_glove_rival': own.near(own.gear(Image.open(own.SOURCE).convert('RGB'))['glove'], own.GLOVE, own.GLOVE_SCALE),
    }


def build():
    sheet = Image.open(FRONT_SOURCE).convert('RGB')
    cells = {name: summer_cap.cell(FRONT, sheet, name) for name in summer_cap.FACES}
    cells.update({name: base.without_fists(cells[name], cells['base']) for name in ('kiai', 'shock')})
    return {**heads(cells), **coats(cells['base']), **limbs(cells['base']), **pitcher_parts()}


def main():
    parts = build()
    roles = {f'#{r:02x}{g:02x}{b:02x}': name for name, (r, g, b) in ROLE.items()}
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write('// 自動生成（tools/art/rival_parts.py）。手で直さない。対戦相手だけに使う。\n')
        f.write(f'// 絵の中で、チームの色に置きかえる目印の色\nexport const COLOR_ROLES = {json.dumps(roles)};\n')
        f.write('export const RIVAL_ART = {\n')
        for name, part in parts.items():
            f.write(f'  {name}: {json.dumps(part, separators=(",", ":"))},\n')
        f.write('};\n')
    print({name: (part['w'], part['h'], part['ox'], part['oy'], len(part['pal'])) for name, part in parts.items()})


if __name__ == '__main__':
    main()
