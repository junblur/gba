"""軍票「ピョー」の札の絵（img/pyo/）を描く。戦闘帽をかぶった野球の球と、左右の密林（椰子とバナナ）。

色は、日焼けした紙と青緑の刷り色。実在の紙幣の配置を写さず、文字・金額・星章・旗は描かない。
small は 16×12（数字の横）、large は 32ドット四方（賞状と、交換所で飛ぶ札）。1文字が1ドット。
使い方: python3 tools/art/pyo_icons.py   （描き直したら、python3 tools/stamp_images.py も実行する）
"""
import os
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'pyo')
COLORS = {
    '#': (18, 44, 42),                                              # 輪郭
    'D': (30, 78, 74), 'T': (56, 116, 106), 'L': (116, 160, 136),   # 青緑（濃い・中・薄い）
    'p': (232, 220, 178), 's': (200, 188, 142),                     # 紙・紙の影
    'k': (160, 134, 72), 'K': (112, 90, 42), 'f': (200, 176, 112),  # 帽子と幹・その影・日よけ布
    'y': (216, 186, 88),                                            # バナナ
    'w': (255, 252, 238), 'e': (214, 210, 184), 'r': (200, 54, 44),  # 球・球の影・縫い目
}
SMALL = [
    '.##############.',
    '#TTTTTTTTTTTTTT#',
    '#TDTDp####pDTDT#',
    '#TpDD#kkff#DDpT#',
    '#TDp#kkkkkf#pDT#',
    '#Tpp########ppT#',
    '#TpK#rwwwwr#KpT#',
    '#TpK#wrwwrw#KpT#',
    '#TLK#rwwwwr#KLT#',
    '#TDDD#wwww#DDDT#',
    '#TTTTT####TTTTT#',
    '.##############.',
]
LARGE = [
    '.##############################.',
    '#ppppppppppppppppppppppppppppps#',
    '#pLTTTLTTTLTTTLTTTLTTTLTTTLTTTs#',
    '#pTTDDpDDpppp######ppppDDDDDTLs#',
    '#pTDTTDTTDp##kkkfff##pDTTTTTDTs#',
    '#pTDDDTDDD#kkkkkkfffk#DDDTDDDTs#',
    '#pLDpDTDpD#kkkkkkkkfk#DpDKDpDTs#',
    '#pTDppKppD#KKKKKKKKKK#pyyKDpDLs#',
    '#pTpppKpp##KKKKKKKKKK##kyKDppTs#',
    '#pTpppKpp#f##########f#ykKTDpTs#',
    '#pLppKDppf#eeeeeeeeee#fkyKpDpTs#',
    '#pTppKpppf#wrwwwwwwrw#fypKDppLs#',
    '#pTppKpppk#wwrwwwwrww#kKpDKppTs#',
    '#pTppKpppk#wwrwwwwrww#kppKKppTs#',
    '#pLLpKDppL#wwrwwwwrwe#LppDKpLTs#',
    '#pTDLKKLpD#wrwwwwwwre#DLpKKLDLs#',
    '#pTTDLDTLTp#wwwwwwee#pTLTDDTLTs#',
    '#pTDTDTDTDpp##eeee##ppDTDTDTDTs#',
    '#pLDDTDDDTpppp####ppppTDDDTDDTs#',
    '#pTTTLTTTLTTTLTTTLTTTLTTTLTTTLs#',
    '#ssssssssssssssssssssssssssssss#',
    '.##############################.',
]


def paint(rows, size, top=0):
    """文字の並びを、size の大きさの絵にする。top は、上に空ける行の数。"""
    image = Image.new('RGBA', size)
    for y, row in enumerate(rows):
        for x, dot in enumerate(row):
            if dot != '.':
                image.putpixel((x, y + top), COLORS[dot] + (255,))
    return image


def main():
    os.makedirs(OUT, exist_ok=True)
    paint(SMALL, (16, 12)).save(f'{OUT}/small.png')
    paint(LARGE, (32, 32), top=5).save(f'{OUT}/large.png')


if __name__ == '__main__':
    main()
