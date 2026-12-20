# 新しい顔の描き方（段階3b）。参考画像に合わせて、鼻と口は描かず、目を大きく、眉と隈で表情を作る。
# 輪郭は丸みのあるホームベース型（上の角は小さく丸く、下の角は大きく丸い）。
from px import C, dark, mix

OUT = C("#1a1420")
WHITE = C("#ffffff")
IRIS = C("#54445a")           # 黒目（輪郭より少し明るく、輪郭と混ざらない）
IRIS2 = C("#8a7a94")          # 黒目の下の明るい部分（立体感）
GRAY = C("#cfcad8")           # まぶたの影が落ちた白目
BAG1 = C("#c89498"); BAG2 = C("#a06c78")      # 目の隈（主人公）
BROW = C("#2a1c1c")
TEAR1 = C("#a8e0ff"); TEAR2 = C("#58b8f8")
SWEAT = C("#58b8f8")
PINK = C("#f09088")

LEGEND = {'D': OUT, '#': OUT, 'W': WHITE, 'I': IRIS, 'i': IRIS2, 'g': GRAY, 'h': WHITE, 'b': BAG1, 'B': BAG2, 't': TEAR1, 'T': TEAR2, 'P': PINK}

# 目の絵（左目。左の端が目じりで、右の端が目がしら）。右目は左右を反転して使う。9ドット幅。
EYES = {
  # 基本の半目。上まぶたが太く、外側が下がる。黒目が大きく、下に隈。
  'hanme': ["...######",
            ".########",
            "#gIIIIIg#",
            "#WIhIIIW#",
            "#WIIIiIW#",
            ".#######.",
            ".bbbbbbb.",
            "..BBBBB.."],
  # ニヒル。まぶたがさらに下がって細く、下まぶたが持ち上がる。
  'smirk': ["..#######",
            "#########",
            "#WIIIIIW#",
            "#WIhIIiW#",
            ".#######.",
            ".bbbbbbb.",
            "..BBBBB..",
            "........."],
  # 気合。かたく閉じた「＞　＜」。
  'kiai': ["##.......",
           ".###.....",
           "..#####..",
           "....#####",
           "....#####",
           "..#####..",
           ".###.....",
           "##......."],
  # 衝撃。真ん丸に見開き、黒目は小さな点。
  'shock': ["..#####..",
            ".#WWWWW#.",
            "#WWWWWWW#",
            "#WWWIIWW#",
            "#WWWIIWW#",
            "#WWWWWWW#",
            ".#WWWWW#.",
            "..#####.."],
  # 男泣き。固く閉じてゆるむ「∪」。涙は別に描く。
  'cry': [".........",
          "##.....##",
          ".##...##.",
          "..#####..",
          ".........",
          ".........",
          ".........",
          "........."],
  # 他部隊の普通の目。まぶたは細く、隈はなく、白目と黒目がはっきりしている。
  'open': ["...######",
           ".#gIIIIg#",
           "#WIhIIIW#",
           "#WIIIIIW#",
           ".#WIIIW#.",
           "..#####..",
           ".........",
           "........."],
}

# 眉（左目の左上を原点とした位置。右目は反転）。外側が下がる「困り眉」が基本。
# 眉は短く、1本ずつ離す。左右の眉の間は10ドット以上、まぶたとは1行以上、帽子のひさしとも1行以上あける。
BROWS = {
  'worry': [(1, -2), (2, -2), (3, -3), (4, -3), (5, -3)],            # 外側が下がる困り眉
  'flat': [(2, -2), (3, -2), (4, -2), (5, -2), (6, -2)],
  'angry': [(1, -3), (2, -3), (3, -3), (4, -2), (5, -2), (6, -2)],    # 外が高く、内側が下がる
  'high': [(2, -3), (3, -3), (4, -3), (5, -3), (6, -3)],              # 持ち上げた眉（まっすぐ高い位置）
  'arch': [(1, -2), (2, -3), (3, -3), (4, -3), (5, -2)],              # 弧を描く眉（軽い、驚き気味）
  'sad': [(1, -2), (2, -2), (3, -3), (4, -3), (5, -3)],
  'tsuri': [(1, -2), (2, -2), (3, -1), (4, -1), (5, 0)],              # つり目の傾きに沿う（内側が下がる）。まぶたとの間は1行あける
}
BROW_OF = {'hanme': 'worry', 'smirk': ('flat', 'high'), 'kiai': 'angry', 'shock': 'high', 'cry': 'sad', 'open': 'flat'}

EYE_W = 9
LEFT_X = 15              # 左目の左端
RIGHT_X = 32             # 右目の左端（右目は反転して描く）。左右は x = 55 - x の関係


def plate_mask(x0, x1, y0, y1, rt=7, rb=11):
    """丸みのあるホームベース型。上の角の半径 rt、下の角の半径 rb。"""
    m = set()
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            inside = True
            for (cx, cy, r, region) in (
                (x0 + rt, y0 + rt, rt, x < x0 + rt and y < y0 + rt),
                (x1 + 1 - rt, y0 + rt, rt, x >= x1 + 1 - rt and y < y0 + rt),
                (x0 + rb, y1 + 1 - rb, rb, x < x0 + rb and y >= y1 + 1 - rb),
                (x1 + 1 - rb, y1 + 1 - rb, rb, x >= x1 + 1 - rb and y >= y1 + 1 - rb)):
                if region and (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 > r * r:
                    inside = False
            if inside:
                m.add((x, y))
    return m


def put_eyes(S, kind, ey, bags=True, brow=None):
    """目と眉を描く。ey は目の一番上の行。鼻と口は描かない。"""
    bm = EYES[kind]
    for (xs, mirror) in ((LEFT_X, False), (RIGHT_X, True)):
        for r, row in enumerate(bm):
            for c, ch in enumerate(row):
                if ch == '.':
                    continue
                if ch in 'bB' and not bags:
                    continue
                x = xs + (EYE_W - 1 - c if mirror else c)
                S.p[(x, ey + r)] = LEGEND[ch]
        bk = brow or BROW_OF[kind]
        if isinstance(bk, tuple): bk = bk[1 if mirror else 0]
        for (dx, dy) in BROWS[bk]:
            x = xs + (EYE_W - 1 - dx if mirror else dx)
            S.p[(x, ey + dy)] = BROW
    if kind == 'cry':
        for (xs, mirror) in ((LEFT_X, False), (RIGHT_X, True)):
            tx = xs + (EYE_W - 1 - 3 if mirror else 3)                 # 涙の筋: 目の下からほおへ流れる
            for k in range(3, 10):
                S.p[(tx, ey + k)] = TEAR2
                S.p[(tx + (1 if mirror else -1), ey + k)] = TEAR1


def sweat_drop(S, x, y):
    for r, row in enumerate([".#.", "#o#", "#o#", ".#."]):
        for c, v in enumerate(row):
            if v != '.':
                S.p[(x + c, y + r)] = OUT if v == '#' else SWEAT


# ---- 主人公の基本の顔の案（軽薄な男の目）。左目・右目を別々に指定する（反転しない）。----
# 凡例: '#' 輪郭、'W' 白目、'I' 黒目、'i' 黒目の明るい部分、'h' ハイライト、'g' まぶたの影、'b' 'B' 隈
def _mir(bm):
    return [row[::-1] for row in bm]

_DROOP = ["......###",
          "..#######",
          "##gIIIIg#",
          "#WIhIIIW#",
          "#WIIIiIW#",
          ".#######.",
          ".bbbbbbb.",
          "..BBBBB.."]
# 外側（左目の左）が下がる垂れ目。黒目はやや上。
# 流し目: 黒目を同じ向きに寄せる（左目も右目も、画面の右を見る）
_GLANCE_L = ["...######",
             ".########",
             "#gIIIIIg#",
             "#WWIIIIW#",
             "#WWIIiIW#",
             ".#######.",
             ".bbbbbbb.",
             "..BBBBB.."]
_GLANCE_R = ["...######",
             ".########",
             "#gIIIIIg#",
             "#WWWIIIW#",
             "#WWWIIiW#",
             ".#######.",
             ".bbbbbbb.",
             "..BBBBB.."]
# 目を閉じた笑い（上に凸の弧）
_ARC = ["..#####..",
        ".##...##.",
        "##.....##",
        ".........",
        ".........",
        ".........",
        ".........",
        "........."]
# 半目（まぶたが平ら）で黒目が小さい。ひそかに企んでいる目
_SLY = ["#########",
        "#########",
        "#WWWWWWW#",
        "#WWIIWWW#",
        ".#######.",
        ".bbbbbbb.",
        "..BBBBB..",
        "........."]
# とろけ目: 垂れ目に、まつ毛の跳ね上げと、2つのハイライト
_MELT = ["#.....###",
         "..#######",
         "##gIIIIg#",
         "#WIhIhIW#",
         "#WIIIiIW#",
         ".#######.",
         "..bbbbb..",
         "........."]

# ---- つり目・点の黒目（ユーザー指定）。外側（左目の左）が高く、内側が低い。白目の中に小さな黒い点。8行の目＋2行の隈 ----
# 凡例: '#' 輪郭とまぶた、'W' 白目、'D' 点の黒目（輪郭と同じ黒）、'b' 'B' 隈
_TSURI_BASE = ["##.......",
               "#####....",
               "#W#####..",
               "#WWWW####",
               ".#WWWWW##",
               "..#WWWWW#",
               "...#WWW#.",
               "....###..",
               ".bbbbbbb.",
               "..BBBBB.."]


def _tsuri(dots):
    """白目の上に、点の黒目 dots（(列, 行) の集まり）を置いた目を作る。"""
    rows = [list(r) for r in _TSURI_BASE]
    for (c, r) in dots:
        assert rows[r][c] == 'W', f'点は白目の上に置く: {(c, r)}'
        rows[r][c] = 'D'
    return [''.join(r) for r in rows]


_TSURI = _tsuri({(4, 4), (5, 4), (4, 5), (5, 5)})        # 基本: 2×2の点
_TSURI_S = _tsuri({(5, 4), (5, 5)})                      # 点が小さい（縦長の1×2）
_TSURI_N = _tsuri({(5, 4), (6, 4), (5, 5), (6, 5)})      # 点が内側（目がしら）寄り
_TSURI_G = _tsuri({(3, 4), (4, 4), (3, 5), (4, 5)})      # 点が外側（目じり）寄り

PATTERNS = {
  # 名前: (左目, 右目, 眉(左, 右), 口, 隈を描くか)
  'tare':   (_DROOP, _mir(_DROOP), ('worry', 'worry'), None, True),            # 1 垂れ目の半目
  'nagashi': (_GLANCE_L, _GLANCE_R, ('flat', 'high'), None, True),             # 2 流し目（片眉を上げる）
  'wink':   (_SLY, _ARC, ('high', 'arch'), 'grin', False),                     # 3 ウインク（口あり）
  'nikoniko': (_ARC, _mir(_ARC), ('arch', 'arch'), 'grin', False),             # 4 にやけ目（口あり）
  'sly':    (_SLY, _mir(_SLY), ('flat', 'high'), None, True),                  # 5 片眉上げの半目
  'melt':   (_MELT, _mir(_MELT), ('worry', 'worry'), None, False),             # 6 とろけ目
  # つり目・点目（ユーザー指定）
  'tsuri':   (_TSURI, _mir(_TSURI), ('tsuri', 'tsuri'), None, True),            # 7 つり目・点目（2×2の点）
  'tsuri_s': (_TSURI_S, _mir(_TSURI_S), ('tsuri', 'tsuri'), None, True),        # 8 点が小さい（ユーザーが選んだ主人公の基本）
  'tsuri_n': (_TSURI_N, _mir(_TSURI_N), ('tsuri', 'tsuri'), None, True),        # 9 点が内側寄り（にらむ）
  'tsuri_g': (_TSURI_G, _mir(_TSURI_G), ('tsuri', 'tsuri'), None, True),        # 10 点が外側寄り（横目）
  'tsuri_smirk': (_TSURI_S, _mir(_TSURI_S), ('tsuri', 'tsuri'), 'smirk', True), # 8 に口（にやり）を足した、にやけ顔
}

# 口（口があるとわかりやすいときだけ使う）。位置は、顔の中心の x と、目の最上段 ey から決める。
MOUTHS = {
  # にやり: 右の口角が上がる斜めの口
  'grin':   ["......##.",
             ".######..",
             "#........"],
  'smirk':  ["......##.",
             "..####...",
             ".##......"],
  'shout':  [".#######.",
             "#WWWWWWW#",
             "#WTTTTTW#",
             ".#######."],     # 叫ぶ（気合）
  'oh':     [".###.",
             "#WWW#",
             ".###."],         # 小さく開く（衝撃）
}


def put_mouth(S, kind, ey, cx=27):
    rows = MOUTHS[kind]
    w = len(rows[0]); x0 = cx - w // 2; y0 = ey + 8
    for r, row in enumerate(rows):
        for c, ch in enumerate(row):
            if ch == '.':
                continue
            S.p[(x0 + c, y0 + r)] = {'#': OUT, 'W': WHITE, 'T': PINK}[ch]


def put_face(S, kind, ey, bags=True, brow=None):
    """kind が PATTERNS の名前なら、軽薄な目の案。そうでなければ従来の目（put_eyes）。"""
    if kind not in PATTERNS:
        put_eyes(S, kind, ey, bags, brow)
        if kind == 'smirk': put_mouth(S, 'smirk', ey)
        elif kind == 'kiai': put_mouth(S, 'shout', ey)
        elif kind == 'shock': put_mouth(S, 'oh', ey)
        return
    L, R, (bl, br), mouth, has_bags = PATTERNS[kind]
    for (xs, bm, bk, mirror) in ((LEFT_X, L, bl, False), (RIGHT_X, R, br, True)):
        for r, row in enumerate(bm):
            for c, ch in enumerate(row):
                if ch == '.':
                    continue
                if ch in 'bB' and not (bags and has_bags):
                    continue
                S.p[(xs + c, ey + r)] = LEGEND[ch]
        for (dx, dy) in BROWS[bk]:
            x = xs + (EYE_W - 1 - dx if mirror else dx)
            S.p[(x, ey + dy)] = BROW
    if mouth:
        put_mouth(S, mouth, ey)
