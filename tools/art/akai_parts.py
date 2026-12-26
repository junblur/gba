#!/usr/bin/env python3
"""赤井三兄弟の部品を、作者の絵（tools/art/source/akai.webp。左から男・次・三）から作り、js/akai_art.js に書く。

使い方: python3 tools/art/akai_parts.py
自軍の赤井男・赤井次・赤井三だけに使う。会話でも試合でも帽子なし（作者の指定）。
- 見本は1ドット4画素で、ほかの隊員より背が高い。頭は幅をそろえて縮め、体は自軍の共通の軍服（早瀬の見本と同じもの）にする
- 顔は三人とも長男のもの。違うのは寝癖の数だけ。見本の表情は1つなので、どの場面でも同じ顔のまま
- 後ろ姿の見本はないので、前から見た頭の顔を髪で埋めて作る
"""
import json
import os
from collections import Counter
from types import SimpleNamespace

from PIL import Image

import hayase_parts
import rival_parts as rival
import soldier_parts as base
import summer_back
import summer_cap

SOURCE = os.path.join(base.HERE, 'source', 'akai.webp')
OUT_JS = os.path.normpath(os.path.join(base.HERE, '..', '..', 'js', 'akai_art.js'))
LOOKS = ('akai_1', 'akai_2', 'akai_3')
CENTER_X, BROTHER_GAP = 172, 340       # 見本での、長男の中心の列と、となりの兄弟までの画素数
CHIN_Y = 368                           # 見本での、頭の下の端
SCALE = 4 * 60 / 54                    # 60ドット幅の頭を、ほかの隊員と同じ54ドット幅にする
SAMPLES = 4                            # 1ドットを決めるために、縦横に見る点の数
INK_VOTES = 6                          # 輪郭線は細いので、これだけあれば残す
W, H = 64, 98
TOP = H - 82                           # 寝癖の分、ほかの隊員の絵より高い
HEAD_ROWS = 51 + TOP                   # 頭の下の端
TUFT_ROWS = 19                         # ここまでは寝癖。下は三人とも同じ
NECK = (hayase_parts.OWN_NECK[0], hayase_parts.OWN_NECK[1] + TOP)
INK = summer_cap.INK
HAIR, HAIR_DARK, HAIR_LIGHT = (168, 78, 46), (134, 50, 34), (212, 110, 72)
SKIN, SKIN_SHADE = (254, 205, 158), (220, 148, 112)
FACE_COLORS = (SKIN, SKIN_SHADE, (112, 56, 36), (228, 112, 100), (255, 255, 255), (206, 198, 212))     # 肌・影・瞳・口・白目・その影
PALETTE = (INK, HAIR, HAIR_DARK, HAIR_LIGHT, *FACE_COLORS)
HAND_COLORS = {hayase_parts.SKIN: SKIN, hayase_parts.SKIN_SHADE: SKIN_SHADE}
NAPE_ROW = 47 + TOP                    # 後ろ姿の、えり足のいちばん下（真ん中）。両はしへ行くほど短い
FACE_COLUMNS = range(13, 52)           # 後ろ姿で、髪に変える範囲（耳は残す）
STRANDS = ((17, 26), (22, 22), (28, 27), (36, 24), (42, 27), (47, 23))     # 後ろ髪の筋。[下の端の列, 上の端の行（頭の上から）]
SHADE_ROWS = 9                         # えり足から、この行数までは影の色


def dot(sheet, left, top, x, y):
    votes = Counter()
    for j in range(SAMPLES):
        for i in range(SAMPLES):
            spot = [int(start + (v + (k + 0.5) / SAMPLES) * SCALE) for start, v, k in ((left, x, i), (top, y, j))]
            pixel = sheet.getpixel(tuple(spot))
            votes[None if base.is_background(pixel) else min(PALETTE, key=lambda c: base.distance(c, pixel))] += 1
    if votes[None] > SAMPLES ** 2 / 2:
        return None
    del votes[None]
    return INK if votes[INK] >= INK_VOTES else votes.most_common(1)[0][0]


def sampled_head(sheet, index):
    left, top = CENTER_X + BROTHER_GAP * index - W / 2 * SCALE, CHIN_Y - HEAD_ROWS * SCALE
    out = Image.new('RGBA', (W, H))
    for y in range(HEAD_ROWS):
        for x in range(W):
            color = dot(sheet, left, top, x, y)
            if color:
                out.putpixel((x, y), color + (255,))
    return with_outline(out)


def with_outline(im):
    """外周で、輪郭線が切れたドットを線の色にする。"""
    is_empty = lambda x, y: not (0 <= x < W and 0 <= y < HEAD_ROWS) or not im.getpixel((x, y))[3]
    is_edge = lambda x, y: any(is_empty(*spot) for spot in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    return summer_back.repaint(im, lambda x, y, color: INK if y >= TOP - 1 and is_edge(x, y) else None)


def heads():
    sheet = Image.open(SOURCE).convert('RGB')
    sampled = [sampled_head(sheet, index) for index in range(len(LOOKS))]
    result = {}
    for look, im in zip(LOOKS, sampled):
        out = sampled[0].copy()
        out.paste(im.crop((0, 0, W, TUFT_ROWS)), (0, 0))
        result[look] = out
    return result


def uniform():
    """首から下。自軍の共通の軍服で、手だけ三兄弟の肌の色にする。"""
    im = summer_back.repaint(hayase_parts.figures()['base'], lambda x, y, color: HAND_COLORS.get(color))
    return base.take(im, lambda x, y: y >= rival.CHIN)


def dressed(head, body):
    out = Image.new('RGBA', (W, H))
    out.paste(body, (0, TOP))
    out.alpha_composite(head)
    return out


def figures(look):
    """会話の画面の全身。どの表情でも、同じ顔のまま。"""
    figure = dressed(heads()[look], uniform())
    return {name: figure for name in summer_cap.FACES}


def side_head(head):
    out = head.copy()
    base.turn(head, out, range(28 + TOP, HEAD_ROWS - 1), 14, 49, 13)
    return out


def nape_row(x):
    """後ろ髪の下の端。真ん中が長く、毛先はぎざぎざにする。"""
    return NAPE_ROW - abs(x - W // 2) // 4 - (0, 1, 3, 1)[x % 4]


def back_head(head):
    """顔を髪で埋めた後ろ姿。寝癖は左右が逆になる。"""
    def color_of(x, y, color):
        if x not in FACE_COLUMNS or y < TOP + 14 or is_outer_line(head, x, y):
            return None
        if y > nape_row(x):
            return SKIN_SHADE if y >= HEAD_ROWS - 3 else SKIN
        if y == nape_row(x):
            return INK
        return HAIR_DARK if y > nape_row(x) - SHADE_ROWS + x % 3 * 2 else HAIR
    out = summer_back.repaint(head, color_of)
    for x, top in STRANDS:
        rows = range(top + TOP, nape_row(x) - 2)
        lean = (x - W / 2) / 40          # 毛は、えり足の真ん中へ集まる
        summer_back.paint(out, [(round(x + lean * (rows.stop - y) / 2), y) for y in rows], HAIR_DARK if top > 24 else INK)
    return out.transpose(Image.FLIP_LEFT_RIGHT)


def is_outer_line(im, x, y):
    return any(not (0 <= i < W and 0 <= j < HEAD_ROWS) or not im.getpixel((i, j))[3] for i, j in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))


def parts_of(look, head, body):
    near = lambda im, anchor: base.encode(base.enlarge(im, base.NEAR_SCALE), [v * base.NEAR_SCALE for v in anchor])
    person = SimpleNamespace(look=look, back_parts=lambda _, __: {f'near_head_back_{look}': near(back_head(head), NECK)})
    plain = {name: dressed(head, body).crop((0, TOP, W, H)) for name in summer_cap.FACES}
    parts = summer_cap.build_from(person, plain)
    faces = {**{f'head_{name}_{look}': head for name in summer_cap.FACES}, **{f'head_side_{name}_{look}': side_head(head) for name in ('base', 'kiai')}}
    return {**parts, **{name: base.encode(im, NECK) for name, im in faces.items()}}


def main():
    body = uniform()
    parts = {name: part for look, head in heads().items() for name, part in parts_of(look, head, body).items()}
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write('// 自動生成（tools/art/akai_parts.py）。手で直さない。自軍の赤井三兄弟だけに使う。\n')
        f.write('export const AKAI_ART = {\n')
        for name, part in parts.items():
            f.write(f'  {name}: {json.dumps(part, separators=(",", ":"))},\n')
        f.write('};\n')
    print({name: (part['w'], part['h']) for name, part in parts.items()})


if __name__ == '__main__':
    main()
