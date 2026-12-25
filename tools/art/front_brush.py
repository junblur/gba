"""戦線の景色（fronts.py）を描く筆。奥から手前へ重ね、遠い物ほど空の色に近づける。人物の絵には使わない。"""
import math
import random

from PIL import Image, ImageDraw

W, H = 320, 240
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]


def rgb(code):
    return tuple(int(code[i:i + 2], 16) for i in (1, 3, 5))


def ramp(*codes):
    """暗い → 明るい の順の色の組。"""
    return [rgb(code) for code in codes]


def mix(a, b, t):
    return tuple(round(a[i] * (1 - t) + b[i] * t) for i in range(3))


class Brush:
    def __init__(self, seed):
        self.random = random.Random(seed)
        self.image = Image.new('RGB', (W, H))
        self.draw = ImageDraw.Draw(self.image)
        self.px = self.image.load()

    def put(self, x, y, color):
        x, y = int(x), int(y)
        if 0 <= x < W and 0 <= y < H:
            self.px[x, y] = color

    def blend(self, x, y, color, t):
        x, y = int(x), int(y)
        if 0 <= x < W and 0 <= y < H:
            self.px[x, y] = mix(self.px[x, y], color, t)

    def gradient(self, top, bottom, colors):
        for y in range(top, bottom):
            t = (y - top) / (bottom - top) * (len(colors) - 1)
            for x in range(W):
                self.px[x, y] = colors[min(len(colors) - 1, int(t + BAYER[y % 4][x % 4] / 16))]

    def cloud(self, cx, cy, size, tones=('#c9e6f0', '#f2fbfb', '#ffffff')):
        for tone, dx, dy, k in zip(ramp(*tones), (2, 0, -2), (3, 0, -2), (1, .93, .6)):
            for ox, oy, r in ((-20, 2, 9), (-9, -4, 12), (4, -7, 14), (17, -1, 11), (28, 3, 7)):
                self.draw.ellipse([cx + (ox - r * k) * size + dx, cy + (oy - r * .62 * k) * size + dy,
                                   cx + (ox + r * k) * size + dx, cy + (oy + r * .62 * k) * size + dy], fill=tone)

    def ridge(self, base, height, color, light, seed, snow=None):
        """山なみ。snow を渡すと、高い所を雪にする。"""
        q = random.Random(seed)
        ph = [q.uniform(0, 6.3) for _ in range(4)]
        top_at = lambda x: (base - height * (.5 + .5 * math.sin(x / 47 + ph[0])) - height * .35 * math.sin(x / 19 + ph[1])
                            - 1.6 * math.sin(x / 5 + ph[2]))
        for x in range(W):
            top = int(top_at(x))
            is_lit = top_at(x + 3) < top_at(x)
            for y in range(top, H):
                c = color
                if y - top < 2 + x * 7 % 3 or is_lit and (x + y) % 2 == 0 and y - top < 10:
                    c = light
                if snow and y < base - height * .55 + 5 * math.sin(x / 4 + ph[3]) + 3 * math.sin(x / 1.7):
                    c = snow[1] if is_lit or (x + y) % 4 == 0 else snow[0]
                self.px[x, y] = c

    def leaf(self, x, y, length, angle, color):
        dx, dy = math.cos(angle), math.sin(angle)
        for i in range(int(length)):
            w = 1 if .2 < i / length < .8 else 0
            for k in range(-w, w + 1):
                self.put(x + dx * i - dy * k * .8, y + dy * i + dx * k * .8, color)

    def bush(self, cx, cy, rx, ry, tones, count, leaf=5):
        """葉のかたまり。小さな葉を何枚も重ね、左上を明るくする。"""
        q = self.random
        self.draw.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=tones[0])
        spots = []
        for _ in range(count):
            a = q.uniform(0, 6.283)
            r = math.sqrt(q.random())
            spots.append((cx + rx * r * math.cos(a), cy + ry * r * math.sin(a)))
        for x, y in sorted(spots, key=lambda p: p[1] * -1):
            h = ((cy - y) / ry * .75 + (cx - x) / rx * .4) + q.uniform(-.35, .35)
            tone = tones[1] if h < -.15 else tones[2] if h < .45 else tones[3]
            self.leaf(x, y, q.uniform(leaf * .6, leaf), q.choice((-1, 1)) * q.uniform(.1, .9) + (math.pi if q.random() < .5 else 0), tone)

    def frond(self, tx, ty, angle, length, droop, tones, width):
        """椰子やシダの、1本の葉。"""
        spine = []
        for i in range(int(length) + 1):
            t = i / length
            spine.append((tx + math.cos(angle) * length * t, ty + math.sin(angle) * length * t + droop * t * t))
        for i, (x, y) in enumerate(spine):
            t = i / len(spine)
            ln = width * (math.sin(math.pi * min(1, t * .9 + .12)) ** .7)
            if i % 2:
                continue
            for side in (-1, 1):
                up = side < 0
                a = angle + side * 1.05
                c = tones[3] if up and math.sin(angle) < .25 else tones[2] if up else tones[1]
                for j in range(int(ln)):
                    self.put(x + math.cos(a) * j * .75, y + math.sin(a) * j * .55 + j * j * .045 + (0 if up else j * .3),
                             c if j < ln - 1 else tones[1])
        for x, y in spine:
            self.put(x, y, tones[0])

    def trunk(self, x, y, height, lean, width, bark, ring=5):
        """幹。上の端の位置を返す。"""
        top = (x, y)
        for i in range(int(height)):
            t = i / height
            cx = x + lean * t ** 1.7
            w = width * (1 - .42 * t) * (1.35 if i < 5 else 1)
            for k in range(int(-w), int(w) + 1):
                u = (k + w) / (2 * w + .01)
                c = bark[2] if u < .32 else bark[1] if u < .7 else bark[0]
                if i % ring == 0:
                    c = bark[0]
                elif i % ring == 1 and u < .6:
                    c = bark[3] if u < .35 else c
                self.put(cx + k, y - i, c)
            top = (cx, y - i)
        return top

    def palm(self, x, y, height, lean, width, tones, bark, frond, seed):
        q = random.Random(seed)
        top = self.trunk(x, y, height, lean, width, bark)
        angles = [-2.9, -2.45, -2.0, -1.57, -1.1, -.65, -.2, .22, 2.9]
        q.shuffle(angles)
        for a in sorted(angles, key=lambda a: -abs(math.sin(a)) if a > 0 else abs(math.sin(a)), reverse=True):
            a += q.uniform(-.13, .13)
            self.frond(top[0], top[1], a, frond * q.uniform(.85, 1.1), frond * q.uniform(.5, .85), tones, frond * .24)
        for ox, oy in ((-2, 2), (2, 3), (0, 4)):
            r = max(1, width * .55)
            self.draw.ellipse([top[0] + ox - r, top[1] + oy - r, top[0] + ox + r, top[1] + oy + r], fill=bark[0])
            self.put(top[0] + ox - 1, top[1] + oy - 1, bark[2])

    def fern(self, x, y, length, tones, seed):
        q = random.Random(seed)
        for a in (-2.7, -2.2, -1.8, -1.3, -.9, -.45):
            self.frond(x, y, a + q.uniform(-.1, .1), length * q.uniform(.8, 1.1), length * .55, tones, length * .3)

    def conifer(self, x, y, height, tones, snow, seed):
        """雪をかぶった針葉樹。snow は (影, 明るい所)。"""
        q = random.Random(seed)
        self.draw.rectangle([x - 1, y - 4, x + 1, y], fill=tones[0])
        for i in range(int(height)):
            t = i / height                                       # 0 が頂上
            tier = (t * 5.5) % 1
            half = height * .27 * (.25 + .75 * t) * (.45 + .55 * tier) + q.uniform(-.7, .7)
            for k in range(int(-half), int(half) + 1):
                u = k / (half + .01)
                c = tones[2] if u < -.35 else tones[1] if u < .3 else tones[0]
                if tier < .5 - abs(u) * .1 and q.random() < .86:
                    c = snow[1] if u < .25 else snow[0]
                self.put(x + k, y - 3 - height + i, c)

    def branches(self, x, y, angle, length, width, bark, seed, depth=0):
        """葉のない木。枝分かれしながら伸びる。"""
        q = random.Random(seed)
        for i in range(int(length)):
            t = i / length
            angle += q.uniform(-.09, .09)
            x += math.cos(angle)
            y += math.sin(angle)
            w = width * (1 - .45 * t) / 2
            for k in range(int(-w), int(w) + 1):
                self.put(x + k, y, bark[2] if k < -w * .3 else bark[1] if k < w * .45 else bark[0])
            if depth < 4 and i > length * .3 and q.random() < 2.6 / length:
                self.branches(x, y, angle + q.choice((-1, 1)) * q.uniform(.5, 1), length * .55, width * .5, bark, q.random(), depth + 1)
        if depth < 4 and length > 7:
            for side in (-1, 1):
                self.branches(x, y, angle + side * q.uniform(.25, .55), length * .6, width * .55, bark, q.random(), depth + 1)

    def patch(self, cx, cy, rx, ry, tones, seed):
        """地面の土や雪の道。tones は (ふち, 面, 粒)。"""
        q = random.Random(seed)
        ph = [q.uniform(0, 6) for _ in range(3)]
        for y in range(int(cy - ry - 3), int(cy + ry + 4)):
            for x in range(int(cx - rx - 6), int(cx + rx + 7)):
                e = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + .16 * math.sin(x / 7 + ph[0]) + .1 * math.sin(x / 3 + y + ph[1])
                if e < 1:
                    self.put(x, y, tones[0] if e > .86 else tones[2] if (x * 5 + y * 11) % 23 == 0 else tones[1])

    def shade(self, cx, cy, rx, ry, seed, color, strength=.34, top=157):
        """木かげ。top より上（茂みや木）にはかけない。"""
        q = random.Random(seed)
        spots = set()
        for _ in range(9):
            a = cx + q.uniform(-rx, rx) * .8
            b = cy + q.uniform(-ry, ry) * .6
            r = rx * q.uniform(.25, .5)
            for y in range(int(b - r * .24), int(b + r * .24) + 1):
                for x in range(int(a - r), int(a + r) + 1):
                    if ((x - a) / r) ** 2 + ((y - b) / (r * .24 + .1)) ** 2 < 1:
                        spots.add((x, y))
        for x, y in spots:
            if y >= top:
                self.blend(x, y, color, strength)

    def tuft(self, x, y, size, tones, root):
        for k, ln in ((-2, .6), (-1, .95), (0, 1.25), (1, .9), (2, .65)):
            n = max(2, int(size * ln))
            for j in range(n):
                self.put(x + k * (.6 + j * .22), y - j, tones[2] if j < n * .5 else tones[3])
        near = self.px[min(W - 1, max(0, int(x))), min(H - 1, int(y))]
        for k in (-1, 0, 1):
            self.put(x + k, y + 1, mix(near, root, .35))

    def mist(self, y, height, color, seed, strength=.75):
        """横にたなびく霧。濃さは網目で変える。"""
        q = random.Random(seed)
        ph = [q.uniform(0, 6.3) for _ in range(3)]
        for x in range(W):
            mid = y + 4 * math.sin(x / 41 + ph[0]) + 2 * math.sin(x / 13 + ph[1])
            half = height * (.6 + .4 * math.sin(x / 29 + ph[2]))
            for yy in range(int(mid - half), int(mid + half) + 1):
                k = (1 - abs(yy - mid) / (half + .5)) * strength
                if 0 <= yy < H and k * 16 > BAYER[yy % 4][x % 4]:
                    self.blend(x, yy, color, .7)
