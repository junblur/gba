#!/usr/bin/env python3
"""特殊能力の絵（img/abilities.png）を描く。1つ24ドット四方で、横に1列。1ドットを1pxで見せる。枠の色がレア度。

使い方: python3 tools/art/ability_icons.py   （描き直したら、python3 tools/stamp_images.py も実行する）
- 並びは ICONS の順で、js/abilities.js の ABILITY_DEFS と同じにする（tests/ability-icon.test.js が確かめる）
- 中の絵は ability_shapes.py（丙・乙・甲・特）と ability_shapes_own.py（固有・弱点）。輪郭線は自動で付ける
- 人や動物は描かず、道具や物で表す。実在の旗・紋章・勲章に見える絵は描かない
"""
import os

from PIL import Image, ImageDraw

import ability_shapes as s
import ability_shapes_own as o
from ability_brush import DUSK, GOLD, GOLD_DARK, INK, NIGHT, WHITE

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'abilities.png')
SIZE = 24
INNER = range(3, 21)
# レア度ごとの、枠の色・枠の光・地の色。枠の色は style.css の .ab-badge と同じ
FRAMES = {
    'hei': ((90, 107, 53), (140, 160, 90), (236, 232, 208)),
    'otsu': ((29, 111, 165), (104, 176, 220), (222, 234, 240)),
    'kou': ((149, 96, 10), (236, 184, 72), (250, 236, 200)),
    'toku': ((28, 23, 18), (255, 224, 122), DUSK),
    'unique': ((107, 63, 143), (178, 140, 210), (238, 228, 244)),
    'weak': ((181, 43, 39), (232, 120, 106), (228, 214, 210)),
}
ICONS = {
    'kouki_up': ('hei', s.lit_bases, (88, 142, 66)),
    'teppeki': ('hei', s.shield),
    'power_hit': ('hei', s.bat_and_ball),
    'sekkou': ('hei', s.binoculars),
    'juukenjutsu': ('hei', s.rifle),
    'houjutsu': ('hei', s.gunnery_book),
    'donou': ('hei', s.sandbags),
    'nebarigoshi': ('hei', s.boot_in_mud),
    'hayaie': ('hei', s.bandage),
    'kishou': ('hei', s.reveille),
    'zangou': ('hei', s.trench),
    'left_hunter': ('hei', s.sealed_order),
    'frontal': ('hei', s.sealed_order),
    'flank': ('hei', s.sealed_order),
    'crawl': ('hei', s.sealed_order),
    'sapper': ('hei', s.sealed_order),
    'desperate': ('hei', s.sealed_order),
    'rough_warrior': ('hei', s.sealed_order),
    'left_seal': ('hei', s.sealed_order),
    'indirect_fire': ('hei', s.sealed_order),
    'lie_in_wait': ('hei', s.sealed_order),
    'cook_duty': ('hei', s.sealed_order),
    'jinx': ('hei', s.sealed_order),
    'war_song': ('hei', s.sealed_order),
    'haisui': ('otsu', s.river_sword),
    'shiki_up': ('otsu', s.drum),
    'clutch': ('otsu', s.sprout),
    'steal_pro': ('otsu', s.base_dash),
    'yashuu': ('otsu', s.night_raid, NIGHT),
    'engo': ('otsu', s.covering_fire),
    'fukuhei': ('otsu', s.ambush),
    'heitan': ('otsu', s.rice_bale),
    'buun': ('otsu', s.charm),
    'intimidate': ('otsu', s.iron_club),
    'iron_arm': ('otsu', s.anvil),
    'sogekishu': ('otsu', s.scope),
    'danmaku': ('otsu', s.barrage, NIGHT),
    'detour': ('otsu', s.sealed_order),
    'breakthrough': ('otsu', s.sealed_order),
    'joint_charge': ('otsu', s.sealed_order),
    'bamboo_spear': ('otsu', s.sealed_order),
    'double_edge': ('otsu', s.sealed_order),
    'wave_attack': ('otsu', s.sealed_order),
    'lone_wolf': ('otsu', s.sealed_order),
    'reckless': ('otsu', s.sealed_order),
    'night_fighter': ('otsu', s.sealed_order),
    'maggot': ('otsu', s.sealed_order),
    'form_seal': ('otsu', s.sealed_order),
    'minefield': ('otsu', s.sealed_order),
    'short_battle': ('otsu', s.sealed_order),
    'melee': ('otsu', s.sealed_order),
    'diversion': ('otsu', s.sealed_order),
    'victory_prayer': ('otsu', s.sealed_order),
    'free_pass': ('otsu', s.sealed_order),
    'cheer_lead': ('otsu', s.sealed_order),
    'resourceful': ('otsu', s.sealed_order),
    'kessenya': ('kou', s.crossed_swords),
    'taihou': ('kou', s.cannon),
    'hitchu': ('kou', s.arrow_target),
    'shinsoku': ('kou', s.swift_boot),
    'kyokugei': ('kou', s.juggling),
    'meisanbo': ('kou', s.war_map),
    'walkoff': ('kou', s.dice),
    'ikkitousen': ('kou', s.war_helmet),
    'dengeki': ('kou', s.storm, NIGHT),
    'fujimi': ('kou', s.heart),
    'goudan': ('kou', s.iron_ball),
    'futoufukutsu': ('kou', s.daruma),
    'shihei': ('kou', s.last_candle, NIGHT),
    'mujinzo': ('kou', s.canteen),
    'kiki': ('kou', s.ghost_fire, NIGHT),
    'nankou': ('kou', s.castle),
    'hyakusen': ('kou', s.worn_sword),
    'envelopment': ('kou', s.sealed_order),
    'all_out_attack': ('kou', s.sealed_order),
    'massed_fire': ('kou', s.sealed_order),
    'fearless': ('kou', s.sealed_order),
    'providence': ('kou', s.sealed_order),
    'maverick': ('kou', s.sealed_order),
    'shoreline': ('kou', s.sealed_order),
    'one_six': ('kou', s.sealed_order),
    'foraging': ('kou', s.sealed_order),
    'triumph': ('kou', s.sealed_order),
    'gaishuu': ('toku', s.armor_sleeve),
    'gouchin': ('toku', s.blast),
    'shippuu': ('toku', s.whirlwind, NIGHT),
    'hyappatsu': ('toku', s.caught_ball),
    'kinjou': ('toku', s.iron_gate),
    'zengun': ('toku', s.full_charge),
    'kunshou': ('unique', o.home_medal),
    'shien': ('unique', o.cigarette, (72, 54, 96)),
    'imon': ('unique', o.blossom),
    'gunsen': ('unique', o.war_fan),
    'karakuri_arm': ('unique', o.gears),
    'secchu': ('unique', o.snowy_pine, (140, 164, 200)),
    'rouketsu': ('unique', o.wolf_blood, NIGHT),
    'chouhan': ('unique', o.odd_or_even),
    'itten': ('unique', o.heaven_and_earth),
    'kitsunebi': ('unique', o.fox_fire, NIGHT),
    'rappa': ('unique', o.marching_bugle),
    'juuhou': ('unique', o.dawn_gun, (244, 190, 150)),
    'reikan': ('unique', o.cold_sweat),
    'toyou': ('unique', o.ocean_shot),
    'idaten': ('unique', o.straw_sandals),
    'seikan': ('unique', o.letter),
    'shingari': ('unique', o.rear_lantern, NIGHT),
    'kishi': ('unique', o.propeller),
    'hayauchi': ('unique', o.revolver),
    'ichigeki': ('unique', o.single_bullet),
    'okami': ('unique', o.clawed_ball, (164, 190, 216)),
    'jinzou': ('unique', o.tag_and_gear, NIGHT),
    'kouki_weak_e': ('weak', o.dim_bases),
    'kaifuku_slow_e': ('weak', o.hourglass),
    'shittou': ('weak', o.wild_pitch),
    'keidan': ('weak', o.feather_ball),
    'okubyo': ('weak', o.white_cloth),
    'ensen': ('weak', o.wilted_flower),
    'neoki': ('weak', o.alarm_clock),
    'kyouun': ('weak', o.rain_cloud),
    'choushi_kyokutan': ('weak', o.up_and_down),
    'moody': ('weak', o.fickle_sky),
    'slow_start': ('weak', o.ball_and_chain),
    'error_prone': ('weak', o.dropped_ball),
    'gopher': ('weak', o.pierced_helmet),
    'fragile': ('weak', o.cracked_cup),
    'kitsunetsuki': ('weak', o.fox_mask),
    'big_swing': ('weak', s.sealed_order),
    'clumsy': ('weak', s.sealed_order),
    'disobedient': ('weak', s.sealed_order),
    'defeatist': ('weak', s.sealed_order),
    'no_flak': ('weak', s.sealed_order),
    'straggler': ('weak', s.sealed_order),
    'false_report': ('weak', s.sealed_order),
    'petrified': ('weak', s.sealed_order),
    'timid_pitch': ('weak', s.sealed_order),
    'flat_ball': ('weak', s.sealed_order),
    'out_of_ammo': ('weak', s.sealed_order),
    'wild_fire': ('weak', s.sealed_order),
    'shaken': ('weak', s.sealed_order),
    'narrow_view': ('weak', s.sealed_order),
    'code_leak': ('weak', s.sealed_order),
    'conceit': ('weak', s.sealed_order),
    'big_eater': ('weak', s.sealed_order),
}


def framed(rank, ground):
    """レア度の色の枠と、地の色。特だけは、内側に金の枠を重ねる。"""
    color, light, plain = FRAMES[rank]
    im = Image.new('RGBA', (SIZE, SIZE))
    d = ImageDraw.Draw(im)
    d.rectangle([1, 0, 22, 23], fill=INK)
    d.rectangle([0, 1, 23, 22], fill=INK)
    d.rectangle([1, 1, 22, 22], fill=color)
    d.line([(1, 1), (22, 1)], fill=light)
    d.line([(1, 1), (1, 22)], fill=light)
    d.rectangle([3, 3, 20, 20], fill=ground or plain)
    if rank == 'toku':
        d.rectangle([2, 2, 21, 21], outline=GOLD_DARK)
        d.line([(2, 2), (21, 2)], fill=GOLD)
        d.line([(2, 2), (2, 21)], fill=GOLD)
        d.point([(1, 1), (22, 1), (1, 22), (22, 22)], fill=WHITE)
    return im


def outlined(draw_shape):
    """形を描き、まわりに1ドットの輪郭線を付ける。枠からはみ出した分は切る。"""
    art = Image.new('RGBA', (SIZE, SIZE))
    draw_shape(ImageDraw.Draw(art))
    out = Image.new('RGBA', (SIZE, SIZE))
    for y in INNER:
        for x in INNER:
            if art.getpixel((x, y))[3]:
                out.putpixel((x, y), art.getpixel((x, y)))
            elif any(art.getpixel(p)[3] for p in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1))):
                out.putpixel((x, y), INK + (255,))
    return out


def icon(rank, draw_shape, ground=None):
    return Image.alpha_composite(framed(rank, ground), outlined(draw_shape))


def main():
    sheet = Image.new('RGBA', (SIZE * len(ICONS), SIZE))
    for i, spec in enumerate(ICONS.values()):
        sheet.paste(icon(*spec), (i * SIZE, 0))
    sheet.save(OUT, optimize=True)
    print('abilities', sheet.size, os.path.getsize(OUT))


if __name__ == '__main__':
    main()
