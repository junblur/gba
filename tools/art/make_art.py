#!/usr/bin/env python3
"""絵のデータ js/art.js を作る道具（作る側のPCにだけ Pillow が要る。アプリの実行には要らない）。

使い方（アプリの一番上のフォルダで）:
    python3 tools/art/make_art.py            js/art.js を書き出す
    python3 tools/art/make_art.py --check    書き出し済みの js/art.js と、いま描いた結果が同じか確かめる（違えば終了コード1）
    python3 tools/art/make_art.py --sheet 見本.png   絵を並べた確認用の画像（4倍）を作る

絵の形式は js/pixels.js の decodeAsset を見る。1枚ごとに色の表（pal）を持ち、1ドット1文字で並べる。'.' は透明。
"""
import json, os, sys
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import army, face as F, scenes, icons
from PIL import ImageOps
from px import C

CODE = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
OUT_JS = os.path.normpath(os.path.join(HERE, '..', '..', 'js', 'art.js'))
CX, FOOT_Y = 28, 60
# army.soldier() の画像で、足元の中心の位置（FOOT_Y は足の一番下の行の次の行）
PAD = 16                  # 集中線など、人物の外にはみ出す効果のための余白
BLUE = C("#3a64c8")       # 他部隊の襟章の色


def merge_colors(cols, limit):
    """色が limit を超えたら、いちばん少ない色を、いちばん近い色にまとめて減らす。
    戻り値は {元の色: まとめたあとの色}。人物の部品の境目の暗い色が、ほぼ黒の色を何十色も作るので、それをまとめるために使う。"""
    count = dict(cols); to = {c: c for c in cols}
    while len(count) > limit:
        small = min(count, key=lambda c: (count[c], c))
        near = min((c for c in count if c != small), key=lambda c: (sum((a - b) ** 2 for a, b in zip(c, small)), c))
        count[near] += count.pop(small)
        for k, v in to.items():
            if v == small:
                to[k] = near
    return to


def encode(im, ox, oy):
    """RGBA画像 → 絵（asset）。色が62を超えたら、近い色どうしをまとめる。"""
    im = im.convert('RGBA')
    w, h = im.size
    px = im.load()
    cols = {}
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a >= 128:
                cols[(r, g, b)] = cols.get((r, g, b), 0) + 1
    to = merge_colors(cols, len(CODE))
    if len(set(to.values())) != len(cols):
        print(f'  色をまとめました: {len(cols)} → {len(set(to.values()))}色', file=sys.stderr)
    used = {}
    for c, n in cols.items():
        used[to[c]] = used.get(to[c], 0) + n
    order = sorted(used, key=lambda c: (-used[c], c))        # 多い順、同数なら色の値順（毎回同じ並びにする）
    idx = {c: CODE[i] for i, c in enumerate(order)}
    rows = []
    for y in range(h):
        rows.append(''.join(idx[to[px[x, y][:3]]] if px[x, y][3] >= 128 else '.' for x in range(w)))
    return {'w': w, 'h': h, 'ox': ox, 'oy': oy, 'pal': ['#%02x%02x%02x' % c for c in order], 'rows': rows}


def burst(canvas, cx, cy):
    """集中線。頭のまわりから外へ向かう白い線（人物の描き直し後の大きな頭に合わせて、始まりを外に置く）。"""
    import math, random
    from PIL import ImageDraw
    d = ImageDraw.Draw(canvas); r = random.Random(4); n = 30
    for k in range(n):
        a = k / n * 2 * math.pi + r.random() * 0.1; s0 = r.randint(0, 3)
        x0, y0 = cx + math.cos(a) * (28 + s0), cy + math.sin(a) * (24 + s0)
        x1, y1 = cx + math.cos(a) * 41, cy + math.sin(a) * 36
        d.line([(x0, y0), (x1, y1)], fill=(255, 255, 255, 255))


def drop_specks(im, min_cells):
    """人物から切り離された小さな線のかけら（min_cells ドット未満）を消す。"""
    px = im.load(); seen = set()
    for y in range(im.height):
        for x in range(im.width):
            if px[x, y][3] == 0 or (x, y) in seen:
                continue
            comp = [(x, y)]; seen.add((x, y)); k = 0
            while k < len(comp):
                cx_, cy_ = comp[k]; k += 1
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        q = (cx_ + dx, cy_ + dy)
                        if 0 <= q[0] < im.width and 0 <= q[1] < im.height and q not in seen and px[q][3] != 0:
                            seen.add(q); comp.append(q)
            if len(comp) < min_cells:
                for q in comp:
                    px[q] = (0, 0, 0, 0)


def with_fx(im, fx):
    """人物の後ろに効果（集中線など）を描いた、余白つきの画像にする。"""
    canvas = Image.new('RGBA', (im.width + 2 * PAD, im.height + 2 * PAD), (0, 0, 0, 0))
    if fx:
        burst(canvas, CX + PAD, 22 + PAD) if fx == 'lines' else F.bgfx(canvas, fx, CX + PAD, 22 + PAD)
        # 線が人物の輪郭にくっつくと、人物の一部に見えるので、人物のまわり2ドットは線を消す
        person = Image.new('L', canvas.size, 0); person.paste(im.getchannel('A'), (PAD, PAD))
        near = person.point(lambda v: 255 if v else 0).filter(ImageFilter.MaxFilter(5))
        r, g, b, a = canvas.split(); a = Image.composite(Image.new('L', canvas.size, 0), a, near)
        canvas = Image.merge('RGBA', (r, g, b, a))
        drop_specks(canvas, 8)
    canvas.alpha_composite(im, (PAD, PAD))
    return canvas


def crop_union(frames, foot_x, foot_y, pad=0):
    """複数のコマを、同じ切り取り枠にそろえて絵にする（足元がコマの間でずれないように）。"""
    boxes = [im.getbbox() for im in frames.values()]
    x0 = min(b[0] for b in boxes); y0 = min(b[1] for b in boxes); x1 = max(b[2] for b in boxes); y1 = max(b[3] for b in boxes)
    assert y1 == foot_y + pad, f'足元がそろっていません: {y1} != {foot_y + pad}'
    return {k: encode(im.crop((x0, y0, x1, y1)), x0 - (foot_x + pad), y0 - (foot_y + pad)) for k, im in frames.items()}


def build_sprites():
    out = {}
    # 主人公の5つの表情（人物の描き直し v1: パワポケ/GBA風）。足元がずれないよう、5枚とも同じ切り取り枠にする。
    # 手と靴は胴から離して浮かせ、通常は鼻も口も描かない。気合と驚きは、手を上げる。
    spec = [('base', 'base', 'down'), ('smirk', 'smirk', 'down'), ('kiai', 'kiai', 'up'), ('shock', 'shock', 'up'), ('cry', 'cry', 'down')]
    frames = {k: with_fx(army.soldier('std', mood, army.RED, pose), 'lines' if mood == 'kiai' else None) for (k, mood, pose) in spec}
    for k, a in crop_union(frames, CX, FOOT_Y, PAD).items():
        out['hero_' + k] = a
    # 他部隊（明るい黄土色＋青い襟章）。自部隊との違いは、色調と襟章の色と、静かに開いた目。ばんそうこうはない
    opp = army.soldier('light', 'open', BLUE, 'down', plasters=False)
    bx = opp.getbbox()
    assert bx[3] == FOOT_Y, f'他部隊の足元: {bx[3]}'
    out['opp_base'] = encode(opp.crop(bx), bx[0] - CX, bx[1] - FOOT_Y)
    # 打者（後ろ姿）。自軍は左の打席、他部隊は右の打席なので、左右を反転した絵にする。構え・振りの2コマは同じ枠
    bat_foot_y = army.batter('std', 'ready').getbbox()[3]
    for side, tone, flip, trim in (('own', 'std', False, army.RED), ('opp', 'light', True, BLUE)):
        fr = {}
        for pose in ('ready', 'swing'):
            im = army.batter(tone, pose, trim)
            fr[pose] = ImageOps.mirror(im) if flip else im
        fx = (fr['ready'].width - CX) if flip else CX                  # 反転すると、足元の中心も左右が入れ替わる
        for pose, a in crop_union(fr, fx, bat_foot_y).items():
            out[f'batter_{side}_{pose}'] = a
    # 投手（正面、小さい絵）。構えと投げ終わりの2コマ
    pit_foot_y = army.pitcher('std', 'ready').getbbox()[3]
    for side, tone, trim in (('own', 'std', army.RED), ('opp', 'light', BLUE)):
        fr = {pose: army.pitcher(tone, pose, trim) for pose in ('ready', 'throw')}
        for pose, a in crop_union(fr, 20, pit_foot_y).items():
            out[f'pitcher_{side}_{pose}'] = a
    return out


def build_all():
    sprites = build_sprites()
    scn = {'camp': encode(scenes.camp(), 0, 0), 'field': encode(scenes.field(), 0, 0)}
    ics = {k: encode(v, 0, 0) for k, v in icons.all_icons().items()}
    return {'sprites': sprites, 'scenes': scn, 'icons': ics}


def to_js(art):
    lines = ['// 自動生成（tools/art/make_art.py）。手で直さない。絵を直すときは tools/art/ を直して、もう一度作る。',
             '// 形式は js/pixels.js の decodeAsset を参照。1枚ごとに色の表（pal）を持ち、1ドット1文字、\'.\' は透明。',
             'export const ART = {']
    for group in ('sprites', 'scenes', 'icons'):
        lines.append(f'  {group}: {{')
        for name, a in art[group].items():
            lines.append(f'    {name}: ' + json.dumps(a, ensure_ascii=False, separators=(',', ':')) + ',')
        lines.append('  },')
    lines.append('};')
    return '\n'.join(lines) + '\n'


def sheet(art, path):
    """確認用の画像。背景2枚（人物と得点板なしの素の絵）と、人物・小さな絵を並べる。"""
    def img_of(a):
        im = Image.new('RGBA', (a['w'], a['h']), (0, 0, 0, 0)); p = im.load()
        for y, row in enumerate(a['rows']):
            for x, ch in enumerate(row):
                if ch != '.':
                    c = a['pal'][CODE.index(ch)]; p[x, y] = (int(c[1:3], 16), int(c[3:5], 16), int(c[5:7], 16), 255)
        return im
    names = list(art['sprites'])
    sw = sum(art['sprites'][n]['w'] + 4 for n in names) + 4
    sh = Image.new('RGBA', (max(240 * 2 + 4, sw), 160 + 4 + 90), (20, 32, 60, 255))
    sh.paste(img_of(art['scenes']['camp']), (0, 0)); sh.paste(img_of(art['scenes']['field']), (244, 0))
    x = 2
    for n in names:
        a = art['sprites'][n]; im = img_of(a)
        sh.alpha_composite(im, (x, 164 + 90 - a['h'] - 2)); x += a['w'] + 4
    x = 2
    for n, a in art['icons'].items():
        sh.alpha_composite(img_of(a), (x, 166)); x += 20
    sh.convert('RGB').resize((sh.width * 4, sh.height * 4), Image.NEAREST).save(path)


def main(argv):
    art = build_all()
    text = to_js(art)
    if '--check' in argv:
        cur = open(OUT_JS, encoding='utf-8').read() if os.path.exists(OUT_JS) else None
        if cur != text:
            print('js/art.js が、いま描いた結果と違います。python3 tools/art/make_art.py で作り直してください', file=sys.stderr)
            return 1
        print('js/art.js は最新です'); return 0
    if '--sheet' in argv:
        sheet(art, argv[argv.index('--sheet') + 1]); return 0
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write(text)
    print(f'書き出しました: {OUT_JS}（{len(text)} バイト）')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
