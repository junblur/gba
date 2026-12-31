// 選手の成績を出す所。打席に入ったときの帯・隊員の詳しい画面の「戦績」・試合のあとの「戦闘詳報」
import { FEATS } from './feats.js';
import { metersText } from './homer_far.js';
import { kanji } from './match_report.js';
import { averageText, decisionsOf, eraText, totalOf } from './player_record.js';

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeText = (text) => String(text ?? '').replace(/[&<>"']/g, (letter) => ESCAPES[letter]); // 名前は、選手が自由に付けられる
const RESULTS = { win: '勝利', draw: '引き分け', lose: '敗北' };
const THIRDS = ['', '⅓', '⅔'];
const inningsText = (outs) => `${outs < 3 && outs % 3 ? '' : kanji(Math.floor(outs / 3))}${THIRDS[outs % 3]}`;

function battingStrip(member, box) {
  const today = box?.batting?.[member.name];
  const { batting } = totalOf(member, box);
  const now = !today ? '最初の打席' : today.atBats === 0 ? `四球${kanji(today.walks)}` : `${kanji(today.atBats)}打数<b>${today.hits > 0 ? kanji(today.hits) : '無'}安打</b>`;
  return `<small>今日</small>${now}${batting.atBats > 0 ? `<small>通算</small>${averageText(batting)}` : ''}`;
}
function pitchingStrip(member, box) {
  const today = box?.pitching?.[member.name];
  if (!today) return '';
  return `<small>今日</small>${today.outs > 0 ? `${inningsText(today.outs)}回` : ''}${today.strikeouts > 0 ? `<b>${kanji(today.strikeouts)}奪三振</b>` : ''}${today.lost > 0 ? `${kanji(today.lost)}失点` : '無失点'}`;
}

// 試合の絵の左下に出す帯。member は、打席かマウンドにいる自軍の隊員
export function renderRecordStrip(match, member) {
  if (!member || match.done) return '';
  const text = match.half === 'top' ? battingStrip(member, match.box) : pitchingStrip(member, match.box);
  return text ? `<p class="rc-strip">${text}</p>` : '';
}

const cell = ([label, value]) => `<div><i>${label}</i><b>${value}</b></div>`;
// 「感状　猛打賞2回」のように、達成した記録を、値うちの高い順に出す
function featText({ feats = {} }) {
  const won = Object.entries(feats).filter(([id]) => FEATS[id]).sort(([a], [b]) => FEATS[b].rank - FEATS[a].rank);
  return won.length ? `<p class="rc-feats"><b>感状</b>${won.map(([id, count]) => `${FEATS[id].name}${count > 1 ? `×${count}` : ''}`).join('　')}</p>` : '';
}

// 隊員の詳しい画面。投げたことがあれば、投手の欄も出す
export function renderRecordBox(member) {
  const { games, batting, pitching, far } = totalOf(member);
  const rows = [
    ...(member.pos !== '投' || batting.atBats + batting.walks > 0 ? [[['打率', averageText(batting)], ['本塁打', batting.homers], ['打点', batting.runs], ['安打', batting.hits]]] : []),
    ...(member.pos === '投' || pitching.outs > 0 ? [[['防御率', eraText(pitching)], ['投球回', inningsText(pitching.outs)], ['三振', pitching.strikeouts], ['失点', pitching.lost]]] : []),
  ];
  if (member.pos === '投') rows.reverse();
  return `
    <div class="rc-box">
      <h4><span>戦績（これまでの試合の合計）</span><span>${kanji(games)}試合</span></h4>
      ${games > 0 ? rows.map((row) => `<div class="rc-row">${row.map(cell).join('')}</div>`).join('') : '<p>まだ試合に出ていない。</p>'}
      ${far ? `<p class="rc-feats"><b>最長</b>本塁打の飛距離　${metersText(far)}米</p>` : ''}${featText(member)}
    </div>`;
}

const renderRow = (name, cells, honor) => `<tr${honor ? ' class="is-best"' : ''}><td>${escapeText(name)}${honor ? `<em>${honor}</em>` : ''}</td>${cells.map((value) => `<td>${value}</td>`).join('')}</tr>`;
const renderTable = (heads, rows) => `<table><tr>${heads.map((head) => `<th>${head}</th>`).join('')}</tr>${rows.join('')}</table>`;

// 試合のあとの成績表。打者は、最後の打順の順に並べ、途中で退いた隊員をあとに続ける
export function renderBattleReport({ royalMatch: match, team, week }) {
  const { team: own, enemy } = match.score;
  const result = own > enemy ? 'win' : own === enemy ? 'draw' : 'lose';
  const box = match.box ?? { batting: {}, pitching: {} };
  const honorOf = (name) => match.awards?.find((award) => award?.name === name && ['殊勲', '敢闘'].includes(award.title))?.title ?? '';
  const order = (match.lineup?.order ?? team.slice(0, 9).map(({ id }) => id)).map((id) => team.find((member) => member.id === id)?.name);
  const listed = [...new Set([...order, ...Object.keys(box.batting)])].filter((name) => box.batting[name]);
  const totals = (name) => totalOf(team.find((member) => member.name === name) ?? { name }, box);
  const batters = listed.map((name) => {
    const line = box.batting[name];
    const number = order.indexOf(name) + 1;
    return renderRow(`${number > 0 ? number : '退'} ${name}`, [line.atBats, line.hits, line.homers, line.runs, averageText(totals(name).batting)], honorOf(name));
  });
  const { win, lose, save } = match.done ? decisionsOf(match) : {};
  const markOf = (name) => (name === win ? '○ ' : name === lose ? '● ' : name === save ? '救 ' : '');
  const pitchers = Object.entries(box.pitching).map(([name, line]) => renderRow(`${markOf(name)}${name}`, [inningsText(line.outs), line.strikeouts, line.walks, line.lost, eraText(totals(name).pitching)], box.batting[name] ? '' : honorOf(name)));
  return `
    <section class="game-screen">
      <div class="np-desk">
        <article class="rc-paper">
          <h2>戦闘詳報</h2>
          <p>第${kanji(week)}週　対 ${escapeText(match.enemyTeam)}　${own} － ${enemy}　<b>${RESULTS[result]}</b></p>
          ${renderTable(['打者', '打数', '安打', '本塁打', '打点', '打率'], batters)}
          ${renderTable(['投手', '回', '三振', '四球', '失点', '防御率'], pitchers)}
          <small>打率と防御率は、これまでの試合の合計。○は勝ち投手、●は負け投手、救はセーブ</small>
        </article>
      </div>
      <div class="cmd-dock">
        <button class="tile-btn tile-wide is-cursor" data-action="report-box"><span class="tile-char">新聞へ戻る</span></button>
      </div>
    </section>`;
}
