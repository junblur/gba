#!/usr/bin/env python3
"""戦線ごとの景色を描き、img/fronts/ に書く。拠点と会話の画面で使う（style.css の .stage-*）。

使い方: python3 tools/art/fronts.py [--sheet 確認用.png]
描く順番は、空 → 遠い山 → 遠い森 → 近い森 → 地面 → 手前の木。画面の隅の暗い葉は、奥行きを出す額縁になる。
人物が立つ中央は、明るく、物を少なくしておく。
"""
import math
import os
import sys

from PIL import Image

from clinic_isle import clinic_isle
from depot import GLOW, depot, depot_night, night_sky
from grave_rain import grave_rain, puddle, rain_sky, rainy
from headquarters import headquarters
from homeward import homeward
from hq_dusk import hq_dusk
from tent_inside import tent_inside
from well_den import well_den
from front_brush import H, W, Brush, mix, ramp, rgb

OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'fronts'))
COLORS = 64
RICH = {'north_night': {'colors': 96, 'kmeans': 3}, 'depot_night': {'colors': 96, 'kmeans': 3}, 'homeward': {'colors': 96, 'kmeans': 3}, 'hq_dusk': {'colors': 96, 'kmeans': 3}, 'den': {'colors': 96, 'kmeans': 3}, 'grave': {'colors': 160}, 'west_rain': {'colors': 96}}  # 灯りの色がにじまないよう、色を多めに残す絵


def south():
    """南方: 椰子の林と、草地の広場。"""
    b = Brush(11)
    r = b.random
    far, mid = ramp('#5a9c84', '#66aa8c', '#7bbb95', '#98cda0'), ramp('#2f7355', '#3c865a', '#549c60', '#7fb96b')
    near, dark = ramp('#1b4f42', '#256448', '#3a7f4a', '#66a353'), ramp('#123a36', '#184a3c', '#1f5a42', '#2f7048')
    bark_far, bark_mid = ramp('#6f9484', '#86a48c', '#a0b697', '#b4c5a4'), ramp('#5a5a40', '#7c7450', '#a09462', '#bfb27c')
    bark_near = ramp('#40392c', '#66573c', '#907a50', '#b8a06c')
    soil, root, shadow = ramp('#b9a562', '#cfb877', '#dcc98d'), rgb('#2f6a4a'), rgb('#2f5a6a')
    b.gradient(0, 130, ramp('#5fb6e6', '#79c6ec', '#96d4f0', '#b4e2f3', '#cfeef3', '#e2f5ee'))
    for cloud in ((96, 40, 1.2), (228, 58, .95), (166, 74, .6)):
        b.cloud(*cloud)
    b.ridge(118, 26, *ramp('#9ccbd0', '#b4dbd9'), 4)
    b.ridge(128, 16, *ramp('#7db8a8', '#97c9b2'), 9)
    for x in range(-10, W + 20, 17):
        b.bush(x, 132 + r.randint(-7, 5), 17, 16 + r.randint(0, 6), far, 75, 4)
    for i, (x, h, lean) in enumerate(((26, 62, 5), (66, 72, -6), (104, 58, 4), (143, 66, 6), (182, 60, -5), (214, 74, 5), (252, 62, -4), (296, 70, 6))):
        b.palm(x, 146, h, lean, 1.7, far, bark_far, 20, i + 50)
    for x in range(-8, W + 20, 15):
        b.bush(x, 146 + r.randint(-4, 4), 15, 11 + r.randint(0, 5), mid, 85, 5)
    for i, (x, h, lean) in enumerate(((46, 104, -10), (120, 96, 9), (205, 100, -8), (268, 108, 10))):
        b.palm(x, 160, h, lean, 2.8, mid, bark_mid, 31, i + 80)
    b.draw.rectangle([0, 150, W, 156], fill=mid[0])
    b.gradient(155, H, ramp('#5f9a4e', '#74ab54', '#8bb95c', '#97bf62', '#a3c368'))
    for patch in ((160, 192, 128, 17, soil, 3), (70, 226, 90, 9, soil, 5), (280, 222, 64, 8, soil, 6)):
        b.patch(*patch)
    for spot in ((50, 168, 50, 7, 1), (205, 168, 56, 6, 2), (118, 176, 40, 5, 3), (286, 182, 50, 7, 4), (14, 204, 44, 9, 5), (310, 212, 40, 8, 6)):
        b.shade(*spot, shadow)
    for x in range(0, W, 3):
        b.tuft(x, 157 + r.randint(0, 2), 4, mid, root)
    for _ in range(120):
        x, y = r.randint(0, W), r.randint(162, H - 1)
        if b.px[min(W - 1, x), y] in soil and r.random() < .8:
            continue
        b.tuft(x, y, 2 + (y - 160) / 16, near if y > 205 else mid, root)
    for x in [*range(-6, 78, 13), *range(246, W + 14, 13)]:
        b.bush(x, 162 + r.randint(-3, 3), 13, 10 + r.randint(0, 4), near, 75, 6)
    for fern in ((18, 174, 22, near, 1), (300, 176, 24, near, 2), (88, 163, 13, mid, 3), (236, 163, 13, mid, 4)):
        b.fern(*fern)
    b.palm(-2, 214, 176, 20, 5.2, near, bark_near, 46, 7)
    b.palm(318, 218, 170, -24, 5.4, near, bark_near, 48, 8)
    for a, length in ((.5, 70), (.95, 58), (.12, 62)):
        b.frond(-6, -10, a, length, 10, dark, 15)
    for a, length in ((2.64, 70), (2.15, 58), (3.0, 62)):
        b.frond(W + 6, -10, a, length, 10, dark, 15)
    return b.image


def watchtower(b, x, y):
    """丸太の監視塔。"""
    ink, dark, wood, light = ramp('#3b3a48', '#55505a', '#7a6f6c', '#a0938a')
    snow = ramp('#c3d3e4', '#f7fbfd')
    for x0, x1 in ((x - 13, x - 9), (x + 13, x + 9)):
        b.draw.line([(x0, y), (x1, y - 48)], fill=ink, width=3)
        b.draw.line([(x0, y), (x1, y - 48)], fill=wood, width=1)
    for y0, y1 in ((y - 4, y - 22), (y - 22, y - 42)):
        b.draw.line([(x - 12, y0), (x + 11, y1)], fill=dark, width=1)
        b.draw.line([(x + 12, y0), (x - 11, y1)], fill=dark, width=1)
    b.draw.rectangle([x - 14, y - 62, x + 14, y - 46], fill=ink)
    for i in range(3):
        b.draw.rectangle([x - 13, y - 53 + i * 3, x + 13, y - 52 + i * 3], fill=(light, wood, dark)[i])
    b.draw.rectangle([x - 11, y - 60, x + 11, y - 55], fill=ink)
    b.draw.polygon([(x - 18, y - 62), (x, y - 74), (x + 18, y - 62)], fill=ink)
    b.draw.polygon([(x - 17, y - 63), (x, y - 75), (x + 17, y - 63), (x + 11, y - 61), (x, y - 65), (x - 11, y - 61)], fill=snow[1])
    b.draw.line([(x + 2, y - 72), (x + 16, y - 63)], fill=snow[0])
    b.draw.rectangle([x - 15, y - 47, x + 15, y - 46], fill=snow[1])


def birch(b, x, y, height, lean, width, bark, seed):
    """白樺。白い幹に、黒い横すじが入る。"""
    top = b.trunk(x, y, height, lean, width, [bark[1], bark[2], bark[3], bark[3]], ring=999)
    r = b.random
    for i in range(4, int(height), 5):
        cx = x + lean * (i / height) ** 1.7
        w = max(1, width * (1 - .42 * i / height))
        start = r.uniform(-w, w * .3)
        for k in range(int(w * r.uniform(.6, 1.2)) + 1):
            b.put(cx + start + k, y - i - r.randint(0, 2), bark[0])
    twig = [bark[0], bark[1], bark[1]]
    for i in range(6):
        t = .45 + i * .1
        side = -1 if i % 2 else 1
        b.branches(x + lean * t ** 1.7, y - height * t, -1.57 + side * .75, height * (.3 - i * .025), max(1.2, width * .5), twig, seed + i, depth=2)
    b.branches(*top, -1.57, height * .16, max(1.2, width * .5), twig, seed + 9, depth=2)


def north(over_sky=None):
    """北方: 雪の平原。凍った山、針葉樹、白樺、監視塔。over_sky を渡すと、空だけを描きかえる。"""
    b = Brush(21)
    r = b.random
    snow = ramp('#c3d3e4', '#f7fbfd')
    far, mid, near = ramp('#8fabb9', '#9cb8c2', '#abc5cb'), ramp('#48706f', '#5a8680', '#6f9b8e'), ramp('#24484f', '#30605e', '#45796c')
    b.gradient(0, 128, ramp('#8fb4d2', '#a4c4dc', '#bad3e4', '#d0e0ea', '#e4e9ea', '#f3ece0'))
    for cloud in ((84, 42, 1.3), (236, 30, 1.1), (178, 70, .7)):
        b.cloud(*cloud, tones=('#b9cddd', '#e0eaf0', '#f4f8f9'))
    if over_sky:
        over_sky(b)
    b.ridge(122, 40, *ramp('#9db8cb', '#b1c8d6'), 14, snow=ramp('#cfdeea', '#f8fbfc'))
    b.ridge(130, 14, *ramp('#a9c2ce', '#c0d4db'), 8)
    for i, x in enumerate(range(-4, W + 10, 9)):
        b.conifer(x + r.randint(-3, 3), 146, 26 + r.randint(0, 14), far, ramp('#c4d6df', '#dbe7eb'), i)
    b.draw.rectangle([0, 143, W, 160], fill=rgb('#d3e0ea'))
    watchtower(b, 226, 158)
    for i, (x, h) in enumerate(((-2, 60), (22, 50), (44, 64), (66, 44), (108, 40), (132, 48), (262, 46), (282, 62), (304, 52), (324, 60))):
        b.conifer(x, 160, h, mid, ramp('#b8cfd9', '#edf5f6'), i + 40)
    b.gradient(157, H, ramp('#c9d9e6', '#d8e4ed', '#e6eef3', '#f0f5f7', '#f7fafa'))
    drift, trail, shadow = ramp('#b7cadd', '#dfe9f0', '#f7fbfd'), ramp('#a9bdd0', '#c2d1de', '#d4dfe8'), rgb('#7fa0c4')
    b.patch(166, 190, 120, 13, trail, 3)
    b.patch(84, 226, 104, 8, trail, 5)
    for patch in ((40, 182, 46, 5, drift, 6), (292, 200, 52, 6, drift, 7), (206, 226, 56, 5, drift, 8)):
        b.patch(*patch)
    for spot in ((46, 168, 52, 6, 1), (276, 170, 52, 6, 2), (120, 172, 34, 4, 3), (12, 208, 44, 8, 5), (308, 220, 40, 7, 6)):
        b.shade(*spot, shadow, .3)
    # 足あと
    for i in range(15):
        x, y = 78 + i * 13, 193 + 4 * math.sin(i * .9) + (3 if i % 2 else 0)
        b.draw.ellipse([x, y, x + 4, y + 1], fill=trail[0])
    # 有刺鉄線の柵
    post, wire = ramp('#55505a', '#8b7f7a'), rgb('#6d7788')
    posts = [(x, 166 + (x % 5)) for x in range(92, 218, 25)]
    for (x0, y0), (x1, y1) in zip(posts, posts[1:]):
        for up in (12, 6):
            for x in range(x0, x1):
                t = (x - x0) / (x1 - x0)
                y = y0 + (y1 - y0) * t - up + 2 * math.sin(math.pi * t)
                b.put(x, y, wire)
                if x % 6 == 0:
                    b.put(x, y - 1, wire)
                    b.put(x + 1, y + 1, wire)
    for x, y in posts:
        b.draw.rectangle([x - 1, y - 16, x + 1, y], fill=post[0])
        b.draw.line([(x - 1, y - 15), (x - 1, y)], fill=post[1])
        b.draw.rectangle([x - 2, y - 17, x + 2, y - 16], fill=snow[1])
    straw = ramp('#6f6650', '#8a7f62', '#a89a74', '#c8b98c')
    for _ in range(46):
        x, y = r.randint(0, W), r.randint(168, H - 2)
        b.tuft(x, y, 2 + (y - 160) / 18, straw, shadow)
    bark_mid, bark_near = ramp('#5d6874', '#9fb0bb', '#d3dee3', '#eef3f3'), ramp('#3b4452', '#8395a5', '#d2dce3', '#f6f9f9')
    for i, (x, h, lean) in enumerate(((84, 92, 4), (148, 84, -5), (190, 90, 4))):
        birch(b, x, 164, h, lean, 2, bark_mid, i * 20 + 5)
    birch(b, 14, 218, 210, 10, 5.4, bark_near, 90)
    birch(b, 304, 222, 214, -8, 5.6, bark_near, 130)
    for i, (x, y, h) in enumerate(((-8, 206, 92), (330, 204, 98), (44, 176, 34), (278, 178, 36))):
        b.conifer(x, y, h, near, snow, i + 70)
    return b.image


SNOW_MOON = (104, 88, 9)  # 中心と半径。吹き出しに隠れず、山にも沈まない所
SNOW_NIGHT = ramp('#101a38', '#22335e', '#40588e', '#6f8cc2', '#a9c2e8')  # 昼の明るさ0〜1を、この5色の間に置きかえる


def snow_moonlight(color):
    """昼の雪景色の色を、月明かりの色にする。雪がいちばん明るく残る。"""
    place = ((color[0] * .3 + color[1] * .59 + color[2] * .11) / 255) ** 1.7 * (len(SNOW_NIGHT) - 1)
    step = min(int(place), len(SNOW_NIGHT) - 2)
    return mix(SNOW_NIGHT[step], SNOW_NIGHT[step + 1], place - step)


def north_night():
    """北方の夜: 木も柵も昼と同じ並びのまま、月が出て、監視塔に灯りがともる。"""
    snapshot = {}

    def sky(b):
        state = b.random.getstate()
        night_sky(b, SNOW_MOON)
        b.random.setstate(state)  # このあとの木や草の並びを、昼と同じにする
        snapshot['sky'] = b.image.copy()

    image = north(sky)
    before, px = snapshot['sky'].load(), image.load()
    for y in range(H):
        for x in range(W):
            if px[x, y] != before[x, y]:
                px[x, y] = snow_moonlight(px[x, y])
    b = Brush(22)
    b.image.paste(image)
    b.draw.rectangle([217, 99, 235, 102], fill=GLOW)
    b.draw.rectangle([221, 100, 231, 101], fill=rgb('#fff6d2'))
    return b.image


def pagoda(b, x, y, size):
    """丘の上の、金色の仏塔。"""
    ink, dark, gold, light, glow = ramp('#7a4a3c', '#b97a3c', '#e2a845', '#f7d477', '#fff2b8')
    half_at = lambda t: 15 * (1 - t) ** 1.55 + 1.1 * (1 if t < .93 else .4)
    tall = int(46 * size)
    for i in range(tall):
        t = i / tall
        half = half_at(t) * size + (1.2 if i % 6 == 0 and t < .75 else 0)
        for k in range(int(-half - 1), int(half) + 2):
            u = k / (half + .01)
            c = ink if abs(u) > 1 else light if u < -.35 else gold if u < .3 else dark
            b.put(x + k, y - i, dark if i % 6 == 0 and abs(u) <= 1 else c)
    b.put(x, y - tall - 1, glow)
    b.put(x, y - tall - 2, glow)
    white = ramp('#b98a7c', '#e6c4a6', '#fbe6c6')
    for i, w in enumerate((20, 24, 28)):
        b.draw.rectangle([x - w * size, y + i * 3, x + w * size, y + i * 3 + 2], fill=white[0])
        b.draw.rectangle([x - w * size, y + i * 3, x + w * size * .3, y + i * 3 + 1], fill=white[2])
        b.draw.rectangle([x + w * size * .3, y + i * 3, x + w * size - 1, y + i * 3 + 1], fill=white[1])


def bamboo(b, x, y, height, lean, width, tones, leaves, seed):
    top = b.trunk(x, y, height, lean, width, tones, ring=19)
    r = b.random
    for i in range(int(height * .35), int(height), 11):
        t = i / height
        cx, cy = x + lean * t ** 1.7, y - i
        side = 1 if (i // 11) % 2 else -1
        for k in range(5):
            b.leaf(cx + side * k * 3, cy - k, width * 2.6 + 4, (0 if side > 0 else math.pi) + side * r.uniform(.1, 1), leaves[r.randint(1, 3)])
    for k in range(9):
        b.leaf(top[0], top[1], 12, r.uniform(0, 3.1), leaves[r.randint(1, 3)])


def west_sky(b):
    b.gradient(0, 124, ramp('#7f8fbe', '#a596b8', '#cc9fa6', '#e8ad8f', '#f6c488', '#fde0a2'))
    for cloud in ((76, 40, 1.35), (232, 30, 1.1), (160, 62, .75)):
        b.cloud(*cloud, tones=('#c08c98', '#f0b898', '#ffdcac'))
    b.draw.ellipse([118, 74, 148, 104], fill=rgb('#ffe9b4'))
    b.draw.ellipse([121, 77, 145, 101], fill=rgb('#fff8dc'))


def west(sky=west_sky):
    """西方: 夕焼けの山岳密林。霧の谷、金色の仏塔、ぬかるんだ道。"""
    b = Brush(31)
    r = b.random
    far, mid = ramp('#8c7a78', '#9c8a7e', '#b09a84', '#cbb08c'), ramp('#4f5a42', '#65694a', '#817c50', '#ab9a5c')
    near, dark = ramp('#33402f', '#475438', '#667044', '#978f52'), ramp('#2a2f2c', '#353d32', '#434d38', '#5a6142')
    sky(b)
    haze = rgb('#fbd8a8')
    b.ridge(116, 44, *ramp('#c39a94', '#d8ae98'), 23)
    b.mist(112, 8, haze, 1)
    b.ridge(126, 30, *ramp('#a28784', '#bb9c88'), 31)
    b.mist(124, 8, haze, 2)
    for x in range(-10, W + 20, 17):
        b.bush(x, 136 + r.randint(-6, 4), 17, 14 + r.randint(0, 6), far, 75, 4)
    pagoda(b, 214, 124, .95)
    for x in range(180, 250, 13):
        b.bush(x, 138 + r.randint(-2, 2), 13, 9, far, 60, 4)
    b.mist(140, 7, haze, 3, .7)
    for x in range(-8, W + 20, 15):
        b.bush(x, 150 + r.randint(-4, 3), 15, 10 + r.randint(0, 5), mid, 85, 5)
    bark = ramp('#4a4038', '#6a5846', '#8c7354', '#b0946a')
    for x, h, lean, s in ((42, 78, -7, 1.1), (112, 62, 6, .8), (276, 82, 8, 1.15)):
        top = b.trunk(x, 162, h, lean, 3.2 * s, bark, ring=9)
        for ox, oy, rx, ry in ((-17, 5, 17, 9), (17, 4, 18, 9), (0, -7, 21, 11), (-6, 2, 15, 9), (9, 1, 14, 8)):
            b.bush(top[0] + ox * s, top[1] + oy * s, rx * s, ry * s, mid, 90, 5)
    b.draw.rectangle([0, 152, W, 158], fill=mid[0])
    b.gradient(157, H, ramp('#7d7a48', '#918a50', '#a59757', '#b3a25e', '#bda965'))
    mud, puddle = ramp('#7a5a3e', '#9b7650', '#ae8860'), ramp('#6d5a5a', '#e0aa90', '#fbd6a4')
    # 奥から手前へ広がる、ぬかるんだ道と、わだち
    for y in range(160, H):
        t = (y - 160) / (H - 160)
        center = 168 - 26 * t + 7 * math.sin(t * 5)
        half = 13 + 92 * t
        for x in range(int(center - half), int(center + half) + 1):
            u = (x - center) / half + .05 * math.sin(x / 5 + y / 3)
            if abs(u) > 1:
                continue
            is_rut = .3 < abs(u) < .42
            b.put(x, y, mud[0] if abs(u) > .93 or is_rut else mud[2] if (x * 5 + y * 11) % 19 == 0 or .42 < abs(u) < .46 else mud[1])
    for cx, cy, rx, ry in ((186, 180, 13, 2), (112, 204, 22, 4), (206, 218, 28, 5)):
        b.draw.ellipse([cx - rx - 1, cy - ry - 1, cx + rx + 1, cy + ry + 1], fill=puddle[0])
        b.draw.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=puddle[1])
        b.draw.ellipse([cx - rx * .7, cy - ry * .5, cx + rx * .3, cy + ry * .3], fill=puddle[2])
    root, shadow = rgb('#4a4a34'), rgb('#50456a')
    for spot in ((40, 168, 50, 7, 1), (270, 170, 56, 7, 2), (16, 206, 46, 9, 5), (306, 214, 42, 8, 6)):
        b.shade(*spot, shadow)
    for x in range(0, W, 3):
        if abs(x - 168) > 14:
            b.tuft(x, 159 + r.randint(0, 2), 4, mid, root)
    for _ in range(130):
        x, y = r.randint(0, W), r.randint(164, H - 1)
        if b.px[min(W - 1, x), y] in (*mud, *puddle):
            continue
        b.tuft(x, y, 2 + (y - 160) / 15, near if y > 205 else mid, root)
    for x in [*range(-6, 72, 13), *range(254, W + 14, 13)]:
        b.bush(x, 164 + r.randint(-3, 3), 13, 10 + r.randint(0, 4), near, 75, 6)
    for fern in ((22, 178, 22, near, 1), (296, 180, 24, near, 2)):
        b.fern(*fern)
    stalk = ramp('#3e4a30', '#66703e', '#98984e', '#c9bd6a')
    for i, (x, h, lean, w) in enumerate(((22, 206, 16, 2.6), (-3, 226, 14, 3.6), (9, 214, 6, 3.2), (300, 208, -16, 2.6), (322, 226, -14, 3.6), (311, 216, -5, 3.2))):
        bamboo(b, x, 222, h, lean, w, stalk, near, i)
    for cx, a0, a1 in ((-4, .1, 1.3), (W + 4, 1.85, 3.05)):
        for _ in range(70):
            a = r.uniform(a0, a1)
            d = r.uniform(0, 52)
            b.leaf(cx + math.cos(a) * d, -8 + math.sin(a) * d * .8, 14, a + r.uniform(-.3, .3), dark[r.randint(0, 3)])
    return b.image


def west_rain():
    """雨の西方: 木も道も夕焼けの絵と同じ並びのまま、日が隠れ、わだちに水がたまる。"""
    snapshot = {}

    def sky(b):
        west_sky(b)
        state = b.random.getstate()
        rain_sky(b)
        b.random.setstate(state)  # このあとの木や草の並びを、夕焼けの絵と同じにする
        snapshot.update(brush=b, sky=b.image.copy())

    image = west(sky)
    b, before = snapshot['brush'], snapshot['sky'].load()
    for y in range(H):
        for x in range(W):
            if b.px[x, y] != before[x, y]:
                b.px[x, y] = rainy(b.px[x, y])
    for spot in ((186, 181, 15, 3), (112, 205, 26, 5), (206, 219, 32, 6), (150, 192, 12, 2)):
        puddle(b, *spot)
    return image


def torii(b, x, y):
    """傾いて朽ちた鳥居。"""
    ink, dark, wood, light = ramp('#1d1230', '#4a2342', '#7a3450', '#a84e5e')
    beam = lambda p0, p1, w: (b.draw.line([p0, p1], fill=ink, width=w + 2), b.draw.line([p0, p1], fill=wood, width=w),
                              b.draw.line([(p0[0], p0[1] - w // 2), (p1[0], p1[1] - w // 2)], fill=light, width=1))
    for x0, x1 in ((x - 21, x - 17), (x + 22, x + 19)):
        b.draw.line([(x0, y), (x1, y - 50)], fill=ink, width=7)
        b.draw.line([(x0, y), (x1, y - 50)], fill=wood, width=4)
        b.draw.line([(x0 - 1, y), (x1 - 1, y - 50)], fill=light, width=1)
        b.draw.rectangle([x0 - 4, y - 4, x0 + 4, y], fill=dark)
    beam((x - 26, y - 37), (x + 20, y - 34), 3)
    beam((x - 33, y - 53), (x + 33, y - 47), 5)
    b.draw.polygon([(x - 38, y - 58), (x - 33, y - 51), (x - 28, y - 56)], fill=ink)
    # 切れかけた、しめ縄と紙垂
    rope, paper = ramp('#8a7a72', '#cdbfb4'), ramp('#a9a4c4', '#e4e0ee')
    for i in range(35):
        b.draw.rectangle([x - 17 + i, y - 33 + int(5 * math.sin(math.pi * i / 34)), x - 17 + i, y - 31 + int(5 * math.sin(math.pi * i / 34))], fill=rope[i // 2 % 2])
    for px in (x - 9, x + 3, x + 13):
        for i in range(3):
            b.draw.rectangle([px + i % 2 * 2, y - 27 + i * 3, px + 2 + i % 2 * 2, y - 25 + i * 3], fill=paper[(i + 1) % 2])


def curse():
    """鬼哭島: 月夜。朽ちた鳥居、枯れ木、霧、鬼火。"""
    b = Brush(41)
    r = b.random
    far, mid, near = ramp('#4c3f78', '#574a84', '#655691', '#7a68a2'), ramp('#2e2654', '#3a3064', '#4a3d76', '#64528e'), ramp('#1c1638', '#271e48', '#352a5a', '#4e3f76')
    b.gradient(0, 130, ramp('#1f1a46', '#2c2358', '#3d2e6c', '#523d80', '#6c5294', '#8a6ca6'))
    for _ in range(70):
        b.put(r.randint(0, W), r.randint(0, 82), rgb(r.choice(('#6f63a0', '#a79ccc', '#e6e0f4'))))
    # 月と、そのまわりの明るみ
    for rad, t in ((44, .1), (36, .14), (29, .2)):
        for y in range(56 - rad, 56 + rad + 1):
            for x in range(170 - rad, 170 + rad + 1):
                if (x - 170) ** 2 + (y - 56) ** 2 <= rad * rad:
                    b.blend(x, y, rgb('#c9b2dc'), t)
    b.draw.ellipse([149, 35, 191, 77], fill=rgb('#d8cbe0'))
    b.draw.ellipse([149, 35, 188, 74], fill=rgb('#f4ecdf'))
    for x, y, s in ((160, 48, 4), (174, 60, 5), (177, 44, 3), (161, 64, 2)):
        b.draw.ellipse([x - s, y - s * .8, x + s, y + s * .8], fill=rgb('#dccdd6'))
    for cloud in ((84, 46, 1.3), (214, 74, 1.0), (276, 34, 1.1)):
        b.cloud(*cloud, tones=('#33285f', '#46387a', '#5d4c92'))
    haze = rgb('#a48cc4')
    b.ridge(116, 46, *ramp('#54468a', '#6b5a9e'), 27)
    b.ridge(128, 22, *ramp('#443878', '#594a8c'), 12)
    b.mist(124, 8, haze, 1, .6)
    for x in range(-10, W + 20, 17):
        b.bush(x, 136 + r.randint(-6, 5), 17, 14 + r.randint(0, 6), far, 75, 4)
    bark_mid, bark_near = ramp('#241c44', '#332a58', '#54477c'), ramp('#150f2c', '#221a40', '#46396a')
    for i, (x, h, w) in enumerate(((52, 36, 6), (104, 28, 5), (236, 30, 5), (278, 38, 6))):
        b.branches(x, 158, -1.57, h, w, bark_mid, i * 7 + 3)
    b.mist(144, 9, haze, 2, .7)
    for x in range(-8, W + 20, 15):
        b.bush(x, 151 + r.randint(-3, 3), 15, 8 + r.randint(0, 5), mid, 80, 5)
    b.draw.rectangle([0, 152, W, 158], fill=mid[0])
    b.gradient(157, H, ramp('#3a3266', '#453b72', '#51467e', '#5b4f88', '#655892'))
    path, root, shadow = ramp('#5e5284', '#7e709e', '#9284ae'), rgb('#1c1638'), rgb('#140e30')
    b.patch(166, 190, 116, 15, path, 3)
    b.patch(80, 227, 92, 8, path, 5)
    torii(b, 166, 176)
    # 墓石
    stone = ramp('#2c2648', '#6a6488', '#8f89aa', '#b5b0c8')
    for x, y, h, lean in ((92, 178, 15, -2), (110, 173, 12, 1), (236, 180, 16, 2), (254, 174, 12, -1)):
        b.draw.polygon([(x - 6, y), (x - 5 + lean, y - h), (x + 5 + lean, y - h), (x + 6, y)], fill=stone[0])
        b.draw.polygon([(x - 4, y - 1), (x - 4 + lean, y - h + 1), (x + 3 + lean, y - h + 1), (x + 4, y - 1)], fill=stone[1])
        b.draw.line([(x - 4, y - 1), (x - 4 + lean, y - h + 1), (x + 3 + lean, y - h + 1)], fill=stone[2])
        b.draw.line([(x + lean // 2, y - h + 4), (x, y - 4)], fill=stone[0])
        b.draw.rectangle([x - 8, y, x + 8, y + 2], fill=stone[0])
        b.draw.line([(x - 7, y), (x + 6, y)], fill=stone[2])
    for spot in ((44, 170, 52, 7, 1), (280, 172, 52, 7, 2), (14, 208, 44, 9, 5), (308, 216, 42, 8, 6)):
        b.shade(*spot, shadow, .4)
    for x in range(0, W, 3):
        b.tuft(x, 159 + r.randint(0, 2), 4, mid, root)
    for _ in range(130):
        x, y = r.randint(0, W), r.randint(164, H - 1)
        if b.px[min(W - 1, x), y] in path and r.random() < .8:
            continue
        b.tuft(x, y, 3 + (y - 160) / 14, near if y > 205 else mid, root)
    b.mist(170, 6, haze, 4, .5)
    # 鬼火
    for x, y, s in ((126, 140, 3), (208, 128, 3.6), (72, 150, 2.4), (260, 146, 2.6)):
        for rad, color, t in ((s * 3.4, '#6fb8e0', .25), (s * 2.1, '#8fdcf0', .45)):
            for yy in range(int(y - rad), int(y + rad) + 1):
                for xx in range(int(x - rad), int(x + rad) + 1):
                    if (xx - x) ** 2 + (yy - y) ** 2 <= rad * rad:
                        b.blend(xx, yy, rgb(color), t)
        b.draw.polygon([(x - s, y), (x + 1, y - s * 2.6), (x + s, y)], fill=rgb('#a8ecf6'))
        b.draw.ellipse([x - s, y - s, x + s, y + s], fill=rgb('#a8ecf6'))
        b.draw.ellipse([x - s * .5, y - s * .3, x + s * .5, y + s * .7], fill=rgb('#f2ffff'))
    for x in [*range(-6, 66, 13), *range(262, W + 14, 13)]:
        b.bush(x, 166 + r.randint(-3, 3), 13, 9 + r.randint(0, 4), near, 75, 6)
    b.branches(2, 222, -1.5, 78, 15, bark_near, 5)
    b.branches(320, 224, -1.66, 80, 15, bark_near, 12)
    return b.image


SCENES = {'south': south, 'north': north, 'north_night': north_night, 'west': west, 'west_rain': west_rain, 'curse': curse, 'depot': depot, 'depot_night': depot_night, 'tent': tent_inside, 'hq': headquarters, 'hq_dusk': hq_dusk, 'homeward': homeward, 'karakuri': clinic_isle, 'den': well_den, 'grave': grave_rain}


def main():
    os.makedirs(OUT, exist_ok=True)
    images = {name: draw().quantize(**RICH.get(name, {'colors': COLORS})) for name, draw in SCENES.items()}
    for name, im in images.items():
        path = os.path.join(OUT, f'{name}.png')
        im.save(path, optimize=True)
        print(name, os.path.getsize(path))
    if '--sheet' in sys.argv:
        sheet = Image.new('RGB', (W * 4, H * 2 * ((len(images) + 1) // 2)))
        for i, im in enumerate(images.values()):
            sheet.paste(im.convert('RGB').resize((W * 2, H * 2), 0), (i % 2 * W * 2, i // 2 * H * 2))
        sheet.save(sys.argv[sys.argv.index('--sheet') + 1])


if __name__ == '__main__':
    main()
