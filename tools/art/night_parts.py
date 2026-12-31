#!/usr/bin/env python3
"""怪異ルートの4段目の絵（img/kaii/）。「異」の印（閉じた目・開いた目）・賭場の奥の幕（閉から開まで7コマ）・故郷の沖・水面・水に映る顔と、投げ込む三〇七札・浮かぶ狐の面（img/talk/tag.png・fox.png）。

使い方: ~/miniconda3/bin/python3 -B tools/art/night_parts.py （描き直したら、tools/stamp_images.py も実行する）
人の体は描かない。船べりの主人公と、水に映る顔は、作者の絵（img/voyage/・img/talk/hero.png）をそのまま使う。
"""
import math
import os

from PIL import Image, ImageDraw

IMG = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img'))
OUT = os.path.join(IMG, 'kaii')
TAG_INDEX = 72   # img/items.png の、三〇七札の番号（item_icon.js の並び）
ITEM_SIZE = 32
INK = (30, 16, 34, 255)
SKIN = [(74, 62, 78), (112, 98, 104), (150, 136, 128), (188, 174, 152), (214, 202, 176)]   # 黒ずんだ革
RED, RED_DARK = (196, 36, 58, 255), (112, 18, 48, 255)
MIST = [(92, 52, 140, 255), (142, 88, 196, 255), (188, 140, 232, 255)]


def leather(size, center, radius, light=(-0.5, -0.6)):
    im = Image.new('RGBA', (size, size)); px = im.load(); cx, cy = center
    for y in range(size):
        for x in range(size):
            dx, dy = (x - cx) / radius, (y - cy) / radius
            r = math.hypot(dx, dy)
            if r > 1.09: continue
            if r > 0.97: px[x, y] = INK; continue
            z = math.sqrt(max(0, 1 - r * r))
            lit = max(0, dx * light[0] + dy * light[1] + z * 0.65)
            level = lit * 4.6 + (0.35 if (x + y) % 2 else -0.1)
            px[x, y] = SKIN[max(0, min(4, int(level)))] + (255,)
    return im


def mark(is_open):
    """32ドット。縫い目がほつれて、目に見える球。"""
    im = leather(32, (15.5, 17), 12.6); d = ImageDraw.Draw(im); px = im.load()
    for x, y in ((9, 10), (10, 10), (21, 26), (22, 25), (8, 24), (23, 11)): px[x, y] = SKIN[0] + (255,)   # しみ
    lid = lambda x, h: h * (1 - ((x - 15.5) / 9.6) ** 2)
    xs = range(6, 26)
    if is_open:
        for x in xs:
            up, low = round(17 - lid(x, 5.6)), round(17 + lid(x, 4.6))
            for y in range(up, low + 1): px[x, y] = (24, 8, 32, 255)
            px[x, up] = RED; px[x, low] = RED
        d.ellipse([12, 13, 19, 20], fill=(150, 26, 60, 255)); d.ellipse([13, 14, 18, 19], fill=(236, 92, 78, 255))
        d.rectangle([15, 13, 16, 20], fill=(20, 4, 20, 255)); px[13, 15] = (255, 232, 200, 255)
        for x in (8, 11, 14, 17, 20, 23):
            up, low = round(17 - lid(x, 5.6)), round(17 + lid(x, 4.6))
            k = -1 if x < 15 else 1
            px[x, up - 1] = RED; px[x + k, up - 2] = RED_DARK; px[x, low + 1] = RED; px[x + k, low + 2] = RED_DARK
    else:
        for x in xs:
            y = round(16 + lid(x, 3.4)); px[x, y] = RED_DARK; px[x, y - 1] = RED
        for x in (7, 10, 13, 16, 18, 21, 24):
            y = round(16 + lid(x, 3.4)); k = -1 if x < 15 else 1 if x > 16 else 0
            px[x, y + 1] = RED; px[x + k, y + 2] = RED; px[x, y - 2] = RED_DARK
        for x, y in ((25, 15), (26, 14), (27, 13), (28, 13), (29, 14), (29, 15), (28, 16)): px[x, y] = RED          # ほつれて、輪になった糸
        for x in range(9, 23): px[x, round(12 - lid(x, 1.6))] = SKIN[1] + (255,)                # まぶたのしわ
    for x, y, c in ((3, 9, 0), (4, 7, 1), (3, 5, 1), (5, 4, 2), (4, 2, 0), (27, 8, 0), (28, 6, 1), (27, 4, 2), (29, 3, 1), (28, 1, 0), (15, 3, 0), (16, 2, 1), (15, 0, 2), (1, 20, 0), (2, 23, 1), (30, 19, 1), (29, 24, 0), (10, 4, 0), (21, 4, 1), (22, 2, 0)):
        for ox, oy in ((0, 0), (1, 0), (0, 1)):
            if 0 <= x + ox < 32 and px[x + ox, y + oy][3] == 0: px[x + ox, y + oy] = MIST[c]
    return im


DEN = os.path.join(IMG, 'fronts/den.png')
BOX = (138, 74, 222, 163)   # 賭場の背景の、紅い幕の内がわ
GAPS = (0, 7, 16, 26, 36, 50, 66)   # 幕の開く幅（下のほう）。0番=閉、1番=少し、3番=開。残りは、くぐる時の動き


def jungle(w, h):
    """幕の奥に見える、夜の密林。"""
    im = Image.new('RGBA', (w, h), (10, 18, 30, 255)); px = im.load()
    for y in range(h):
        for x in range(w):
            if y > h - 14: px[x, y] = ((34, 44, 48, 255) if (x + y) % 3 else (24, 32, 40, 255))
            elif (x * 3 + y * 5) % 11 < 3: px[x, y] = (16, 28, 40, 255)
    def leaf(x, y, dx, dy, n, color):
        for i in range(n):
            for t in range(max(1, 3 - abs(2 * i - n) * 3 // n)):
                a, b = x + round(dx * i), y + round(dy * i) + t
                if 0 <= a < w and 0 <= b < h - 8: px[a, b] = color
    back, mid, front = (28, 54, 56, 255), (40, 74, 68, 255), (62, 104, 84, 255)
    c = w // 2
    for x, y, dx, dy, k, color in ((c - 34, 10, 1, .5, 24, back), (c + 34, 14, -1, .4, 24, back), (c - 30, 30, 1, -.2, 20, back), (c + 32, 36, -1, .1, 22, back), (c - 20, 80, .3, -1, 26, mid), (c + 18, 80, -.3, -1, 24, mid), (c, 82, -.1, -1, 20, back), (c + 30, 56, -1, -.4, 20, mid), (c - 32, 54, 1, -.3, 20, mid), (c - 10, 82, -.6, -.9, 15, front), (c + 8, 82, .7, -.9, 16, front), (c - 2, 82, .4, -1, 13, front), (c - 14, 4, .8, .9, 14, mid), (c + 16, 2, -.7, 1, 15, mid)):
        leaf(x, y, dx, dy, k, color)
    return im


def curtains():
    """賭場の背景にある幕の布だけを写し取り、7コマの開き方を横に並べる。"""
    x0, y0, x1, y1 = BOX; w, h = x1 - x0 + 1, y1 - y0
    den = Image.open(DEN).convert('RGBA').crop((x0, y0, x0 + w, y1))
    half = w // 2; left = den.crop((0, 0, 28, h)); right = den.crop((w - 28, 0, w, h))
    row = 10                                                        # すき間が細い、上のほうの布の色だけを使う
    def cloth(src, width):
        im = Image.new('RGBA', (width, h))
        for y in range(h):
            for x in range(width): im.putpixel((x, y), src.getpixel((min(27, x * 28 // width), row + (y - row) % 2 if y > 3 else y)))
        return im
    back = jungle(w, h); sheet = Image.new('RGBA', (w * len(GAPS), h))
    for f, gap in enumerate(GAPS):
        im = back.copy()
        for y in range(h):
            g = gap / 2 * (0.35 + 0.65 * y / h) if gap else 0         # 上は狭く、下は広い
            wl, wr = round(half - g), round(w - half - g)
            for x in range(wl): im.putpixel((x, y), left.getpixel((min(27, x * 28 // wl), row + y % 2)))
            for x in range(wr): im.putpixel((w - 1 - x, y), right.getpixel((27 - min(27, x * 28 // wr), row + y % 2)))
            edge = (52, 12, 28, 255)
            im.putpixel((max(0, wl - 1), y), edge); im.putpixel((min(w - 1, w - wr), y), edge)
            if y < 3:
                for x in range(w):
                    r, gg, b, a = im.getpixel((x, y)); im.putpixel((x, y), (r // 2, gg // 2, b // 2, a))
        sheet.paste(im, (w * f, 0))
    return sheet


load = lambda path: Image.open(os.path.join(IMG, path)).convert('RGBA')
SEA_W, SEA_H = 160, 112
HORIZON = 46


def offing():
    """故郷の沖。海・船・船べりの主人公は、今ある航海の絵。新しく描くのは、岸の山と家だけ。"""
    sea = load('voyage/sea.png'); im = sea.crop((150, 66 - HORIZON, 150 + SEA_W, 66 - HORIZON + SEA_H)); d = ImageDraw.Draw(im); px = im.load()
    far, near, shade = (104, 146, 164, 255), (78, 128, 92, 255), (56, 100, 82, 255)
    for x in range(SEA_W):                                              # 遠い山と、手前の丘
        top = HORIZON - round(20 * math.exp(-((x - 116) / 24) ** 2) + 9 * math.exp(-((x - 146) / 18) ** 2) + 7 * math.exp(-((x - 40) / 20) ** 2))
        for y in range(top, HORIZON): px[x, y] = far
        if 112 < x < 120 and top < HORIZON - 17: px[x, top] = (236, 242, 244, 255)
        low = HORIZON - round(5 + 2 * math.sin(x / 9) + 2 * math.sin(x / 4.3))
        for y in range(low, HORIZON): px[x, y] = shade if (x + y) % 3 == 0 else near
    for x in (92, 101, 109, 124, 132, 143):                           # 港の家
        d.rectangle([x, HORIZON - 4, x + 5, HORIZON - 1], fill=(232, 222, 198, 255)); d.line([(x - 1, HORIZON - 5), (x + 6, HORIZON - 5)], fill=(92, 84, 96, 255)); d.line([(x, HORIZON - 6), (x + 5, HORIZON - 6)], fill=(92, 84, 96, 255))
    d.line([(0, HORIZON), (SEA_W, HORIZON)], fill=(228, 214, 168, 255))
    hull = load('voyage/ship_hull.png'); box = hull.getbbox(); strip = hull.crop((box[0] + 40, box[1] + 16, box[0] + 40 + SEA_W, box[1] + 60))
    im.alpha_composite(strip, (0, 74))
    hero = load('voyage/hero.png').crop((0, 0, 96, 100)); hero = hero.crop(hero.getbbox())
    im.alpha_composite(hero, (24, 80 - hero.height))                      # 手を、船べりにかける
    return im


def water():
    """船べりから、下の水面をのぞいたところ。水は、今ある海の絵の下のほうを使う。"""
    sea = load('voyage/sea.png').crop((200, 72, 200 + SEA_W, 156)); im = Image.new('RGBA', (SEA_W, SEA_H)); im.paste(sea, (0, 0)); im.paste(sea.crop((0, 50, SEA_W, 84)), (0, 84))
    im = Image.blend(im, Image.new('RGBA', im.size, (26, 66, 104, 255)), 0.45); d = ImageDraw.Draw(im)
    d.rectangle([0, 90, SEA_W, 97], fill=(74, 82, 96, 255)); d.line([(0, 90), (SEA_W, 90)], fill=(150, 160, 172, 255)); d.line([(0, 97), (SEA_W, 97)], fill=(30, 34, 46, 255))   # 船べり
    d.rectangle([0, 98, SEA_W, SEA_H], fill=(132, 92, 60, 255))
    for y in (103, 109): d.line([(0, y), (SEA_W, y)], fill=(96, 64, 46, 255))
    for x, y in ((30, 98), (96, 98), (60, 104), (134, 104)): d.line([(x, y), (x, y + 5)], fill=(96, 64, 46, 255))
    return im


def tag_on_neck(is_clear):
    """首にかかった三〇七札。にやりが隠れない大きさ。割れた跡は、上下の半分のずれで見せる。is_clear でないときは、黒い影だけ。"""
    tag = Image.new('RGBA', (15, 20), (0, 0, 0, 0)); d = ImageDraw.Draw(tag); edge = (44, 20, 18, 255)
    d.ellipse([1, 0, 12, 19], fill=(176, 102, 54, 255), outline=edge); d.line([(3, 6), (3, 13)], fill=(226, 162, 98, 255))
    d.rectangle([6, 2, 7, 3], fill=(18, 10, 14, 255))                    # ひもの穴
    for y in (5, 7): d.line([(5, y), (8, y)], fill=edge)                 # 番号の刻み
    for y in (13, 15): d.line([(5, y), (8, y)], fill=edge)
    if not is_clear:
        dark = Image.new('RGBA', tag.size, (24, 34, 58, 255)); dark.putalpha(tag.getchannel('A')); return dark
    out = Image.new('RGBA', tag.size, (0, 0, 0, 0)); src, dst = tag.load(), out.load()
    for x in range(13):
        crack = 10 + (1 if x % 4 < 2 else 0)
        for y in range(20):
            if src[x, y][3]: dst[x + (2 if y > crack else 0), y] = (14, 6, 10, 255) if y == crack else src[x, y]
    return out


def reflection():
    """水に映る顔。今ある主人公の絵を、水の色に寄せ、1段ずつ横にゆらす。[ふつう・首に影・札とにやり] × ゆれ3コマ。"""
    hero = load('talk/hero.png'); w, h = 72, 76; sheet = Image.new('RGBA', (w * 9, h)); tint = (38, 92, 132); d = ImageDraw.Draw(sheet)
    for f, (face, tag) in enumerate(((0, None), (0, tag_on_neck(False)), (1, tag_on_neck(True)))):
        src = hero.crop((64 * face, 0, 64 * face + 64, h)).load()
        for k in range(3):
            left = (f * 3 + k) * w
            for y in range(h):
                shift = round(1.4 * math.sin(y / 4.5 + k * 2.1)) if y % 9 > 1 else round(2.2 * math.sin(y / 3 + k * 2.1))
                fade = max(0, min(1, (h - y) / 6))
                for x in range(64):
                    r, g, b, a = src[x, y]
                    if a < 128: continue
                    mix = 0.24 if (y + k * 3) % 9 else 0.62                 # ところどころ、水の筋が通る
                    c = tuple(round(v * (1 - mix) + t * mix) for v, t in zip((r, g, b), tint))
                    sheet.putpixel((left + 4 + x + shift, y), c + (round(238 * fade),))
            if tag:                                                      # 札は、形がわかるように、まるごと左右にゆらす
                mid = left + 4 + 32 + (k - 1); top = 55
                for side in (-1, 1): d.line([(left + 4 + 32 + side * 10, 50), (mid, top + 2)], fill=(20, 14, 24, 255), width=2)
                sheet.alpha_composite(tag, (mid - tag.width // 2, top))
    return sheet


def thrown_tag():
    """投げ込む三〇七札。道具の絵を、そのまま使う。"""
    return load('items.png').crop((TAG_INDEX * ITEM_SIZE, 0, (TAG_INDEX + 1) * ITEM_SIZE, ITEM_SIZE))


def main():
    os.makedirs(OUT, exist_ok=True)
    pictures = {'mark_closed': mark(False), 'mark_open': mark(True), 'den_curtain': curtains(), 'offing': offing(), 'water': water(), 'reflection': reflection()}
    for name, im in pictures.items():
        im.save(os.path.join(OUT, f'{name}.png'), optimize=True)
        print(name, im.size)
    thrown_tag().save(os.path.join(IMG, 'talk', 'tag.png'), optimize=True)
    load('den/fox.png').save(os.path.join(IMG, 'talk', 'fox.png'), optimize=True)   # 賭場の狐の面を、会話の画面でも使う


if __name__ == '__main__':
    main()
