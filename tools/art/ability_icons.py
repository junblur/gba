#!/usr/bin/env python3
"""特殊能力の絵（img/abilities.png）を描く。1つ24ドット四方で、横に1列。1ドットを1pxで見せる。枠の色がレア度。

使い方: python3 tools/art/ability_icons.py   （描き直したら、python3 tools/stamp_images.py も実行する）
- 並びは ICONS の順で、js/abilities.js の ABILITY_DEFS と同じにする（tests/ability-icon.test.js が確かめる）
- 中の絵は ability_shapes.py（丙・乙・甲・特）、ability_shapes_new.py（あとから足した丙・乙・甲）、
  ability_shapes_own.py（固有・弱点）、ability_shapes_weak.py（あとから足した弱点）、
  ability_shapes_more.py（共同作業者が足した32個）、ability_shapes_field.py（走塁・送球・天気の6つ）。輪郭線は自動で付ける
- 人や動物は描かず、道具や物で表す。実在の旗・紋章・勲章に見える絵は描かない
"""
import os

from PIL import Image, ImageDraw

import ability_shapes as s
import ability_shapes_field as f
import ability_shapes_more as m
import ability_shapes_new as n
import ability_shapes_own as o
import ability_shapes_weak as w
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
    'left_hunter': ('hei', n.hunting_bow),
    'frontal': ('hei', n.burst_gate),
    'flank': ('hei', n.flank_arrow),
    'crawl': ('hei', n.barbed_wire),
    'sapper': ('hei', n.pickaxe),
    'desperate': ('hei', n.split_shield),
    'rough_warrior': ('hei', n.great_axe),
    'left_seal': ('hei', n.padlock),
    'indirect_fire': ('hei', n.mortar_arc),
    'lie_in_wait': ('hei', n.periscope),
    'cook_duty': ('hei', n.mess_pot),
    'jinx': ('hei', n.tea_stalk),
    'war_song': ('hei', n.song_sheet),
    'reserve_unit': ('hei', m.spare_bats),
    'dispatch_rider': ('hei', m.horseshoe),
    'first_spear': ('hei', m.tasseled_spear),
    'slide_in': ('hei', m.slide_trail),
    'reinforcement': ('hei', m.canvas_truck),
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
    'detour': ('otsu', n.mountain_road),
    'breakthrough': ('otsu', n.center_wedge),
    'joint_charge': ('otsu', n.signal_whistle),
    'bamboo_spear': ('otsu', n.bamboo_lance),
    'double_edge': ('otsu', n.twin_edge),
    'wave_attack': ('otsu', n.rolling_waves),
    'lone_wolf': ('otsu', n.lone_tent, NIGHT),
    'reckless': ('otsu', n.locomotive),
    'night_fighter': ('otsu', n.flashlight, NIGHT),
    'maggot': ('otsu', n.scrub_bucket),
    'form_seal': ('otsu', n.paper_seal),
    'minefield': ('otsu', n.buried_mines),
    'short_battle': ('otsu', n.lit_match),
    'melee': ('otsu', n.crossed_rifles),
    'diversion': ('otsu', n.smoke_can),
    'victory_prayer': ('otsu', n.votive_tablet),
    'free_pass': ('otsu', n.open_gate),
    'cheer_lead': ('otsu', n.megaphone),
    'resourceful': ('otsu', n.go_board),
    'gun_sight': ('otsu', f.ring_sight),
    'rain_march': ('otsu', f.rain_boot, (92, 116, 146)),
    'wind_reader': ('otsu', f.windsock),
    'bench_voice': ('otsu', m.bench_and_voice),
    'massed_shots': ('otsu', m.loaded_clip),
    'tie_breaker': ('otsu', m.tug_rope),
    'keen_eye': ('otsu', m.lens_on_ball),
    'attrition': ('otsu', m.smoke_coil),
    'force_through': ('otsu', m.tank),
    'quick_draw_shot': ('otsu', m.half_drawn_blade),
    'lookout': ('otsu', m.watchtower),
    'high_velocity': ('otsu', m.fast_shell),
    'masterwork': ('otsu', m.sword_guard),
    'regroup': ('otsu', m.mended_cup),
    'night_watch': ('otsu', m.lit_hut, NIGHT),
    'head_hunt': ('otsu', m.broken_baton),
    'finisher': ('otsu', m.jaw_trap),
    'rifle_arm': ('otsu', m.mask_and_throw),
    'diving_catch': ('otsu', m.glove_in_dust),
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
    'envelopment': ('kou', n.half_ring),
    'all_out_attack': ('kou', n.signal_flare, NIGHT),
    'massed_fire': ('kou', n.crossfire, NIGHT),
    'fearless': ('kou', n.great_cup),
    'providence': ('kou', n.sunlit_cloud, (108, 150, 190)),
    'maverick': ('kou', n.signpost),
    'shoreline': ('kou', n.beach_block),
    'one_six': ('kou', n.one_and_six),
    'foraging': ('kou', n.full_basket),
    'triumph': ('kou', n.green_arch),
    'trump': ('kou', m.winning_card),
    'fire_brigade': ('kou', m.fire_hose),
    'last_bastion': ('kou', m.pillbox),
    'through_night': ('kou', m.night_to_dawn),
    'clean_sweep': ('kou', m.cast_net),
    'tracer': ('kou', m.tracer_throw, NIGHT),
    'one_breath': ('kou', f.rushing_boot),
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
    'kyuuhou': ('unique', o.nine_shelves),
    'omokaji': ('unique', o.ship_wheel, (150, 196, 214)),
    'futae': ('unique', o.two_faced_ball, (54, 34, 84)),
    'ikai': ('unique', o.unreachable_ball, (54, 34, 84)),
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
    'kokuu': ('unique', o.fang_in_void, NIGHT),
    'dokubari': ('unique', o.dripping_needle),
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
    'big_swing': ('weak', w.wild_swing),
    'clumsy': ('weak', w.bent_nail),
    'disobedient': ('weak', w.torn_order),
    'defeatist': ('weak', w.broken_sword),
    'no_flak': ('weak', w.torn_umbrella),
    'straggler': ('weak', w.dropped_pack),
    'false_report': ('weak', w.cracked_binoculars),
    'petrified': ('weak', w.chained_ball),
    'timid_pitch': ('weak', w.ball_away),
    'flat_ball': ('weak', w.straight_ball),
    'out_of_ammo': ('weak', w.empty_ammo_box),
    'wild_fire': ('weak', w.riddled_board),
    'shaken': ('weak', w.tilted_scale),
    'narrow_view': ('weak', w.keyhole_view),
    'code_leak': ('weak', w.open_codebook),
    'conceit': ('weak', w.hand_mirror),
    'big_eater': ('weak', w.stacked_bowls),
    'shy': ('weak', m.shy_door),
    'roll_over': ('weak', m.hooked_ball),
    'loose_end': ('weak', m.overfull_box),
    'slow_delivery': ('weak', m.open_cage),
    'cleanup_fear': ('weak', m.crushed_by_four),
    'off_sight': ('weak', f.broken_sight),
    'hesitant': ('weak', f.hesitant_steps),
    'funayoi': ('weak', w.rocking_boat, (150, 196, 214)),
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
