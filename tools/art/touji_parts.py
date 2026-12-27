#!/usr/bin/env python3
"""凍司専用の部品を、作者の絵（tools/art/source/touji.webp と touji_pitcher.webp）から作り、js/touji_art.js に書く。

使い方: python3 tools/art/touji_parts.py
自軍の凍司だけに使う。戦闘帽・灰色の防寒コート・包帯の左手は、会話でも試合でもそのまま。
- 左投げ左打ちなので、試合の部品は左右を返して書く。duel_view.js が画面ごと返すので、出来上がりは作者の絵と同じ向きになる
- 口元の白い息は消す。会話の画面が、動く息を付ける（style.css の .tk-breath）
- 「呆れ」は、息のかかっていない頬を借りるためだけに読む。「他部隊」の絵は読まない。グラブは、自軍の共通の絵を使う
"""
import json
import os
from collections import Counter

from PIL import Image, ImageOps

import soldier_parts as base
import soldier_pitcher as shared

SOURCE = os.path.join(base.HERE, 'source', 'touji.webp')
OUT_JS = os.path.normpath(os.path.join(base.HERE, '..', '..', 'js', 'touji_art.js'))
DOT = 6                      # 見本の6画素を1ドットにすると、ほかの隊員と背丈がそろう
W, H = 76, 83
FACES = {'base': (104, 6), 'smirk': (772, 6), 'kiai': (1440, 6), 'shock': (104, 568), 'cry': (772, 568)}  # 左上
CLEAR = (1440, 568)          # 「呆れ」。右の頬に息がかかっていない
BREATH_BOX = {'base': (43, 46, 57, 54), 'smirk': (46, 46, 57, 54), 'kiai': (45, 46, 57, 50)}     # 息のかかった範囲（左, 上, 右, 下）
NECK, CENTER, FOOT, FOOT_TOP = 52, 38, 81, 72

INK = (54, 28, 20)
CAP, CAP_LIGHT, CAP_SHADE, CAP_DARK = (138, 126, 76), (160, 146, 94), (112, 100, 58), (86, 72, 44)
HAIR, HAIR_DARK, HAIR_GRAY, HAIR_LIGHT = (60, 60, 64), (42, 42, 48), (104, 104, 110), (166, 166, 172)
SKIN, SKIN_SHADE = (252, 206, 164), (214, 152, 118)
WHITE, AMBER, AMBER_DARK = (255, 255, 255), (230, 156, 34), (150, 92, 24)
COAT, COAT_SHADE, COAT_DARK = (150, 126, 114), (120, 98, 86), (90, 70, 62)
BAND, BAND_SHADE = (222, 202, 168), (172, 150, 118)
CLAW, CLAW_LIGHT = (70, 82, 104), (108, 122, 146)
BUCKLE, TAG = (224, 184, 44), (184, 188, 192)
MOUTH, SHOE, SHOE_LIGHT, SOCK_SHADE = (190, 84, 76), (70, 58, 50), (104, 84, 72), (206, 202, 218)
TEAR, TEAR_LIGHT = (116, 200, 240), (196, 234, 250)
CAPS, HAIRS, SKINS = (CAP, CAP_LIGHT, CAP_SHADE, CAP_DARK), (HAIR, HAIR_DARK, HAIR_GRAY, HAIR_LIGHT), (SKIN, SKIN_SHADE)
COATS, HANDS = (COAT, COAT_SHADE, COAT_DARK), (BAND, BAND_SHADE, CLAW, CLAW_LIGHT)
HEAD_ROWS, BRIM_ROWS, FACE_ROWS, FIST_TOP = 26, 29, 52, 46     # ここまでは帽子だけ、つばと髪、髪と顔。上げた手が始まる行
CLASP_ROWS = (0, 23, 76, 29)       # 帽子の横の金具（左, 上, 右, 下）
EYE_BOX, MOUTH_BOX, BELT_BOX = (20, 32, 56, 43), (29, 43, 47, 52), (31, 60, 45, 67)
LIP = (140, 76, 58)
TEARS = {'shock': [TEAR_LIGHT, WHITE], 'cry': [TEAR, TEAR_LIGHT]}
BASE_MOUTH = {LIP: [(34, 48), *((x, 47) for x in range(35, 41)), (41, 48)], WHITE: [(40, 48)]}     # 細くて途切れる「基本」の口。右に牙がのぞく
SWEAT_LEFT = 66                    # 「驚き」の汗が飛んでいる列
# 小さくて消える金具。どの表情でも同じ場所に描く
METAL = {BUCKLE: [*((x, y) for x in range(36, 41) for y in (62, 64)), (36, 63), (40, 63), (15, 26), (15, 27), (60, 26), (60, 27)], CAP_DARK: [(37, 63), (38, 63), (39, 63)]}
HEM_GAP = 71                       # すそと靴の間に残る、線のにじみ
INK_SUM, INK_DOTS = 130, 13        # これより暗い画素が、1ドットの中にこれだけあれば輪郭線


def is_green(color):
    """背景の緑と、輪郭線ににじんだ緑"""
    r, g, b = color
    return g > r + 6 and g > b + 12


def is_in(box, x, y):
    return box[0] <= x < box[2] and box[1] <= y < box[3]


def colors_at(name, x, y):
    """その場所にある色だけから選ぶ。似た色が、ほかの場所の色に化けるのを防ぐ。"""
    if y < BRIM_ROWS:
        return [INK, *CAPS, *([BUCKLE] if is_in(CLASP_ROWS, x, y) and not 15 <= x < 61 else []), *(HAIRS if y >= HEAD_ROWS else [])]
    if is_in(MOUTH_BOX, x, y):
        return [INK, SKIN, WHITE, *([MOUTH] if name in ('kiai', 'shock') else [SKIN_SHADE, LIP])]
    if x >= SWEAT_LEFT and y < FIST_TOP:
        return [TEAR, TEAR_LIGHT, WHITE]
    if is_in(EYE_BOX, x, y):
        return [INK, *HAIRS, *SKINS, WHITE, AMBER, AMBER_DARK, *TEARS.get(name, [])]
    if y < FACE_ROWS and (y < FIST_TOP or 18 <= x < 58):
        return [INK, *HAIRS, *SKINS, *TEARS.get(name, [])]
    if is_in(BELT_BOX, x, y):
        return [INK, *CAPS, BUCKLE]
    if y < FOOT_TOP:
        return [INK, *CAPS, *HAIRS[:2], *SKINS, *COATS, *(HANDS if x > 48 else []), TAG]
    return [INK, SHOE, SHOE_LIGHT, WHITE, SOCK_SHADE]


def nearest(color, colors):
    return min(colors, key=lambda c: base.distance(c, color))


def to_dots(source, name, left, top):
    """6x6ごとに、いちばん多い色へまとめる。細い線は優先して残す。"""
    out = Image.new('RGBA', (W, H))
    for y in range(H):
        for x in range(W):
            block = [source.getpixel((left + x * DOT + i, top + y * DOT + j)) for i in range(DOT) for j in range(DOT)]
            solid = [c for c in block if not is_green(c)]
            if len(solid) * 2 < len(block) or y == HEM_GAP:
                continue
            count = Counter(nearest(c, colors_at(name, x, y)) for c in solid)
            is_ink = sum(sum(c) < INK_SUM and c[0] > c[2] + 8 for c in solid) >= INK_DOTS
            out.putpixel((x, y), (INK if is_ink else count.most_common(1)[0][0]) + (255,))
    return out


def figures():
    """会話の画面で使う、表情ごとの全身（talk_parts.py が img/talk/ に書く）。"""
    source = Image.open(SOURCE).convert('RGB')
    clear = to_dots(source, 'base', *CLEAR)
    result = {}
    for name, corner in FACES.items():
        im = to_dots(source, name, *corner)
        if name in BREATH_BOX:
            box = BREATH_BOX[name]
            im.paste(clear.crop(box), box[:2])
        result[name] = im
    for im in result.values():
        im.paste(result['base'].crop((0, FOOT_TOP, W, H)), (0, FOOT_TOP))
        paint(im, METAL)
    result['base'].paste(SKIN + (255,), (33, 46, 43, 50))
    paint(result['base'], BASE_MOUTH)
    return result


# ここから下は試合の部品。右投げの向き（左右を返した絵）で作る
FACE_BOXES = ((18, 29, 58, 50), (27, 50, 49, 52))     # 表情ごとに差し替える範囲（返したあとの、左, 上, 右, 下）
TIP_ROWS = (52, 53)                # 首の境目より下に垂れる、横の髪の先
HAND = {'left': (19, 63), 'right': (55, 63)}          # 左が包帯の手
HAND_R = 6.6
FEET = {'left': (24, FOOT), 'right': (50, FOOT)}
MIDDLE = W - 1 - CENTER            # 返したあとの、体の中心の列
CORE_HALF = {53: 9, 54: 10, 55: 10, 68: 10, 69: 9, 70: 7}     # 胴の、中心から端までの幅（行ごと）
CORE_WIDTH, CORE_BOTTOM = 11, 70
TURNS = {'side': 30, 'front': 0, 'open': -24}
PITCHER_SOURCE = os.path.join(base.HERE, 'source', 'touji_pitcher.webp')
QUARTERS = {'base': (0, 0), 'set': (750, 0), 'throw': (0, 990)}
QUARTER = (750, 890)
HEAD_COLORS = {'cap': [INK, *CAPS], 'hair': [INK, *HAIRS, *SKINS]}
BACK_CAP_ROWS, BACK_HEAD_ROWS, BACK_TIPS = 26, 47, 50     # 後ろ姿の、帽子だけの行、顔まで、髪の先まで
BACK_COAT = (29, 48, 65)           # 後ろ姿のコートの、中心の列、最初の行、最後の行
BACK_HALF = {48: 9, 49: 10, 64: 10, 65: 8}
BACK_TURNS = {'side': 24, 'square': 0, 'open': -24}
HAND_COLORS = [INK, *HANDS]


def paint(im, marks):
    for color, spots in marks.items():
        for spot in spots:
            im.putpixel(spot, color + (255,))


def is_hair(color):
    return color[:3] in HAIRS or color[:3] == INK


def heads(people):
    """手が重なっていない「基本」の頭に、それぞれの表情の顔をはめる。"""
    body = people['base']
    bare = base.take(body, lambda x, y: y < NECK or y in TIP_ROWS and not 21 <= x <= 55 and is_hair(body.getpixel((x, y))))
    result = {}
    for name, im in people.items():
        result[name] = bare.copy()
        for box in FACE_BOXES:
            result[name].paste(im.crop(box), box[:2])
    return result


def side_head(head):
    """本塁のほうへ少し向けた頭。帽子と横の髪はそのままで、顔の中だけを回す。"""
    out = head.copy()
    base.turn(head, out, range(33, NECK - 1), 20, 54, 9)
    return out


def body(im, middle, top, bottom, half_of, degrees):
    """腕を除いた胴。中の模様を回し、切り口に輪郭線を引く。"""
    out = Image.new('RGBA', im.size)
    for y in range(top, bottom + 1):
        half = half_of(y)
        inner = range(middle - half + 1, middle + half)
        plain = [im.getpixel((x, y)) for x in inner if im.getpixel((x, y))[:3] in (*COATS, *CAPS)]
        cloth = Counter(plain).most_common(1)[0][0] if plain else COAT + (255,)
        for x in range(middle - half, middle + half + 1):
            color = im.getpixel((x, y))
            is_rim = x in (middle - half, middle + half) or y in (top, bottom) or abs(x - middle) >= half_of(y + 1) and y > bottom - 3
            is_cloth = color[3] and color[:3] not in (*SKINS, *HANDS, *HAIRS)
            out.putpixel((x, y), INK + (255,) if is_rim else color if is_cloth else cloth)
        if degrees and y not in (top, bottom):
            base.turn(out.copy(), out, [y], inner.start, inner.stop - 1, degrees, 1)
    return out


def rounded(im, center, radius):
    """手につながった袖を切り離し、切り口に輪郭線を引く。"""
    cut = base.take(im, lambda x, y: (x - center[0]) ** 2 + (y - center[1]) ** 2 <= radius ** 2)
    is_edge = lambda x, y: any(not cut.getpixel(spot)[3] for spot in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    out = cut.copy()
    paint(out, {INK: [(x, y) for y in range(1, im.height - 1) for x in range(1, im.width - 1) if cut.getpixel((x, y))[3] and is_edge(x, y)]})
    return out


def back_head(sheet):
    cap = shared.dots(sheet, 'set', (0, 0, 60, BACK_HEAD_ROWS), HEAD_COLORS['cap'])
    hair = shared.dots(sheet, 'set', (0, 0, 60, BACK_TIPS), HEAD_COLORS['hair'])
    out = Image.new('RGBA', cap.size)
    for y in range(BACK_TIPS):
        for x in range(60):
            color = (cap if y < BACK_CAP_ROWS else hair).getpixel((x, y))
            if y < BACK_HEAD_ROWS or x > 26 and color[:3] in HAIRS:
                out.putpixel((x, y), color)
    return out


def pitcher_parts():
    """投手の後ろ姿。頭は、本塁を見ている「構え」を使う。"""
    source = Image.open(PITCHER_SOURCE).convert('RGB')
    sheet = Image.new('RGB', source.size, (96, 146, 46))
    for left, top in QUARTERS.values():
        quarter = source.crop((left, top, left + QUARTER[0], min(source.height, top + QUARTER[1])))
        sheet.paste(ImageOps.mirror(quarter), (left, top))
    middle, top, bottom = BACK_COAT
    coat = shared.dots(sheet, 'base', (0, top, 60, bottom + 1), [INK, *COATS, CAP, CAP_SHADE])
    hand = shared.dots(sheet, 'base', shared.HAND_BOX, HAND_COLORS)
    shoes = [INK, SHOE, SHOE_LIGHT, WHITE, SOCK_SHADE]
    return {
        'near_head_back': shared.near(back_head(sheet), shared.NECK),
        **{f'near_core_back_{view}': shared.near(body(coat, middle, top, bottom, lambda y: BACK_HALF.get(y, 11), degrees), (middle, top - 1)) for view, degrees in BACK_TURNS.items()},
        'near_foot_right': shared.near(shared.dots(sheet, 'base', shared.FOOT_BOX, shoes), shared.FOOT),
        'near_foot_sole': shared.near(shared.dots(sheet, 'throw', (42, 63, 60, 77), shoes), shared.SOLE),
        'near_hand_right': shared.near(rounded(hand, *shared.HAND_CIRCLE), shared.HAND),
    }


IRIS = ((150, 92, 24), (230, 156, 34))  # 瞳の色。ほかの所には使っていない
SHADOW, GLOW = (22, 26, 44, 255), (255, 190, 60, 255)


def shadows():
    """闇の中の姿。絵の形のまま黒く塗り、瞳だけを、縦長の瞳孔の目で光らせる。表情は変わらない。"""
    base = figures()['base']
    out = Image.new('RGBA', base.size)
    iris = []
    for y in range(base.height):
        for x in range(base.width):
            *color, alpha = base.getpixel((x, y))
            if alpha:
                out.putpixel((x, y), SHADOW)
            if alpha and tuple(color) in IRIS:
                iris.append((x, y))
    for eye in ([p for p in iris if p[0] < base.width // 2], [p for p in iris if p[0] >= base.width // 2]):
        middle = round(sum(x for x, _ in eye) / len(eye))
        top = min(y for _, y in eye)
        for dy, reach in ((0, 2), (1, 3), (2, 2)):
            for dx in range(-reach, reach + 1):
                if dx:
                    out.putpixel((middle + dx, top + dy), GLOW)
    return {name: out for name in figures()}


def build():
    people = {name: ImageOps.mirror(im) for name, im in figures().items()}
    neck = (MIDDLE, NECK)
    faces = heads(people)
    front = people['kiai']     # 腕を上げていて、コートの前がいちばん見える
    parts = {
        **{f'head_{name}': base.encode(im, neck) for name, im in faces.items()},
        **{f'head_side_{name}': base.encode(side_head(faces[name]), neck) for name in ('base', 'kiai')},
        **{f'core_{view}': base.encode(body(front, MIDDLE, NECK + 1, CORE_BOTTOM, lambda y: CORE_HALF.get(y, CORE_WIDTH), degrees), neck) for view, degrees in TURNS.items()},
        **{f'hand_{side}': base.encode(rounded(people['base'], center, HAND_R), center) for side, center in HAND.items()},
        **{f'foot_{side}': base.encode(base.take(people['base'], lambda x, y: y >= FOOT_TOP and (x < MIDDLE) == (side == 'left')), anchor) for side, anchor in FEET.items()},
        **pitcher_parts(),
    }
    return {f'{name}_touji': part for name, part in parts.items()}


def main():
    parts = build()
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write('// 自動生成（tools/art/touji_parts.py）。手で直さない。自軍の凍司だけに使う。左右を返した向きで入っている。\nexport const TOUJI_ART = {\n')
        for name, part in parts.items():
            f.write(f'  {name}: {json.dumps(part, separators=(",", ":"))},\n')
        f.write('};\n')
    print({name: (part['w'], part['h'], part['ox'], part['oy'], len(part['pal'])) for name, part in parts.items()})


if __name__ == '__main__':
    main()
