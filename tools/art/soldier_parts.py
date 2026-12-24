#!/usr/bin/env python3
"""自作キャラの画像（tools/art/source/soldier.webp）を、動かせる部品に分けて js/soldier_art.js を作る。

使い方: python3 tools/art/soldier_parts.py [--sheet 見本.png]
自軍は soldier.webp の表情と基本の体から、対戦相手は helmet.webp の「他部隊の兵」から切り出す。
絵の形式は js/pixels.js の decodeAsset と同じ。ox・oy は、部品の中心（足は下端の中央）からの位置。
"""
import json
import math
import os
import sys
from collections import Counter
from PIL import Image
import ballplayer

HERE = os.path.dirname(os.path.abspath(__file__))
SOURCE = os.path.join(HERE, 'source', 'soldier.webp')        # 自軍（夏帽）
RIVAL_SOURCE = os.path.join(HERE, 'source', 'helmet.webp')   # 対戦相手
OUT_JS = os.path.normpath(os.path.join(HERE, '..', '..', 'js', 'soldier_art.js'))
CODE = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
DOT = 3            # 元の画像の3画素を1ドットにする
NEAR_SCALE = 1.3   # 手前にいる投手の大きさ（ほかの人物を1とする）
COLOR_GAP = 24     # これより近い色は、同じ色とみなす
DARK_SUM = 190     # 輪郭線とみなす暗さ
OUTLINE = (58, 24, 18)
CELL_W, CELL_H = 192, 246          # 1人分の切り出し範囲
FACES = {                           # 切り出し範囲の左上
    'base': (74, 12), 'smirk': (416, 12), 'kiai': (758, 12),
    'shock': (74, 300), 'cry': (416, 300), 'rival': (758, 300),
}
HAND_R = 7.6
HANDS = {'left': (13.7, 61.7), 'right': (50.3, 61.7)}    # ドット単位の中心
HEAD_BOTTOM, FOOT_TOP = 52, 70
RIVAL_NECK = 50    # 対戦相手の絵は、あごの線がここまで


def is_background(c):
    r, g, b = c
    return g > r + 18 and g > b + 25


def median(colors):
    return tuple(sorted(c[i] for c in colors)[len(colors) // 2] for i in range(3))


def to_dots(cell):
    """3x3ごとに1色へまとめる。輪郭線は細いので、少し優先する。"""
    w, h = cell.width // DOT, cell.height // DOT
    out = Image.new('RGBA', (w, h))
    for y in range(h):
        for x in range(w):
            block = [cell.getpixel((x * DOT + i, y * DOT + j)) for i in range(DOT) for j in range(DOT)]
            if sum(is_background(c) for c in block) >= 5:
                continue
            solid = [c for c in block if not is_background(c)]
            dark = [c for c in solid if sum(c) < DARK_SUM]
            out.putpixel((x, y), median(dark if len(dark) >= 4 else solid) + (255,))
    return clean_edge(out)


def clean_edge(im):
    """背景の緑がにじんだ外周のドットを、輪郭線の色にする。"""
    out = im.copy()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = im.getpixel((x, y))
            around = [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
            is_edge = any(not (0 <= i < im.width and 0 <= j < im.height) or not im.getpixel((i, j))[3] for i, j in around)
            if a and is_edge and g >= r:
                out.putpixel((x, y), OUTLINE + (255,))
    return out


def unify_colors(images):
    """近い色を1色にまとめる。よく使う色から順に残すので、星や涙のような小さな色も消えない。"""
    count = Counter(p[:3] for im in images.values() for p in im.get_flattened_data() if p[3])
    palette, to = [], {}
    for color, _ in count.most_common():
        near = min(palette, key=lambda c: distance(c, color), default=None)
        if near is None or distance(near, color) > COLOR_GAP:
            palette.append(color)
            near = color
        to[color] = near
    result = {}
    for name, im in images.items():
        out = im.copy()
        out.putdata([to[p[:3]] + (255,) if p[3] else p for p in im.get_flattened_data()])
        result[name] = out
    return result


def distance(a, b):
    return sum((x - y) ** 2 for x, y in zip(a, b)) ** 0.5


def without_fists(im, base):
    """顔の横に上げた手が頭に重なる表情は、その部分を基本の絵の帽子の布に戻す。"""
    out = im.copy()
    for y in range(40, HEAD_BOTTOM + 2):
        for x in range(im.width):
            if x < 13 or x > 50 or (y >= 46 and (x < 19 or x > 44)):
                out.putpixel((x, y), base.getpixel((x, y)))
    return out


def in_head(x, y):
    return y < HEAD_BOTTOM or (y < HEAD_BOTTOM + 2 and (x < 13 or x > 51))


def turn(im, out, rows, left, right, degrees, inset=0):
    """left〜right の範囲を丸い面とみなして回す。degrees が正なら、模様が画面の左へ動く。"""
    center, radius = (left + right) / 2, (right - left) / 2
    for y in rows:
        for x in range(left, right + 1):
            angle = math.asin((x - center) / radius) + math.radians(degrees)
            source = round(center + radius * math.sin(min(math.pi / 2, max(-math.pi / 2, angle))))
            source = min(right - inset, max(left + inset, source))
            if im.getpixel((x, y))[3] and im.getpixel((source, y))[3]:
                out.putpixel((x, y), im.getpixel((source, y)))


def side_head(head):
    """本塁のほうへ少し向けた頭。顔を回し、帽子の星をずらす。"""
    out = head.copy()
    turn(head, out, range(28, HEAD_BOTTOM - 1), 14, 49, 13)
    cap = head.getpixel((24, 12))
    star = [(x, y) for y in range(7, 18) for x in range(25, 40) if is_star(head.getpixel((x, y)))]
    for y in range(8, 18):
        for x in range(24, 41):
            out.putpixel((x, y), cap)
    for x, y in star:
        out.putpixel((x - 5, y), head.getpixel((x, y)))
    return out


def is_star(p):
    return p[0] > 200 and p[1] > 160 and p[2] < 120


def enlarge(im, ratio):
    """輪郭をなめらかに保ったまま大きくする（2倍のなめらかな拡大を2回してから、縮める）。"""
    big = im.convert('RGBA')
    for _ in range(2):
        big = double(big)
    w, h = round(im.width * ratio), round(im.height * ratio)
    out = Image.new('RGBA', (w, h))
    step = 4 / ratio
    for y in range(h):
        for x in range(w):
            block = [big.getpixel((min(big.width - 1, int((x + i / 3) * step)), min(big.height - 1, int((y + j / 3) * step))))
                     for i in range(3) for j in range(3)]
            out.putpixel((x, y), Counter(block).most_common(1)[0][0])
    return out


def double(im):
    """斜めの線をなめらかにする2倍拡大（EPX）。"""
    out = Image.new('RGBA', (im.width * 2, im.height * 2))
    at = lambda x, y: im.getpixel((min(im.width - 1, max(0, x)), min(im.height - 1, max(0, y))))
    for y in range(im.height):
        for x in range(im.width):
            p, up, right, left, down = at(x, y), at(x, y - 1), at(x + 1, y), at(x - 1, y), at(x, y + 1)
            corners = (
                up if left == up and left != down and up != right else p,
                right if up == right and up != left and right != down else p,
                left if down == left and down != right and left != up else p,
                down if right == down and right != up and down != left else p,
            )
            for i, color in enumerate(corners):
                out.putpixel((x * 2 + i % 2, y * 2 + i // 2), color)
    return out


def take(im, keep, close_edge=False):
    """keep(x, y) の画素だけを残す。close_edge なら、切り口に輪郭線を引く。"""
    out = Image.new('RGBA', im.size)
    for y in range(im.height):
        for x in range(im.width):
            p = im.getpixel((x, y))
            if not p[3] or not keep(x, y):
                continue
            near = [(x + 1, y), (x - 1, y)]
            is_cut = close_edge and any(
                0 <= i < im.width and im.getpixel((i, j))[3] and not keep(i, j) for i, j in near)
            out.putpixel((x, y), OUTLINE + (255,) if is_cut else p)
    return out


def in_hand(side):
    cx, cy = HANDS[side]
    return lambda x, y: (x - cx) ** 2 + (y - cy) ** 2 <= HAND_R ** 2


def encode(im, anchor):
    box = im.getbbox()
    part = im.crop(box)
    pal, rows = [], []
    for y in range(part.height):
        row = ''
        for x in range(part.width):
            r, g, b, a = part.getpixel((x, y))
            if not a:
                row += '.'
                continue
            color = f'#{r:02x}{g:02x}{b:02x}'
            if color not in pal:
                pal.append(color)
            row += CODE[pal.index(color)]
        rows.append(row)
    return {'w': part.width, 'h': part.height, 'ox': round(box[0] - anchor[0]), 'oy': round(box[1] - anchor[1]),
            'pal': pal, 'rows': rows}


def team_parts(team, im, near):
    """手と靴。胴と投手の靴は、*_batter.py と *_pitcher.py が作る。"""
    parts = {}
    left, right = in_hand('left'), in_hand('right')
    wear = ballplayer.shoes if team == 'rival' else lambda part: part
    for side, keep in (('left', left), ('right', right)):
        parts[f'hand_{side}_{team}'] = encode(take(im, keep), HANDS[side])
    for side, keep, anchor in (('left', lambda x, y: y >= FOOT_TOP and x < 32, (19, 80)), ('right', lambda x, y: y >= FOOT_TOP and x >= 32, (45, 80))):
        parts[f'foot_{side}_{team}'] = encode(wear(take(im, keep)), anchor)
    parts[f'near_hand_right_{team}'] = near(take(im, right), HANDS['right'])
    return parts


def build():
    source = Image.open(SOURCE).convert('RGB')
    cell = lambda image, name: to_dots(image.crop((*FACES[name], FACES[name][0] + CELL_W, FACES[name][1] + CELL_H)))
    dots = unify_colors({n: cell(source, n) for n in FACES if n != 'rival'})
    dots.update(unify_colors({'rival': cell(Image.open(RIVAL_SOURCE).convert('RGB'), 'rival')}))
    for name in ('kiai', 'shock'):
        dots[name] = without_fists(dots[name], dots['base'])
    parts = {}
    faces = {n: im for n, im in dots.items() if n != 'rival'}
    for name, im in faces.items():
        parts[f'head_{name}'] = encode(take(im, in_head), (32, HEAD_BOTTOM))
    for name in ('base', 'kiai'):
        parts[f'head_side_{name}'] = encode(side_head(take(dots[name], in_head)), (32, HEAD_BOTTOM))
    rival = take(dots['rival'], lambda x, y: y < RIVAL_NECK)
    rival_side = rival.copy()
    turn(rival, rival_side, range(29, HEAD_BOTTOM - 1), 14, 49, 13)
    parts['head_rival'] = encode(ballplayer.front_head(rival), (32, HEAD_BOTTOM))
    parts['head_side_rival'] = encode(ballplayer.front_head(rival_side), (32, HEAD_BOTTOM))
    near = lambda im, anchor: encode(enlarge(im, NEAR_SCALE), [v * NEAR_SCALE for v in anchor])
    for team, im in (('own', dots['base']), ('rival', dots['rival'])):
        parts.update(team_parts(team, im, near))
    import rival_batter       # 下の5つもこのファイルを使うので、ここで読む
    import rival_pitcher
    import soldier_batter
    import soldier_catcher
    import soldier_pitcher
    parts.update({**soldier_batter.parts(), **rival_batter.parts(), **soldier_pitcher.parts(), **rival_pitcher.parts(), **soldier_catcher.parts()})
    return dots, parts


def main():
    dots, parts = build()
    if '--sheet' in sys.argv:
        k = 5
        sheet = Image.new('RGB', (6 * 66 * k, 170 * k), (104, 150, 87))
        for i, im in enumerate(dots.values()):
            big = im.resize((im.width * k, im.height * k), 0)
            sheet.paste(big, (i * 66 * k, 0), big)
        x = 2
        for name, a in parts.items():
            if not name.startswith(('near_head', 'near_core', 'near_hand', 'core')) or name.endswith('rival'):
                continue
            for r, row in enumerate(a['rows']):
                for c, ch in enumerate(row):
                    if ch != '.':
                        sheet.paste(a['pal'][CODE.index(ch)], [(x + c) * k, (88 + r) * k, (x + c + 1) * k, (89 + r) * k])
            x += a['w'] + 5
        sheet.save(sys.argv[sys.argv.index('--sheet') + 1])
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write('// 自動生成（tools/art/soldier_parts.py）。手で直さない。\n')
        roles = {f'#{r:02x}{g:02x}{b:02x}': n for n, (r, g, b, _) in ballplayer.ROLE.items()}
        f.write(f'// 相手の絵の中で、チームの色に置きかえる目印の色\nexport const COLOR_ROLES = {json.dumps(roles)};\n')
        f.write(f'export const NEAR_SCALE = {NEAR_SCALE};\nexport const SOLDIER_ART = {{\n')
        for name, a in parts.items():
            f.write(f'  {name}: {json.dumps(a, separators=(",", ":"))},\n')
        f.write('};\n')
    print({n: (a['w'], a['h'], a['ox'], a['oy'], len(a['pal'])) for n, a in parts.items()})


if __name__ == '__main__':
    main()
