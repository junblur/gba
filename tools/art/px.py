# ドット絵の部品（使い捨ての試作ではなく、あとで本番の絵データを作る道具にもなる）。
# 考え方: 形（マスク）を作る → ふちからの距離で4段の濃さを自動でつける → 輪郭を足す。
import random, subprocess
from PIL import Image, ImageDraw, ImageFont

def C(s):
    s = s.lstrip('#'); return tuple(int(s[i:i+2], 16) for i in (0, 2, 4))
def dark(c, k): return tuple(max(0, int(v * k)) for v in c)
def mix(a, b, t): return tuple(int(a[i] * (1 - t) + b[i] * t) for i in range(3))
N4 = [(1, 0), (-1, 0), (0, 1), (0, -1)]
# 日本語フォントの場所（見本の画像に文字を入れるときだけ使う。取れない環境でも読み込みは止めない）
try:
    FONT = subprocess.run(["fc-match", "-f", "%{file}", "IPAGothic"], capture_output=True, text=True).stdout
except OSError:
    FONT = ""

def mask_of(fn, w, h):
    im = Image.new('1', (w, h), 0); fn(ImageDraw.Draw(im)); p = im.load()
    return {(x, y) for y in range(h) for x in range(w) if p[x, y]}
def ell(b, w, h): return mask_of(lambda d: d.ellipse(b, fill=1), w, h)
def rect(b, w, h): return mask_of(lambda d: d.rectangle(b, fill=1), w, h)
def poly(pts, w, h): return mask_of(lambda d: d.polygon(pts, fill=1), w, h)
def line(p0, p1, t, w, h): return mask_of(lambda d: d.line([p0, p1], fill=1, width=t), w, h)

# 4色の組（明、中、影、濃い影）。左上から光が当たる。
def ramp(h, m, s, d): return tuple(C(x) for x in (h, m, s, d))

def shade(mask, rp):
    h, m, s, d = rp
    big = len(mask) > 40
    out = {}
    for (x, y) in mask:
        L = ((x-1, y) not in mask) or ((x, y-1) not in mask)
        S1 = ((x+1, y) not in mask) or ((x, y+1) not in mask)
        S2 = ((x+2, y+1) not in mask) or ((x+1, y+2) not in mask)
        if L and S1: c = m
        elif L: c = h
        elif S1: c = d if big else s
        elif big and S2: c = s if (x + y) % 2 == 0 else m
        else: c = m
        out[(x, y)] = c
    return out

class Spr:
    def __init__(self): self.p = {}
    def add(self, mask, rp=None, plain=None, contour=0.55, clip=None):
        if clip is not None: mask = mask & clip
        sh = {pt: plain for pt in mask} if plain is not None else shade(mask, rp)
        if contour:
            for (x, y) in mask:
                for dx, dy in N4:
                    q = (x+dx, y+dy)
                    if q not in mask and q in self.p: self.p[q] = dark(self.p[q], contour)
        self.p.update(sh)
    def dots(self, pts, c):
        for pt in pts: self.p[pt] = c
    def finish(self, w, h, out_k=0.25):
        edge = {}
        for (x, y), c in self.p.items():
            for dx, dy in N4:
                q = (x+dx, y+dy)
                if q not in self.p: edge[q] = dark(c, out_k) if q not in edge else edge[q]
        im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); px = im.load()
        for (x, y), c in edge.items():
            if 0 <= x < w and 0 <= y < h: px[x, y] = c + (255,)
        for (x, y), c in self.p.items():
            if 0 <= x < w and 0 <= y < h: px[x, y] = c + (255,)
        return im

# ---- 5x7 の数字（HUD用） ----
G57 = {
 '0': [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."],
 '1': ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
 '2': [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
 '3': [".###.", "#...#", "....#", "..##.", "....#", "#...#", ".###."],
 '4': ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
 '5': ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
 '6': ["..##.", ".#...", "#....", "####.", "#...#", "#...#", ".###."],
 '7': ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
 '8': [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
 '9': [".###.", "#...#", "#...#", ".####", "....#", "...#.", ".##.."],
}
def digits(im, x, y, s, color, shadow=None):
    d = ImageDraw.Draw(im)
    for i, ch in enumerate(s):
        for r, row in enumerate(G57[ch]):
            for c, v in enumerate(row):
                if v == '#':
                    if shadow: d.point((x + i*6 + c + 1, y + r + 1), fill=shadow)
        for r, row in enumerate(G57[ch]):
            for c, v in enumerate(row):
                if v == '#': d.point((x + i*6 + c, y + r), fill=color)

def jp(im, x, y, text, size, color, shadow=None):
    f = ImageFont.truetype(FONT, size); d = ImageDraw.Draw(im); d.fontmode = "1"
    if shadow: d.text((x+1, y+1), text, font=f, fill=shadow)
    d.text((x, y), text, font=f, fill=color)

# ---- 面（ベベルつきの板） ----
def plate(im, box, top="#39424e", bot="#1f252d", edge_l="#cfd6da", edge_d="#586069", frame="#0e1116", notch=True):
    d = ImageDraw.Draw(im); x0, y0, x1, y1 = box
    d.rectangle(box, fill=C(frame))
    d.rectangle([x0+1, y0+1, x1-1, y1-1], fill=C(edge_d))
    d.line([x0+1, y0+1, x1-1, y0+1], fill=C(edge_l)); d.line([x0+1, y0+1, x0+1, y1-1], fill=C(edge_l))
    t, b = C(top), C(bot)
    for y in range(y0+2, y1-1):
        k = (y - y0 - 2) / max(1, (y1 - y0 - 4))
        for x in range(x0+2, x1-1):
            c = mix(t, b, k)
            if (x + y) % 2 == 0 and 0.45 < k < 0.55: c = mix(t, b, 0.7)   # 中ほどだけ網目でなじませる
            im.putpixel((x, y), c + (255,) if im.mode == 'RGBA' else c)
    if notch:
        for (cx, cy) in [(x0, y0), (x1, y0), (x0, y1), (x1, y1)]:
            im.putpixel((cx, cy), (0, 0, 0, 0) if im.mode == 'RGBA' else im.getpixel((cx, cy)))
