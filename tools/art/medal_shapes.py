"""勲章8つの絵。横32・縦48ドットで、上がリボン、下が本体。下の32ドットだけを切り出すと、道具袋の絵になる。

光は左上から。本物の勲章・国旗・紋章に見える形は使わず、球・縫い目・バット・軍靴・包帯で組み立てる。
花びらは8枚まで。中心から放射状に広がる光は、太陽の紋章に見えるので曲日章には使わない。赤い十字と血は描かない。
"""
import math
import os

from PIL import Image, ImageDraw

import summer_cap

WIDTH, HEIGHT, ICON = 32, 48, 32
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'img', 'medals.png')
CX, CY = 15.5, 32.5  # 本体の中心
INK = summer_cap.INK
WHITE, SHADE = (255, 252, 240), (198, 188, 176)
RED = (204, 62, 50)
GOLD = ((240, 188, 66), (174, 112, 36), (255, 236, 156))
SILVER = ((184, 192, 202), (112, 120, 138), (242, 246, 250))
COPPER = ((196, 124, 74), (130, 74, 46), (236, 178, 122))
BLUE, BLUE_DARK, BLUE_LIGHT = (62, 98, 164), (38, 60, 112), (124, 164, 214)
GREEN, GREEN_DARK, GREEN_LIGHT = (74, 120, 72), (44, 78, 52), (130, 172, 104)
PURPLE = (112, 66, 128)
PINK, PINK_DARK, PINK_LIGHT = (232, 152, 156), (186, 96, 110), (252, 206, 200)
WOOD, WOOD_DARK, WOOD_LIGHT = (184, 128, 74), (124, 80, 48), (228, 182, 118)


def paint(im, x, y, color):
    if 0 <= x < WIDTH and 0 <= y < HEIGHT:
        im.putpixel((x, y), color + (255,))


def ribbon(d, base, *stripes):
    """胸に下げるリボン。stripes は (左右の端からの幅, 色)。"""
    d.polygon([(7, 0), (24, 0), (24, 9), (17, 16), (14, 16), (7, 9)], fill=base)
    for left, right, color in stripes:
        for x in {*range(left, right + 1), *range(31 - right, 31 - left + 1)}:
            low = 9 + min(x - 7, 24 - x, 7)
            d.line([(x, 0), (x, low)], fill=color)
    d.line([(7, 0), (24, 0)], fill=GOLD[0])
    d.line([(7, 1), (24, 1)], fill=GOLD[1])


def disc(im, radius, face, dark, light, center=(CX, CY)):
    """左上が明るく、右下が暗い丸。"""
    for y in range(HEIGHT):
        for x in range(WIDTH):
            dx, dy = x - center[0], y - center[1]
            r = math.hypot(dx, dy)
            if r > radius:
                continue
            lean = (dx + dy) / math.sqrt(2)
            paint(im, x, y, dark if lean > radius * .58 else light if lean < -radius * .62 else face)


def ring(im, inner, outer, color_of):
    for y in range(HEIGHT):
        for x in range(WIDTH):
            dx, dy = x - CX, y - CY
            if inner < math.hypot(dx, dy) <= outer:
                paint(im, x, y, color_of(math.atan2(dy, dx), dx, dy))


def rope(metal, strands=16):
    """より合わせた糸の縁。"""
    def color(angle, dx, dy):
        turn = (angle / math.tau * strands + math.hypot(dx, dy) * .22) % 1
        return metal[1] if turn < .3 else metal[2] if turn < .6 and dx + dy < 4 else metal[0]
    return color


def ball(im, radius, stitch, center=(CX, CY)):
    """縫い目のある球。"""
    disc(im, radius, WHITE, SHADE, (255, 255, 255), center)
    cx, cy = center
    for side in (-1, 1):
        for i, y in enumerate(range(math.ceil(cy - radius + 1), math.floor(cy + radius))):
            bend = (1 - ((y - cy) / radius) ** 2) * radius * .42
            x = round(cx + side * (radius * .82 - bend) - (.01 if side < 0 else 0))
            if math.hypot(x - cx, y - cy) > radius:
                continue
            paint(im, x, y, stitch)
            if i % 2:
                paint(im, x + side, y, stitch) if math.hypot(x + side - cx, y - cy) <= radius else None


def bat(d, tip, grip, color=(WOOD, WOOD_DARK, WOOD_LIGHT)):
    """太いほうが tip のバット。"""
    face, dark, light = color
    (x0, y0), (x1, y1) = tip, grip
    mx, my = (x0 + x1) / 2, (y0 + y1) / 2
    d.line([tip, grip], fill=INK, width=4)
    d.line([tip, (mx, my)], fill=INK, width=7)
    d.line([tip, grip], fill=face, width=2)
    d.line([tip, (mx, my)], fill=face, width=5)
    d.line([(x0 - 1, y0), (mx - 1, my)], fill=light)
    d.line([(x0 + 2, y0 + 1), (mx + 1, my + 2)], fill=dark)
    d.rectangle([x1 - 1, y1 - 1, x1 + 1, y1 + 1], fill=dark)


def thread_medal(metal, base, stripe, back):
    """銀糸・金糸。より糸の輪の中に、同じ糸で縫った球。back は、うしろに置く飾り。"""
    def shape(im, d):
        ribbon(d, base, *stripe)
        d.line([(15, 16), (15, 24)], fill=metal[2])                              # リボンから下げる細い金具
        d.line([(16, 16), (16, 24)], fill=metal[1])
        back(d, metal)
        disc(im, 9.2, INK, INK, INK)
        ring(im, 6.9, 8.6, rope(metal))
        disc(im, 6.9, INK, INK, INK)
        ball(im, 6.2, metal[1])
    return shape


def crossed_bats(d, metal):
    """太いほうを上にして交差させる。輪の外へ長く出し、バットと分かるようにする。"""
    bat(d, (4, 21), (25, 45), metal)
    bat(d, (27, 21), (6, 45), metal)


def rays_and_bats(d, metal):
    """上下左右にとがった光の筋と、交差したバット。"""
    face, dark, light = metal
    for i in range(4):
        a = math.tau * i / 4
        out, side = (math.cos(a), math.sin(a)), (-math.sin(a), math.cos(a))
        tip = (CX + out[0] * 14.6, CY + out[1] * 14.6)
        for sign, color in ((-1, light if i in (2, 3) else face), (1, dark)):
            d.polygon([(CX, CY), tip, (CX + out[0] * 8 + side[0] * 7 * sign, CY + out[1] * 8 + side[1] * 7 * sign)], fill=color)
    crossed_bats(d, metal)


def curve_sun(im, d):
    """曲日章。大きく曲がって飛ぶ球と、そのうしろに尾を引く3本の光。"""
    ribbon(d, BLUE, (10, 11, WHITE), (14, 15, BLUE_LIGHT))
    disc(im, 15, *GOLD)
    disc(im, 13.4, INK, INK, INK)
    disc(im, 12.8, BLUE, BLUE_DARK, BLUE)
    for bend, end in (((15, 21), (4.5, 29)), ((17, 31), (5.5, 37)), ((22, 38), (12, 43))):
        for step in range(81):
            t = step / 80
            x = (1 - t) ** 2 * 20.5 + 2 * t * (1 - t) * bend[0] + t * t * end[0]
            y = (1 - t) ** 2 * 27.5 + 2 * t * (1 - t) * bend[1] + t * t * end[1]
            half = 2.1 * (1 - t) + .4
            for oy in range(-3, 4):
                for ox in range(-3, 4):
                    px, py = round(x) + ox, round(y) + oy
                    if math.hypot(px - x, py - y) <= half and math.hypot(px - CX, py - CY) < 12.8:
                        paint(im, px, py, GOLD[2] if py < y - .3 else GOLD[0])
    disc(im, 6, INK, INK, INK, (20.5, 27.5))
    ball(im, 5.3, RED, (20.5, 27.5))


def ball_flower(im, d):
    """球花章。8枚の丸い花びらに囲まれた球。"""
    ribbon(d, PINK, (9, 10, WHITE), (13, 15, PINK_DARK))
    for i in range(4):                                                           # すきまの葉
        a = math.tau * (i + .5) / 4 + math.pi / 8
        disc(im, 3, GREEN, GREEN_DARK, GREEN_LIGHT, (CX + math.cos(a) * 11.5, CY + math.sin(a) * 11.5))
    for i in range(8):
        a = math.tau * i / 8
        center = (CX + math.cos(a) * 10.3, CY + math.sin(a) * 10.3)
        disc(im, 5, PINK_DARK, PINK_DARK, PINK_DARK, center)
        disc(im, 4.2, PINK, PINK, PINK_LIGHT, center)
        paint(im, round(center[0] + math.cos(a) * 1.5), round(center[1] + math.sin(a) * 1.5), PINK_LIGHT)
    disc(im, 8.2, INK, INK, INK)
    ring(im, 6.4, 7.6, lambda a, dx, dy: GOLD[2] if dx + dy < -4 else GOLD[0])
    ball(im, 6.3, RED)


def bat_cannon(im, d):
    """随砲章。バットを砲身にした大砲と、撃ち出した球。"""
    ribbon(d, GREEN, (9, 9, GOLD[0]), (13, 15, GREEN_DARK))
    disc(im, 15, *GOLD)
    disc(im, 13.6, INK, INK, INK)
    disc(im, 13, GREEN_DARK, (32, 58, 44), GREEN)
    pale = ((232, 184, 116), (170, 114, 62), (255, 226, 168))
    bat(d, (18, 29), (6, 39), pale)
    d.line([(16, 41), (24, 41)], fill=INK, width=2)                              # 砲の脚
    disc(im, 4.4, INK, INK, INK, (14.5, 38.5))
    disc(im, 3.6, (104, 84, 80), (70, 52, 54), (150, 128, 116), (14.5, 38.5))
    d.rectangle([14, 38, 15, 39], fill=GOLD[0])
    disc(im, 3.4, INK, INK, INK, (22.5, 24.5))
    disc(im, 2.7, WHITE, SHADE, WHITE, (22.5, 24.5))
    paint(im, 22, 24, RED)
    paint(im, 23, 25, RED)
    for x, y in ((18, 23), (19, 24), (24, 29), (25, 30)):                        # 撃った勢い
        paint(im, x, y, GOLD[2])


def march_badge(im, d):
    """従球記章。銅の丸い板に、軍靴の跡と、その先の球。"""
    ribbon(d, (196, 170, 112), (9, 10, GREEN), (14, 15, RED))
    disc(im, 15, *COPPER)
    dark = (78, 42, 34)
    for ox, oy in ((6, 29), (14, 27)):                                           # 靴底とかかと
        d.rounded_rectangle([ox, oy, ox + 6, oy + 7], 2, fill=dark)
        d.rectangle([ox + 1, oy + 7, ox + 5, oy + 8], fill=dark)
        d.rounded_rectangle([ox + 1, oy + 10, ox + 5, oy + 13], 1, fill=dark)
        for y in (2, 4, 6):                                                      # 横のみぞ
            d.line([(ox + 1, oy + y), (ox + 5, oy + y)], fill=COPPER[2])
    disc(im, 4.6, INK, INK, INK, (20.5, 22.5))
    ball(im, 3.9, RED, (20.5, 22.5))


def bandaged_ball(im, d):
    """生痍記章。包帯を斜めに1本巻いた球。リボンは青緑（紫は、実在の勲章に似るので使わない）。"""
    teal = ((62, 128, 128), (36, 84, 92), (118, 182, 174))
    ribbon(d, WHITE, (9, 10, teal[0]), (14, 15, teal[2]))
    disc(im, 15, *SILVER)
    disc(im, 13.4, INK, INK, INK)
    disc(im, 12.8, *teal)
    disc(im, 10.6, INK, INK, INK)
    ball(im, 10, RED)
    cloth, fold, bright = (226, 212, 178), (178, 160, 134), (246, 236, 206)
    for y in range(HEIGHT):
        for x in range(WIDTH):
            dx, dy = x - CX, y - CY
            level = dy + dx * .55 + 3.2
            if math.hypot(dx, dy) <= 10.6 and 0 <= level <= 7.4:
                paint(im, x, y, INK if level < .9 or level > 6.5 else fold if 3.2 < level < 4.1 else bright if dx < -3 else cloth)
    d.polygon([(18, 33), (23, 34), (25, 43), (22, 41), (19, 43)], fill=INK)      # 垂れた端
    d.polygon([(19, 34), (22, 35), (23, 41), (22, 40), (20, 41)], fill=bright)


def dazzling_unit(im, d):
    """絢爛部隊賞。13人分の宝石が球を囲む。いちばん上だけ大きい。"""
    ribbon(d, RED, (9, 10, GOLD[0]), (12, 12, GREEN_LIGHT), (15, 15, BLUE_LIGHT))
    spots = [(CX + math.cos(a) * 11.2, CY + math.sin(a) * 11.2, a) for a in (math.tau * i / 13 - math.pi / 2 for i in range(13))]
    for x, y, a in spots:                                                        # 宝石を支える、丸い縁飾り
        disc(im, 3.8, *GOLD, (CX + math.cos(a) * 11.4, CY + math.sin(a) * 11.4))
    disc(im, 12.6, GOLD[0], GOLD[0], GOLD[0])
    disc(im, 8, INK, INK, INK)
    ball(im, 7.3, RED)
    jewels = ((222, 58, 50), (66, 124, 206), (92, 172, 86), (240, 140, 52), (156, 92, 184), (64, 178, 184))
    for i, (cx, cy, _) in enumerate(spots):
        size = 4 if i == 0 else 3
        x, y = round(cx - (size - 1) / 2), round(cy - (size - 1) / 2) - (1 if i == 0 else 0)
        color = jewels[i % 6] if i < 12 else jewels[1]
        d.rectangle([x, y - 1, x + size - 1, y + size], fill=INK)
        d.rectangle([x - 1, y, x + size, y + size - 1], fill=INK)
        d.rectangle([x, y, x + size - 1, y + size - 1], fill=color)
        paint(im, x, y, WHITE)
        paint(im, x + size - 1, y + size - 1, tuple(c // 2 for c in color))


MEDALS = {
    'medal_silver': thread_medal(SILVER, BLUE, ((9, 11, WHITE), (15, 15, SILVER[0])), crossed_bats),
    'medal_gold': thread_medal(GOLD, PURPLE, ((9, 11, GOLD[0]), (15, 15, GOLD[2])), rays_and_bats),
    'medal_curve': curve_sun,
    'medal_flower': ball_flower,
    'medal_cannon': bat_cannon,
    'medal_march': march_badge,
    'medal_bandage': bandaged_ball,
    'medal_unit': dazzling_unit,
}


def draw_medal(shape, has_ribbon=True):
    """輪郭を付けた1枚。道具袋の絵では、リボンを外して本体だけにする。"""
    im = Image.new('RGBA', (WIDTH, HEIGHT))
    shape(im, ImageDraw.Draw(im))
    if not has_ribbon:
        im.paste((0, 0, 0, 0), (0, 0, WIDTH, HEIGHT - ICON + 1))
    out = im.copy()
    for y in range(HEIGHT):
        for x in range(WIDTH):
            near = ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1))
            if not im.getpixel((x, y))[3] and any(0 <= i < WIDTH and 0 <= j < HEIGHT and im.getpixel((i, j))[3] for i, j in near):
                out.putpixel((x, y), INK + (255,))
    return out


def draw_icon(shape):
    """道具袋の32ドット四方の絵。リボンを外した本体だけ。"""
    return draw_medal(shape, has_ribbon=False).crop((0, HEIGHT - ICON, WIDTH, HEIGHT))


def main():
    sheet = Image.new('RGBA', (WIDTH * len(MEDALS), HEIGHT))
    for i, shape in enumerate(MEDALS.values()):
        sheet.paste(draw_medal(shape), (i * WIDTH, 0))
    sheet.save(OUT, optimize=True)
    print('medals', sheet.size, os.path.getsize(OUT))


if __name__ == '__main__':
    main()
