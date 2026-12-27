"""ゲームオーバーの一枚絵。雨の補給地と、主人公の墓標（軍帽・グラブ・球）。fronts.py から呼ぶ。

墓標は木の板1枚だけで、印や文字は描かない（名前は、画面のほうで板の上に重ねる）。
軍帽は、主人公の立ち絵（img/talk/hero.png）から切り抜く。雨粒は、画面のほうで動かす。
"""
import math
import os

from PIL import Image, ImageDraw

import item_icons
import talk_scorpion
from depot import depot
from front_brush import BAYER, H, W, Brush, mix, ramp, rgb

HERO = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'talk', 'hero.png')
INK = rgb('#231f26')
RAIN_DARK, RAIN_LIGHT = rgb('#262c3a'), rgb('#a9b6bd')
WET, SKY_SHINE = rgb('#39424e'), rgb('#94a3ac')
SOIL = ramp('#2f2a2b', '#463c37', '#5e5044', '#786854')
BOARD = ramp('#463a34', '#69584b', '#8e7a66', '#b3a088')
POST_X, POST_TOP, POST_BOTTOM, POST_HALF = 126, 72, 206, 14
CAP_HEIGHT, BRIM_ROW, FLAPS = 52, 27, (11, 51)               # 軍帽の高さ・つばの下の端・左右の垂れ布の内側


def rain_sky(b: Brush) -> None:
    b.gradient(0, 132, ramp('#4a5364', '#566070', '#64707d', '#76838c', '#89969b'))
    for x, y, size in ((20, 14, 1.9), (112, 4, 2.2), (214, 12, 2.1), (306, 6, 1.9), (66, 40, 1.2), (262, 44, 1.3), (166, 34, 1.0)):
        b.cloud(x, y, size, ('#3d4656', '#485263', '#535e6e'))


def rainy(color):
    """昼の色を、雨の日の色にする。暗く、灰色がかった青に寄せる。"""
    brightness = (color[0] * .3 + color[1] * .59 + color[2] * .11) / 255
    return mix(mix(RAIN_DARK, RAIN_LIGHT, brightness ** 1.5), color, .26)


def puddle(b: Brush, cx: int, cy: int, rx: int, ry: int) -> None:
    """空を映す水たまり。ふちは暗く、波紋を1つ置く。"""
    for y in range(cy - ry - 1, cy + ry + 2):
        for x in range(cx - rx - 2, cx + rx + 3):
            edge = math.hypot((x - cx) / rx, (y - cy) / ry) + .07 * math.sin(x / 5 + cy)
            if edge < 1:
                shine = (y - cy + ry) / (2 * ry) + BAYER[y % 4][x % 4] / 40
                b.put(x, y, WET if edge > .86 else mix(rgb('#6b7a86'), SKY_SHINE, min(1, shine)))
    b.draw.ellipse([cx - rx // 3, cy - ry // 3, cx + rx // 4, cy + ry // 3], outline=rgb('#c3ced2'))


def mound(b: Brush, cx: int, cy: int, rx: int, ry: int) -> None:
    """墓標の足元の盛り土。"""
    for y in range(cy - ry, cy + 1):
        half = rx * math.sqrt(max(0, 1 - ((cy - y) / ry) ** 2))
        for x in range(int(cx - half), int(cx + half) + 1):
            u, v = (x - cx) / rx, (cy - y) / ry
            light = v * .9 - u * .5 + BAYER[y % 4][x % 4] / 40 - .1
            is_grain = (x * 7 + y * 13) % 29 == 0
            b.put(x, y, SOIL[0] if is_grain else SOIL[max(0, min(3, int(light * 3.4)))])
    for x, y, r in ((cx - 46, cy - 1, 4), (cx - 36, cy + 1, 3), (cx + 45, cy, 4), (cx + 53, cy + 1, 2)):
        b.draw.ellipse([x - r, y - r, x + r, y + r - 1], fill=rgb('#6d7580'), outline=INK)
        b.draw.line([(x - r + 2, y - r + 1), (x, y - r + 1)], fill=rgb('#a3adb3'))


def board(b: Brush) -> None:
    """白木の板。名前を重ねる真ん中は、木目をひかえめにする。"""
    left, right = POST_X - POST_HALF, POST_X + POST_HALF
    b.draw.rectangle([left, POST_TOP, right + 4, POST_BOTTOM], fill=INK)
    b.draw.rectangle([right, POST_TOP + 1, right + 3, POST_BOTTOM], fill=BOARD[0])   # 板の厚み
    for y in range(POST_TOP + 1, POST_BOTTOM + 1):
        for x in range(left + 1, right):
            u = x - left
            wave = math.sin(y / 23 + u * .5) * 1.4
            is_grain = int(u + wave) % 9 == 3 and (u < 6 or u > 22)
            tone = 1 if is_grain or u > 25 else 3 if u < 3 else 2
            if y > POST_BOTTOM - 26 + BAYER[y % 4][x % 4]:                            # 雨と泥の跳ね返り
                tone = max(0, tone - 1)
            b.put(x, y, BOARD[tone])
    for y in (124, 178):
        b.draw.line([(right - 6, y), (right - 1, y + 9)], fill=BOARD[0])              # 割れ目


def wet(image: Image.Image, amount: float = .3) -> Image.Image:
    """ぬれて、少し暗くなった小物。"""
    out = image.convert('RGBA')
    px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            r, g, blue, a = px[x, y]
            px[x, y] = (*mix((r, g, blue), RAIN_DARK, amount), 255 if a > 127 else 0)
    return out


def cap() -> Image.Image:
    """主人公の軍帽だけを切り抜く。"""
    image = Image.open(HERO).convert('RGBA').crop((0, 0, 64, CAP_HEIGHT))
    px = image.load()
    for y in range(BRIM_ROW + 1, CAP_HEIGHT):
        for x in range(FLAPS[0] + 1, FLAPS[1]):
            px[x, y] = (0, 0, 0, 0)
    return wet(image, .2)


def grave_rain() -> Image.Image:
    snapshot = {}

    def sky(b: Brush) -> None:
        rain_sky(b)
        snapshot['sky'] = b.image.copy()

    b = Brush(61)
    b.image.paste(depot(sky))
    before = snapshot['sky'].load()
    for y in range(H):
        for x in range(W):
            if b.px[x, y] != before[x, y]:
                b.px[x, y] = rainy(b.px[x, y])
    for spot in ((196, 212, 34, 7), (62, 196, 22, 4), (262, 228, 30, 6), (150, 182, 20, 3)):
        puddle(b, *spot)
    b.shade(POST_X + 26, 216, 52, 12, 5, RAIN_DARK, .4)
    board(b)
    mound(b, POST_X, 220, 48, 17)
    hat = cap()
    shade_top = POST_TOP - 22 + BRIM_ROW + 1
    for y in range(shade_top, shade_top + 9):                                         # つばの影
        for x in range(POST_X - POST_HALF + 1, POST_X + POST_HALF):
            if y < shade_top + 5 or BAYER[y % 4][x % 4] > 7:
                b.blend(x, y, INK, .45)
    b.image.paste(hat, (POST_X - 32, POST_TOP - 22), hat)
    mitt = wet(item_icons.outlined(item_icons.glove(*item_icons.LEATHER)), .42)
    b.image.paste(mitt, (POST_X + 12, 191), mitt)
    ball = wet(talk_scorpion.ball(), .12)
    b.image.paste(ball, (POST_X - 34, 209), ball)
    return b.image
