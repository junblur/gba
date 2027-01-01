# 設計書 2章 ファイル構成

入口は [CLAUDE.md](../CLAUDE.md)。絶対ルールと、章の一覧はそちらにある。

**書くこと**: どのファイルが何を受け持つか

**書き足す場所**
- 新しい `js/` のファイル → `js/` の並びの中で、仲間のファイルの近くに1行（`main.js` は最後のまま）
- 新しい絵・音のフォルダ → `img/`・`sound/` の並び。自動生成なら「手で直さない」と書く
- 1ファイル1行。くわしい決まりは、それぞれの章に書く

<!-- ここから本文 -->

## 2. ファイル構成と役割分担
```text
/
├─ index.html       # エントリーポイント（#app マウント先・module読み込み）
├─ style.css        # 既存レトロUIスタイル（末尾追記ルール）
├─ CLAUDE.md        # 設計書の入口（絶対ルール・章の一覧・書き足し方）
├─ docs/            # 設計書の本文（章ごとに19ファイル）
├─ img/fronts/      # 戦線ごとの景色（自動生成。手で直さない）
├─ img/map/         # 戦線を選ぶ画面の古い地図（自動生成。手で直さない）
├─ img/bomb/        # 爆撃の画面の敵機・爆弾・爆発・防空壕（自動生成。手で直さない）
├─ img/march/       # 任務へ出るときの、行軍する2人と流れる景色（自動生成。手で直さない）
├─ img/alarm/       # 爆撃が来たときの、逃げる2人とサイレン（自動生成。手で直さない）
├─ img/finish/      # 試合が終わったときの、主人公と平田と軍帽（自動生成。手で直さない）
├─ img/surgery/     # 手術の差し込みの人と部屋、承諾書の拇印と走り書き（自動生成。手で直さない）
├─ img/hud/         # 画面の上の、体力・ツキ・食糧・士気と、拠点の札の絵（自動生成。手で直さない）
├─ img/talk/        # 会話の画面の立ち絵と小物（自動生成。手で直さない）
├─ img/smoke/       # 一服の画面の箱・ライター・手・炎・煙（自動生成。手で直さない）
├─ img/pyo/         # 軍票「ピョー」の札（自動生成。手で直さない）
├─ img/store/       # 交換所の倉庫・台・秘伝書・灯り・戸（自動生成。手で直さない）
├─ img/bowl/        # 四人の丼勝負の背景・真の姿・隊員の後ろ姿と顔・黒い丼（自動生成。手で直さない）
├─ img/den/         # 賭場の丼・サイコロ・出目の木札・雑嚢・狐の面（自動生成。手で直さない）
├─ img/bath/        # 休養するときの、ドラム缶の風呂と2人（自動生成。手で直さない）
├─ img/voyage/      # 船の差し込みの、貨物船・海・桟橋と2人（自動生成。手で直さない）
├─ img/faceoff/     # 試合の前の、部隊章と「対陣」「決戦」の筆文字（自動生成。手で直さない）
├─ img/well/        # 賭場へ入るときの、井戸の断面と縄の2人、狐の面、紅い幕（自動生成。手で直さない）
├─ img/items.png    # 道具と拾い物の絵（自動生成。手で直さない）
├─ img/shelf.png    # 九つの棚の板（自動生成。手で直さない）
├─ img/medals.png   # 勲記に大きく出す勲章の絵（自動生成。手で直さない）
├─ img/condition.png # 調子の印（自動生成。手で直さない）
├─ img/status.png   # ケガと病気の絵（自動生成。手で直さない）
├─ img/abilities.png # 特殊能力の絵（自動生成。手で直さない）
├─ img/commands.png # 試合の「伝令・固有・交代」の絵（自動生成。手で直さない）
├─ img/moves.png    # 隊員ごとの固有の技の絵（自動生成。手で直さない）
├─ img/messengers.png # 隊員ごとの伝令の絵（自動生成。手で直さない）
├─ sound/           # 環境音・爆撃の効果音・出撃のラッパ（自動生成。手で直さない。tools/sound/ の ambience.py・bomb_effects.py・bugle.py・alarm.py・stamp.py・store.py・dice.py・smoke.py・surgery.py・well.py・bath.py・tank.py・crash.py・gunfire.py・sheep.py・radio.py・voyage.py・faceoff.py で作り直す）。bgm_match・bgm_late・bgm_final・bgm_final_late.m4a は試合の曲、chance_*.m4a は好機の曲（チャンステーマ）、jingle_*.m4a は試合が終わったときの曲、bgm_homeward.m4a は結末の曲、bgm_camp.m4a は拠点の曲、bgm_enlist.m4a は入隊届の曲、bgm_order.m4a は試合前のオーダーの曲、README.md は音の素材の作者名とライセンス（どちらも消さない）
├─ tools/make_icons.py  # ブラウザのタブとホーム画面のアイコン（icons/。夏帽をかぶった白球）を作り、index.html の番号も付け直す。タブ用（32）は、細かい所を省いた別の絵
├─ tools/stamp_images.py # 絵の番号を付ける。img/ の絵を作り直したら、最後に必ず実行する
└─ js/
   ├─ config.js     # 定数定義（戦線・任務・病気・勲章・定期イベント・最大週数等）
   ├─ items.js      # 道具・配給タバコ・食べ物・鬼哭島アイテム定義（ITEM_DEFS, createInitialItems, useItem）
   ├─ tobacco.js    # 煙草の一覧と、闇煙草の中身（ITEM_DEFS に入る。使う処理は items.js の useItem）
   ├─ rations.js    # 戦線の食べ物・体力や士気の物・治す物・備え・珍品の一覧と、故郷の手紙の文（ITEM_DEFS に入る）
   ├─ ration_use.js # 道具を使う入口（useBagItem）。rations.js の物の効き目。煙草と前からある食べ物は items.js に渡す
   ├─ curio_use.js # 珍品の効き目（名無しの缶詰・試作品・台本・慰問袋・撃球奥義書）
   ├─ gear.js      # 備え。使っておくと、あとの任務・週・試合で効く道具の残りと効き目
   ├─ ration_find.js # 任務に成功したとき、道具が見つかる確率と、戦線ごとの出やすさ
   ├─ medal_defs.js # 勲章の表（条件・効き目・勲記の文）
   ├─ medals.js     # 勲章の数え方と、任務・帰還・爆撃・試合での効き目
   ├─ medal_scenes.js # 「勲章授与」の会話
   ├─ ui_medal.js   # 勲記の画面
   ├─ ui_bag.js     # 道具袋の一覧と、種類の切り替え
   ├─ item_icon.js  # 道具と拾い物の絵（道具袋・ごほうび・会話・帰還の画面）
   ├─ characters.js # 主要登場人物・初期部隊員（ユニーク枠）定義
   ├─ roster.js     # 途中のセーブの隊員を、いまのキャラクター設定に合わせる
   ├─ save_store.js # セーブの読み書きと、はじめの状態
   ├─ migrate.js   # 前の版のセーブを、いまの形に直す（save_store.js が使う）
   ├─ rescue.js     # 画面を出せないセーブを、すぐ手前からやり直せるようにする
   ├─ bench.js     # ベンチの控え4人（最初の試合の前に入る。赤井三兄弟と入れ替わる。赤井男と替わる1人は「炊飯係」）
   ├─ abilities.js  # 特殊能力の一覧（ABILITY_DEFS）と判定ヘルパー（addAbility, removeAbility, calcAbilityBonus, calcWarEffect）
   ├─ ability_ranks.js # 任務と試合でもらえる能力（レア度 丙・乙・甲・特）
   ├─ ability_unique.js # 固有の能力（主人公だけのものと、隊員ごとのもの）
   ├─ ability_weak.js # 弱点・病癖
   ├─ ability_awards.js # 能力のもらい方（任務・試合・最終戦）と、次の主人公への引き継ぎ（生還勲章・二重人格・異界還リ）
   ├─ match_deeds.js # 試合での活躍の点数（殊勲と敢闘を決める）
   ├─ ui_ability.js # 能力の絵と札（色でレア度を見分ける）
   ├─ ability_show.js # 試合中に、どの能力が効いているかを調べる（相手の分も）
   ├─ ui_ability_show.js # 試合中の能力の帯・カードの印・一覧の画面
   ├─ events.js     # 出来事が起きる条件・ページの進み・もらえるもの（会話は *_scenes.js に書く）
   ├─ meeting_scenes.js # 平田・黒田・ガスパル・佐伯との出会いと、平田の握り飯の会話
   ├─ rescue_scenes.js # 撃墜された鷲尾を助ける話と、「九死一生」の会話
   ├─ smoke_scenes.js # 「泉水・堰口と一服」の会話
   ├─ hayase_scenes.js # 南方への転戦命令「荷の底の包み」と、早瀬の申し込み・着任・「神速」の会話
   ├─ manzai_scenes.js # 「平田と漫才」の会話
   ├─ gaspar_scenes.js # 「ガスパルの特訓」の会話
   ├─ buddy_scenes.js # 「平田の稽古」の会話
   ├─ pair_scenes.js # 「泉水と堰口の稽古」の会話
   ├─ saeki_scenes.js # 「佐伯の約束」の会話
   ├─ kuroda_scenes.js # 「黒田軍曹の背中」の会話
   ├─ washio_scenes.js # 「鷲尾、四度目の空」の会話
   ├─ teim_scenes.js # テイムとの出会い（3回）の会話
   ├─ touji_scenes.js # 凍司との出会い（3回）と「狼の血」の会話
   ├─ scorpion_scenes.js # テイムの話「黒サソリの果たし状」の会話
   ├─ villain_scenes.js # 黒サソリの話「黒サソリ参上」「約束の一球」「悪党の頼みごと」の会話
   ├─ pirate_scenes.js # 番外試合の相手「海王団」との会話（遭遇・試合前・試合後）
   ├─ pirate_events.js # 海王団の話が起きる条件と、能力を覚える割合
   ├─ pitch_lesson_scenes.js # 特別な球を教わる6つの話の会話
   ├─ feast_scenes.js # 「同じ釜の飯」の会話
   ├─ snowman_scenes.js # 北方の話「雪だるまの見張り」の会話
   ├─ snow_scenes.js # 北方への転戦命令と「春に届いた冬服」の会話
   ├─ tank_scenes.js # 「戦車隊参上！」の会話
   ├─ convoy_scenes.js # 轟の5〜7台目の戦車と、西方への転戦命令の会話
   ├─ wrecks_scenes.js # 鷲尾と轟の話「壊した数くらべ」「空飛ぶ戦車」「乗る物のない夜」の会話
   ├─ tanker_scenes.js # 第3戦の前後の、轟と鬼頭の会話
   ├─ guard_scenes.js # 第4戦の招待状と、前後の「白手袋のわけ」の会話
   ├─ raid_scenes.js # 大空襲の、転戦命令と前後の会話
   ├─ bridge_scenes.js # 第5戦の転戦命令と、前後の「三分の橋」の会話
   ├─ homeward.js    # 結末「全員で帰る」の文・歩く順・名簿の中身（画面は ui_homeward.js）
   ├─ ui_homeward.js # 結末の画面（夕焼けの道を歩く全員の後ろ姿）
   ├─ gameover.js    # ゲームオーバーの文（倒れ方で変える）
   ├─ ui_gameover.js # ゲームオーバーの画面（雨の補給地の墓標）
   ├─ final_scenes.js # 最終戦の、最後の命令と前後の「全員、いるか」の会話
   ├─ find_scenes.js # 「拾い物はなんですか？」の会話と、見つかる週
   ├─ food_scenes.js # 「食べ物だ！」の会話と、見つかる週
   ├─ island.js     # 鬼哭島の棚の道具（見つかる所と確率・持ち出しの枠・荷・厄・効き目）
   ├─ ui_shelf.js   # 鬼哭島の「九つの棚」の画面と操作、拠点の「棚」のボタン、道具袋の帯
   ├─ island_scenes.js # 鬼哭島の話「九つの棚」の会話
   ├─ isle_night_scenes.js # 鬼哭島の話「島の夜」「肝試し」「十個目の棚」の会話
   ├─ kaii.js       # 怪異ルートの決まり（三〇七札を拾う・置く・取る、「気配」、1〜5段目の話が起きる条件）
   ├─ kaii_scenes.js # 怪異ルートの会話（名のない札・九つ目の棚・白い落下傘・二枚目）
   ├─ kaii_omen_scenes.js # 怪異ルートの会話、2段目「兆しの話」（逆さの通信・飯盒の昔話・冷めないお茶・迷わない男・早い返事・名前を呼べ）
   ├─ kaii_deep_scenes.js # 怪異ルートの会話、3段目（密林の散歩・紅い幕の夢・呼ぶ密林・招かれない客）
   ├─ kaii_end_scenes.js # 怪異ルートの会話、4段目（終戦の夜・幕の向こう・生還・異界還リ・数十年後）
   ├─ kaii_bowl_scenes.js # 怪異ルートの会話、5段目（赤井男が取り込まれる・みんなが来る・分離）
   ├─ kaii_end.js   # 怪異ルートの4・5段目の進み方（夜の鬼哭島、丼勝負の段、勝ち負けの判定、生還のごほうび、2つの結末）
   ├─ ui_night.js   # 夜の鬼哭島の画面と操作（「異」の印、だれもいない賭場、紅い幕）
   ├─ bowl_rules.js # 四人の丼勝負の決まり（札の山・倍率・必殺・二と二・控えの助け・敵の隙・交代・回復）。画面には触らない
   ├─ bowl_members.js # 四人の丼勝負に出る隊員の値（体力・札・球種・キレ）と、仲間の選び方
   ├─ bowl_skills.js # 四人の丼勝負での、固有の技・伝令・道具の効き目
   ├─ bowl_lines.js # 四人の丼勝負の、隊員のひとことと、審判擬キのさかさ言葉
   ├─ bowl_art.js   # 四人の丼勝負の絵の部品（敵・味方・サイコロ・ドットの数字と文字）
   ├─ bowl_stage.js # 四人の丼勝負の演出（丼・倍率・七・変形・外れ・控えの助け・敵の隙）と、早送り
   ├─ bowl_sound.js # 四人の丼勝負の効果音（計算で鳴らす）
   ├─ ui_bowl.js    # 四人の丼勝負の画面の入れ物（仲間選び・一面・二面の切り替え、ボタンの操作）
   ├─ ui_bowl_pick.js # 仲間と道具を選ぶ画面
   ├─ ui_bowl_fight.js # 勝負の画面と、1ターンの流れ
   ├─ ui_bowl_parts.js # 勝負の画面の部品（札・体力・選ぶ小窓・早見表）
   ├─ ui_kaii.js    # 九つ目の棚に置いた札と「気配」の見せ方（ui_shelf.js が使う）
   ├─ pyo.js        # 軍票「ピョー」のもらい方と、前の版の「評価」からの引き継ぎ
   ├─ exchange.js   # 交換所に並ぶ品・値段・交換の決まり
   ├─ ui_exchange.js # 交換所の画面と操作（店番は堰口）
   ├─ lizard_race.js # 闇競蜥蜴の計算（12匹の蜥蜴・出走表・掛け率・念じ・着順。調整する数字は `TUNE`）
   ├─ lizard_meet.js # 闇競蜥蜴の賭け・精算・セーブの決まり
   ├─ lizard_lines.js # 闇競蜥蜴の実況・平田の叫び・講評
   ├─ lizard_scenes.js # 闇競蜥蜴へ入るときと、帰るときの会話
   ├─ lizard_art.js # 闇競蜥蜴の蜥蜴の絵（コードで打つドット）
   ├─ lizard_track.js # 闇競蜥蜴の走路の絵（空・ヤシ・土・缶・ゴール）
   ├─ ui_lizard.js  # 闇競蜥蜴の画面と操作、拠点の「競」のボタン
   ├─ ui_lizard_race.js # 闇競蜥蜴のレースの場面（走路・実況・観覧席・ゴールの帯）
   ├─ command_dock.js # 司令本部の下のボタンと、「保」の選択
   ├─ den_scenes.js # 鬼哭島の話「井戸の底の賭場」の会話
   ├─ den.js        # 賭場の決まり（賭け・出目・途中の選択・雑嚢の預かりと没収）
   ├─ den_board.js # 賭場の盤の並べ方と、出す能力
   ├─ den_big.js   # 狐の大勝負の決まり（5番目に、能力を1つ賭ける）
   ├─ den_cleanse.js # 浄化の決まり（悪い道具を賭けて直す）
   ├─ den_snack.js # 狐のつまみ食いの決まり（何を食べるか）
   ├─ den_lines.js # 賭場の平田の表情とせりふ、胴元の声
   ├─ ui_den.js     # 賭場の画面（盤・丼・平田の反応）
   ├─ descent.js    # 賭場へ入るときの差し込み（井戸を下りる主人公と平田、最後に開く紅い幕）
   ├─ ui_den_cleanse.js # 浄化の盆・賭けている道具・結果の文
   ├─ ui_den_show.js # 賭場の雑嚢・7の札と、ゾロ目・ションベン・当たり・総取り・つまみ食い・大勝負・引き揚げの演出
   ├─ clinic_scenes.js # 軍医の孤島の話「人形の名前」の会話
   ├─ clinic.js     # 軍医の孤島（島の出方・手術の成功率と効き目）
   ├─ fielding_skill.js # 守備・肩力・捕球を、打席の結果に効かせる（両軍の失策も）
   ├─ upgrade_menu.js # 能力を上げる画面に並べる項目（二刀流なら、打つ力と投げる力の両方）
   ├─ ui_clinic.js  # 軍医の孤島の画面（手術を選ぶ・受ける・結果）
   ├─ clinic_consent.js # 手術を選ぶ「手術承諾書」と拇印
   ├─ clinic_record.js # 結果を見せる「手術記録」
   ├─ surgery.js    # 手術の差し込み（廊下の平田と、手術台の主人公）
   ├─ taicho.js     # お助け犬タイチョーの決まり（起きる週・確率、ピョーの額、覚える能力の選び方）
   ├─ taicho_scenes.js # お助け犬タイチョーの会話
   ├─ leech_scenes.js # 「ヒルがついてるよ」の会話
   ├─ watch_scenes.js # 北方の「雪の夜の見張り」の会話
   ├─ ambush_scenes.js # 北方の「吹雪の銃声」（ゲリラの襲撃）の会話
   ├─ radio_scenes.js # 南方の「大本営発表のラジオ」の会話
   ├─ sheep_scenes.js # 西方の3回続きの話「羊肉作戦」と「帰ラズノ道」の会話と、起きる週
   ├─ nicotine_scenes.js # 「煙草欠乏ス」の会話
   ├─ marco_scenes.js # 捕虜マルコの話「またお世話になります」の会話
   ├─ kiai_scenes.js # 九条剛の話「気合ガ足ラン」の会話
   ├─ shimazaki_scenes.js # 南方の島崎曹長の話「顔が怖い」の会話
   ├─ pyo_scenes.js # 「ピョーって何だ？」の会話（軍票と交換所の説明）
   ├─ tea_scenes.js # 九条司の話「お茶を一杯」の会話
   ├─ bonfire_scenes.js # 北方の樺山の話「火の番」の会話
   ├─ cat_scenes.js # 桐谷と松下の話「隊長には内緒で」の会話
   ├─ ace_scenes.js # 泉水とテイムの話「夜明けの決闘」「煙草と口笛」「今日のエース」の会話
   ├─ war_abilities.js # 能力の、任務・休養・帰還・爆撃での効き目
   ├─ hardship.js   # 戦場の厳しさ（任務の成功率・毎週の消耗・休養・帰還）
   ├─ illness.js    # 病気（戦線ごとのかかりやすさ、毎週の害、拠点の札）
   ├─ flow.js       # 進行ロジック（戦線選択・4週間任務・帰還・病気・爆撃・死因判定）と、主人公と隊員の用意・能力を上げる計算（createHeroAndTeam, ensureNineMembers, upgradeHero, toRank, getUpgradeCost, ALL_BREAKING_BALLS）
   ├─ royal_match.js # いま使っている御前試合の本体（進行・1打席の計算）
   ├─ lineup.js    # 試合前のオーダー（打順・守備位置・先発投手）と、隊員の調子。登板できるかも決める
   ├─ ui_lineup.js # 試合前のオーダー画面
   ├─ substitution.js # 試合中の選手交代（代打・代走・投手交代・守備交代）
   ├─ ui_substitution.js # 選手交代の画面
   ├─ rng.js       # 決まった種から作る乱数（同じ種なら同じ結果になる）
   ├─ runners.js    # 塁の走者の並び
   ├─ tactic_draw.js # 戦術カードを引く（レベルの運・全作戦）
   ├─ card_art.js   # 作戦カードの絵（1文字が1ドット）
   ├─ ui_card_art.js # 作戦カードの絵を、ぼけない形で画面に出す
   ├─ words.js      # 当時の野球の言葉に添える、今の言い方
   ├─ small_ball.js # 送りバント・スクイズ・盗塁・エンドラン・セーフティバントの、使える場面と結果
   ├─ shift.js      # 守備の布陣（打球の結果と、バントの成功率を変える）
   ├─ ui_shift.js   # 布陣の図と、布陣・バントの方向の選び方
   ├─ pass_play.js  # 敬遠の決まり（こちらと相手の両方。数字はすべてここ）
   ├─ ui_pass.js    # 敬遠のボタンと、確かめる欄
   ├─ match_stage.js # 試合の画面の動き（構え・映像・得点ボード・自操作式の順番）
   ├─ recap.js      # 指示のない打席の記録（得点ボードで見せる材料）
   ├─ board_view.js # 得点ボードの画面（指示のない打席を1打席ずつ見せる）
   ├─ crowd.js      # 得点ボードの下に並ぶ、うしろ姿の観客
   ├─ scoreboard.js # 回ごとの得点と安打の記録
   ├─ ui_scoreboard.js # 試合画面の上の、回ごとの得点板
   ├─ long_press.js # 長押しの見分け方
   ├─ control_switch.js # 操作のしかたと進め方の切り替え（端末に覚える）
   ├─ manual_rules.js # 自操作式の決まり（ずれ → 打席の確率）
   ├─ manual_view.js # 自操作式の画面（打つ・投げる）
   ├─ course.js     # 九分割の、球の来る場所と狙い打ち
   ├─ ui_confirm.js # 使う前に確かめる欄（固有の技・一気）
   ├─ fielding.js   # 打ったあとの、守備と走者の動き
   ├─ fielding_view.js # 打ったあとの、上から見たグラウンドの絵
   ├─ batted_spots.js # 打球の落ちる所と飛び方（結果には関わらない）
   ├─ field_stands.js # 打球を追う映像の、外野席と得点板
   ├─ fence_art.js # 柵の絵（材料ごと）
   ├─ dive_view.js # 好捕の大写し
   ├─ fine.js       # 好守備と「取ッタ！」の決まり
   ├─ fine_view.js  # 好守備の絵
   ├─ fine_parts.js # 好守備の絵の部品
   ├─ save_view.js  # 「取ッタ！」の絵
   ├─ out_play.js # 邪飛・内野飛球・本塁併殺・三重殺の決まり
   ├─ dp_view.js # 併殺の大写し
   ├─ wall_catch.js # 塀際の美技の決まり
   ├─ wall_view.js # 塀際の美技の大写し
   ├─ grand_view.js # 会心の本塁打の場面
   ├─ homer_far.js # 本塁打の飛距離
   ├─ field_positions.js # 守備の立ち位置
   ├─ talent.js     # 主人公の素質（始めるときに運で決める能力値・球種・特殊能力と、天才型）
   ├─ strengths.js  # 入隊届で選ぶ、主人公の得手
   ├─ member_stats.js # 投打の全部の能力値（持っていない値の補い方。試合と表示で同じ値を使う）
   ├─ pitcher_stamina.js # 投手の疲れ方と、疲れたときに出せる力
   ├─ pitch_types.js # 球種と球速（曲がり方・持ち味・相手の投手の球）
   ├─ special_balls.js # 教わって覚える特別な球
   ├─ pitch_lessons.js # 特別な球を教わる話（だれが・いつ・どの球を・だれと）
   ├─ mate_pitches.js # 仲間の投手の、変化球の成長
   ├─ match_abilities.js # 御前試合で、特殊能力がどの場面で効くか
   ├─ tactic_quirks.js # 手札や布陣を乱す能力（命令違反・独断専行・誤認報告・暗号漏洩・一六勝負）
   ├─ pitch_plan.js # 自操作式の配球（投げる場所と、打者の待ち）
   ├─ matchup.js    # 打者と投手の組み合わせ（利き手・フォーム・調子・高めの球）で効く能力の材料
   ├─ pitch_sequence.js # 打席の結果に合わせた、1球ごとの判定の並び
   ├─ pitch_call.js # 1球ごとの判定の表示（札・カウント・球数）
   ├─ call_paper.js # 判定と結果を書いた、縦書きの紙
   ├─ match_effects.js # 御前試合の演出（強さの判定と、画面に重ねる札・粒）
   ├─ turning_point.js # 勝負どころの演出（逆転・満塁弾・決勝打・サヨナラ・奪三振）
   ├─ turn_words.js # 勝負どころと「天王山」の筆文字の絵
   ├─ climax.js     # 「天王山」。終盤の大事な1打席の前に、打者と投手がにらみ合う演出（見た目だけ）
   ├─ fated.js      # 因縁ノ対決の決まり
   ├─ protest.js    # 判定への抗議の決まり
   ├─ protest_view.js # 判定への抗議の絵
   ├─ heat.js       # 終盤の熱さの決まり
   ├─ heat_view.js  # 汗と炎の絵
   ├─ bench_view.js # ベンチの万歳の絵
   ├─ festival.js   # 帽子投げ・照明弾・球審の溜めの決まり
   ├─ festival_view.js # 帽子投げ・照明弾・球審の溜めの絵
   ├─ brawl_view.js # 乱闘寸前の場面の絵（頭への死球のあと）
   ├─ innings.js    # 回の進み方と、表・裏の言葉、試合の終わり方（先攻・後攻）
   ├─ weather.js    # 試合の天気と風、球場ごとの風の特色
   ├─ ui_weather.js # 天気と風の札、雨と雪の絵
   ├─ park_traits.js # 球場ごとの、柵の形と地面のくせ
   ├─ ui_park.js # 球場の特徴の絵と言葉
   ├─ snow_ground.js # 雪の球場の、内野の雪と氷
   ├─ night_light.js # 延長戦の明かり
   ├─ hit_play.js   # 安打の結果（塁打・走者の進み方・本塁の勝負）を1つにまとめて決める
   ├─ home_rules.js # 三塁打と、本塁の勝負の決まり
   ├─ third_runner.js # 3塁の走者の勝負（犠牲フライの勝負と、野選）
   ├─ home_order.js # 作戦を選んでから打席を進めるまで（本塁へ走らせるかを、途中できく）
   ├─ home_play.js  # 本塁の勝負の大写し
   ├─ huddle.js     # 円陣の決まり
   ├─ huddle_view.js # 円陣の場面
   ├─ player_record.js # 選手の成績の数え方（試合ごとと、これまでの合計）
   ├─ ui_record.js  # 成績の帯・隊員の「戦績」・「戦闘詳報」
   ├─ ranking.js # 番付の指標と順位
   ├─ ui_ranking.js # 番付の画面
   ├─ feats.js      # 試合の記録12個と、増える士気
   ├─ ui_feats.js   # 記録を達成した隊員の「感状」
   ├─ key_play.js   # 勝負を分けた一打の選び方
   ├─ match_report.js # 「前線新聞」の見出しと記事
   ├─ ui_report.js  # 「前線新聞」の画面と、写真の再生
   ├─ match_settle.js # 試合が終わったときに、1回だけ決めるもの
   ├─ match_reward.js # 試合のごほうび（経験点・ピョー・道具・仲間の成長・士気）
   ├─ ui_reward.js  # ごほうびを受け取る賞状の画面
   ├─ cheer.js      # 喜びと悔しさの場面（地面は cheer_ground.js）
   ├─ cheer_ground.js # 喜びと悔しさの場面の地面
   ├─ comic.js      # 笑いの場面を、いつ・どれを出すかの決まり
   ├─ comic_view.js # 笑いの場面の絵（折れるバット・ズッコケ・お見合い・死球のあと）
   ├─ comic_parts.js # 笑いの場面の絵の部品（球・星・たんこぶ・汗と、野手の動き）
   ├─ quirk_view.js # 球場の地面のくせで、打球が変わる場面の絵
   ├─ ball_trail.js # 守備の画面の、向きが変わった球の通った跡
   ├─ mound_walk.js # 投手がマウンドへ向かう場面
   ├─ skill_show.js # 能力の見せ場（切リ札・火消シ・曳光弾）
   ├─ skill_words.js # 能力の見せ場・本塁の勝負・円陣の筆文字の絵
   ├─ ability_moments.js # 能力のための細かい場面と、牽制死・本塁での刺殺
   ├─ match_cues.js # 試合の、どの瞬間にどの音を鳴らすか（鳴らす部品は match_sound.js）
   ├─ match_sound.js # 試合の音・曲・環境音・爆撃の音・ラッパを鳴らす
   ├─ match_sound_data.js # 試合の音のデータ（計算で作った音）
   ├─ plate_gear.js # 球審と、捕手の防具（絵のデータは catcher_gear_data.js）
   ├─ catcher_gear_data.js # 捕手の防具の絵のデータ
   ├─ standing_catcher.js # しゃがんでいない捕手（敬遠で立つ・体で止める・それた球を追う）
   ├─ loose_ball.js # 死球・暴投・捕逸・振り逃げ・死守・報復の決まり（数字はすべてここ）
   ├─ loose_motion.js # それた球と、追いかける捕手の動き
   ├─ loose_view.js # 暴投・捕逸・死守の場面と音の時刻
   ├─ match_scene.js # 御前試合の打席の絵を画面に出し、1打席を再生する
   ├─ base_ground.js # 塁の大写しの地面と、どの塁かの札
   ├─ split_view.js # 同時に起きた2つの場面を、上下に分ける
   ├─ mirror.js # できた絵の左右を裏返す
   ├─ fielder_hands.js # 守っている人の、グラブをはめる手
   ├─ steal_play.js # 奪塁の記録（場面に渡す材料）
   ├─ steal_start.js # 奪塁の走り出し
   ├─ steal_view.js # 奪塁の場面
   ├─ pickoff.js # 牽制の決まり
   ├─ pickoff_view.js # 牽制の場面
   ├─ ui_pickoff.js # 牽制のボタンと、確かめる欄
   ├─ hidden_ball.js # 隠し球の決まり
   ├─ hidden_view.js # 隠し球の場面
   ├─ ui_hidden.js # 隠し球のボタンと、確かめる欄
   ├─ rundown.js # 挟殺の決まり
   ├─ rundown_view.js # 挟殺の場面と、手を選ぶボタン
   ├─ double_steal.js # 重盗（一・三塁）の決まり
   ├─ double_view.js # 重盗の場面
   ├─ ui_double.js # 重盗のボタンと、確かめる欄
   ├─ foe_double.js # 敵の重盗の決まり
   ├─ foe_double_view.js # 敵の重盗の場面と、守る側のボタン
   ├─ home_steal.js # 本盗（三塁、二・三塁）の決まり
   ├─ home_steal_view.js # 本盗の場面。敵の本盗でも使う
   ├─ ui_home_steal.js # 本盗のボタンと、確かめる欄
   ├─ foe_home.js   # 敵の本盗の決まり
   ├─ foe_home_view.js # 敵の本盗で、守る側が選ぶ画面
   ├─ pixels.js     # 絵のデータを画素に直し、場面を合成する
   ├─ art.js        # 試合画面の共通の絵（自動生成。手で直さない）
   ├─ duel_motion.js # 打席の流れ（結果と時刻 → 球・表情）
   ├─ pitching_form.js # 投手の投げ方・構え・足の上げ方
   ├─ twist_view.js # 竜巻で、体をひねってこちらを向いた投手の絵
   ├─ batting_form.js # 打者の足と手の構え・打法・軌道・振り抜きと、振り方3種類（普通・強振・巧打）
   ├─ after_swing.js # 打ったあとの打者の動きを、結果に合わせて選ぶ
   ├─ after_kinds.js # 打ったあとの動きの形（22種類）
   ├─ legends.js    # 伝説ノ型（打者10種類・投手7種類）の名前・説明・動き・得意と苦手
   ├─ form_curve.js # 時刻ごとの姿勢を、なめらかな曲線でつなぐ
   ├─ player_forms.js # 選手の利き手・フォーム・所作の割り当てと、フォームの得意・不得意
   ├─ form_growth.js # フォームごとの、上げやすい能力と上げにくい能力
   ├─ ui_forms.js   # 主人公のフォームと所作を選ぶ画面（入隊届の2枚目「動作検査」でも使う）
   ├─ form_preview.js # フォームの見本を動かす
   ├─ routines.js   # 打席に入るときと、投げる前の所作（見た目だけ）
   ├─ clutch_routines.js # 好機と窮地だけの、特別な所作（円から歩く打者・文字・確率。見た目だけ）
   ├─ duel_view.js   # 投手の後ろから見る画面の組み立て
   ├─ park_ground.js # 打席の画面の、柵の継ぎ板・芝の縞・箒の筋
   ├─ scene_air.js   # 試合画面の風（森の揺れ）と、遠くのかすみ
   ├─ akai.js        # 赤井三兄弟の人物と、補充兵との入れ替わり
   ├─ akai_scenes.js # 赤井三兄弟の会話
   ├─ akai_art.js    # 赤井三兄弟専用の部品（自動生成。手で直さない）
   ├─ ballparks.js   # 対戦相手ごとの球場（ヤシの球場と、北嶺守備隊の雪の球場、鉄甲連隊の西方の球場、近衛独立隊と帝国選抜隊（最終戦）の司令本部の球場、黒鉄大隊の橋の球場、海王団の甲板の球場）の色
   ├─ snow_park_art.js # 雪の球場の空と森（自動生成。手で直さない）
   ├─ west_park_art.js # 西方の球場の空と密林（自動生成。手で直さない）
   ├─ hq_park_art.js # 司令本部の球場の空・建物・木（自動生成。手で直さない）
   ├─ bridge_park_art.js # 橋の球場の空・橋・椰子（自動生成。手で直さない）
   ├─ deck_park_art.js # 甲板の球場の空・海・帆布（自動生成。tools/art/deck_park.py で作る。手で直さない）
   ├─ deck_view.js  # 甲板の球場の床・船べり・海・帆柱・水しぶき
   ├─ dust.js        # 試合画面の土ぼこり（踏み込みと捕球）
   ├─ team_colors.js # 対戦相手ごとのユニフォームの色と帽子のマーク
   ├─ extra_matches.js # 番外試合の表（週・相手・強さ・行う条件）
   ├─ rivals.js     # 対戦相手6部隊と海王団の選手・宿敵・能力と、相手の打撃と守りの計算
   ├─ rival_staff.js # 物語の相手の采配（継投・伝令・宿敵の固有戦術・奪塁と走打）
   ├─ rival_defense.js # 物語の相手が守るときの補正（疲れ・球速・変化球）
   ├─ unique_moves.js # 隊員ごとの固有の技（1試合に1回）
   ├─ messengers.js # 隊員ごとの伝令（走れる人・効き目・選ぶ操作）
   ├─ ui_messenger.js # 伝令に走らせる隊員を選ぶ画面
   ├─ tactics.js    # 戦術カードの一覧
   ├─ ui_nameplate.js # 試合の名札（名前・階級と、打者の能力の段階や投手の球数）
   ├─ ui_scout.js   # オーダー画面の「敵情」
   ├─ team_power.js # 自軍の戦力の計算と、戦力を文字にする区切り
   ├─ ui_team_power.js # 戦力の文字の表示（名簿の総合力と、オーダー画面の両チーム）
   ├─ versus.js     # 他部隊との対戦（部隊の保存・相手の合言葉・進み方）
   ├─ ui_versus.js  # 他部隊との対戦の画面
   ├─ helper_team.js # 対戦で貸し出す助っ人部隊
   ├─ gauntlet.js # 勝ち抜き戦の進み方（異変・戦利品・結果）
   ├─ gauntlet_foe.js # 勝ち抜き戦の相手から、引き抜いた選手を外す
   ├─ draft_pool.js # 選抜隊の候補と点数
   ├─ merit.js # 武勲の保存と、物語への引き継ぎ
   ├─ ui_gauntlet.js # 勝ち抜き戦の画面
   ├─ mixed_looks.js # ほかの部隊から選んだ選手の絵
   ├─ face_image.js # 画面に出す選手の顔
   ├─ ui_title.js # 表紙（物語と対戦を選ぶ）
   ├─ team_code.js  # 部隊を合言葉（英数字）にする・確かめて戻す
   ├─ guest_team.js # 合言葉の部隊を、対戦相手の形にする
   ├─ guest_defense.js # 合言葉の部隊が守るときの補正
   ├─ codec.js      # 文字列への変換と、壊れていないかの検査の部品
   ├─ soldier_art.js # 自作キャラの部品（自動生成。手で直さない）
   ├─ gaspar_art.js  # ガスパル専用の部品（自動生成。手で直さない）
   ├─ unique_shortstop_art.js # 堰口専用の部品（自動生成。手で直さない）
   ├─ unique_pitcher_art.js   # 泉水専用の部品（自動生成。手で直さない）
   ├─ hirata_art.js  # 平田専用の部品（自動生成。手で直さない）
   ├─ kuroda_art.js  # 黒田専用の部品（自動生成。手で直さない）
   ├─ saeki_art.js   # 佐伯専用の部品（自動生成。手で直さない）
   ├─ washio_art.js  # 鷲尾専用の部品（自動生成。手で直さない）
   ├─ teim_art.js    # テイム専用の部品（自動生成。手で直さない）
   ├─ touji_art.js   # 凍司専用の部品（自動生成。手で直さない）
   ├─ ui_status.js  # ケガと病気の絵と札
   ├─ ui_portrait.js # 名簿・隊員の詳しい画面・能力を上げる画面に出す顔
   ├─ ui_roster_tabs.js # 「見」の画面の切り替えボタン（隊員・道具袋・対戦）と絵
   ├─ ui_map.js      # 戦線を選ぶ地図（印・吹き出しの主人公・写真）
   ├─ ui_hud.js      # 画面の上の帯（週・ピョー・体力・ツキと、食糧・士気のゲージ）
   ├─ pyo_show.js   # 上の帯のピョーの数を、増減したときに動かして光らせる
   ├─ ui_orders.js   # 拠点の上の札（戦線・試合・経験と、病気のときだけ病名）
   ├─ ui_result.js   # 任務から帰還した画面（天幕の中の主人公と、戦果の紙と、成否の判）
   ├─ ui_bomb.js     # 爆撃の画面（防空壕を選ぶ・爆弾が落ちる）
   ├─ talk_versions.js # 会話の絵の番号（自動生成。手で直さない）
   ├─ ui_event.js    # 会話の画面（景色の前で、立ち絵が近づいたり離れたりしながら話す）
   ├─ rival_art.js # 対戦相手の部品（自動生成。手で直さない）
   ├─ hayase_art.js # 早瀬専用の部品（自動生成。手で直さない）
   ├─ yukimura_art.js # 雪村専用の部品（自動生成。手で直さない）
   ├─ mikage_art.js  # 御影少尉専用の部品（自動生成。手で直さない）
   ├─ himuro_art.js  # 氷室大尉専用の部品（自動生成。手で直さない）
   ├─ amagi_art.js   # 天城中尉専用の部品（自動生成。手で直さない）
   ├─ shishidou_art.js # 獅子堂曹長専用の部品（自動生成。手で直さない）
   ├─ scorpion_art.js # 黒サソリ専用の部品（自動生成。手で直さない）
   ├─ shark_art.js   # シャーク専用の部品（自動生成。手で直さない）
   ├─ tanker_art.js  # 鉄甲連隊の轟と鬼頭専用の部品（自動生成。手で直さない）
   ├─ rival_faces.js # 対戦相手の2種類の顔を、試合ごとにランダムに振り分ける
   ├─ recruit_art.js # 補充兵の全員が使う部品（自動生成。手で直さない）
   ├─ player_looks.js # 自軍の隊員が使う絵（専用・補充兵・共通）を、id で決める
   ├─ ambience.js    # 環境音（場面に合う音を選び、くり返し流し、1秒かけて入れ替える）
   ├─ bgm.js         # 曲（入隊届・拠点・試合前・試合・好機・結末。場面に合う曲を流し、入れ替え、勝負どころで小さくする。試合が終わったときの曲と、結末の曲も）
   ├─ chance_tunes.js # 好機の曲（チャンステーマ）を、場面で選ぶ
   ├─ bgm_data.js    # 曲の場所・音量・くり返す範囲
   ├─ handbook.js   # 手引書「野球操典」。本を開く・めくる・閉じる
   ├─ handbook_pages.js # 手引書の文章（全9章）と、作戦の札の説明（TACTIC_NOTES）
   ├─ handbook_lists.js # 手引書の一覧（能力・変化球・道具・札）。ゲームのデータから作る
   ├─ handbook_figures.js # 手引書の動く絵
   ├─ sound_switch.js # 「SOUND」のスイッチの入／切を覚える（ゲームのセーブとは別）
   ├─ bomb_sound.js # 爆撃の効果音（敵機の通過・爆弾の落下と爆発）を、絵の時刻に合わせて鳴らす
   ├─ sortie.js     # 任務へ出るときの差し込み（帯の中を、主人公と平田が行軍する）
   ├─ bath.js       # 休養するときの差し込み（ドラム缶の風呂につかる主人公と平田）
   ├─ voyage.js     # 船で渡るときと、迎えの船が来ないとき（帰還の延期）の差し込み
   ├─ alarm.js      # 爆撃が来たときの差し込み（帯の中を、主人公と平田が逃げる）
   ├─ finish.js     # 試合が終わったときの差し込み（勝敗に応じて、主人公と平田が動く）
   ├─ faceoff.js    # 試合の前の差し込み（両軍の部隊章がぶつかり「対陣」が出る）
   ├─ team_badge.js # 部隊名に添える小さい部隊章と、試合の画面に出す3文字の略称
   ├─ faceoff_data.js # 試合の前の音の場所と音量（自動生成。手で直さない）
   ├─ preloads.js   # このあと出るかもしれない差し込みの絵とラッパを、先に読む
   ├─ insert.js     # 差し込みを出す・飛ばす・続けて出す（出撃・敵襲・試合の前とあと・手術・賭場・休養・船で使う）
   ├─ bugle.js      # 差し込みの音（出撃のラッパ、敵襲のサイレン、帰還の画面の判）
   ├─ ui_command.js # 試合の「伝令・固有・交代」のボタンと絵
   ├─ ui_enlist.js  # 入隊届の画面（書き込む紙と「受理」の判）
   ├─ ui_smoke.js   # 一服の画面（箱・火・一服・煙の4つの場面）
   ├─ smoke_sound.js # 一服の画面の音
   ├─ smoke_data.js # 一服の音の場所と音量（自動生成。手で直さない）
   ├─ store_sound.js # 交換所の音（戸・交換・秘伝書）
   ├─ store_data.js # 交換所の音の場所と音量（自動生成。手で直さない）
   ├─ lizard_sound.js # 闇競蜥蜴の音（その場で計算して鳴らす。音のファイルはない）
   ├─ dice_sound.js # 賭場のサイコロが転がる音と、当たり・総取り・ゾロ目・ションベン・つまみ食いの音
   ├─ dice_data.js  # 賭場の音の場所と音量（自動生成。手で直さない）
   ├─ bugle_data.js # ラッパの場所と音量（自動生成。手で直さない）
   ├─ talk_sound.js # 会話の場面の音（轟の戦車・鷲尾の戦闘機の墜落・北方の銃声・羊の声・南方のラジオ）
   ├─ gunfire_data.js # 銃声・雪・氷の音の場所と音量（自動生成。手で直さない）
   ├─ sheep_data.js # 羊の声と、わき水の音の場所と音量（自動生成。手で直さない）
   ├─ radio_data.js # ラジオの雑音・野球の中継・敵機・爆弾の音の場所と音量（自動生成。手で直さない）
   ├─ crash_data.js # 戦闘機の墜落の音の場所と音量（自動生成。手で直さない）
   ├─ tank_data.js  # 戦車の音の場所と音量（自動生成。手で直さない）
   ├─ alarm_data.js # 敵襲のサイレンの場所と音量（自動生成。手で直さない）
   ├─ stamp_data.js # 帰還の画面の判の音の場所と音量（自動生成。手で直さない）
   ├─ bath_data.js  # 休養の差し込みの音の場所と音量（自動生成。手で直さない）
   ├─ voyage_data.js # 船の差し込みの音の場所と音量（自動生成。手で直さない）
   ├─ well_data.js  # 井戸を下りる音の場所と音量（自動生成。手で直さない）
   ├─ surgery_data.js # 手術と拇印の音の場所と音量（自動生成。手で直さない）
   ├─ effect_player.js # 効果音を読み、決まった時刻に鳴らす部品（爆撃・ラッパ・賭場のサイコロが使う）
   ├─ bomb_sound_data.js # 爆撃の効果音の場所と音量（自動生成。手で直さない）
   ├─ ambience_data.js # 環境音の場所と音量（自動生成。手で直さない）
   ├─ ui.js         # 画面描画関数群（既存HTML構造・クラス名を絶対維持）
   └─ main.js       # state管理・localStorageセーブ/ロード・イベント委譲（data-action）
```

### いまのゲームが読み込んでいないファイル
`main.js` からたどれない、前の作りのファイル。**新しい機能はここに足さない。** `ui_views.js` のほかは、`tests/` のテストが使っているので、消す前にテストも確かめる。

- `audio.js`: 効果音を鳴らす部品
- `sound.js`: 効果音の定義
- `data.js`: 選手・チーム・状態の形と初期値
- `persist.js`: 保存データの作成・検証・移行
- `idb.js`: 保存先（IndexedDB）の入れ物
- `timeout.js`: 保存先などを待ちすぎないための時間切れ
- `teamio.js`: チームの書き出しと読み込み
- `training.js`: 練習の抽選と、能力への反映
- `rank.js`: 能力値を S〜G にする
- `match.js`: 前の作りの試合の計算（いまの試合は `royal_match.js`）
- `replay.js`: 試合の再生の時間管理
- `timeline.js`: 試合の再生の時間軸
- `scene.js`: 画面に場面と小さな絵を貼る
- `fit.js`: 場面の窓の大きさ
- `frame.js`: 外枠の中の窓と本文の高さ
- `layout.js`: 外枠の寸法と色
- `ui_views.js`: 名簿・隊員の詳しい画面・一服の画面

---

