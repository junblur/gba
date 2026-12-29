"""第4戦の会話で使う、司令本部の前庭（石造りの建物・式典の白い幕・刈りこんだ並木・掃き清めた砂利）。

fronts.py から呼ぶ。実在の建物に似せず、旗・紋章・文字は描かない。
"""
import math

from PIL import Image

from front_brush import H, W, Brush, mix, ramp, rgb

STONE = ramp('#8e8a8c', '#aaa59f', '#c4beb1', '#d9d3c2', '#ebe6d5')
ROOF = ramp('#5c6b78', '#728491', '#8d9fa9')
GLASS = ramp('#5f7689', '#7d95a5', '#a9c0c8')
CLOTH = ramp('#b9c3cf', '#d6dde2', '#eef0ec', '#fbfaf2')
GROUND_Y = 158


def window(b: Brush, x: int, y: int, w: int, h: int) -> None:
    """石の枠に入った縦長の窓。(x, y) は左上。"""
    b.draw.rectangle([x - 1, y - 1, x + w, y + h], fill=STONE[4])
    b.draw.rectangle([x, y, x + w - 1, y + h - 1], fill=GLASS[0])
    b.draw.polygon([(x, y), (x + w - 2, y), (x, y + h // 2)], fill=GLASS[1])
    b.draw.line([(x + w // 2, y), (x + w // 2, y + h - 1)], fill=GLASS[2])
    b.draw.line([(x, y + h // 2), (x + w - 1, y + h // 2)], fill=GLASS[2])
    b.draw.rectangle([x - 2, y + h, x + w + 1, y + h + 1], fill=STONE[1])


def wall(b: Brush, left: int, right: int, top: int) -> None:
    """石積みの壁。左を明るく、軒の下を暗くする。"""
    for y in range(top, GROUND_Y):
        course = (y - top) // 7
        for x in range(left, right + 1):
            is_joint = (y - top) % 7 == 6 or (x + course % 2 * 9) % 18 == 0
            b.put(x, y, STONE[2] if is_joint or y < top + 3 else STONE[3])
    b.draw.rectangle([left, GROUND_Y - 10, right, GROUND_Y], fill=STONE[1])
    b.draw.line([(left, GROUND_Y - 10), (right, GROUND_Y - 10)], fill=STONE[3])


def cornice(b: Brush, left: int, right: int, y: int) -> None:
    b.draw.rectangle([left - 3, y - 4, right + 3, y], fill=STONE[3])
    b.draw.line([(left - 3, y - 4), (right + 3, y - 4)], fill=STONE[4])
    b.draw.line([(left - 3, y), (right + 3, y)], fill=STONE[0])


def building(b: Brush) -> None:
    b.draw.polygon([(34, 88), (44, 74), (276, 74), (286, 88)], fill=ROOF[1])
    for y in range(76, 88, 4):
        b.draw.line([(44 - (y - 74) * .7, y), (276 + (y - 74) * .7, y)], fill=ROOF[0])
    b.draw.line([(44, 74), (276, 74)], fill=ROOF[2])
    wall(b, 38, 282, 90)
    cornice(b, 38, 282, 90)
    for x in (47, 67, 87, 107, 205, 225, 245, 265):
        window(b, x, 99, 9, 16)
        window(b, x, 124, 9, 17)
    b.draw.rectangle([38, 118, 282, 119], fill=STONE[4])
    # 中央の車寄せ
    wall(b, 126, 194, 78)
    b.draw.polygon([(120, 78), (160, 56), (200, 78)], fill=STONE[2])
    b.draw.polygon([(128, 76), (160, 59), (192, 76)], fill=STONE[3])
    b.draw.line([(120, 78), (160, 56)], fill=STONE[4], width=2)
    b.draw.line([(160, 56), (200, 78)], fill=STONE[1], width=2)
    cornice(b, 124, 196, 81)
    b.draw.rectangle([132, 88, 188, GROUND_Y - 4], fill=STONE[1])
    b.draw.rectangle([149, 104, 171, GROUND_Y - 4], fill=rgb('#5b5350'))
    b.draw.line([(160, 104), (160, GROUND_Y - 4)], fill=rgb('#463f3f'))
    b.draw.rectangle([147, 102, 173, 104], fill=STONE[3])
    for x in (130, 142, 174, 186):
        for dx in range(6):
            b.draw.line([(x + dx, 86), (x + dx, GROUND_Y - 4)], fill=STONE[4 if dx < 2 else 3 if dx < 4 else 1])
        b.draw.rectangle([x - 1, 84, x + 6, 86], fill=STONE[4])
    for i in range(3):
        b.draw.rectangle([124 - i * 4, GROUND_Y - 5 + i * 3, 196 + i * 4, GROUND_Y - 3 + i * 3], fill=STONE[2])
        b.draw.line([(124 - i * 4, GROUND_Y - 5 + i * 3), (196 + i * 4, GROUND_Y - 5 + i * 3)], fill=STONE[4])


def curtain(b: Brush, left: int, right: int) -> None:
    """式典の白い幕。杭のあいだに張り、ひだをつける。"""
    top = GROUND_Y - 17
    for x in range(left, right + 1):
        sag = round(2.4 * math.sin(math.pi * ((x - left) % 32) / 32))
        fold = math.sin(x / 2.3)
        for y in range(top + sag, GROUND_Y + 4):
            b.put(x, y, CLOTH[3] if fold > .45 else CLOTH[2] if fold > -.35 else CLOTH[1])
        b.put(x, top + sag, CLOTH[0])
        b.put(x, GROUND_Y + 4, CLOTH[0])
    for x in range(left, right + 1, 32):
        b.draw.rectangle([x - 1, top - 5, x + 1, GROUND_Y + 5], fill=rgb('#6d5a48'))
        b.draw.line([(x - 1, top - 5), (x - 1, GROUND_Y + 5)], fill=rgb('#a08a68'))


def clipped_tree(b: Brush, x: int, y: int, size: float, tones: list, bark: list) -> None:
    """丸く刈りこんだ木。"""
    b.trunk(x, y, 30 * size, 0, 2.6 * size, bark, ring=9)
    b.bush(x, y - 40 * size, 17 * size, 20 * size, tones, int(150 * size), 4)


def morning_sky(b: Brush) -> None:
    b.gradient(0, 130, ramp('#7db7de', '#97c6e4', '#b0d5ea', '#c9e3ee', '#dfeeec', '#f0f3e4'))
    for cloud in ((62, 36, 1.1), (258, 28, 1.2), (176, 22, .6)):
        b.cloud(*cloud)


def headquarters(sky=morning_sky) -> Image.Image:
    """司令本部: よく晴れた式典の朝。sky を渡すと、空だけを替える（日没は hq_dusk.py）。"""
    b = Brush(61)
    r = b.random
    far, mid = ramp('#7fa79a', '#8fb5a0', '#a4c5a8', '#bbd5b5'), ramp('#3f6e54', '#4f8159', '#699a62', '#8db574')
    near, bark = ramp('#2c5243', '#3a6849', '#528250', '#7ca75f'), ramp('#55493c', '#76654c', '#96825e', '#b39f76')
    gravel, shadow = ramp('#bdb49c', '#cdc5ad', '#dad3bc', '#e6e0ca'), rgb('#5d6076')
    sky(b)
    b.ridge(120, 26, *ramp('#abcad0', '#c0dad8'), 6)
    for x in range(-10, W + 20, 17):
        b.bush(x, 138 + r.randint(-6, 3), 17, 16 + r.randint(0, 5), far, 75, 4)
    b.draw.rectangle([0, GROUND_Y + 1, W, H], fill=gravel[0])
    b.gradient(GROUND_Y + 2, H, gravel)
    building(b)
    curtain(b, -6, 90)
    curtain(b, 230, 326)
    # 箒の掃き目。建物へ向かって、まっすぐそろえる
    for y in range(GROUND_Y + 10, H):
        spread = 1 + (y - GROUND_Y) / 34
        for i in range(-26, 27):
            x = 160 + i * 9 * spread
            if (y + i * 3) % 7 < 5:
                b.put(x, y, mix(b.px[min(W - 1, max(0, int(x))), y], gravel[0], .5))
    for x, size in ((6, 1.25), (50, 1.1), (270, 1.1), (314, 1.25)):
        b.shade(x + 14, 170, 26, 7, x + 1, shadow, .26, top=GROUND_Y + 6)
        clipped_tree(b, x, 168, size, mid, bark)
    for x in [*range(-6, 40, 12), *range(284, W + 12, 12)]:
        b.bush(x, 178, 11, 8, near, 70, 4)
    b.shade(20, 226, 50, 9, 7, shadow, .2)
    b.shade(304, 224, 50, 9, 8, shadow, .2)
    return b.image
