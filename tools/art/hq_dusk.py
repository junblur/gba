"""最終戦のあとの会話で使う、日没の司令本部。昼の絵（headquarters.py）と同じ並びのまま、夕焼けの色に変える。

fronts.py から呼ぶ。
"""
from PIL import Image

from front_brush import H, W, Brush, mix, ramp, rgb
from headquarters import GLASS, headquarters
from homeward import SKY

SHADE, SUNLIT = rgb('#3a2c52'), rgb('#ffc890')  # 夕日の、陰の色と、当たった所の色
KEEP = .3          # 昼の色を残す割合
HORIZON = 126
LAMP = ramp('#c9743c', '#f2ab52', '#ffdf96')     # 窓に映る夕焼け
STREAKS = ((58, 30, 48, 3), (92, 38, 30, 2), (252, 24, 50, 3), (222, 33, 30, 2), (160, 44, 26, 2))


def dusk_sky(b: Brush) -> None:
    b.gradient(0, HORIZON + 4, SKY)
    for cx, cy, length, thick in STREAKS:
        for i in range(-length, length):
            tall = thick * (1 - (i / length) ** 2)
            for k in range(int(-tall), int(tall) + 1):
                b.put(cx + i, cy + k, rgb('#ffc884') if k > 0 else rgb('#c9728a'))


def sunset(color):
    """昼の色を、夕焼けの色にする。明るさの差は残し、暗い所は紫、明るい所は橙に寄せる。"""
    brightness = (color[0] * .3 + color[1] * .59 + color[2] * .11) / 255
    return mix(mix(SHADE, SUNLIT, brightness ** 1.5), color, KEEP)


def hq_dusk() -> Image.Image:
    snapshot = {}

    def sky(b: Brush) -> None:
        dusk_sky(b)
        snapshot['sky'] = b.image.copy()

    b = Brush(61)
    b.image.paste(headquarters(sky))
    before = snapshot['sky'].load()
    glass = dict(zip(GLASS, LAMP))
    for y in range(H):
        for x in range(W):
            color = b.px[x, y]
            if color != before[x, y]:
                b.px[x, y] = glass.get(color) or sunset(color)
    return b.image
