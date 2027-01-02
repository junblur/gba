"""密林の奥の球場（jungle_park.py）にいる生き物と、大きな花。東南アジアの密林を手本にする。輪郭は、人物と同じこげ茶。"""
from PIL import Image

INK = (44, 24, 20)
COLORS = {
    'o': (196, 92, 40), 'O': (150, 62, 30), 'q': (226, 128, 62), 'f': (116, 84, 74), 'F': (162, 124, 104),     # 毛・影・明るい毛・顔
    'k': (34, 34, 42), 'K': (66, 68, 80), 'w': (244, 240, 226), 'y': (250, 196, 60), 'Y': (226, 120, 36), 'r': (206, 66, 46), 'R': (158, 40, 36), 'p': (240, 196, 172),
    'b': (148, 110, 78), 'B': (108, 76, 56), 'c': (206, 172, 124), '#': INK,
}
# 枝にぶら下がる、森の人（オランウータン）。片手でつかまる
ORANGUTAN = [
    '..oo..............',
    '..qo..............',
    '..qoO.............',
    '...qoO............',
    '...qooO...........',
    '....qoO..oooo.....',
    '....qooOqqoooo....',
    '.....qooqqqoooO...',
    '.....qoofFFFFfO...',
    '......ofFkFFkFfO..',
    '......ofFFFFFFfO..',
    '......offFkkFffO..',
    '......oofFFFFfoO..',
    '.....qoooffffoooO.',
    '....qqooooooooooO.',
    '....qoooooooooOooO',
    '....qooooqqoooO.oO',
    '....ooooqqqqooO.oO',
    '....OooooqqooOO.oO',
    '.....oooooooOO.qoO',
    '....qooO..oooO.ff.',
    '...qooO....ooO....',
    '...ooO.....qoO....',
    '...ff......ff.....',
]
# 大きなくちばしの鳥（サイチョウ）。横向きで枝にとまる
HORNBILL = [
    '.....yyyY.......',
    '....yyYYY.......',
    '.yyykkkkkK......',
    'yyywwkwkkkK.....',
    'YYYywwkkkkK.....',
    '..YYwwkkkkkK....',
    '.....wwkkkkkK...',
    '......kkkkkkkK..',
    '......kkkKKkkkK.',
    '......wkkkKKkkK.',
    '......wwkkkkkkKk',
    '.......wwkkkkkkk',
    '.........yy.kkkk',
    '............wwkk',
    '............wwww',
    '.............kkk',
]
# 世界一大きい花（ラフレシア）
RAFFLESIA = [
    '......rrrrrr......',
    '.....rrprrprr.....',
    '.rrr.rrrrrrrr.rrr.',
    'rrprrRrrprrrRrrprr',
    'rrrrrrRkkkkRrrrrrr',
    'rprrprkkYYkkrrprrr',
    '.rrrrrRkkkkRrprrr.',
    '...RRrrRRRRrrRR...',
    '..rrrprrRRrrprrr..',
    '..rprrrrR.rrrrpr..',
    '...RrrRR...RrrR...',
]
# 手足の膜を広げて飛ぶ、ヒヨケザル。右へ滑空する
GLIDER = [
    '.bb............bb..',
    '.bbbb........bbbbb.',
    '..bccbb.bbbbbbccbb.',
    '...bcccbbbbbbcccbbb',
    '....bcccbbbbbccbkbb',
    '.BBBBbcccccccccbbbb',
    'B....Bbcccccccbbb..',
    '.....Bbbccccccbb...',
    '....Bbb..BBB.bbb...',
    '....bb........bb...',
]


def sprite(rows):
    im = Image.new('RGBA', (max(len(row) for row in rows) + 2, len(rows) + 2))
    solid = {(x + 1, y + 1): COLORS[mark] for y, row in enumerate(rows) for x, mark in enumerate(row) if mark != '.'}
    for x, y in solid:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            im.putpixel((x + dx, y + dy), INK + (255,))
    for at, color in solid.items():
        im.putpixel(at, color + (255,))
    return im


def stick(image, rows, x, y, flip=False):
    """絵を、左上の位置に貼る。"""
    im = sprite(rows)
    if flip:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    image.paste(im, (x, y), im)
