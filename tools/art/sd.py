# GBA風の2頭身（SD）キャラ。黒い輪郭、ベタ塗り＋1段の影、はっきりした色。
# 形はすべて大サイズ(f=1.0)の座標で決め、fで縮める。小さい選手は f=0.5、遠くの投手は f=0.7 など。
from px import *

OUT = C("#1a1420")
SKIN = (C("#fcd0a0"), C("#e09c70"))
HAIRS = {'brown': (C("#6a3c20"), C("#44240f")), 'black': (C("#3a3038"), C("#241c24")), 'blond': (C("#e8b84a"), C("#b88a28"))}
WHITE = C("#ffffff")

TEAMS = {
  'own': dict(cap=(C("#5e8a3c"), C("#3e6628")), shirt=(C("#f0e0b0"), C("#c8aa70")), pants=(C("#f0e0b0"), C("#c8aa70")),
              sock=(C("#5e8a3c"), C("#3e6628")), trim=C("#5e8a3c"), star=C("#ffe060")),
  'opp': dict(cap=(C("#e8742c"), C("#b4501a")), shirt=(C("#3c58b0"), C("#283c80")), pants=(C("#dce4f4"), C("#a4b0d0")),
              sock=(C("#e8742c"), C("#b4501a")), trim=C("#e8742c"), star=C("#ffffff")),
}
LEATHER = (C("#b8743c"), C("#82501f"))
WOOD = (C("#e8b468"), C("#b88040"))
SHOE = (C("#4a3a3a"), C("#2a2028"))
BALL = (C("#ffffff"), C("#c8c8d0"))

class Pup:
    def __init__(self, f=1.0, w=56, h=64):
        self.f, self.W, self.H = f, w, h
        self.p = {}
    def s(self, v): return int(round(v * self.f))
    def box(self, x0, y0, x1, y1): return (self.s(x0), self.s(y0), max(self.s(x1), self.s(x0)), max(self.s(y1), self.s(y0)))
    def R(self, x0, y0, x1, y1): return rect(self.box(x0, y0, x1, y1), self.W, self.H)
    def E(self, x0, y0, x1, y1): return ell(self.box(x0, y0, x1, y1), self.W, self.H)
    def P(self, pts): return poly([(self.s(x), self.s(y)) for x, y in pts], self.W, self.H)
    def L(self, a, b, t): return line((self.s(a[0]), self.s(a[1])), (self.s(b[0]), self.s(b[1])), max(1, self.s(t)), self.W, self.H)
    def add(self, mask, col, light=None, inner=0.38, clip=None, band=None):
        if clip is not None: mask = mask & clip
        base, sh = col
        big = len(mask) > 60
        if band is None: band = 2 if big else 1
        for (x, y) in mask:
            for dx, dy in N4:
                q = (x+dx, y+dy)
                if q not in mask and q in self.p: self.p[q] = dark(self.p[q], inner)     # 部品の境目
        for (x, y) in mask:
            c = base
            if ((x, y+1) not in mask) or ((x+1, y) not in mask): c = sh
            elif band >= 2 and (((x, y+2) not in mask) or ((x+2, y) not in mask)) and (x + y) % 1 == 0 and big: c = sh
            elif light is not None and ((x-1, y) not in mask or (x, y-1) not in mask): c = light
            self.p[(x, y)] = c
    def plain(self, mask, c):
        for pt in mask: self.p[pt] = c
    def img(self):
        im = Image.new('RGBA', (self.W, self.H), (0, 0, 0, 0)); px = im.load()
        edge = set()
        for (x, y) in self.p:
            for dx, dy in N4:
                q = (x+dx, y+dy)
                if q not in self.p: edge.add(q)
        for (x, y) in edge:
            if 0 <= x < self.W and 0 <= y < self.H: px[x, y] = OUT + (255,)
        for (x, y), c in self.p.items():
            if 0 <= x < self.W and 0 <= y < self.H: px[x, y] = c + (255,)
        return im

STAR7 = ["...#...", "..###..", "#######", ".#####.", "..#.#..", ".#...#."]
def star(S, cx, cy, col):
    if S.f >= 0.9:
        x0, y0 = S.s(cx) - 3, S.s(cy) - 2
        for r, row in enumerate(STAR7):
            for c, v in enumerate(row):
                if v == '#': S.p[(x0 + c, y0 + r)] = col
    else:
        x0, y0 = S.s(cx) - 1, S.s(cy) - 1
        for (dx, dy) in [(1, 0), (0, 1), (1, 1), (2, 1), (1, 2)]: S.p[(x0 + dx, y0 + dy)] = col

def hl(c): return mix(c, WHITE, 0.45)

def head(p, T, skin=SKIN, hair=HAIRS['brown'], face='front', mouth='smile', glove=None):
    S = p
    hd = S.E(11, 3, 40, 26)
    if face == 'front':
        S.add(hd, skin)
        S.plain(S.R(10, 18, 11, 21) & set(), skin[0])
        S.add(S.R(9, 17, 11, 21), skin, band=1); S.add(S.R(40, 17, 42, 21), skin, band=1)          # 耳
        S.add(S.R(12, 12, 15, 18), hair, band=1, clip=hd); S.add(S.R(36, 12, 39, 18), hair, band=1, clip=hd)   # もみあげ
        for ex in (19, 31):
            S.plain(S.R(ex, 18, ex+1, 22), OUT); S.plain(S.R(ex, 18, ex, 18), WHITE)               # 目と光
        S.plain(S.R(14, 23, 16, 24), C("#f09088")); S.plain(S.R(35, 23, 37, 24), C("#f09088"))      # ほお
        S.plain(S.R(25, 21, 26, 22), skin[1])                                                        # 鼻
        if mouth == 'smile': S.plain(S.R(23, 24, 28, 24), C("#8a3030")); S.plain(S.R(22, 23, 22, 23), C("#8a3030")); S.plain(S.R(29, 23, 29, 23), C("#8a3030"))
        elif mouth == 'open': S.plain(S.R(23, 23, 28, 25), C("#8a3030")); S.plain(S.R(24, 25, 27, 25), C("#e86060"))
        else: S.plain(S.R(23, 24, 28, 24), C("#8a3030"))
        dome = S.E(8, 0, 43, 18) & {(x, y) for x in range(S.W) for y in range(S.H) if y <= S.s(13)}
        S.add(dome, T['cap'], light=hl(T['cap'][0]))
        S.add(S.R(7, 13, 44, 15), T['cap'], inner=0.3)
        S.plain(S.R(9, 15, 42, 15), T['cap'][1])
        star(S, 25.5, 7, T['star'])
    elif face == 'back':
        S.add(hd, hair)
        S.add(S.R(9, 17, 11, 21), skin, band=1); S.add(S.R(40, 17, 42, 21), skin, band=1)
        dome = S.E(8, 0, 43, 24) & {(x, y) for x in range(S.W) for y in range(S.H) if y <= S.s(14)}
        S.add(dome, T['cap'], light=hl(T['cap'][0]))
        star(S, 25.5, 6, T['star'])
        S.plain(S.R(9, 14, 42, 14), T['cap'][1])

def body(p, T, skin=SKIN, back=False, number=None, strap=True):
    S = p
    S.add(S.P([(16, 25), (35, 25), (34, 38), (17, 38)]), T['shirt'], light=hl(T['shirt'][0]))
    if not back:
        S.plain(S.P([(23, 25), (28, 25), (25, 29)]), T['trim'])
        S.plain(S.R(25, 29, 26, 37), T['shirt'][1])
    else:
        if number is not None:
            x0, y0 = S.s(21), S.s(27)
            for r, row in enumerate(G57[number]):
                for c, v in enumerate(row):
                    if v == '#':
                        for dx in range(2 if S.f >= 0.9 else 1):
                            for dy in range(2 if S.f >= 0.9 else 1):
                                S.p[(x0 + c * (2 if S.f >= 0.9 else 1) + dx, y0 + r * (2 if S.f >= 0.9 else 1) + dy)] = T['trim']
    if strap:
        S.add(S.L((17, 25), (33, 37), 2), (C("#8a5a30"), C("#5a3a1c")), inner=0.5)
        if not back: S.plain(S.R(24, 30, 26, 32), C("#e8c860"))
    S.add(S.R(17, 38, 34, 39), (C("#5a3a1c"), C("#3a2410")), inner=0.5)
    S.plain(S.R(25, 38, 26, 39), C("#e8c860"))

def legs(p, T, pose='stand'):
    S = p
    if pose == 'stand':
        L, R_ = (17, 40, 24, 48), (27, 40, 34, 48); S.add(S.R(17, 40, 34, 44), T['pants'])
        S.add(S.R(*L), T['pants'], band=1); S.add(S.R(*R_), T['pants'], band=1)
        S.add(S.R(17, 49, 24, 52), T['sock'], band=1); S.add(S.R(27, 49, 34, 52), T['sock'], band=1)
        S.add(S.R(14, 53, 25, 57), SHOE, light=hl(SHOE[0])); S.add(S.R(26, 53, 37, 57), SHOE, light=hl(SHOE[0]))
    elif pose == 'wide':
        S.add(S.R(15, 40, 36, 44), T['pants'])
        S.add(S.P([(15, 42), (23, 42), (20, 50), (12, 50)]), T['pants'], band=1); S.add(S.P([(28, 42), (36, 42), (39, 50), (31, 50)]), T['pants'], band=1)
        S.add(S.R(11, 51, 19, 54), T['sock'], band=1); S.add(S.R(32, 51, 40, 54), T['sock'], band=1)
        S.add(S.R(7, 55, 19, 59), SHOE, light=hl(SHOE[0])); S.add(S.R(32, 55, 44, 59), SHOE, light=hl(SHOE[0]))

def arm(p, T, sh, el, ha, skin=SKIN, hold=None, t=5):
    S = p
    S.add(S.L(sh, el, t), T['shirt'], band=1)
    S.add(S.L(el, ha, t-1), T['shirt'], band=1)
    if hold == 'glove': S.add(S.E(ha[0]-5, ha[1]-4, ha[0]+4, ha[1]+5), LEATHER, light=hl(LEATHER[0]))
    elif hold == 'ball':
        S.add(S.E(ha[0]-2, ha[1]-2, ha[0]+2, ha[1]+2), skin, band=1)
        S.add(S.E(ha[0]-4, ha[1]-9, ha[0]+3, ha[1]-3), BALL, light=None); S.plain(S.R(ha[0]-1, ha[1]-8, ha[0], ha[1]-4), C("#d84a3a"))
    else: S.add(S.E(ha[0]-2, ha[1]-2, ha[0]+3, ha[1]+3), skin, band=1)

def bat(p, a, b, t=4):
    p.add(p.L(a, b, t), WOOD, band=1)
    p.add(p.E(a[0]-2, a[1]-2, a[0]+2, a[1]+2), WOOD, band=1)

# ---- キャラ ----
def hero(f=1.0, team='own', pose='stand', skin=SKIN, hair=HAIRS['brown']):
    T = TEAMS[team]; p = Pup(f)
    if pose == 'stand':
        legs(p, T); arm(p, T, (16, 27), (13, 33), (12, 40), skin); body(p, T)
        arm(p, T, (35, 27), (38, 33), (39, 40), skin); head(p, T, skin, hair)
    elif pose == 'talk':
        legs(p, T); arm(p, T, (16, 27), (13, 33), (12, 40), skin); body(p, T)
        arm(p, T, (35, 27), (42, 25), (45, 18), skin); head(p, T, skin, hair, mouth='open')
    elif pose == 'ready':
        legs(p, T, 'wide'); body(p, T); arm(p, T, (16, 28), (10, 33), (7, 38), skin, 'glove')
        arm(p, T, (35, 28), (40, 34), (37, 40), skin); head(p, T, skin, hair)
    elif pose == 'pitch':
        legs(p, T); body(p, T); arm(p, T, (35, 28), (40, 31), (30, 32), skin, 'glove')
        arm(p, T, (16, 27), (9, 20), (10, 12), skin, 'ball'); head(p, T, skin, hair, mouth='flat')
    return p.img()

def batter_back(f=1.0, team='own', skin=SKIN, hair=HAIRS['brown'], number='5'):
    T = TEAMS[team]; p = Pup(f)
    legs(p, T, 'wide'); body(p, T, back=True, number=number)
    arm(p, T, (17, 28), (22, 33), (26, 28), skin)
    arm(p, T, (34, 28), (40, 28), (40, 22), skin)
    head(p, T, skin, hair, face='back')
    bat(p, (41, 24), (54, 4))
    return p.img()

def sergeant(f=1.0):
    p = Pup(f, 64, 72)
    GREEN = (C("#6a7a44"), C("#485a2c")); COAT = (C("#7a8a50"), C("#56663a")); BEARD = (C("#5a5060"), C("#3a3040"))
    S = p
    # 足
    S.add(S.R(15, 44, 24, 54), (C("#4a5a34"), C("#344222")), band=1); S.add(S.R(30, 44, 39, 54), (C("#4a5a34"), C("#344222")), band=1)
    S.add(S.R(12, 55, 25, 60), SHOE, light=hl(SHOE[0])); S.add(S.R(29, 55, 42, 60), SHOE, light=hl(SHOE[0]))
    # 胴
    S.add(S.P([(12, 26), (42, 26), (41, 46), (13, 46)]), COAT, light=hl(COAT[0]))
    S.plain(S.R(26, 28, 27, 45), COAT[1])
    S.add(S.R(13, 42, 40, 44), (C("#5a3a1c"), C("#3a2410")), inner=0.5); S.plain(S.R(26, 42, 28, 44), C("#e8c860"))
    for k in range(3): S.plain(S.R(18, 32+k*4, 21, 33+k*4), C("#e8c860")); S.plain(S.R(33, 32+k*4, 36, 33+k*4), C("#e8c860"))   # 勲章の列
    # 腕（腰に手）
    S.add(S.L((12, 29), (5, 36), 7), COAT, band=1); S.add(S.L((5, 36), (13, 43), 6), COAT, band=1); S.add(S.E(10, 41, 15, 46), SKIN, band=1)
    S.add(S.L((42, 29), (49, 36), 7), COAT, band=1); S.add(S.L((49, 36), (41, 43), 6), COAT, band=1); S.add(S.E(39, 41, 44, 46), SKIN, band=1)
    # 頭（大きく、ひげ）
    hd = S.E(9, 3, 44, 30)
    S.add(hd, SKIN)
    S.add(S.R(9, 20, 44, 30), BEARD, clip=hd)                                  # ひげ
    S.plain(S.R(21, 24, 32, 25), SKIN[0]); S.plain(S.R(22, 26, 31, 26), C("#8a3030"))
    S.plain(S.R(15, 12, 22, 13), C("#3a3040")); S.plain(S.R(31, 12, 38, 13), C("#3a3040"))   # まゆ
    S.plain(S.R(31, 15, 33, 19), OUT); S.plain(S.R(31, 15, 31, 15), WHITE)               # 右目
    S.add(S.R(14, 14, 23, 20), (C("#2a2028"), C("#1a1420")), band=1)                  # 眼帯
    S.plain(S.L((9, 10), (22, 16), 1), C("#2a2028")); S.plain(S.L((23, 14), (44, 9), 1), C("#2a2028"))
    S.plain(S.R(36, 17, 38, 22), C("#d8888a"))                                      # 傷
    S.plain(S.R(25, 18, 28, 21), SKIN[1])
    # ヘルメット
    dome = S.E(6, 0, 47, 22) & {(x, y) for x in range(S.W) for y in range(S.H) if y <= S.s(10)}
    S.add(dome, GREEN, light=hl(GREEN[0])); S.add(S.R(4, 9, 49, 11), GREEN, inner=0.3)
    star(S, 26.5, 5, C("#ffe060"))
    return p.img()

if __name__ == '__main__':
    items = [hero(1.0), hero(1.0, pose='talk'), hero(1.0, pose='ready'), hero(1.0, pose='pitch'), batter_back(1.0),
             hero(1.0, 'opp'), sergeant(1.0)]
    wd = sum(i.width for i in items) + 6 * (len(items) + 1)
    sheet = Image.new('RGBA', (wd, 78), C("#78c8f0") + (255,))
    x = 6
    for it in items:
        sheet.alpha_composite(it, (x, 6)); x += it.width + 6
    small = [hero(0.5, pose='ready'), hero(0.5, 'opp', 'ready'), hero(0.5, 'opp', 'pitch'), batter_back(0.5), hero(0.7, 'opp', 'pitch')]
    sheet.convert('RGB').resize((sheet.width*4, sheet.height*4), Image.NEAREST).save('sd_sheet.png')
    s2 = Image.new('RGBA', (sum(i.width for i in small) + 6*(len(small)+1), 44), C("#58b048") + (255,)); x = 6
    for it in small: s2.alpha_composite(it, (x, 4)); x += it.width + 6
    s2.convert('RGB').resize((s2.width*6, s2.height*6), Image.NEAREST).save('sd_small.png')
    print(sheet.size, s2.size)
