#!/usr/bin/env python3
"""会話の画面に出す、佐伯の家族の写真（img/talk/photo.png）を描く。1ドットを1pxで見せる小物。

使い方: python3 tools/art/talk_photo.py   （描き直したら、python3 tools/stamp_images.py も実行する）
小さいので顔は描かず、母と子の影だけにする。
"""
import os
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'talk', 'photo.png')
COLORS = {
    '#': (58, 24, 18), 'w': (255, 246, 226), 's': (217, 196, 152), 'g': (188, 158, 112),
    'h': (92, 62, 44), 'f': (244, 222, 184), 'm': (142, 98, 68), 'c': (232, 206, 160),
}
DOTS = [
    '######################',
    '#wwwwwwwwwwwwwwwwwwww#',
    '#wssssssssssssssssssw#',
    '#wsssssshhhhssssssssw#',
    '#wssssshhhhhhsssssssw#',
    '#wsssshhffffhhssssssw#',
    '#wsssshhffffhhshhhssw#',
    '#wssssshffffhshhhhhsw#',
    '#wsssssssffssshfffhsw#',
    '#wssssmmmmmmmmsfffssw#',
    '#wsssmmmmmmmmmcccccsw#',
    '#wggmmmmmmmmmccccccgw#',
    '#wggmmmmmmmmmccccccgw#',
    '#wggmmmmmmmmmccccccgw#',
    '#wwwwwwwwwwwwwwwwwwww#',
    '######################',
]


def main():
    im = Image.new('RGBA', (len(DOTS[0]), len(DOTS)))
    im.putdata([COLORS[dot] + (255,) for row in DOTS for dot in row])
    im.save(OUT, optimize=True)
    print('photo', im.size, os.path.getsize(OUT))


if __name__ == '__main__':
    main()
