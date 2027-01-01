# 設計書 3章 データ構造（`state`）

入口は [CLAUDE.md](../CLAUDE.md)。絶対ルールと、章の一覧はそちらにある。

**書くこと**: セーブに入るデータの名前と意味

**書き足す場所**
- 週・戦線・体力・食糧など → 「進行・資源」
- 隊員に付くデータ → 「チーム」
- 一度きりの印・回数・病気 → 「病気・フラグ・回数」
- 道具袋・備え・画面の状態 → 「道具・UI状態」
- 前の版のセーブにない場合にどう扱うかも、必ず書く

<!-- ここから本文 -->

## 3. 主要データ構造（`state`）
- **進行・資源**: `week` / `tourWeeksLeft` / `front` (`north` | `west` | `south` | `curse`（鬼哭島） | `karakuri`（軍医の孤島。`front` には入れず、画面 `clinic` だけで進む）) / `stamina` / `food` / `morale` / `luck` / `pyo`（軍票「ピョー」）/ `pyoPending`（任務で稼ぎ、帰還のときに受け取る分）/ `pyoTotal`（集めた合計。使っても減らず、終わりの画面に出す）。前の版の `rating`（評価）は、はじめの50を引いた残りを `pyo` と `pyoTotal` に移して消す（`js/pyo.js`）
- **経験点（`points`）**: 単一数値ではなく、以下の4種類オブジェクトで管理する。
  - `points: { strength: 0, agility: 0, tech: 0, breaking: 0 }`
    - `strength`（**筋力**）: 西方戦線・150週連続爆撃などで獲得。主に パワー・球速・スタミナ の強化に使用。
    - `agility`（**素早さ / 敏捷**）: 北方戦線（野手）などで獲得。主に 走力・守備力・捕球 の強化に使用。
    - `tech`（**技術**）: 南方戦線・150週連続爆撃などで獲得。主に ミート・コントロール・守備力・捕球 の強化に使用。
    - `breaking`（**変化球**）: 北方戦線（投手）などで獲得。主に 変化球の習得・レベルアップ に使用。
  - ※セーブデータ互換: 旧セーブデータ等で `state.points` が数値（`number`）だった場合は、ロード時に `{ strength: n, agility: n, tech: n, breaking: n }` 等へ変換または補完する。
- **チーム**: `team`（先頭が主人公。投手は `speedKmh`, `control`, `staminaStat`, `breakingBalls` ／ 野手は `trajectory`, `meet`, `power`, `speed`, `arm`, `defense`, `errorAvoid`。共通で `pos`, `subPos`（サブポジション配列）, `abilities`, `status`, `statusWeeksLeft`, `isUnique`, `originPref`, `originSchool` を保持）
- **病気・フラグ・回数**:
  - 病名は、各隊員の `status` に入れる（7章の病気一覧）
  - `eventFlags`: `{}`（1回限りイベント・手榴弾出現済み・即死回避発動済み等）
  - `eventCounts`: `{ rat: 0, slug: 0, tank: 0, railRepair: 0, scorchedEarth: 0 }`
  - 海王団の話（9章）: `eventCounts` の `pirate`・`pirate_eve`・`pirate_after` と、試合の結果 `eventFlags.pirateMatch`（`win` | `lose` | `draw`）。前の版のセーブになければ、まだ見ていないものとする
  - `visitedFronts`: `[]`（北方・西方・南方・鬼哭島 `curse` の訪問記録。はじめの3つがそろうと鬼哭島へ行ける。現れた知らせは最初の1回だけで、`eventFlags.hasSeenIsland` に残す。訪ねたあとの出方は9章の「鬼哭島の出方」で、いま消えている印は `eventFlags.isIslandGone`）
  - `clinic`: 軍医の孤島にいる間だけの記録。手術の前は `{}`、あとは `{ id, label, isSuccess, changes, learnt, role, logs }`（変わった数の前とあと・覚えた能力・付いた守備位置）、島を出ると `null`。島が見えているかは `eventFlags.isClinicOpen`、次に現れてよい週は `eventFlags.clinicNextWeek`
  - `den`: 賭場の記録 `{ played, board, bag, game, peek, taken, isClosed }`。`bag` は雑嚢に預かっている能力、`isClosed` はこの派遣ではもう入れない印。戦線を選ぶと `null` に戻る（1回の派遣で5番まで）。`hasSwitched` は張り替えたか。`game` の `isChosen` は1つ目を見て選び終えたか、`isFolded` は降りたか、`isSmelly` は平田の勘。`isOffering` は油揚げを供えるか選んでいるか、`isFree` は供えて最初の1勝負が無料か、`hasSniffed` は平田の靴下で振り直したか、`hasSpilled` はサイコロがこぼれたか、`hasSnacked` は狐がつまみ食いしたか（どれも1回の派遣で1度）。`game` の `isSpilled` はこぼれる勝負か、`isCalling` はゾロ目・こぼれたときの掛け声を見せている間か、`cost`・`isSwitched` はこぼれたときに戻す分、`snack` は狐が食べた物 `{ kind, food, isRefusing }`（なければ `null`）、`isSnacking` はそれを見せている間か。`big` は5番目の「狐の大勝負」の様子 `{ step, stake }`（`step` は `offer`・`pick`・`set`。なければ `null`）で、`cleanse` は浄化の様子 `{ step, kind, isFresh }`（`step` は `pick`・`set`。なければ `null`）、`cleanseTries` は浄化に挑んだ回数。`game` の `cleanse` は賭けた道具の種類、`mended` は直った結果 `{ from, to, note, pushed, isLast }`、`isYield` は振らずに直したか。`game` の `stake` は賭けた能力、`raised` は当たったときに変わる能力、`isLost` は賭けた能力を失ったか。出目は張ったときに決めて `game` に残すので、開き直しても変わらない
  - `exchange`: 交換所に並ぶ品 `{ goods, books, bought, isVisited }`。帰還して最初に入ったときに抽選し、帰還するたびに `null` に戻る。`saveAsk`: 司令本部で「保」を押したあとの選択（`menu` | `end`）。開き直すと閉じる
  - `lizard`: 闇競蜥蜴の記録 `{ seed, race, winners, bet }`。`seed` は番組の種（出走表・掛け率・着順は、ここから毎回同じに作る）、`race` は次に走るレース（0〜3）、`winners` は一着の名前、`bet` は走っている賭け `{ type, picks, stake, nen }`（走っていなければ `null`、見物なら `picks` が空）。戦線を選ぶと `null` に戻る。前の版のセーブにはなく、ないときは、はじめて「競」に入ったときに作る。はじめの会話を見たかは `eventFlags.hasMetLizard`
  - `shelf`: 鬼哭島の棚の道具の置き場所 `{ out, bag }`（道具の種類の名前を並べる）。`out` は持ち出した物、`bag` は荷の中の物で、どちらにもなければ島の棚。前の版のセーブにはないので、厄1つと良い物を、枠に入るだけ持ち出していたことにする（`js/island.js` の `shelfOf`）
  - `toolMisses`: 浄化で外れた回数 `{ 道具の種類: 数 }`。派遣をまたいで残り、直ると `0` に戻る。前の版のセーブにはなく、ないときは0回とする
  - `kaii`: 怪異ルートの記録 `{ isPlaced, sense, leftWeek, night, hasWon, lostBy, bowl, ending }`（9章）。`night` は夜の鬼哭島で見ている所（`base`・`den`・`sure`・`boat`・`battle`。いなければ `null`）、`hasWon` は最後の勝負に勝ったか、`lostBy` は負けたわけ（`one` 一面・`two` 必殺・`other`）、`bowl` は丼勝負の段（勝負の途中はセーブに残さず、読み直すと夜の鬼哭島から）、`ending` は結末（`back` 生還・`lost` 異界還リ・ふつうは `null`）。`isPlaced` は三〇七札が九つ目の棚にあるか、`sense` は「気配」（0〜100）、`leftWeek` は札を置いて島を出た週（出る前は `null`）。前の版のセーブにはなく、ないときは `{ false, 0, null }` とみなす。次の怪異の話が起きてよい週は `eventFlags.omenNextWeek`。「名前を呼べ」の間だけ、`event` に `order`（三兄弟の並ぶ順番）と `answer`（呼んだ人。選ぶまではない）が入る。「紅い幕の夢」では `answer`（`spoken` か `silent`）だけが入る
  - `keptHonors`: 前のプレイの主人公から引き継ぐ能力の名前（`kunshou`・`futae`・`ikai`。6章）。前の版の `hasMedal: true` は、生還勲章だけを引き継いだものとして読む。
  - タイチョーの記録（9章）: `eventCounts` の `taicho_meet`（出会い）・`taicho`（くり返しの話）・`taicho_home`（引き取り）。`eventFlags` の `lastTaicho`（前回の話）・`taichoNextWeek`（次に起きてよい週）・`hasBeenRanked`（群れの順番を見た）。話の間だけ、`event` に `pyo`（拾った額）か `learner`（覚える人と能力 `{ id, ability }`）が入る。前の版のセーブにはなく、ないときは、まだ会っていないとする
  - `medalCounts`: 勲章のために数える数 `{ strikeouts, homers, wins, missions, dodges }`（4章）。前の版のセーブになければ0から数える。`citation` は、勲記を見せている勲章の id
  - `gameoverReason`: `string | null`（死因テキスト）
- **道具・UI状態**:
  - `viewTab`: `'team'` | `'items'` | `'ranking'`（「見」画面のタブ切り替え）
  - `rankKind`: 番付で見ている指標（5章）。なければ打率
  - 隊員の `record`: これまでの成績（5章）。`batting` の `sacs`（犠飛）・`steals`（奪塁）、`pitching` の `wins`・`losses`・`saves`、`far`（最長の本塁打）は、前の版のセーブになければ0から数える
  - 物語のセーブの外に残すもの: `quietfront.teams.v1`・`quietfront.versus.v1`・`quietfront.run.v1`・`quietfront.merit.v1`（15章）、`quietfront.control.v1`（操作のしかた。5章）
  - `items`: `[{ id, qty }]`（セーブデータ読み込み時に未定義なら `createInitialItems()` で補完）
  - `gear`: 効いている備え `{ 道具の id: 残り }`（4章）。週で効く物は残りの週、1回だけの物は `1`
  - `smokeMoods`: 煙草で、次の試合の調子が上がる隊員の id の並び（4章）。前の版のセーブになければ、だれも上がらない
  - `activeSmoke`: `{ id, name, line, desc } | null`（一服インサート表示用）

---

