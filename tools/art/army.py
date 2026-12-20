# 旧日本兵風の軍装の人物（自作）。人物の描き直し v1（パワポケ/GBA風）。
# 決まり: 頭は丸く大きい「おまんじゅう型」、胴は小さな樽型。手（丸いミトン）と靴は、胴から離して浮かせる。
#         通常は鼻も口も描かない。目は太い黒枠で囲み、表情は目・眉・口・汗・涙の記号で大きく切り替える。
#         輪郭は1ドットの極暗色1色。塗りはベース色＋影色（＋明るい色）の2〜3階調。泥汚れは描かない。
# 古い版は /home/claude/旧版/人物描き直し前_app/tools_art/ にある。
from chibi import *

C_ = C
RED = C_("#c8302a"); BLUE = C_("#3a64c8"); GOLD = C_("#f0cc3c"); GOLD2 = C_("#b8901c")
SKIN = (C_("#f8b890"), C_("#e08c68"), C_("#ffd4b4"))                 # 基本、影、明
SHOE = (C_("#6e4424"), C_("#4a2a14"), C_("#8c5c34"))
SOCK = (C_("#f4f4fc"), C_("#b4b4dc"))
BELT = (C_("#5a3414"), C_("#3c2008"))
GAUZE = C_("#f6f2e6"); GAUZE2 = C_("#c4bcaa")
WHITE = C_("#ffffff"); IRIS = C_("#54445a"); PINK = C_("#f09088"); GRAY = C_("#cfcad8")
BAG1 = C_("#c89498"); BAG2 = C_("#a06c78")                         # 目の下の隈（前回の版の色）
MOUTH = C_("#c83a3a"); TEETH = C_("#fff4e8")
TEAR = (C_("#a8e0ff"), C_("#58b0f0"))
SWEAT = TEAR
SPARK = TEETH
VISOR = (C_("#5a5030"), C_("#3e3820"), C_("#7d7452"))          # 帽子のひさし（前回の版の暗い茶色）

# 色調。cap=帽子の丸屋根（基本, 影, 明）、brim=帽子の帯、flap=後垂れ、shirt=上着、pants=ズボン
TONES = {
  'std':   dict(name="標準",
                cap=(C_("#8c7c3c"), C_("#675a28"), C_("#aa9a50")), brim=VISOR,
                flap=(C_("#8c7c3c"), C_("#675a28")),
                shirt=(C_("#807230"), C_("#5c5020"), C_("#9a8a40")), pants=(C_("#625424"), C_("#463a18"))),
  'light': dict(name="明るい黄土",
                cap=(C_("#bcaa6a"), C_("#8c7c46"), C_("#d2c488")), brim=VISOR,
                flap=(C_("#bcaa6a"), C_("#8c7c46")),
                shirt=(C_("#b09c58"), C_("#85743c"), C_("#c8b878")), pants=(C_("#8c7c44"), C_("#685a2c"))),
}

CX = 28            # 左右の中心（ドットの中心）。左右対称の部品は x と 56 - x で置く
W, H = 56, 64
FOOT_BOTTOM = 59   # 靴の輪郭の一番下の行


def mx(x):
    return 2 * CX - x


def mirror_mask(m):
    return {(mx(x), y) for (x, y) in m}


# ---- 目（左目の絵。幅9。右目は、顔の中心（CX）で左右反転して置く）。前回の版の絵に戻した ----
# 凡例: '#' 輪郭、'D' 点の黒目（輪郭と同じ色）、'W' 白目、'I' 黒目、'h' 光、'g' まぶたの影、'b' 'B' 隈
EYES = {
  # 基本。つり目で、白目の中に小さな黒い点（縦2ドット）。目の下に隈
  'base':  ["##.......", "#####....", "#W#####..", "#WWWW####", ".#WWWDW##", "..#WWDWW#", "...#WWW#.", "....###..",
            ".bbbbbbb.", "..BBBBB.."],
  # 固く閉じた「＞　＜」
  'kiai':  ["##.......", ".###.....", "..#####..", "....#####", "....#####", "..#####..", ".###.....", "##......."],
  # 驚き。真ん丸に見開き、黒目は小さな点
  'shock': ["..#####..", ".#WWWWW#.", "#WWWWWWW#", "#WWWIIWW#", "#WWWIIWW#", "#WWWWWWW#", ".#WWWWW#.", "..#####.."],
  # 男泣き。固く閉じてゆるむ「∪」。涙は別に描く
  'cry':   [".........", "##.....##", ".##...##.", "..#####..", ".........", ".........", ".........", "........."],
  # 他部隊。静かに開いた目。まぶたは細く、隈はなく、白目と黒目がはっきりしている
  'open':  ["...######", ".#gIIIIg#", "#WIhIIIW#", "#WIIIIIW#", ".#WIIIW#.", "..#####..", ".........", "........."],
}
EYES['smirk'] = EYES['base']                      # にやりは、基本の目に口を足す
EYE_LEGEND = {'#': OUT, 'D': OUT, 'W': WHITE, 'I': IRIS, 'h': WHITE, 'g': GRAY, 'b': BAG1, 'B': BAG2}
EYE_X = 16                     # 左目の左端（9ドット幅）。右目は x → 56 - x
EYE_Y = {k: 26 for k in ('base', 'smirk', 'kiai', 'shock', 'cry', 'open')}   # 目の一番上の行

# 眉（左目の左上を原点とした位置。右眉は左右反転）。眉は、まぶたと1行以上、帽子のひさしとも1行以上あける
BROWS = {
  'tsuri': [(1, -2), (2, -2), (3, -1), (4, -1), (5, 0)],              # つり目の傾きに沿う（内側が下がる）
  'angry': [(1, -3), (2, -3), (3, -3), (4, -2), (5, -2), (6, -2)],    # 外が高く、内側が下がる
  'high':  [(2, -3), (3, -3), (4, -3), (5, -3), (6, -3)],             # 持ち上げた眉
  'sad':   [(1, -2), (2, -2), (3, -3), (4, -3), (5, -3)],             # 外側が下がる困り眉
  'flat':  [(2, -2), (3, -2), (4, -2), (5, -2), (6, -2)],
}
BROW_OF = {'base': 'tsuri', 'smirk': 'tsuri', 'kiai': 'angry', 'shock': 'high', 'cry': 'sad', 'open': 'flat'}

# 口（9ドット幅の絵は、中心がCXになるよう置く。ey は目の一番上の行からの下がり）
MOUTHS = {
  'smirk': (8, ["......##.", "..####...", ".##......"], {'#': OUT}),                                      # 右の口角が上がる
  'shout': (8, [".#######.", "#WWWWWWW#", "#WTTTTTW#", ".#######."], {'#': OUT, 'W': TEETH, 'T': PINK}),  # 叫ぶ
  'oh':    (8, [".###.", "#WWW#", ".###."], {'#': OUT, 'W': WHITE}),                                      # 小さく開く
}
MOUTH_OF = {'smirk': 'smirk', 'kiai': 'shout', 'shock': 'oh'}


# ---- 頭（前回の版の形を、新しい体に載せた）。顔は丸みのあるホームベース型、帽子は平らな上の丸屋根と、暗い茶色のひさし、細い後垂れ ----
HX0, HX1, HY0, HY1, CUT = 10, 46, 4, 37, 16      # 頭の左右・上下の端と、帽子のふちの行（左右は CX を中心に対称）


def plate_mask(x0, x1, y0, y1, rt=7, rb=11):
    """丸みのあるホームベース型。上の角の半径 rt、下の角の半径 rb。"""
    m = set()
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            ok = True
            for (cx, cy, r, region) in (
                (x0 + rt, y0 + rt, rt, x < x0 + rt and y < y0 + rt),
                (x1 + 1 - rt, y0 + rt, rt, x >= x1 + 1 - rt and y < y0 + rt),
                (x0 + rb, y1 + 1 - rb, rb, x < x0 + rb and y >= y1 + 1 - rb),
                (x1 + 1 - rb, y1 + 1 - rb, rb, x >= x1 + 1 - rb and y >= y1 + 1 - rb)):
                if region and (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 > r * r:
                    ok = False
            if ok:
                m.add((x, y))
    return m


def face_mask():
    return plate_mask(HX0, HX1, HY0, HY1)


def flap_masks():
    left = poly([(HX0 - 3, CUT), (HX0 + 1, CUT), (HX0 + 2, CUT + 15), (HX0 - 4, CUT + 15)])
    return left, mirror_mask(left)


def dome_mask():
    return superellipse(CX, 16, 19.5, 15, 2.0, ymin=HY0, ymax=CUT)


def visor_mask():
    return superellipse(CX, 20, 15.5, 5, 2.0, ymin=CUT + 1, ymax=CUT + 4)


def star(g):
    rows = ["...#...", "..###..", "#######", ".#####.", "..#.#..", ".#...#."]
    g.bitmap(rows, CX - 3, 8, {'#': GOLD})


def trunk(T, mood, trim):
    g = Group()
    # 胴: 肩、上着、ズボン、革帯。下半分は丸い樽型
    g.part(rect(18, 36, 38, 41) | rect(19, 34, 37, 36), T['shirt'][0], T['shirt'][1], T['shirt'][2])      # 肩
    body = superellipse(CX, 40.5, 9.6, 8.4, 3.0, ymin=34, ymax=48)
    g.part(body, T['shirt'][0], T['shirt'][1], T['shirt'][2])
    pants = {(x, y) for (x, y) in body if y >= 47}
    g.part(pants, T['pants'][0], T['pants'][1], line=None)
    belt = {(x, y) for (x, y) in body if 45 <= y <= 46}
    g.part(belt, BELT[0], BELT[1], line=None)
    g.plain([(CX - 1, 45), (CX, 45), (CX + 1, 45), (CX - 1, 46), (CX, 46), (CX + 1, 46)], GOLD)             # 革帯の留め金
    g.plain([(CX, y) for y in (39, 42)], GOLD)                                                                # 釦
    g.plain([(CX, y) for y in (38, 40, 41, 43, 44)], T['shirt'][1])                                        # 前合わせ
    for (x0, x1) in ((21, 25), (31, 35)):                                                                     # 胸のポケットのふた
        g.plain([(x, 40) for x in range(x0, x1 + 1)], T['shirt'][1])
    g.part(rect(23, 37, 25, 38), trim, None, line=None); g.part(rect(31, 37, 33, 38), trim, None, line=None)  # 襟章
    g.plain([(24, 37), (32, 37)], GOLD)
    # 頭（前回の版の形）: 顔 → もみあげ → 後垂れ → 帽子の丸屋根と帯 → ひさし → 星 → 目と眉と口
    g.part(face_mask(), SKIN[0], SKIN[1], None)
    for x in (HX0 + 2, HX0 + 3, mx(HX0 + 2), mx(HX0 + 3)):                                                    # もみあげ（髪）
        g.plain([(x, y) for y in range(CUT + 3, CUT + 10)], OUT)
    for m in flap_masks():
        g.part(m, T['flap'][0], T['flap'][1])
    for x in (HX0 - 2, mx(HX0 - 2)):                                                                          # 後垂れの折り目（影の色で1本）
        g.plain([(x, y) for y in range(CUT + 5, CUT + 14)], T['flap'][1])
    dome = dome_mask()
    g.part(dome, T['cap'][0], T['cap'][1], T['cap'][2])
    g.plain([(x, y) for (x, y) in dome if y in (CUT - 1, CUT) and (x, y) in g.p and g.p[(x, y)] != OUT], T['cap'][1])   # 帽子の帯
    g.part(visor_mask(), T['brim'][0], T['brim'][1], VISOR[2])                                                # ひさし（暗い茶色）
    star(g)
    face_parts(g, mood)
    return g


def face_parts(g, mood):
    kind = mood if mood in EYES else 'base'
    ey = EYE_Y[kind]
    for r, row in enumerate(EYES[kind]):                                   # 目（左右対称）
        for c, ch in enumerate(row):
            if ch != '.':
                g.p[(EYE_X + c, ey + r)] = EYE_LEGEND[ch]
                g.p[(mx(EYE_X + c), ey + r)] = EYE_LEGEND[ch]
    for (dx, dy) in BROWS[BROW_OF[kind]]:                                  # 眉
        g.p[(EYE_X + dx, ey + dy)] = OUT; g.p[(mx(EYE_X + dx), ey + dy)] = OUT
    if kind in MOUTH_OF:                                                   # 口
        dy, rows, legend = MOUTHS[MOUTH_OF[kind]]
        w = len(rows[0]); g.bitmap(rows, CX - w // 2, ey + dy, legend)
    if kind == 'cry':                                                      # 涙（目の下から、ほおへ流れる筋）
        for tx, side in ((EYE_X + 3, -1), (mx(EYE_X + 3), 1)):
            for y in range(ey + 3, ey + 10):
                g.p[(tx, y)] = TEAR[1]; g.p[(tx + side, y)] = TEAR[0]


def plaster(g):
    for y in range(31, 34):
        for x in range(12, 17):
            g.p[(x, y)] = GAUZE
    for k in range(3):
        g.p[(13 + k, 31 + k)] = GAUZE2; g.p[(15 - k, 31 + k)] = GAUZE2


def hand(cx, cy):
    g = Group()
    g.part(superellipse(cx, cy, 4.6, 4.6, 2.2), SKIN[0], SKIN[1], SKIN[2])
    return g


def shoe(left):
    g = Group()
    sock = rect(21, 52, 25, 54) if left else rect(31, 52, 35, 54)
    g.part(sock, SOCK[0], SOCK[1])
    body = superellipse(18.5, 56, 7.2, 3.0, 2.0, ymin=54, ymax=58) if left else superellipse(37.5, 56, 7.2, 3.0, 2.0, ymin=54, ymax=58)
    g.part(body, SHOE[0], SHOE[1], SHOE[2])
    return g


def soldier(tone='std', mood='base', trim=RED, pose='down', plasters=True, fx=True):
    """正面の人物（主人公の表情と他部隊の兵）。mood: base, smirk, kiai, shock, cry, open。pose: down（手を下げる）, up（手を上げる）。"""
    T = TONES[tone]
    g = trunk(T, mood, trim)
    if plasters:
        plaster(g)
    cy = 45 if pose == 'down' else 43
    hands = [hand(10, cy), hand(mx(10), cy)]
    shoes = [shoe(True), shoe(False)]
    extra = []
    if fx and mood == 'shock':                                         # 汗の粒（輪郭つきの小さな効果。頭の右上）
        drop = [".#.", "#o#", "#o#", ".#."]
        extra.append({(50 + c, 22 + r): (OUT if v == '#' else SWEAT[1]) for r, row in enumerate(drop) for c, v in enumerate(row) if v != '.'})
    return render([g, *hands, *shoes], W, H, extra)



WOOD = (C_("#d8b070"), C_("#a07840"))
PACK = (C_("#7a6a3c"), C_("#574a28"))
BLANKET = (C_("#b8a878"), C_("#8e8058"))


# ---- 打者（後ろ姿）。構え（ready）と振り（swing）。手とバットは胴から離れた1つの塊、靴は別の塊 ----
def batter(tone='std', pose='ready', trim=RED):
    T = TONES[tone]
    g = Group()
    # 頭の後ろ: 丸屋根、帽子の帯、後垂れ（首を覆う布。裾に部隊色の帯）
    g.part(superellipse(CX, 13, 13.6, 11.4, 2.2, ymax=12), T['cap'][0], T['cap'][1], T['cap'][2])
    g.plain([(CX, y) for y in range(4, 12)], T['cap'][1])                                                   # 後ろの縫い目
    g.part(superellipse(CX, 13.5, 14.6, 1.8, 4.0, ymin=12, ymax=14), T['brim'][0], T['brim'][1], None)           # 帽子の帯
    flap = poly([(15, 15), (41, 15), (42, 25), (14, 25)])
    g.part(flap, T['flap'][0], T['flap'][1])
    for x in (20, 25, 31, 36):
        g.plain([(x, y) for y in range(17, 24)], T['flap'][1])                                              # ひだ
    g.part(rect(15, 24, 41, 25), trim, None, line=None)                                                     # 裾の部隊色の帯
    # 胴: 背嚢と毛布の巻き。下は丸い樽型
    body = superellipse(CX, 33, 9.6, 6.6, 3.0, ymin=26, ymax=38)
    g.part(body, T['shirt'][0], T['shirt'][1], T['shirt'][2])
    g.part(rect(21, 27, 35, 30), BLANKET[0], BLANKET[1], line=None)
    g.part(rect(22, 31, 34, 36), PACK[0], PACK[1], line=None)
    g.plain([(24, y) for y in range(31, 37)] + [(32, y) for y in range(31, 37)], PACK[1])
    pants = {(x, y) for (x, y) in body if y >= 37}
    g.part(pants, T['pants'][0], T['pants'][1], line=None)
    # 手とバット（胴から離した1つの塊）
    bat = Group()
    if pose == 'ready':
        bat.part(thick_line((47, 36), (59, 9), 4), WOOD[0], WOOD[1])
        h = [(46, 32), (50, 26)]
    else:
        bat.part(thick_line((48, 33), (73, 27), 4), WOOD[0], WOOD[1])
        h = [(46, 33), (53, 31)]
    for (hx, hy) in h:
        bat.part(superellipse(hx, hy, 3.4, 3.4, 2.2), SKIN[0], SKIN[1], SKIN[2])
    extra = []
    if pose == 'swing':                                               # 振りの軌跡（輪郭なしの白い線）
        extra.append({(x + d, y + d // 2): WHITE for (x, y) in [(60, 15), (65, 18), (69, 21)] for d in range(4)})
    shoes = []
    for (cx_) in (CX - 9, CX + 9):
        sg = Group()
        sg.part(superellipse(cx_, 44, 6.4, 2.9, 2.0, ymin=42, ymax=46), SHOE[0], SHOE[1], SHOE[2])
        shoes.append(sg)
    return render([g, bat, *shoes], 80, 64, extra)


# ---- 投手（正面の小さな絵）。構えと投げ終わり。投げ終わりは、頭だけ1ドット前に下がる ----
def pitcher(tone='std', pose='ready', trim=RED):
    T = TONES[tone]
    c = 20
    dy = 1 if pose == 'throw' else 0                                 # 頭の下がり
    g = Group()
    fl = poly([(10, 10 + dy), (13, 10 + dy), (12, 15 + dy), (8, 15 + dy)])
    for m in (fl, {(40 - x, y) for (x, y) in fl}):
        g.part(m, T['flap'][0], T['flap'][1])
    body = superellipse(c, 19, 5.4, 4.0, 3.0, ymin=16, ymax=22)
    g.part(body, T['shirt'][0], T['shirt'][1], T['shirt'][2])
    g.part({(x, y) for (x, y) in body if y >= 21}, T['pants'][0], T['pants'][1], line=None)
    g.plain([(x, 20) for x in range(c - 4, c + 5)], BELT[0])
    g.plain([(c, y) for y in (17, 18)], T['shirt'][1])
    g.plain([(c - 3, 17), (c + 3, 17)], trim)                                                                # 襟章
    face = superellipse(c, 11 + dy, 8.2, 6.4, 3.0, ymin=11 + dy, ymax=16 + dy)
    g.part(face, SKIN[0], SKIN[1], None)
    for ex in (c - 5, c + 4):                                                                              # 目（まぶた1行と、黒目2行）
        g.plain([(ex, 12 + dy), (ex + 1, 12 + dy)], OUT)
        g.plain([(ex, 13 + dy), (ex + 1, 13 + dy), (ex, 14 + dy), (ex + 1, 14 + dy)], IRIS)
    g.plain([(c - 5, 13 + dy), (c + 4, 13 + dy)], WHITE)
    g.part(superellipse(c, 8 + dy, 9.4, 7.0, 2.4, ymax=6 + dy), T['cap'][0], T['cap'][1], T['cap'][2])
    g.part(superellipse(c, 8 + dy, 10.0, 1.9, 4.0, ymin=7 + dy, ymax=10 + dy), T['brim'][0], T['brim'][1], None)
    g.plain([(c, 3 + dy), (c - 1, 4 + dy), (c, 4 + dy), (c + 1, 4 + dy), (c, 5 + dy)], GOLD)
    hs = [(6, 21), (34, 21)] if pose == 'ready' else [(3, 8), (34, 22)]
    hands = []
    for (hx, hy) in hs:
        hg = Group(); hg.part(superellipse(hx, hy, 2.9, 2.9, 2.2), SKIN[0], SKIN[1], SKIN[2]); hands.append(hg)
    shoes = []
    for cx_ in (c - 5, c + 5):
        sg = Group(); sg.part(superellipse(cx_, 27, 3.3, 2.0, 2.0, ymin=26, ymax=28), SHOE[0], SHOE[1], SHOE[2]); shoes.append(sg)
    return render([g, *hands, *shoes], 40, 40)
