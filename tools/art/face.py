# 表情の書き方3系統（少年マンガ、アニメ、荒み）。Aの人物に重ねて描く。
from sd2 import *
import random

IRIS = C("#5a3a2a"); BAG = C("#b88f8c"); BAG2 = C("#9a7474"); PINK = C("#f08a84"); TEAR = C("#a8e0ff"); TEAR2 = C("#58b8f8")
DIRT = C("#8a6a48"); DIRT2 = C("#a88a62"); GAUZE = C("#f4f0e4"); GAUZE2 = C("#c8c0b0"); SCAR = C("#f0a8a0"); SCAR2 = C("#b86860"); STUB = C("#8a6a58")
MOUTHC = C("#8a3030"); TONGUE = C("#e86060")

EYES = {
 'normal': [".....", "..##.", "..##.", "..##.", "..##."],
 'happy': [".....", "..##.", ".#..#", ".....", "....."],
 'anime': [".###.", "#hII#", "#IIh#", "#III#", ".###."],
 'wet': [".###.", "#hhI#", "#hIh#", "#IIII", ".###."],
 'angry': ["#....", ".###.", ".#hI#", "..###", "....."],
 'sharp': [".....", "####.", "#hII#", ".###.", "....."],
 'shock': [".###.", "#WWW#", "#WiW#", "#WWW#", ".###."],
 'kiai': ["##...", ".##..", "..##.", ".##..", "##..."],
 'cry': [".....", ".....", "####.", ".....", "....."],
 'tired': [".....", ".....", ".###.", ".#I#.", "....."],
 'dead': [".###.", "#III#", "#III#", "#III#", ".###."],
 'shy': [".....", ".....", "..##.", "..##.", "....."],
 'hanme': ["#####", ".hIh.", ".hIh.", ".....", "....."],
 'sleepy': [".....", ".....", ".###.", ".....", "....."],
}
def put_eyes(S, kind, xl=21, xr=35, ey=21, irisc=IRIS):
    bm = EYES[kind]
    cm = {'#': OUT, 'h': WHITE, 'I': irisc, 'W': WHITE, 'i': OUT}
    if kind in ('dead', 'hanme'): cm['I'] = C("#2a2028")
    for (x, mir) in ((xl - 2, False), (xr - 2, True)):
        for r, row in enumerate(bm):
            for c, ch in enumerate(row):
                if ch == '.': continue
                S.p[(x + (4 - c if mir else c), ey + r)] = cm[ch]
    if kind in ('tired', 'dead'):
        for (xx, w) in ((xl, 4), (xr - 1, 4)):
            for k in range(w): S.p[(xx - 1 + k, ey + 5)] = BAG
            for k in range(w - 1): S.p[(xx + k, ey + 6)] = BAG2
    if kind == 'wet':
        for (xx) in (xl, xr):
            for k in range(-1, 2): S.p[(xx + k, ey + 5)] = TEAR
        S.p[(xl - 3, ey + 7)] = TEAR2; S.p[(xr + 3, ey + 7)] = TEAR2
    if kind == 'cry':
        for xx in (xl - 1, xr):
            for yy in range(ey + 3, ey + 11):
                S.p[(xx, yy)] = TEAR2; S.p[(xx + 1, yy)] = TEAR
    if kind in ('shy', 'happy'):
        pass

def mouth(S, kind, cx=28, my=28):
    P = lambda x, y, c=MOUTHC: S.p.__setitem__((x, y), c)
    if kind == 'smile':
        for x in range(cx - 2, cx + 2): P(x, my)
        P(cx - 3, my - 1); P(cx + 2, my - 1)
    elif kind == 'open':
        for y in range(my - 1, my + 2):
            for x in range(cx - 2, cx + 2): P(x, y)
        P(cx - 1, my + 1, TONGUE); P(cx, my + 1, TONGUE)
    elif kind == 'shout':
        for y in range(my - 2, my + 3):
            for x in range(cx - 4, cx + 4): P(x, y)
        for x in range(cx - 3, cx + 3): P(x, my - 2, WHITE)
        for x in range(cx - 2, cx + 2): P(x, my + 2, TONGUE); P(x, my + 1, TONGUE)
    elif kind == 'gritted':
        for y in range(my - 1, my + 2):
            for x in range(cx - 4, cx + 4): P(x, y, WHITE)
        for x in range(cx - 4, cx + 4): P(x, my - 2, OUT); P(x, my + 2, OUT)
        P(cx - 5, my - 1, OUT); P(cx - 5, my, OUT); P(cx - 5, my + 1, OUT); P(cx + 4, my - 1, OUT); P(cx + 4, my, OUT); P(cx + 4, my + 1, OUT)
        for x in (cx - 2, cx, cx + 2): P(x, my - 1, GAUZE2); P(x, my, GAUZE2); P(x, my + 1, GAUZE2)
        for x in range(cx - 4, cx + 4): P(x, my, GAUZE2) if x not in (cx - 2, cx, cx + 2) else None
    elif kind == 'flat':
        for x in range(cx - 2, cx + 2): P(x, my)
    elif kind == 'frown':
        for x in range(cx - 2, cx + 2): P(x, my)
        P(cx - 3, my + 1); P(cx + 2, my + 1)
    elif kind == 'cat':
        P(cx - 2, my); P(cx - 1, my + 1); P(cx, my); P(cx + 1, my + 1); P(cx + 2, my)
    elif kind == 'smirk':
        for x in range(cx - 2, cx + 2): P(x, my)
        P(cx + 2, my - 1); P(cx + 3, my - 2)
    elif kind == 'grin':      # ニヤリ（ゲーム用）。右に口角が上がり、歯がのぞく。smirk は2画素しか違わず、実寸では見分けにくい
        for x in range(cx - 3, cx + 2): P(x, my)
        P(cx + 2, my - 1); P(cx + 3, my - 2); P(cx + 4, my - 2)
        for x in range(cx - 1, cx + 3): P(x, my + 1, WHITE)
        P(cx, my + 2); P(cx + 1, my + 2)
    elif kind == 'wavy':
        P(cx - 3, my); P(cx - 2, my + 1); P(cx - 1, my); P(cx, my + 1); P(cx + 1, my)
    elif kind == 'small':
        for y in range(my - 1, my + 1):
            for x in range(cx - 1, cx + 1): P(x, y)

def blush(S, x0=17, x1=39, y=27, stripes=False):
    for (a, b) in ((x0, x0 + 3), (x1 - 3, x1)):
        for x in range(a, b + 1):
            for yy in (y, y + 1): S.p[(x, yy)] = PINK
        if stripes:
            for x in range(a, b + 1, 2): S.p[(x, y)] = C("#e85a5a")

def dirt(S, seed=1, n=3):
    r = random.Random(seed)
    for (x, y, w, h, c) in [(15, 26, 4, 2, DIRT), (38, 25, 3, 2, DIRT2), (28, 31, 5, 1, DIRT), (31, 27, 2, 2, DIRT2)][:n + 1]:
        for xx in range(x, x + w):
            for yy in range(y, y + h):
                if (xx, yy) in S.p and r.random() < 0.9: S.p[(xx, yy)] = c
    for (x, y) in [(20, 8), (21, 9), (36, 6), (30, 12), (24, 11)][:n + 1]:        # 帽子のすす
        if (x, y) in S.p: S.p[(x, y)] = dark(S.p[(x, y)], 0.7)

def plaster(S, x=36, y=27):
    for yy in range(y, y + 3):
        for xx in range(x, x + 5): S.p[(xx, yy)] = GAUZE
    for k in range(3): S.p[(x + 1 + k, y + k)] = GAUZE2; S.p[(x + 3 - k, y + k)] = GAUZE2
    for xx in range(x, x + 5): S.p[(xx, y + 2)] = GAUZE2 if xx not in (x + 1, x + 2, x + 3) else S.p[(xx, y + 2)]

def bandage(S):
    for xx in list(range(12, 19)) + list(range(38, 45)):          # こめかみに巻く。目はふさがない
        for yy in (20, 21, 22):
            if (xx, yy) in S.p: S.p[(xx, yy)] = GAUZE if (xx // 3 + yy) % 2 == 0 else GAUZE2

def scar(S):
    for k in range(6): S.p[(37 + k // 2 + (0), 22 + k)] = SCAR if True else None
    for k in range(6): S.p[(36 + k // 2, 22 + k)] = SCAR2

def stubble(S):
    for y in range(29, 32):
        for x in range(16, 41):
            if (x + y) % 2 == 0 and (x, y) in S.p and S.p[(x, y)] in (SKIN[0], SKIN[1]): S.p[(x, y)] = STUB

def sweat_drop(S, x, y):
    pat = [".#.", "#o#", "#o#", ".#."]
    for r, row in enumerate(pat):
        for c, v in enumerate(row):
            if v != '.': S.p[(x + c, y + r)] = OUT if v == '#' else TEAR2

def face(expr, eyes, mouthk, extras=(), irisc=IRIS):
    st = STYLES['A']; T = TEAMS['own']; p = Pup(1.0, 56, 64)
    yt = 4 + st['hh'] - 3
    legs2(p, st, T, yt); arm2(p, st, T, -1, 'down', yt); body2(p, st, T); arm2(p, st, T, 1, 'down', yt)
    head2(p, st, T, SKIN, HAIRS['brown'], expr='blank')
    put_eyes(p, eyes, irisc=irisc); mouth(p, mouthk)
    for e in extras:
        if e == 'blush': blush(p)
        elif e == 'blushs': blush(p, stripes=True)
        elif e == 'dirt': dirt(p, 1, 3)
        elif e == 'dirt2': dirt(p, 2, 4)
        elif e == 'plaster': plaster(p)
        elif e == 'bandage': bandage(p)
        elif e == 'scar': scar(p)
        elif e == 'stubble': stubble(p)
        elif e == 'sweat': sweat_drop(p, 44, 18)
    return p.img()

ROWS = [
 ("少年マンガ", "#78c8f0", [("気合", 'kiai', 'shout', (), 'lines'), ("怒り", 'angry', 'gritted', (), 'anger'), ("決意", 'sharp', 'smirk', (), 'spark'),
                          ("衝撃", 'shock', 'small', ('sweat',), 'vlines'), ("男泣き", 'cry', 'shout', (), None), ("照れ", 'shy', 'wavy', ('blush', 'sweat'), None)]),
 ("アニメ", "#f8d8e8", [("通常", 'anime', 'cat', ('blush',), None), ("笑顔", 'happy', 'open', ('blushs',), 'note'), ("うるうる", 'wet', 'wavy', ('blush',), None),
                       ("ぷんすか", 'anime', 'frown', ('blushs',), 'anger'), ("きょとん", 'anime', 'small', (), 'dots'), ("眠い", 'sleepy', 'small', (), 'z')]),
 ("荒み（感情）", "#a8a090", [("平気そう", 'normal', 'flat', ('dirt',), None), ("疲れ", 'tired', 'flat', ('dirt',), None), ("虚ろ", 'dead', 'flat', ('dirt2',), None),
                           ("負傷", 'tired', 'frown', ('dirt2', 'plaster', 'sweat'), None), ("強面", 'sharp', 'flat', ('dirt2', 'scar', 'stubble'), None), ("笑う", 'dead', 'smirk', ('dirt2', 'stubble'), None)]),
 ("荒み度（週で変わる）", "#a8a090", [("0〜30週", 'normal', 'smile', (), None), ("30〜60週", 'normal', 'flat', ('dirt',), None), ("60〜100週", 'tired', 'flat', ('dirt2', 'plaster'), None),
                                   ("100週〜", 'dead', 'flat', ('dirt2', 'scar', 'stubble', 'bandage'), None)]),
]

def bgfx(cell, kind, cx, cy):
    d = ImageDraw.Draw(cell)
    if kind == 'lines':
        import math
        r = random.Random(4)
        for k in range(28):
            a = k / 28 * 6.2832 + r.random() * 0.1; r0 = 20 + r.randint(0, 4); r1 = 34
            d.line([(cx + math.cos(a) * r0, cy + math.sin(a) * r0 * 0.9), (cx + math.cos(a) * r1, cy + math.sin(a) * r1 * 0.9)], fill=C("#ffffff"))
    elif kind == 'vlines':
        for x in range(cx - 14, cx + 15, 4):
            for y in range(cy - 14, cy - 3): d.point((x, y), fill=C("#3a5ab8"))

def build():
    cw, ch, lab = 60, 46, 12
    nrows = len(ROWS)
    sheet = Image.new('RGBA', (cw * 6 + 2, nrows * (ch + lab + 4) + 2), C("#14203c") + (255,))
    for j, (rn, bg, cells) in enumerate(ROWS):
        y0 = 2 + j * (ch + lab + 4)
        for i, (nm, eyes, mo, ex, fx) in enumerate(cells):
            x0 = 2 + i * cw
            ImageDraw.Draw(sheet).rectangle([x0, y0, x0 + cw - 3, y0 + ch], fill=C(bg))
            cell = Image.new('RGBA', (cw - 2, ch + 1), C(bg) + (255,))
            bgfx(cell, fx, 28, 22)
            im = face(nm, eyes, mo, ex)
            cell.alpha_composite(im.crop((0, 0, 56, 46)), (1, 0))
            cx_ = 29; 
            if fx == 'anger': emote(cell, 'anger', 46, 6)
            elif fx == 'spark': emote(cell, 'spark', 46, 8)
            elif fx == 'note': emote(cell, 'note', 48, 10)
            elif fx == 'dots': emote(cell, 'dots', 46, 30)
            elif fx == 'z':
                ImageDraw.Draw(cell).text((46, 6), "z", fill=C("#ffffff"))
            sheet.alpha_composite(cell, (x0, y0))
            jp(sheet, x0 + 2, y0 + ch + 1, nm, 9, C("#e8f0ff"), C("#0a1020"))
        jp(sheet, 4, y0 - 0, "", 9, C("#ffffff"))
    return sheet

if __name__ == '__main__':
    s = build()
    s.convert('RGB').resize((s.width * 4, s.height * 4), Image.NEAREST).save('faces.png'); print(s.size)
