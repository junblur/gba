#!/usr/bin/env python3
"""会話画面（js/ui_event.js）の立ち絵を、作者の絵から作り、img/talk/ に人ごとの1枚で書く。

使い方: python3 tools/art/talk_parts.py
1枚に FACES の順で5つの表情が横に並ぶ。右を向く人は左右を返す。
素材のドットのまま使い、なめらかにする処理はしない（作者の指定）。
人を足すときは、main に1行足し、js/ui_event.js の PEOPLE にも足す。
"""
import os

from PIL import Image

import akai_parts
import amagi_parts
import gaspar_parts
import hayase_parts
import himuro_parts
import hirata_parts
import kabayama_parts
import karakuri_parts
import kiritani_parts
import kujo_gozo_parts
import kujo_tsukasa_parts
import kuroda_parts
import marco_parts
import matsushita_parts
import mikage_parts
import recruit_parts
import saeki_parts
import scorpion_parts
import shark_parts
import shimazaki_parts
import shishidou_parts
import soldier_parts as base
import summer_cap
import tanker_parts
import teim_parts
import tin_man_parts
import touji_parts
import unique_pitcher_parts
import unique_shortstop_parts
import washio_parts
import yukimura_parts

OUT = os.path.normpath(os.path.join(base.HERE, '..', '..', 'img', 'talk'))
FACES = summer_cap.FACES
CELL_W, CELL_H = 64, 82
FACE_ROWS = range(28, base.HEAD_BOTTOM - 1)
AKAI_FACE_ROWS = range(FACE_ROWS.start + akai_parts.TOP, FACE_ROWS.stop + akai_parts.TOP)
STAR_BOX = (24, 7, 41, 18)             # side_head が星をずらす範囲（左, 上, 右, 下）
TURN = 11                              # 相手のほうへ顔を向ける角度


def hero():
    source = Image.open(base.SOURCE).convert('RGB')
    box = lambda name: (*base.FACES[name], base.FACES[name][0] + base.CELL_W, base.FACES[name][1] + base.CELL_H)
    return base.unify_colors({name: base.to_dots(source.crop(box(name))) for name in FACES})


def capped(person):
    sheet = Image.open(person.source).convert('RGB')
    return {name: person.finish_face(summer_cap.cell(person, sheet, name)) for name in FACES}


def turned(im, has_cap, face_rows=FACE_ROWS):
    """顔を画面の左へ少し向ける。帽子の星も一緒にずらす。"""
    out = im.copy()
    base.turn(im, out, face_rows, 14, 49, TURN)
    if has_cap:
        out.paste(base.side_head(im).crop(STAR_BOX), STAR_BOX[:2])
    return out


def turned_wide(im, side):
    """左右に side ドットずつ広い絵の、顔だけを向ける。"""
    out = im.copy()
    out.paste(turned(im.crop((side, 0, im.width - side, im.height)), False), (side, 0))
    return out


def write_sheet(look, images):
    width, height = images[FACES[0]].size
    sheet = Image.new('RGBA', (width * len(FACES), height))
    for i, name in enumerate(FACES):
        sheet.paste(images[name], (i * width, 0))
    path = os.path.join(OUT, f'{look}.png')
    sheet.save(path, optimize=True)
    print(look, sheet.size, os.path.getsize(path))


def write(look, images, has_cap, faces_right):
    faced = {name: turned(im, has_cap) for name, im in images.items()}
    write_sheet(look, {name: im.transpose(Image.FLIP_LEFT_RIGHT) if faces_right else im for name, im in faced.items()})


def main():
    os.makedirs(OUT, exist_ok=True)
    write('hero', hero(), has_cap=True, faces_right=True)
    write('hirata', capped(hirata_parts.HIRATA), has_cap=True, faces_right=True)
    write('kuroda', capped(kuroda_parts.KURODA), has_cap=True, faces_right=False)
    write('saeki', capped(saeki_parts.SAEKI), has_cap=True, faces_right=False)
    write('unique_pitcher', capped(unique_pitcher_parts.UNIQUE_PITCHER), has_cap=True, faces_right=False)
    write('unique_shortstop', capped(unique_shortstop_parts.UNIQUE_SHORTSTOP), has_cap=True, faces_right=False)
    write('washio', washio_parts.figures(), has_cap=False, faces_right=False)
    write('recruit', capped(recruit_parts.RECRUIT), has_cap=True, faces_right=False)
    write('hayase', hayase_parts.rival_figures(), has_cap=False, faces_right=False)     # 第二遊撃隊のとき（青い襟章）
    write('hayase_own', hayase_parts.figures(), has_cap=False, faces_right=False)       # 自軍に入ったあと（赤い襟章）
    write('yukimura', yukimura_parts.figures(), has_cap=False, faces_right=False)       # 帽子の星は小さく動かすと欠けるので、顔だけを向ける
    write('kitou', tanker_parts.figures('kitou'), has_cap=False, faces_right=False)     # 鉄甲連隊（首に手ぬぐい）
    write_sheet('mikage', mikage_parts.figures())              # 近衛独立隊（白手袋）。横へ向けると切れ長の目がつぶれるので、正面のまま
    write_sheet('mikage_bare', mikage_parts.bare_figures())    # 手袋を外した御影
    write_sheet('himuro', himuro_parts.figures())              # 黒鉄大隊（青い襟章）。横へ向けると前髪が乱れるので、正面のまま
    write_sheet('himuro_watch', himuro_parts.watch_figures())  # 懐中時計を持った氷室
    write_sheet('himuro_note', himuro_parts.note_figures())    # 手帳を持った氷室
    write_sheet('amagi', amagi_parts.figures())                    # 帝国選抜隊（青い襟章）。横へ向けると白い筋がゆがむので、正面のまま
    write_sheet('shishidou', shishidou_parts.figures())            # 帝国選抜隊（青い襟章）
    write_sheet('shishidou_calm', shishidou_parts.calm_figures())  # 静かな顔の獅子堂
    write_sheet('todoroki', tanker_parts.figures('todoroki'))     # 鉄甲連隊（青い襟章）。向きを変えるとゴーグルがゆがむので、正面のまま
    write_sheet('karakuri', karakuri_parts.figures())             # 軍医の孤島の博士。横へ向けると片眼鏡がゆがむので、正面のまま
    write('marco', marco_parts.figures(), has_cap=False, faces_right=False)             # 脱走常習の捕虜
    write('shimazaki', shimazaki_parts.figures(), has_cap=False, faces_right=False)     # 南方の曹長
    write('kujo_tsukasa', kujo_tsukasa_parts.figures(), has_cap=False, faces_right=False)            # 大本営の少佐
    write('kujo_tsukasa_calm', kujo_tsukasa_parts.calm_figures(), has_cap=False, faces_right=False)  # 笑うのをやめた真顔
    write_sheet('kujo_gozo', {name: turned_wide(im, kujo_gozo_parts.SIDE) for name, im in kujo_gozo_parts.figures().items()})   # 西方参謀長。指揮棒の分、幅が広い
    for look, images in (('kabayama', kabayama_parts.figures()), ('kabayama_calm', kabayama_parts.calm_figures())):   # 北方守備隊長。両手の分、幅が広い
        write_sheet(look, {name: turned_wide(im, kabayama_parts.SIDE) for name, im in images.items()})
    write_sheet('tin_man', tin_man_parts.figures())               # 怪異ルートの飯盒の男。飯盒の分、幅が広い。横へ向けず、作者の絵のまま
    write_sheet('tin_man_calm', tin_man_parts.calm_figures())     # 呆れた飯盒の男
    write_sheet('matsushita', {name: turned_wide(im, matsushita_parts.SIDE) for name, im in matsushita_parts.figures().items()})   # 黒鉄大隊の上等兵
    write_sheet('kiritani', {name: im if name == 'shock' else turned(im, False) for name, im in kiritani_parts.figures().items()})   # 黒鉄大隊の少尉。驚きは、横へ向けると眉が欠ける
    write_sheet('gaspar', gaspar_parts.figures())     # 帽子のつばが広いので、向きは変えず、幅も広い
    write_sheet('teim', teim_parts.figures())         # ガスパルと同じく、つばが広い
    write_sheet('touji', touji_parts.figures())       # 包帯の左手が右手にならないよう、左右は返さない
    write_sheet('touji_shadow', touji_parts.shadows())   # 闇の中の、黒い影と琥珀色の目
    for look, images in scorpion_parts.looks().items():     # 黒サソリ。テイムと同じく、つばが広い
        write_sheet(look, images)
    write_sheet('shark', shark_parts.figures())       # 海王団。横へ向けると前髪が乱れるので、正面のまま
    for look in akai_parts.LOOKS:
        write_sheet(look, {name: turned(im, False, AKAI_FACE_ROWS) for name, im in akai_parts.figures(look).items()})   # 三兄弟。寝癖の分、背が高い


if __name__ == '__main__':
    main()
