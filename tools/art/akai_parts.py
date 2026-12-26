#!/usr/bin/env python3
"""赤井三兄弟の部品を、作者の絵（tools/art/source/akai.webp）から作り、js/akai_art.js に書く。

使い方: python3 tools/art/akai_parts.py
自軍の赤井男・赤井次・赤井三だけに使う。会話でも試合でも帽子なし（作者の指定）。
- 見本は長男（寝癖1本）の5つの表情。並びと大きさは soldier.webp と同じ。6番目「呆れ」は使っていない
- 三人の違いは寝癖の数だけ。次男と三男の寝癖は、長男の寝癖を左右に返して足す
- 後ろ姿の見本はないので、前から見た頭の顔を髪で埋めて作る
"""
import json
import os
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
TOP = 3                                # 寝癖の分、ほかの隊員の絵より高い
W, H = 64, 82 + TOP
HEAD_ROWS = 51 + TOP                   # 頭の下の端
TUFT_BOX = (26, 0, 40, 9)              # 見本の寝癖の範囲（左, 上, 右, 下）
# 寝癖の置き方。[左右を返すか, 横へずらすドット, 下げるドット]
TUFTS = {
    'akai_1': ((False, 0, 0),),
    'akai_2': ((True, -5, 0), (False, 4, 0)),
    'akai_3': ((True, -11, 1), (False, 0, 0), (False, 8, 1)),
}
SWEAT_BOX = (58, 0, 64, 40 + TOP)      # 驚きの、飛んだ汗の範囲。縮めると黒い点になるので消す
NECK = (hayase_parts.OWN_NECK[0], hayase_parts.OWN_NECK[1] + TOP)
INK = summer_cap.INK
HAIR, HAIR_DARK, HAIR_LIGHT = (176, 80, 46), (142, 58, 36), (214, 114, 76)
SKIN, SKIN_SHADE = (254, 200, 150), (232, 152, 108)
EYE, MOUTH = (132, 64, 32), (228, 96, 88)
HEAD_COLORS = [
    INK, HAIR, HAIR_DARK, HAIR_LIGHT, SKIN, SKIN_SHADE, EYE, MOUTH,
    (255, 255, 255), (212, 212, 230),        # 白目と靴下・その影
    (138, 200, 224), (186, 234, 246),        # 涙・その光
]
HEAD = SimpleNamespace(frame=INK, palette=HEAD_COLORS)     # 頭には服の色を入れない
WHOLE = SimpleNamespace(frame=INK, palette=[*HEAD_COLORS, *hayase_parts.UNIFORM])
HEAD_BOXES = ((0, 0, 64, 40), (13, 40, 51, 50))            # 頭だけがある範囲（左, 上, 右, 下）
HAND_COLORS = {hayase_parts.SKIN: SKIN, hayase_parts.SKIN_SHADE: SKIN_SHADE}
NAPE_ROW = 47 + TOP                    # 後ろ姿の、えり足のいちばん下（真ん中）。両はしへ行くほど短い
FACE_COLUMNS = range(13, 52)           # 後ろ姿で、髪に変える範囲（耳は残す）
STRANDS = ((17, 26), (22, 22), (28, 27), (36, 24), (42, 27), (47, 23))     # 後ろ髪の筋。[下の端の列, 上の端の行（頭の上から）]
SHADE_ROWS = 9                         # えり足から、この行数までは影の色


def tuft_of(sheet, name):
    """長男の寝癖。細いので、輪郭を整える手順を通さずに取る。共通の切り出し範囲より、少し上へはみ出している。"""
    left, top = base.FACES[name]
    scale = sheet.width / summer_cap.BASE_WIDTH
    edge = lambda start, i: max(0, round((start + i * base.DOT) * scale))
    out = Image.new('RGBA', (W, H))
    x0, y0, x1, y1 = TUFT_BOX
    for y in range(y0, y1):
        for x in range(x0, x1):
            block = [sheet.getpixel((i, j)) for j in range(edge(top, y - TOP), edge(top, y - TOP + 1)) for i in range(edge(left, x), edge(left, x + 1))]
            color = summer_cap.dot_color(HEAD, block, x, y)
            if color:
                out.putpixel((x, y), color + (255,))
    return out


def cell(sheet, name):
    whole, head = (summer_cap.cell(person, sheet, name) for person in (WHOLE, HEAD))
    head = base.take(head, lambda x, y: any(summer_cap.is_in(box, x, y) for box in HEAD_BOXES))
    out = base.take(whole, lambda x, y: not any(summer_cap.is_in(box, x, y) for box in HEAD_BOXES))
    out.alpha_composite(head)
    return summer_back.without_fringe(out)


def eldest():
    """長男の、表情ごとの全身。"""
    sheet = Image.open(SOURCE).convert('RGB')

    def figure(name):
        out = Image.new('RGBA', (W, H))
        out.paste(cell(sheet, name), (0, TOP))
        out.paste(tuft_of(sheet, name).crop(TUFT_BOX), TUFT_BOX[:2])
        if name == 'shock':
            out.paste((0, 0, 0, 0), SWEAT_BOX)
        return out
    return {name: figure(name) for name in summer_cap.FACES}


def with_tufts(im, look, model):
    """寝癖を、その人の数にする。髪の後ろへ重ねるので、根元は隠れる。"""
    tuft = model.crop(TUFT_BOX)
    bald = im.copy()
    bald.paste((0, 0, 0, 0), TUFT_BOX)
    out = Image.new('RGBA', im.size)
    for is_flipped, dx, dy in TUFTS[look]:
        out.alpha_composite(tuft.transpose(Image.FLIP_LEFT_RIGHT) if is_flipped else tuft, (TUFT_BOX[0] + dx, dy))
    out.alpha_composite(bald)
    return out


def all_figures():
    people = eldest()
    return {look: {name: with_tufts(im, look, people['base']) for name, im in people.items()} for look in LOOKS}


def figures(look):
    """会話の画面の、表情ごとの全身。"""
    return all_figures()[look]


def bare_heads(people):
    """手や服が重ならないように切り出した頭。"""
    lowered = {name: im.crop((0, TOP, W, H)) for name, im in people.items()}
    heads = {}
    for name, im in lowered.items():
        whole = base.without_fists(im, lowered['base']) if name in ('kiai', 'shock') else im
        cut = base.take(whole, lambda x, y: y < rival.CHIN or y <= rival.CHIN + 1 and x in rival.JAW)
        head = people[name].copy()
        head.paste((0, 0, 0, 0), (0, TOP, W, H))
        head.paste(cut, (0, TOP))
        heads[name] = head
    return heads


def heads():
    """後ろ姿（back_parts.py）にも使う、三人の基本の頭。"""
    return {look: bare_heads(people)['base'] for look, people in all_figures().items()}


def dressed(head, body):
    out = Image.new('RGBA', (W, H))
    out.paste(body, (0, TOP))
    out.alpha_composite(head)
    return out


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


def parts_of(look, people):
    near = lambda im, anchor: base.encode(base.enlarge(im, base.NEAR_SCALE), [v * base.NEAR_SCALE for v in anchor])
    faces = bare_heads(people)
    person = SimpleNamespace(look=look, back_parts=lambda _, __: {f'near_head_back_{look}': near(back_head(faces['base']), NECK)})
    parts = summer_cap.build_from(person, {name: im.crop((0, TOP, W, H)) for name, im in people.items()})
    named = {**{f'head_{name}_{look}': im for name, im in faces.items()}, **{f'head_side_{name}_{look}': side_head(faces[name]) for name in ('base', 'kiai')}}
    return {**parts, **{name: base.encode(im, NECK) for name, im in named.items()}}


def main():
    parts = {name: part for look, people in all_figures().items() for name, part in parts_of(look, people).items()}
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write('// 自動生成（tools/art/akai_parts.py）。手で直さない。自軍の赤井三兄弟だけに使う。\n')
        f.write('export const AKAI_ART = {\n')
        for name, part in parts.items():
            f.write(f'  {name}: {json.dumps(part, separators=(",", ":"))},\n')
        f.write('};\n')
    print({name: (part['w'], part['h']) for name, part in parts.items()})


if __name__ == '__main__':
    main()
