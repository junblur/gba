# 人物の描き直し（パワポケ/GBA風）用の、小さな描画の部品。
# 決まり（ユーザー指示）: 手と靴は胴から離して浮かせる／輪郭は1ドットの極暗色1色／塗りはベース色＋影色の2〜3階調／泥汚れのノイズは描かない。
# 作り方: 浮いた塊ごとに Group を作り、部品を奥から順に重ねて塗る。最後に、塊の外側へ輪郭を1ドットつける。
from PIL import Image
from px import C

OUT = C("#3a1812")            # 輪郭（極暗色）。すべての人物で同じ色
N4 = [(1, 0), (-1, 0), (0, 1), (0, -1)]


def sset(mask, dx=0, dy=0):
    return {(x + dx, y + dy) for (x, y) in mask}


def rect(x0, y0, x1, y1):
    return {(x, y) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)}


def superellipse(cx, cy, rx, ry, n=2.0, ymin=None, ymax=None):
    """中心 (cx, cy)（ドットの中心の座標）、半径 rx, ry の、n乗の楕円。n=2 が楕円、大きいほど角ばる。ymin, ymax の行だけ残す。"""
    m = set()
    for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
        if (ymin is not None and y < ymin) or (ymax is not None and y > ymax):
            continue
        for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
            if abs((x - cx) / rx) ** n + abs((y - cy) / ry) ** n <= 1.0:
                m.add((x, y))
    return m


def poly(pts):
    """凸な多角形（頂点は (x, y) のドット座標）の中のドット。"""
    from PIL import ImageDraw
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    w, h = max(xs) + 2, max(ys) + 2
    im = Image.new('1', (w, h), 0)
    ImageDraw.Draw(im).polygon(pts, fill=1)
    px = im.load()
    return {(x, y) for y in range(h) for x in range(w) if px[x, y]}


def thick_line(a, b, t):
    from PIL import ImageDraw
    w, h = max(a[0], b[0]) + t + 2, max(a[1], b[1]) + t + 2
    im = Image.new('1', (w, h), 0)
    ImageDraw.Draw(im).line([a, b], fill=1, width=t)
    px = im.load()
    return {(x, y) for y in range(h) for x in range(w) if px[x, y]}


class Group:
    """浮いた1つの塊（頭と胴、手、靴など）。"""

    def __init__(self):
        self.p = {}

    def part(self, mask, base, shade=None, light=None, line=OUT):
        """部品を重ねて塗る。shade は下と右のふち1ドット、light は上と左のふち1ドット（shade が優先）。
        line があれば、部品の外側1ドットに線を引く（すでに塗った絵の上に。外側の輪郭と同じ色）。"""
        mask = set(mask)
        if line is not None:
            for (x, y) in mask:
                for dx, dy in N4:
                    q = (x + dx, y + dy)
                    if q not in mask and q in self.p:
                        self.p[q] = line
        for (x, y) in mask:
            c = base
            if shade is not None and ((x, y + 1) not in mask or (x + 1, y) not in mask):
                c = shade
            elif light is not None and ((x - 1, y) not in mask or (x, y - 1) not in mask):
                c = light
            self.p[(x, y)] = c

    def plain(self, pts, c):
        for pt in pts:
            self.p[pt] = c

    def bitmap(self, rows, x0, y0, legend, mirror=False, width=None):
        """文字の絵を置く。'.' は何もしない。mirror=True は左右反転（width はその絵の幅）。"""
        for r, row in enumerate(rows):
            w = width or len(row)
            for c, ch in enumerate(row):
                if ch == '.':
                    continue
                self.p[(x0 + (w - 1 - c if mirror else c), y0 + r)] = legend[ch]

    def outline(self):
        """外側の輪郭1ドットを足した、{座標: 色} を返す。"""
        out = dict(self.p)
        for (x, y) in self.p:
            for dx, dy in N4:
                q = (x + dx, y + dy)
                if q not in self.p:
                    out[q] = OUT
        return out


def render(groups, w, h, extra=()):
    """複数の塊を1枚の画像にする。extra は、輪郭をつけない小さな効果（汗の粒、火花）の {座標: 色}。"""
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); px = im.load()
    for g in groups:
        for (x, y), c in g.outline().items():
            if 0 <= x < w and 0 <= y < h:
                px[x, y] = c + (255,)
    for d in extra:
        for (x, y), c in d.items():
            if 0 <= x < w and 0 <= y < h:
                px[x, y] = c + (255,)
    return im
