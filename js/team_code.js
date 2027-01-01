// 部隊を「合言葉」（英数字の文字列）にする・戻す。形は HK1.<base64url(中身 + CRC32)>。
// 番号は配った合言葉に入っているので、下の表は並べ替えも削除もしない。足すときは、必ずいちばん後ろに足す（抜けは tests/team-code.test.js が見つける）。
// 合言葉はほかの人が作るので、読むときは名前・数値・守備位置をすべて確かめ、おかしなものは断る
import { ABILITY_DEFS } from './abilities.js';
import { benchNameOf } from './bench.js';
import { memberName, UNIQUE_MEMBERS } from './characters.js';
import { b64UrlToBytes, bytesToB64Url, crc32 } from './codec.js';
import { STATUS_DEFAULT } from './config.js';
import { autoLineup, isUsableLineup } from './lineup.js';

const PREFIX = 'HK1.';
const CHECK_BYTES = 4;
const MAX_TEXT = 2000;
const NAME_LENGTH = 8;
const TEAM_SIZE = { min: 9, max: 24 };
const RECRUIT = '補充兵';

export const MEMBER_IDS = ['hero', 'hirata', 'kuroda', 'saeki', 'gaspar', 'unique_pitcher', 'unique_shortstop', 'washio', 'hayase', 'teim',
  'akai_1', 'akai_2', 'akai_3', 'bench_pitcher', 'bench_slugger', 'bench_runner', 'bench_fielder', 'mob', 'touji'];
export const ABILITY_IDS = ('kouki_up teppeki power_hit sekkou juukenjutsu houjutsu donou nebarigoshi hayaie kishou zangou haisui shiki_up clutch '
  + 'steal_pro yashuu engo fukuhei heitan buun intimidate iron_arm sogekishu danmaku kessenya taihou hitchu shinsoku kyokugei meisanbo walkoff '
  + 'ikkitousen dengeki fujimi goudan futoufukutsu shihei mujinzo kiki nankou hyakusen gaishuu gouchin shippuu hyappatsu kinjou zengun kunshou '
  + 'shien imon gunsen karakuri_arm secchu rappa juuhou reikan toyou idaten seikan shingari kishi hayauchi ichigeki kouki_weak_e kaifuku_slow_e '
  + 'shittou keidan okubyo ensen neoki kyouun choushi_kyokutan moody slow_start error_prone gopher fragile chouhan itten kitsunebi kitsunetsuki jinzou okami rouketsu '
  + 'left_hunter frontal flank crawl sapper left_seal indirect_fire lie_in_wait cook_duty jinx war_song detour breakthrough joint_charge bamboo_spear '
  + 'double_edge wave_attack form_seal minefield melee diversion victory_prayer cheer_lead resourceful envelopment all_out_attack massed_fire fearless providence triumph '
  + 'desperate lone_wolf short_battle big_swing clumsy disobedient petrified timid_pitch flat_ball wild_fire shaken narrow_view conceit big_eater '
  + 'rough_warrior reckless night_fighter maggot free_pass maverick shoreline one_six foraging defeatist no_flak straggler false_report out_of_ammo code_leak '
  + 'reserve_unit dispatch_rider first_spear slide_in reinforcement bench_voice massed_shots tie_breaker keen_eye attrition force_through quick_draw_shot lookout high_velocity masterwork regroup '
  + 'night_watch head_hunt finisher rifle_arm diving_catch trump fire_brigade last_bastion through_night clean_sweep tracer shy roll_over loose_end slow_delivery cleanup_fear '
  + 'one_breath hesitant gun_sight off_sight rain_march wind_reader kyuuhou omokaji kokuu dokubari funayoi futae ikai').split(' ');
export const BALL_NAMES = ['スライダー', 'カーブ', 'フォーク', 'シュート', 'シンカー', 'チェンジアップ',
  'カットボール', 'スローカーブ', 'ドロップ', 'SFF', 'スローシンカー', 'サークルチェンジ', 'ツーシーム', 'シンキングファスト',
  '高速スライダー', 'ナックルカーブ', 'ナックル', '高速シンカー', '高速シュート', '昇球'];
const POSITIONS = ['投', '捕', '一', '二', '三', '遊', '外'];
const STATS = [
  ['trajectory', 1, 4], ['meet', 1, 100], ['power', 1, 100], ['speed', 1, 100], ['arm', 1, 100], ['defense', 1, 100], ['errorAvoid', 1, 100],
  ['speedKmh', 80, 165], ['control', 1, 100], ['staminaStat', 1, 100],
];
// 主人公が選んだ利き手とフォーム。0 は「選んでいない」
const HEAD_FORMS = [
  ['throws', ['R', 'L']], ['bats', ['R', 'L', 'S']], ['pitchArm', ['over', 'three', 'side', 'under']],
  ['stance', ['square', 'open', 'closed', 'wide', 'narrow']], ['method', ['normal', 'kannushi', 'flamingo', 'pendulum', 'slide', 'nostep', 'hitch']],
];
// 所作は、あとから足したので、中身のいちばん後ろに置く。前の版の合言葉には無い。選んでいなければ書かない
const TAIL_FORMS = [
  ['batRoutine', ['none', 'swing', 'plate', 'point', 'feet', 'bow', 'hop', 'core', 'stretch', 'pat', 'gaze', 'line', 'breath', 'sleeve', 'whirl', 'far', 'trace']],
  ['pitchRoutine', ['none', 'salute', 'toss', 'arm', 'powder', 'breath', 'pound', 'blow', 'hide', 'nod', 'peer', 'dig', 'neck', 'brim', 'sweat', 'vow']],
];
// 構えや軌道は、さらにあとから足した。所作のうしろに置く。どれも選んでいなければ書かない
const LAST_FORMS = [
  ['setup', ['windup', 'relaxed', 'chest', 'face', 'low', 'tornado']], ['kick', ['normal', 'high', 'pause', 'quick']], ['hold', ['plain', 'flat', 'carry', 'crouch', 'loose', 'front']],
  ['swingPath', ['level', 'upper', 'down', 'inside', 'door', 'golf', 'chop']], ['follow', ['both', 'high', 'sweep', 'whip', 'stop']],
];
// 伝説ノ型（legends.js）。いちばんあとから足した
const LEGEND_FORMS = [
  ['batLegend', ['none', 'ippon', 'furiko', 'gani', 'kannushi', 'open', 'closed', 'level', 'tenbin', 'konnyaku', 'sori']],
  ['pitchLegend', ['none', 'tornado', 'masakari', 'submarine', 'nidan', 'nolook', 'quick', 'ufo']],
];
const LATER_FORMS = [TAIL_FORMS, LAST_FORMS, LEGEND_FORMS]; // 足した順。うしろの組を書くときは、前の組も書く
export const FORMS = [...HEAD_FORMS, ...LATER_FORMS.flat()];
const MAX_BALL_LEVEL = 7;
const BALL_BASE = 8; // 変化球は、種類 × 8 + レベルの1バイト

const ERRORS = {
  empty: '合言葉を、下の欄に貼り付けてください。',
  broken: '合言葉が途中で切れているか、変わっています。最後までコピーし直してください。',
  invalid: 'この合言葉の部隊は、試合に出せません。',
};
const fail = (code) => ({ ok: false, message: ERRORS[code] });

const clamp = (value, min, max) => Math.max(min, Math.min(max, Math.round(value)));
const toFullPosition = (pos) => (['左', '中', '右'].includes(pos) ? '外' : pos);
const isSafeName = (name) => name.length > 0 && [...name].length <= NAME_LENGTH && !/[<>&"'`\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/.test(name);
const cleanName = (name) => {
  const safe = [...String(name ?? '')].filter(isSafeName).slice(0, NAME_LENGTH).join('').trim();
  return safe || '主人公';
};

// ---- 書く ----
function kindOf({ id }) {
  const index = MEMBER_IDS.indexOf(id);
  return index < 0 ? MEMBER_IDS.indexOf('mob') : index;
}
const recruitNumber = ({ name }) => Number(/^補充兵(\d+)$/.exec(name)?.[1] ?? 0);

function memberBytes(member, position, index) {
  const isNamed = member.id === 'hero' || UNIQUE_MEMBERS.some(({ id }) => id === member.id);
  const mask = STATS.reduce((bits, [key], i) => (typeof member[key] === 'number' ? bits | (1 << i) : bits), 0);
  const subs = POSITIONS.reduce((bits, pos, i) => (member.subPos?.includes(pos) ? bits | (1 << i) : bits), 0);
  const abilities = [...new Set((member.abilities ?? []).map((ability) => ABILITY_IDS.indexOf(ability?.id ?? ability)))].filter((i) => i >= 0);
  const balls = (member.breakingBalls ?? []).filter(({ name }) => BALL_NAMES.includes(name));
  return [
    kindOf(member),
    ...(isNamed ? [] : [recruitNumber(member) || 100 + index]),
    POSITIONS.indexOf(toFullPosition(member.pos)) * 8 + (position ? POSITIONS.indexOf(position) : 0),
    subs, mask >> 8, mask & 255,
    ...STATS.filter(([key]) => typeof member[key] === 'number').map(([key, min, max]) => clamp(member[key], min, max)),
    balls.length, ...balls.map(({ name, lv, level }) => BALL_NAMES.indexOf(name) * BALL_BASE + clamp(lv ?? level ?? 1, 1, MAX_BALL_LEVEL)),
    abilities.length, ...abilities,
  ];
}

const formBytes = (forms, hero) => forms.map(([key, values]) => values.indexOf(hero?.[key]) + 1);

// 打順の9人を先に、控えをそのあとに並べる
export function encodeTeam({ team, savedLineup }) {
  const lineup = isUsableLineup(savedLineup, team) ? savedLineup : autoLineup(team);
  const starters = lineup.order.map((id) => team.find((member) => member.id === id));
  const members = [...starters, ...team.filter((member) => !starters.includes(member))].slice(0, TEAM_SIZE.max);
  const hero = team.find(({ id }) => id === 'hero');
  const name = [...new TextEncoder().encode(cleanName(hero?.name))];
  const bytes = Uint8Array.from([
    name.length, ...name,
    ...formBytes(HEAD_FORMS, hero),
    members.length, ...members.flatMap((member, i) => memberBytes(member, lineup.positions[member.id], i)),
    ...LATER_FORMS.flatMap((forms, i) => (LATER_FORMS.slice(i).flat().some(([key]) => hero?.[key]) ? formBytes(forms, hero) : [])),
  ]);
  const check = crc32(bytes);
  return PREFIX + bytesToB64Url(Uint8Array.from([...bytes, check >>> 24, (check >>> 16) & 255, (check >>> 8) & 255, check & 255]));
}

// ---- 読む ----
// 足りない・余る・範囲の外は、どれも例外にして、decodeTeam がまとめて断る
function readerOf(bytes) {
  let at = 0;
  const next = (max = 255) => {
    if (at >= bytes.length || bytes[at] > max) throw new RangeError('合言葉の中身が正しくない');
    return bytes[at++];
  };
  return { next, take: (count) => Array.from({ length: count }, () => next()), isDone: () => at === bytes.length };
}

const requireThat = (isOk) => {
  if (!isOk) throw new RangeError('合言葉の中身が正しくない');
};

function identityOf(kind, number, heroName) {
  const id = MEMBER_IDS[kind];
  if (id === 'hero') return { id, name: heroName, isUnique: true };
  const profile = UNIQUE_MEMBERS.find((member) => member.id === id);
  if (!profile) return { id: id === 'mob' ? `mob_${number}` : id, name: benchNameOf(id) ?? `${RECRUIT}${number}`, isUnique: false };
  const { nameMark, rank, matchRank, role, personality, lines } = profile;
  return { id, name: memberName(profile, heroName), nameMark, rank, ...(matchRank ? { matchRank } : {}), role, personality, lines, isUnique: true };
}

function readMember({ next, take }, heroName) {
  const kind = next(MEMBER_IDS.length - 1);
  const isNamed = kind === 0 || UNIQUE_MEMBERS.some(({ id }) => id === MEMBER_IDS[kind]);
  const identity = identityOf(kind, isNamed ? 0 : next(), heroName);
  const place = next(POSITIONS.length * 8 - 1);
  requireThat(place % 8 < POSITIONS.length);
  const subs = next(127);
  const mask = next(3) * 256 + next();
  const stats = Object.fromEntries(STATS.filter((_, i) => mask & (1 << i)).map(([key, min, max]) => {
    const value = next(max);
    requireThat(value >= min);
    return [key, value];
  }));
  const breakingBalls = take(next(BALL_NAMES.length)).map((value) => {
    const [name, lv] = [BALL_NAMES[Math.floor(value / BALL_BASE)], value % BALL_BASE];
    requireThat(name && lv >= 1);
    return { name, lv };
  });
  const abilities = take(next(ABILITY_IDS.length)).map((index) => ABILITY_DEFS[ABILITY_IDS[index]]);
  requireThat(abilities.every(Boolean) && new Set(abilities).size === abilities.length);
  requireThat(new Set(breakingBalls.map(({ name }) => name)).size === breakingBalls.length);
  return {
    position: POSITIONS[place % 8],
    member: {
      ...identity, pos: POSITIONS[Math.floor(place / 8)], subPos: POSITIONS.filter((_, i) => subs & (1 << i)),
      ...stats, ...(breakingBalls.length ? { breakingBalls } : {}), abilities, status: STATUS_DEFAULT,
    },
  };
}

const readForms = (forms, reader) => Object.fromEntries(forms.map(([key, values]) => [key, values[reader.next(values.length) - 1]]).filter(([, value]) => value));

function readTeam(bytes) {
  const reader = readerOf(bytes);
  const heroName = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(reader.take(reader.next())));
  requireThat(isSafeName(heroName) && heroName === heroName.trim());
  const forms = readForms(HEAD_FORMS, reader);
  const count = reader.next(TEAM_SIZE.max);
  const rows = Array.from({ length: count }, () => readMember(reader, heroName));
  for (const more of LATER_FORMS) if (!reader.isDone()) Object.assign(forms, readForms(more, reader));
  requireThat(reader.isDone() && count >= TEAM_SIZE.min);
  const members = rows.map(({ member }) => (member.id === 'hero' ? { ...member, ...forms } : member));
  requireThat(['id', 'name'].every((key) => new Set(members.map((member) => member[key])).size === count));
  const starters = rows.slice(0, TEAM_SIZE.min);
  const lineup = {
    order: starters.map(({ member }) => member.id),
    positions: Object.fromEntries(starters.map(({ member, position }) => [member.id, position])),
  };
  requireThat(members.some(({ id }) => id === 'hero') && isUsableLineup(lineup, members));
  const isHero = ({ id }) => id === 'hero';
  return { heroName, name: `${heroName}隊`, team: [...members.filter(isHero), ...members.filter((member) => !isHero(member))], lineup };
}

// 合言葉を部隊に戻す。{ ok: true, code, heroName, name, team, lineup } か { ok: false, message }
export function decodeTeam(text) {
  const code = String(text ?? '').replace(/[\s\u200b-\u200d\ufeff]/g, ''); // 貼り付けで混ざる改行や空白
  if (!code) return fail('empty');
  if (code.length > MAX_TEXT || !code.startsWith(PREFIX)) return fail('broken');
  const all = b64UrlToBytes(code.slice(PREFIX.length));
  if (!all || all.length <= CHECK_BYTES) return fail('broken');
  const bytes = all.slice(0, -CHECK_BYTES);
  const check = all.slice(-CHECK_BYTES).reduce((sum, byte) => sum * 256 + byte, 0);
  if (crc32(bytes) !== check) return fail('broken');
  try {
    return { ok: true, code, ...readTeam(bytes) };
  } catch (error) {
    if (error instanceof RangeError || error instanceof TypeError) return fail('invalid');
    throw error;
  }
}
