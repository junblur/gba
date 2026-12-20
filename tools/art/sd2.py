# 人物の作りを変えた候補。頭の大きさ、体の短さ、目の位置、表情を変えられる。
from sd import *

STYLES = {
  'A': dict(hw=34, hh=28, bw=16, th=11, lh=6, ed=7, ew=2, eh=4, shine=False, name="A　2頭身"),
  'C': dict(hw=38, hh=30, bw=14, th=9, lh=4, ed=8, ew=3, eh=5, shine=True, name="C　1.7頭身"),
}
CX = 28

def head2(p, st, T, skin=SKIN, hair=HAIRS['brown'], face='front', expr='normal'):
    S = p; hw, hh = st['hw'], st['hh']
    x0 = CX - hw // 2; x1 = x0 + hw - 1; y0 = 4; y1 = y0 + hh - 1
    hd = S.E(x0, y0, x1, y1)
    cut = y0 + int(hh * 0.46)
    if face == 'front':
        S.add(hd, skin)
        S.add(S.R(x0 - 1, y0 + int(hh*0.55), x0 + 1, y0 + int(hh*0.55) + 3), skin, band=1)   # 耳
        S.add(S.R(x1 - 1, y0 + int(hh*0.55), x1 + 1, y0 + int(hh*0.55) + 3), skin, band=1)
        S.add(S.R(x0 + 2, cut + 3, x0 + 4, cut + 8), hair, band=1, clip=hd); S.add(S.R(x1 - 4, cut + 3, x1 - 2, cut + 8), hair, band=1, clip=hd)
        ey = y0 + int(hh * 0.66); ed, ew, eh = st['ed'], st['ew'], st['eh']
        for sgn in (-1, 1):
            ex = CX + sgn * ed - (ew if sgn < 0 else 0) + (0 if sgn < 0 else 0)
            exl = CX + sgn * ed - ew // 2
            if expr in ('normal', 'wide', 'angry', 'worry'):
                big = expr == 'wide'
                h_ = eh + (1 if big else 0)
                S.plain(S.R(exl, ey, exl + ew - 1, ey + h_ - 1), OUT)
                if st['shine'] or big: S.plain(S.R(exl, ey, exl, ey), WHITE); S.plain(S.R(exl, ey+1, exl, ey+1), WHITE) if big else None
            elif expr == 'happy':
                S.plain(S.R(exl - 1, ey + 2, exl - 1, ey + 3), OUT); S.plain(S.R(exl, ey + 1, exl + ew - 1, ey + 1), OUT); S.plain(S.R(exl + ew, ey + 2, exl + ew, ey + 3), OUT)
            elif expr == 'tired':
                S.plain(S.R(exl - 1, ey + 2, exl + ew, ey + 2), OUT); S.plain(S.R(exl - 1, ey + 3, exl + ew, ey + 3), OUT)
            if expr == 'angry':
                for k in range(3): S.plain(S.R(exl - 1 + (k if sgn < 0 else 2 - k) + (0), ey - 3 + (2 - k if sgn < 0 else k), exl - 1 + (k if sgn < 0 else 2 - k), ey - 3 + (2 - k if sgn < 0 else k)), OUT)
            if expr == 'worry':
                S.plain(S.R(exl - 1, ey - 3, exl + ew, ey - 3), OUT)
        S.plain(S.R(CX - 1, y0 + int(hh * 0.76), CX, y0 + int(hh * 0.76)), skin[1])           # 鼻
        my = y0 + int(hh * 0.88); M = C("#8a3030")
        if expr in ('normal', 'tired'): S.plain(S.R(CX - 2, my, CX + 1, my), M); S.plain(S.R(CX - 3, my - 1, CX - 3, my - 1), M); S.plain(S.R(CX + 2, my - 1, CX + 2, my - 1), M)
        elif expr in ('happy', 'wide'): S.plain(S.R(CX - 2, my - 1, CX + 1, my + 1), M); S.plain(S.R(CX - 1, my + 1, CX, my + 1), C("#e86060"))
        elif expr == 'angry': S.plain(S.R(CX - 2, my, CX + 1, my), M); S.plain(S.R(CX - 3, my + 1, CX - 3, my + 1), M); S.plain(S.R(CX + 2, my + 1, CX + 2, my + 1), M)
        elif expr == 'worry': S.plain(S.R(CX - 2, my + 1, CX + 1, my + 1), M); S.plain(S.R(CX - 3, my + 2, CX - 3, my + 2), M); S.plain(S.R(CX + 2, my + 2, CX + 2, my + 2), M)
        dome = S.E(x0 - 2, y0 - 3, x1 + 2, y0 + int(hh * 0.78)) & {(x, y) for x in range(S.W) for y in range(S.H) if y <= cut}
        S.add(dome, T['cap'], light=hl(T['cap'][0]))
        S.plain(S.R(CX - 1, y0 - 3, CX, y0 - 3), hl(T['cap'][0]))
        S.add(S.R(x0 - 3, cut + 1, x1 + 3, cut + 3), T['cap'], inner=0.3)
        S.plain(S.R(x0 - 1, cut + 3, x1 + 1, cut + 3), T['cap'][1])
        S.plain(S.R(x0 + 3, cut + 4, x1 - 3, cut + 4), skin[1])                                 # つばの影
        star(S, CX - 0.5, cut - 5, T['star'])
    else:
        S.add(hd, hair)
        S.add(S.R(x0 - 1, y0 + int(hh*0.55), x0 + 1, y0 + int(hh*0.55) + 3), skin, band=1); S.add(S.R(x1 - 1, y0 + int(hh*0.55), x1 + 1, y0 + int(hh*0.55) + 3), skin, band=1)
        cut2 = y0 + int(hh * 0.56)
        dome = S.E(x0 - 2, y0 - 3, x1 + 2, y0 + int(hh * 0.9)) & {(x, y) for x in range(S.W) for y in range(S.H) if y <= cut2}
        S.add(dome, T['cap'], light=hl(T['cap'][0]))
        S.plain(S.R(x0 - 1, cut2, x1 + 1, cut2), T['cap'][1]); S.plain(S.R(CX - 1, y0 - 3, CX, y0 - 3), hl(T['cap'][0]))
        star(S, CX - 0.5, y0 + 5, T['star'])
    return (x0, y0, x1, y1)

def emote(im, kind, x, y):
    """頭の横に出す、漫画の記号（自作）"""
    d = ImageDraw.Draw(im)
    if kind == 'bang':
        for yy in range(y, y + 7): d.rectangle([x, yy, x + 1, yy], fill=C("#e83a3a"))
        d.rectangle([x, y + 8, x + 1, y + 9], fill=C("#e83a3a"))
        for (a, b) in [(x - 1, y), (x + 2, y), (x - 1, y + 9), (x + 2, y + 9)]: pass
        d.rectangle([x - 1, y - 1, x + 2, y - 1], fill=OUT) ; d.rectangle([x - 1, y + 10, x + 2, y + 10], fill=OUT)
        d.rectangle([x - 1, y, x - 1, y + 9], fill=OUT); d.rectangle([x + 2, y, x + 2, y + 9], fill=OUT)
    elif kind == 'sweat':
        pat = ["..##..", ".#oo#.", ".#oo#.", "#oooo#", "#oooo#", "#oooo#", ".#oo#.", "..##.."]
        for r, row in enumerate(pat):
            for c, v in enumerate(row):
                if v != '.': d.rectangle([x + c * 2, y + r * 2, x + c * 2 + 1, y + r * 2 + 1], fill=OUT if v == '#' else (C("#a8e0ff") if r < 3 else C("#58b8f8")))
    elif kind == 'anger':
        pat = ["##...##", "###.###", "#.....#", ".......", "#.....#", "###.###", "##...##"]
        for r, row in enumerate(pat):
            for c, v in enumerate(row):
                if v == '#': d.rectangle([x + c * 2, y + r * 2, x + c * 2 + 1, y + r * 2 + 1], fill=C("#e83a3a"))
    elif kind == 'note':
        d.rectangle([x + 2, y, x + 3, y + 7], fill=C("#40a0f0")); d.rectangle([x + 3, y, x + 6, y + 1], fill=C("#40a0f0")); d.rectangle([x, y + 6, x + 3, y + 9], fill=C("#40a0f0"))
    elif kind == 'spark':
        for (dx, dy) in [(3, 0), (3, 1), (3, 2), (0, 3), (1, 3), (2, 3), (3, 3), (4, 3), (5, 3), (6, 3), (3, 4), (3, 5), (3, 6)]:
            d.point((x + dx, y + dy), fill=C("#ffe860"))
    elif kind == 'dots':
        for k in range(3): d.rectangle([x + k * 4, y, x + k * 4 + 1, y + 1], fill=OUT)

def body2(p, st, T, back=False, number=None, strap=True):
    S = p; bw, th = st['bw'], st['th']; hh = st['hh']
    yt = 4 + hh - 3
    tor = S.E(CX - bw // 2, yt - 2, CX + bw // 2 - 1, yt + th) 
    S.add(tor, T['shirt'], light=hl(T['shirt'][0]))
    if not back:
        S.plain(S.P([(CX - 2, yt), (CX + 1, yt), (CX, yt + 3)]), T['trim'])
        S.plain(S.R(CX - 1, yt + 3, CX, yt + th - 3), T['shirt'][1])
    elif number is not None and bw >= 16:
        x0, y0 = CX - 5, yt + 2
        for r, row in enumerate(G57[number]):
            for c, v in enumerate(row):
                if v == '#': S.p[(x0 + c * 2 - (0), y0 + r)] = T['trim'] if False else T['trim']
    if strap:
        S.add(S.L((CX - bw // 2 + 2, yt), (CX + bw // 2 - 2, yt + th - 2), 2), (C("#8a5a30"), C("#5a3a1c")), inner=0.5)
    S.add(S.R(CX - bw // 2 + 1, yt + th - 1, CX + bw // 2 - 2, yt + th), (C("#5a3a1c"), C("#3a2410")), inner=0.5)
    S.plain(S.R(CX - 1, yt + th - 1, CX, yt + th), C("#e8c860"))
    return yt

def legs2(p, st, T, yt, wide=False):
    S = p; bw, th, lh = st['bw'], st['th'], st['lh']; y = yt + th + 1
    lw = bw // 2 - 1; g = 2 if not wide else 5
    L = (CX - g // 2 - lw, y, CX - g // 2 - 1, y + lh - 1); R_ = (CX + g // 2 + (g % 2), y, CX + g // 2 + (g % 2) + lw - 1, y + lh - 1)
    S.add(S.R(CX - bw // 2 + 1, y - 1, CX + bw // 2 - 2, y + 1), T['pants'], band=1)
    S.add(S.R(*L), T['pants'], band=1); S.add(S.R(*R_), T['pants'], band=1)
    S.add(S.R(L[0], y + lh, L[2], y + lh + 1), T['sock'], band=1); S.add(S.R(R_[0], y + lh, R_[2], y + lh + 1), T['sock'], band=1)
    S.add(S.E(L[0] - 3, y + lh + 2, L[2] + 1, y + lh + 5), SHOE, light=hl(SHOE[0])); S.add(S.E(R_[0] - 1, y + lh + 2, R_[2] + 3, y + lh + 5), SHOE, light=hl(SHOE[0]))
    return y + lh + 5

def arm2(p, st, T, side, mode, yt):
    S = p; bw = st['bw']; sx = CX + side * (bw // 2 - 1)
    sh = (sx, yt + 3)
    pts = {'down': (sx + side * 3, yt + st['th'] - 2), 'wave': (sx + side * 7, yt - 5), 'out': (sx + side * 6, yt + 6), 'hip': (sx + side * 5, yt + st['th'] - 3)}
    e = pts[mode]
    S.add(S.L(sh, e, 4), T['shirt'], band=1)
    S.add(S.E(e[0] - 2, e[1] - 2, e[0] + 2, e[1] + 2), SKIN, band=1)

def chibi(style, pose='stand', team='own', skin=SKIN, hair=HAIRS['brown'], expr=None, w=56, h=64):
    st = STYLES[style]; T = TEAMS[team]; p = Pup(1.0, w, h)
    if pose == 'stand':
        yt = 4 + st['hh'] - 3
        legs2(p, st, T, yt); arm2(p, st, T, -1, 'down', yt); body2(p, st, T); arm2(p, st, T, 1, 'down', yt); head2(p, st, T, skin, hair, expr=expr or 'normal')
    elif pose == 'talk':
        yt = 4 + st['hh'] - 3
        legs2(p, st, T, yt); arm2(p, st, T, -1, 'hip', yt); body2(p, st, T); arm2(p, st, T, 1, 'wave', yt); head2(p, st, T, skin, hair, expr=expr or 'happy')
    elif pose == 'batter':
        yt = 4 + st['hh'] - 3
        legs2(p, st, T, yt, wide=True); body2(p, st, T, back=True, number='5'); arm2(p, st, T, -1, 'down', yt)
        head2(p, st, T, skin, hair, face='back'); bat(p, (CX + 9, yt + 4), (CX + 24, yt - 22)); arm2(p, st, T, 1, 'out', yt)
    return p.img()

if __name__ == '__main__':
    from sd import hero, batter_back
    rows = [("現行（v3）", [hero(1.0, 'own', 'stand'), hero(1.0, 'own', 'talk'), batter_back(1.0)])]
    for k in ('A', 'C'):
        rows.append((STYLES[k]['name'], [chibi(k, 'stand'), chibi(k, 'talk'), chibi(k, 'batter')]))
    cellw, cellh = 62, 66
    sheet = Image.new('RGBA', (cellw * 3 + 4, cellh * 3 + 4), C("#78c8f0") + (255,))
    for j, (nm, ims) in enumerate(rows):
        for i, im in enumerate(ims):
            bb = im.getbbox(); sheet.alpha_composite(im.crop(bb), (2 + i * cellw + (cellw - (bb[2]-bb[0])) // 2, 2 + j * cellh + (cellh - (bb[3]-bb[1])) // 2 + 2))
    emote(sheet, 'bang', 2 + cellw * 1 + 52, 2 + cellh * 1 + 12); emote(sheet, 'bang', 2 + cellw * 1 + 54, 2 + cellh * 2 + 14)
    sheet.convert('RGB').resize((sheet.width * 4, sheet.height * 4), Image.NEAREST).save('cand.png')
    # 表情の見本（A）
    exprs = ['normal', 'happy', 'wide', 'angry', 'worry', 'tired']
    ex = Image.new('RGBA', (60 * 6 + 4, 70), C("#78c8f0") + (255,))
    for i, e in enumerate(exprs):
        im = chibi('A', 'stand', expr=e); bb = im.getbbox(); ex.alpha_composite(im.crop((bb[0], bb[1], bb[2], bb[1] + 40)), (2 + i * 60 + (60 - (bb[2]-bb[0])) // 2, 8))
    emote(ex, 'sweat', 2 + 4 * 60 + 47, 16); emote(ex, 'anger', 2 + 3 * 60 + 46, 8); emote(ex, 'bang', 2 + 2 * 60 + 50, 8); emote(ex, 'note', 2 + 1 * 60 + 50, 10); emote(ex, 'dots', 2 + 5 * 60 + 48, 30)
    ex.convert('RGB').resize((ex.width * 4, ex.height * 4), Image.NEAREST).save('expr.png')
    print('ok')
