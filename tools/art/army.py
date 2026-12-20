# 旧日本兵風の軍装の人物（自作）。段階3bで描き直し: 参考画像（自作）に合わせ、
# 2頭身のちびキャラ、丸いミトン手、丸みのあるホームベース型の顔、大きな目、鼻と口は描かない。夏帽だけ。
# 表情は目と眉だけで変える（faceb.py）。旧い版は 旧版/段階3b前_tools_art/ にある。
import math
from sd2 import *
import faceb as FB

RED = C("#c02828"); BRASS = C("#e8c860"); GOLD = C("#f0cc3c")
VISOR = (C("#5a5030"), C("#3e3820"))
BOOT = (C("#5a3a20"), C("#3a2412")); LEATH = (C("#7a4e28"), C("#4e3018")); CANVAS = (C("#cfc496"), C("#a0956a"))
PACK = (C("#7a6a3c"), C("#574a28")); BLANKET = (C("#b8a878"), C("#8e8058"))
WOOD = (C("#d8b070"), C("#a07840"))
BLACK = HAIRS['black']
DIRT = C("#8a6a48"); DIRT2 = C("#a88a62"); GAUZE = C("#f4f0e4"); GAUZE2 = C("#c8c0b0")

# 人物の寸法（頭の幅 hw と高さ hh、胴の幅 bw と高さ th、脚の高さ lh）
ST = dict(hw=38, hh=34, bw=18, th=11, lh=6, lw=6)
# 打者（後ろ姿）は、場面の中で小さく見えるように、寸法を変えて描く（縮小はしない）
ST_BAT = dict(hw=30, hh=26, bw=14, th=9, lh=5, lw=5)

TONES = {
  'std':   dict(name="標準", cloth=(C("#8a7a48"), C("#605229")), pants=(C("#7a6c40"), C("#564a28")), wrap=(C("#988a58"), C("#6c6038"))),
  'light': dict(name="明るい黄土", cloth=(C("#b8a566"), C("#887842")), pants=(C("#a89658"), C("#7a6c3a")), wrap=(C("#c8ba80"), C("#978a58"))),
}
def kit(tone='std', trim=RED):
    t = TONES[tone]
    return dict(cap=t['cloth'], shirt=t['cloth'], pants=t['pants'], sock=t['wrap'], trim=trim, star=GOLD)

def hl2(c): return mix(c, WHITE, 0.25)
def rows(S, ymin=None, ymax=None):
    return {(x, y) for x in range(S.W) for y in range(S.H) if (ymin is None or y >= ymin) and (ymax is None or y <= ymax)}

def geo(st):
    hw, hh = st['hw'], st['hh']; x0 = CX - hw // 2
    return x0, x0 + hw - 1, 4, 4 + hh - 1, hh, 4 + int(hh * 0.38)

def head_mask(st):
    x0, x1, y0, y1, hh, cut = geo(st)
    return FB.plate_mask(x0, x1, y0, y1)

def hat_front(S, T, st):
    x0, x1, y0, y1, hh, cut = geo(st); cap = T['cap']; fl = 15
    # 後垂れ（首を覆う布）。頭の横に垂れる
    S.add(S.P([(x0 - 3, cut), (x0 + 1, cut), (x0 + 2, cut + fl), (x0 - 4, cut + fl)]), cap, band=1)
    S.add(S.P([(x1 - 1, cut), (x1 + 3, cut), (x1 + 4, cut + fl), (x1 - 2, cut + fl)]), cap, band=1)
    S.plain(S.R(x0 - 2, cut + 5, x0 - 2, cut + fl - 2), cap[1]); S.plain(S.R(x1 + 2, cut + 5, x1 + 2, cut + fl - 2), cap[1])
    dome = S.E(x0 - 1, y0 - 3, x1 + 1, y0 + int(hh * 0.78)) & rows(S, y0, cut)
    S.add(dome, cap, light=hl2(cap[0]))
    S.plain(dome & rows(S, cut - 1, cut), dark(cap[0], 0.82))                                  # 帽子の帯
    S.add(S.E(x0 + 3, cut - 1, x1 - 3, cut + 8) & rows(S, cut + 1, cut + 4), VISOR, light=hl2(VISOR[0]), band=1)   # ひさし
    star(S, CX - 0.5, cut - 5, T['star'])

def dirt(S, st, n=4):
    x0, x1, y0, y1, hh, cut = geo(st)
    spots = [(x1 - 9, y1 - 7, 4, 2, DIRT), (x1 - 6, y1 - 9, 3, 2, DIRT2), (x1 - 15, y1 - 6, 2, 2, DIRT2), (x1 - 12, y1 - 3, 2, 1, DIRT)]
    for (x, y, w, h, c) in spots[:n]:
        for xx in range(x, x + w):
            for yy in range(y, y + h):
                if (xx, yy) in S.p and S.p[(xx, yy)] in (SKIN[0], SKIN[1]): S.p[(xx, yy)] = c

def plaster(S, st):
    x0, x1, y0, y1, hh, cut = geo(st); x = x0 + 3; y = y1 - 6          # 左のほお。目の下の隈より下
    for yy in range(y, y + 3):
        for xx in range(x, x + 5): S.p[(xx, yy)] = GAUZE
    for k in range(3):
        S.p[(x + 1 + k, y + k)] = GAUZE2; S.p[(x + 3 - k, y + k)] = GAUZE2

def head3(S, st, T, eyes='hanme', extras=(), bags=True):
    x0, x1, y0, y1, hh, cut = geo(st)
    hd = head_mask(st); S.add(hd, SKIN)
    ey_ = y0 + int(hh * 0.55)
    S.add(S.R(x0 - 1, ey_, x0 + 1, ey_ + 3), SKIN, band=1); S.add(S.R(x1 - 1, ey_, x1 + 1, ey_ + 3), SKIN, band=1)
    S.add(S.R(x0 + 2, cut + 3, x0 + 3, cut + 9), BLACK, band=1, clip=hd); S.add(S.R(x1 - 3, cut + 3, x1 - 2, cut + 9), BLACK, band=1, clip=hd)
    hat_front(S, T, st)
    FB.put_face(S, eyes, cut + 10, bags)
    for e in extras:
        if e == 'dirt': dirt(S, st)
        elif e == 'plaster': plaster(S, st)
        elif e == 'sweat': FB.sweat_drop(S, x1 - 4, cut + 6)

def head_back(S, st, T):
    x0, x1, y0, y1, hh, cut = geo(st); cap = T['cap']
    hd = head_mask(st); S.add(hd, BLACK)
    c2 = y0 + int(hh * 0.50)
    S.add(S.E(x0 - 1, y0 - 3, x1 + 1, y0 + int(hh * 0.9)) & rows(S, y0, c2), cap, light=hl2(cap[0]))
    S.plain(S.R(CX - 1, y0, CX, c2 - 2), cap[1])                                           # 後ろの縫い目
    fl = int(hh * 0.30)
    S.add(S.P([(x0 + 1, c2), (x1 - 1, c2), (x1, c2 + fl), (x0, c2 + fl)]), cap, band=1)   # 後垂れ
    for k in range(x0 + 5, x1 - 3, 5): S.plain(S.R(k, c2 + 2, k, c2 + fl - 3), cap[1])
    S.plain(S.R(x0 + 1, c2 + fl - 2, x1 - 2, c2 + fl - 1), T['trim'])                      # 裾の部隊色の帯

def body3(S, st, T, back=False):
    bw, th = st['bw'], st['th']; yt = 4 + st['hh'] - 3
    tor = S.E(CX - bw // 2, yt - 2, CX + bw // 2 - 1, yt + th)
    S.add(tor, T['shirt'], light=hl2(T['shirt'][0]))
    if not back:
        S.plain(S.R(CX - 7, yt + 3, CX - 4, yt + 4), T['trim']); S.plain(S.R(CX + 3, yt + 3, CX + 6, yt + 4), T['trim'])        # 襟章
        S.plain(S.R(CX - 6, yt + 3, CX - 6, yt + 3), GOLD); S.plain(S.R(CX + 5, yt + 3, CX + 5, yt + 3), GOLD)
        S.plain(S.R(CX - 1, yt + 5, CX, yt + th - 3), T['shirt'][1])                                                    # 前合わせ
        for k in (6, 8): S.plain(S.R(CX, yt + k, CX, yt + k), BRASS)                                                   # ボタン
        S.plain(S.R(CX - 6, yt + 5, CX - 3, yt + 5), T['shirt'][1]); S.plain(S.R(CX + 2, yt + 5, CX + 5, yt + 5), T['shirt'][1])  # ポケットのふた
    S.add(S.R(CX - bw // 2 + 1, yt + th - 1, CX + bw // 2 - 2, yt + th), LEATH, inner=0.5)                              # 革帯
    if not back: S.plain(S.R(CX - 1, yt + th - 1, CX, yt + th), BRASS)
    else:
        hb = bw // 2
        S.add(S.R(CX - hb, yt + 2, CX + hb - 1, yt + 4), BLANKET, light=hl2(BLANKET[0]))                                 # 毛布の巻き
        S.add(S.R(CX - hb + 1, yt + 5, CX + hb - 2, yt + th + 1), PACK, light=hl2(PACK[0]))                              # 背嚢
        S.plain(S.R(CX - hb + 4, yt + 5, CX - hb + 4, yt + th), PACK[1]); S.plain(S.R(CX + hb - 5, yt + 5, CX + hb - 5, yt + th), PACK[1])
    return yt

def legs3(S, st, T, yt):
    th, lh, lw = st['th'], st['lh'], st['lw']; y = yt + th + 1
    L = (CX - 2 - lw, CX - 3); R_ = (CX + 2, CX + 1 + lw)
    S.add(S.R(CX - st['bw'] // 2 + 1, y - 1, CX + st['bw'] // 2 - 2, y + 1), T['pants'], band=1)
    for (a, b) in (L, R_):
        S.add(S.R(a, y, b, y + 2), T['pants'], band=1)
        S.add(S.R(a, y + 3, b, y + lh + 1), T['sock'], band=1)                            # 巻脚絆
        for r in (1, 3):
            for xx in range(a, b + 1): S.p[(xx, y + 3 + r)] = T['sock'][1]
    S.add(S.E(L[0] - 3, y + lh + 2, L[1] + 1, y + lh + 5), BOOT, light=hl2(BOOT[0]))
    S.add(S.E(R_[0] - 1, y + lh + 2, R_[1] + 3, y + lh + 5), BOOT, light=hl2(BOOT[0]))

def mitten(S, c, r=3):
    """丸いミトン手。指は描かない。"""
    S.add(S.E(c[0] - r, c[1] - r, c[0] + r, c[1] + r), SKIN, band=1)

def arm3(S, st, T, side, end, yt, hand=True):
    sx = CX + side * (st['bw'] // 2 - 1)
    S.add(S.L((sx, yt + 3), end, 4), T['shirt'], band=1)
    if hand: mitten(S, end)

def soldier(tone='std', eyes='hanme', extras=('dirt', 'plaster'), trim=RED, bags=True):
    T = kit(tone, trim); S = Pup(1.0, 56, 64); yt = 4 + ST['hh'] - 3
    legs3(S, ST, T, yt)
    arm3(S, ST, T, -1, (CX - 14, yt + ST['th'] - 1), yt)
    body3(S, ST, T)
    arm3(S, ST, T, 1, (CX + 13, yt + ST['th'] - 1), yt)
    head3(S, ST, T, eyes, extras, bags)
    return S.img()

# ---- 打者（後ろ姿）。構え（ready）と振り（swing） ----
def batter(tone='std', pose='ready', trim=RED):
    st = ST_BAT; T = kit(tone, trim); S = Pup(1.0, 80, 64); yt = 4 + st['hh'] - 3
    legs3(S, st, T, yt)
    body3(S, st, T, back=True)
    hb = st['bw'] // 2
    sx_l = CX - (hb - 1); sx_r = CX + (hb - 1)
    if pose == 'ready':
        h1 = (CX + 6, yt - 1); h2 = (CX + 10, yt - 3)
        S.add(S.L((sx_l, yt + 3), h1, 3), T['shirt'], band=1)
        S.add(S.L((sx_r, yt + 3), h2, 3), T['shirt'], band=1)
        head_back(S, st, T)
        S.add(S.L((CX + 9, yt - 2), (CX + 17, yt - 18), 4), WOOD, band=1)                # 肩にかついだバット
        mitten(S, h1, 2); mitten(S, h2, 2)
    else:
        h1 = (CX + 7, yt + 2); h2 = (CX + 12, yt + 2)
        S.add(S.L((sx_l, yt + 3), h1, 3), T['shirt'], band=1)
        S.add(S.L((sx_r, yt + 3), h2, 3), T['shirt'], band=1)
        head_back(S, st, T)
        S.add(S.L((CX + 6, yt + 3), (CX + 36, yt - 2), 4), WOOD, band=1)                 # 振り抜いたバット
        mitten(S, h1, 2); mitten(S, h2, 2)
        for (x, y) in [(CX + 24, yt - 10), (CX + 30, yt - 7), (CX + 35, yt - 4)]:          # 振りの軌跡
            for d in range(4): S.p[(x + d, y + d // 2)] = WHITE
    return S.img()

# ---- 投手（正面、小さく。高さ約30ドット）。縮めずに、小さい絵として描き直す ----
def pitcher(tone='std', pose='ready', trim=RED):
    T = kit(tone, trim); S = Pup(1.0, 40, 40)
    cx = 20
    lean = 1 if pose == 'throw' else 0
    # 脚と靴
    S.add(S.R(cx - 4, 22 + lean, cx - 1, 26), T['pants'], band=1); S.add(S.R(cx, 22 + lean, cx + 3, 26), T['pants'], band=1)
    S.add(S.E(cx - 6, 25, cx - 1, 28), BOOT, band=1); S.add(S.E(cx, 25, cx + 5, 28), BOOT, band=1)
    # 腕と手（丸いミトン）
    if pose == 'ready':
        S.add(S.L((cx - 4, 17), (cx - 3, 21), 2), T['shirt'], band=1); S.add(S.L((cx + 4, 17), (cx + 3, 21), 2), T['shirt'], band=1)
        S.add(S.E(cx - 3, 20, cx + 2, 23), SKIN, band=1)
    else:
        S.add(S.L((cx + 4, 18), (cx + 10, 22), 2), T['shirt'], band=1)
        S.add(S.L((cx - 4, 18), (cx - 12, 11), 2), T['shirt'], band=1)
        S.add(S.E(cx + 8, 21, cx + 12, 25), SKIN, band=1); S.add(S.E(cx - 15, 8, cx - 10, 13), SKIN, band=1)
    # 胴
    S.add(S.E(cx - 5, 15 + lean, cx + 4, 24 + lean), T['shirt'], light=hl2(T['shirt'][0]))
    S.plain(S.R(cx - 1, 17 + lean, cx, 21 + lean), T['shirt'][1])
    S.plain(S.R(cx - 4, 22 + lean, cx + 3, 22 + lean), LEATH[0])
    # 頭（丸みのあるホームベース型）
    hx0, hx1, hy0, hy1 = cx - 8, cx + 7, 2 + lean, 16 + lean
    hd = FB.plate_mask(hx0, hx1, hy0, hy1, rt=5, rb=6); S.add(hd, SKIN)
    cap = T['cap']
    S.add(S.R(hx0 - 2, hy0 + 5, hx0, hy0 + 11), cap, band=1); S.add(S.R(hx1, hy0 + 5, hx1 + 2, hy0 + 11), cap, band=1)      # 後垂れ
    S.plain(S.R(hx0 - 2, hy0 + 10, hx0, hy0 + 11), T['trim']); S.plain(S.R(hx1, hy0 + 10, hx1 + 2, hy0 + 11), T['trim'])        # 裾の部隊色
    dome = S.E(hx0 - 1, hy0 - 2, hx1 + 1, hy0 + 11) & {(x, y) for x in range(S.W) for y in range(S.H) if y <= hy0 + 5}
    S.add(dome, cap, light=hl2(cap[0]))
    S.add(S.R(hx0 + 1, hy0 + 4, hx1 - 1, hy0 + 6), VISOR, band=1)
    S.plain(S.R(cx - 1, hy0 + 1, cx, hy0 + 2), GOLD)
    # 目（小さい版。鼻と口なし）。上まぶたの線と、黒目、その下の隈
    for (ex, mir) in ((hx0 + 2, False), (hx1 - 4, True)):
        for dx in range(3): S.p[(ex + dx, hy0 + 8)] = FB.OUT
        S.p[(ex + (2 if mir else 0), hy0 + 9)] = FB.OUT; S.p[(ex + 1, hy0 + 9)] = FB.IRIS; S.p[(ex + (0 if mir else 2), hy0 + 9)] = FB.WHITE
        S.p[(ex + 1, hy0 + 10)] = FB.BAG1; S.p[(ex + (0 if mir else 2), hy0 + 10)] = FB.BAG2 if False else FB.BAG1
    return S.img()
